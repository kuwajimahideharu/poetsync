import { App, Plugin, PluginSettingTab, Setting, Notice, TFile, TFolder } from 'obsidian';
import SparkMD5 from 'spark-md5';

const BINARY_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'ico', 'tiff',
  'pdf', 'zip', 'gz', 'tar',
  'mp3', 'mp4', 'wav', 'ogg', 'mov', 'avi', 'mkv',
]);

function isBinaryExt(ext: string): boolean {
  return BINARY_EXTENSIONS.has(ext.toLowerCase());
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

// 改行や文字コードの違いでずれないよう、テキストも含めて「ファイルのバイト列そのもの」の
// MD5 を使う（サーバーの Node crypto md5 と同じ値になる）
function md5OfBuffer(buffer: ArrayBuffer): string {
  return SparkMD5.ArrayBuffer.hash(buffer);
}

// UTF-8 のテキストとして元のバイト列に戻せるなら文字列を、戻せないなら null を返す
function decodeText(buffer: ArrayBuffer): string | null {
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer);
  } catch {
    return null;
  }
}

function statKey(file: TFile): string {
  return `${file.stat.mtime}:${file.stat.size}`;
}

// "foo/bar.md" → "foo/bar (競合 2026-07-04 1830).md"
function makeConflictPath(filePath: string): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}${pad(d.getMinutes())}`;
  const dot = filePath.lastIndexOf('.');
  const slash = filePath.lastIndexOf('/');
  if (dot > slash) {
    return `${filePath.slice(0, dot)} (競合 ${stamp})${filePath.slice(dot)}`;
  }
  return `${filePath} (競合 ${stamp})`;
}

interface PoetSyncSettings {
  serverUrl: string;
  enabled: boolean;
  sendEnabled: boolean;
  authToken: string;
}

const DEFAULT_SETTINGS: PoetSyncSettings = {
  serverUrl: 'ws://localhost:27124',
  enabled: true,
  sendEnabled: true,
  authToken: ''
};

// ---- 同期の考え方（v1.4.0〜）----
// 「未送信フラグ」や「受信後5秒は無視」といった時間・フラグ頼みの判断をやめ、
// ローカルの内容を「最後にサーバーと一致した版（base = serverFileHashes）」と比べて決める。
//   ・ローカル ≠ base            → 未送信の編集がある
//   ・送るときは base を添える    → サーバーの版が base と違えば上書きされず、競合として返ってくる
//   ・受け取った版を書き込む前に ローカル ≠ base なら、必ず競合コピーを残してから書き込む
// 受信・送信・ローカルの操作は1本の列（queue）に並べて順に処理し、途中で入れ替わらないようにする
export default class PoetSyncPlugin extends Plugin {
  settings: PoetSyncSettings;
  ws: WebSocket | null = null;
  reconnectTimer: number | null = null;
  isConnecting: boolean = false;
  unloaded: boolean = false;
  hashSaveTimer: number | null = null;

  queue: Promise<void> = Promise.resolve();
  // 接続時の一覧の突き合わせが終わり、ローカルの変更を送ってよい状態か
  ready: boolean = false;
  syncingPaths: Set<string> = new Set();

  // ---- 永続化するもの ----
  // base: 最後にサーバーと一致していた内容の MD5
  serverFileHashes: Map<string, string> = new Map();
  // base と一致していると確かめたときの「更新時刻:サイズ」。同じなら読み直さずに済む
  syncedStats: Map<string, string> = new Map();
  // 最後にサーバーへ送った内容の MD5。応答を受け取る前に切れたときの手がかり
  lastSentHashes: Map<string, string> = new Map();
  // ローカルで消した（または改名で無くなった）が、サーバーの確認がまだのファイル → 知っていた版の一覧
  tombstones: Map<string, string[]> = new Map();
  deletedFolders: Set<string> = new Set();

  // ---- 接続ごとにリセットするもの ----
  // save_file を送って応答待ち（同じファイルの次の送信は応答のあと）
  inflight: Set<string> = new Set();
  // get_file を送って中身待ち（届いたときに競合を判定するので、それまで送信しない）
  requested: Set<string> = new Set();
  // rename を送って応答待ち。新しいパス → 古いパス
  renaming: Map<string, string> = new Map();

  // v1.3.1 以前のデータを引き継いだ最初の同期か。旧版は base の記録が実際の内容と
  // ずれていることがあるので、食い違うファイルは上書きせず競合として両方残す
  migrating: boolean = false;
  // 旧版が「未送信」と記録していたもの。これは土台がはっきりしているので普通の編集として送る
  legacyPending: Set<string> = new Set();

  async onload() {
    await this.loadSettings();
    this.addSettingTab(new PoetSyncSettingTab(this.app, this));

    this.addRibbonIcon('refresh-cw', 'PoetSync: 再接続', () => {
      this.forceReconnect();
    });

    // Vault の読み込みが終わるまでは「ファイルが無い」のか「まだ見えていない」のか
    // 区別できないため、何も処理しない。イベントもそのあとで登録する
    // （起動時に全ファイル分の create が飛んでくるのを避ける）
    this.queue = new Promise<void>(resolve => {
      this.app.workspace.onLayoutReady(() => {
        if (!this.unloaded) this.registerVaultEvents();
        resolve();
      });
    });

    if (this.settings.enabled) this.connect();
    console.log('PoetSync plugin loaded');
  }

  registerVaultEvents() {
    this.registerEvent(this.app.vault.on('modify', (file) => {
      if (file instanceof TFile) this.enqueue(() => this.onLocalWrite(file.path));
    }));
    this.registerEvent(this.app.vault.on('create', (file) => {
      if (file instanceof TFile) this.enqueue(() => this.onLocalWrite(file.path));
    }));
    this.registerEvent(this.app.vault.on('delete', (file) => {
      const path = file.path;
      if (file instanceof TFolder) this.enqueue(() => this.onLocalFolderDelete(path));
      else this.enqueue(() => this.onLocalDelete(path));
    }));
    this.registerEvent(this.app.vault.on('rename', (file, oldPath) => {
      const newPath = file.path;
      if (file instanceof TFolder) this.enqueue(() => this.onLocalFolderRename(oldPath, newPath));
      else this.enqueue(() => this.onLocalRename(oldPath, newPath));
    }));
  }

  // 1つずつ順番に処理する。1件の失敗で列全体を止めない
  enqueue(task: () => Promise<void>) {
    this.queue = this.queue.then(async () => {
      if (this.unloaded) return;
      try {
        await task();
      } catch (err) {
        console.error('PoetSync: Task failed', err);
      }
    });
  }

  getFile(path: string): TFile | null {
    const f = this.app.vault.getAbstractFileByPath(path);
    return f instanceof TFile ? f : null;
  }

  isOnline(): boolean {
    return this.ready && this.ws?.readyState === WebSocket.OPEN;
  }

  send(message: any): boolean {
    if (this.ws?.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify({ ...message, timestamp: Date.now() }));
    return true;
  }

  // このファイルについて、サーバーが持っていてもおかしくない版（＝自分の編集の土台）
  knownHashes(path: string): string[] {
    return [this.serverFileHashes.get(path), this.lastSentHashes.get(path)]
      .filter((h): h is string => !!h);
  }

  markSynced(path: string, hash: string) {
    this.serverFileHashes.set(path, hash);
    this.syncedStats.delete(path);
    this.lastSentHashes.delete(path);
    this.scheduleSaveHashes();
  }

  forget(path: string) {
    this.serverFileHashes.delete(path);
    this.syncedStats.delete(path);
    this.lastSentHashes.delete(path);
    this.scheduleSaveHashes();
  }

  // ---- ローカル → サーバー ----

  async onLocalWrite(path: string) {
    if (!this.settings.sendEnabled) return;
    const file = this.getFile(path);
    if (!file) return;
    // 消したあと同じ名前で作り直した → 削除は取り消し、元の版からの編集として扱う
    this.dropTombstone(path);
    await this.uploadFile(file);
  }

  // ローカルの内容が base と違えば送る。オフライン中は何もしない
  // （再接続時に全ファイルを base と見比べるので、記録を付けなくても漏れない）
  async uploadFile(file: TFile) {
    const path = file.path;
    if (!this.settings.sendEnabled || !this.isOnline()) return;
    if (this.inflight.has(path) || this.requested.has(path) || this.renaming.has(path)) return;
    const base = this.serverFileHashes.get(path);
    const stat = statKey(file);
    if (base && this.syncedStats.get(path) === stat) return;

    const buffer = await this.app.vault.readBinary(file);
    const hash = md5OfBuffer(buffer);
    if (hash === base) {
      // stat は読む前に控えたもの。読んでいる間に編集されていれば次回また不一致になる
      this.syncedStats.set(path, stat);
      this.scheduleSaveHashes();
      return;
    }

    const text = isBinaryExt(file.extension) ? null : decodeText(buffer);
    const payload = text !== null ? { content: text } : { content: arrayBufferToBase64(buffer), binary: true };
    if (!this.send({ type: 'save_file', path, ...payload, knownHashes: this.knownHashes(path) })) return;
    this.inflight.add(path);
    this.lastSentHashes.set(path, hash);
    this.scheduleSaveHashes();
  }

  // 消えたはずのパスにまたファイルができたので、削除の記録を取り消す。
  // base には戻さない（削除がもうサーバーに届いていると「同期済みなのにサーバーにない」
  // ＝他で削除された、と誤解して消してしまう）。土台の版としてだけ覚えておく
  dropTombstone(path: string) {
    const tomb = this.tombstones.get(path);
    if (!tomb) return;
    this.tombstones.delete(path);
    if (!this.serverFileHashes.has(path) && tomb.length > 0) this.lastSentHashes.set(path, tomb[0]);
    this.scheduleSaveHashes();
  }

  async onLocalDelete(path: string) {
    if (!this.settings.sendEnabled) return;
    if (this.getFile(path)) return; // もう作り直されている
    const known = this.knownHashes(path);
    // 同期したことがない、またはサーバー側の削除を反映しただけ → 伝えることはない
    if (known.length === 0) return;
    this.forget(path);
    this.requested.delete(path);
    this.tombstones.set(path, known);
    if (this.isOnline()) this.send({ type: 'delete_file', path, knownHashes: known });
    // アプリを閉じられても消えないよう、削除の記録はすぐ書き出す
    await this.saveSettings();
  }

  async onLocalFolderDelete(path: string) {
    if (!this.settings.sendEnabled) return;
    if (this.app.vault.getAbstractFileByPath(path)) return;
    const prefix = path + '/';
    const children = new Set([...this.serverFileHashes.keys(), ...this.lastSentHashes.keys()].filter(p => p.startsWith(prefix)));
    for (const child of children) await this.onLocalDelete(child);
    if (this.isOnline()) {
      this.send({ type: 'delete_folder', path, ifEmpty: true });
    } else {
      this.deletedFolders.add(path);
      await this.saveSettings();
    }
  }

  // 改名は「古いパスの削除の記録」＋「新しいパスは未同期」としてまず控える。
  // つながっていれば rename_file を送り、応答が来た時点で同期済みに直す。
  // こうしておけば、オフライン中でも途中で切れても、再接続時に
  // 「新しいほうを送る → 古いほうを消す」で必ずつじつまが合う
  detachForRename(oldPath: string): boolean {
    // 古いパスにもう別のファイルができている（受信で作り直された等）なら、そちらの記録には触らない
    if (this.getFile(oldPath)) return false;
    const known = this.knownHashes(oldPath);
    if (known.length === 0) return false;
    this.forget(oldPath);
    this.requested.delete(oldPath);
    this.inflight.delete(oldPath);
    // 続けて改名したとき（A→B→C）、応答待ちの B は再接続時の突き合わせに任せる
    this.renaming.delete(oldPath);
    this.tombstones.set(oldPath, known);
    return true;
  }

  async onLocalRename(oldPath: string, newPath: string) {
    if (!this.settings.sendEnabled) return;
    const known = this.knownHashes(oldPath);
    this.dropTombstone(newPath);
    if (!this.detachForRename(oldPath)) {
      // サーバー側の改名を反映しただけ、または未同期のファイルの改名
      const file = this.getFile(newPath);
      if (file) await this.uploadFile(file);
      return;
    }
    if (this.isOnline()) {
      this.renaming.set(newPath, oldPath);
      // 応答が失われても、サーバーで改名が済んでいれば「自分の版」だとわかるように
      this.lastSentHashes.set(newPath, known[0]);
      this.send({ type: 'rename_file', oldPath, newPath, knownHashes: known });
    }
    await this.saveSettings();
  }

  async onLocalFolderRename(oldPath: string, newPath: string) {
    if (!this.settings.sendEnabled) return;
    const prefix = oldPath + '/';
    const online = this.isOnline();
    const children = new Set([...this.serverFileHashes.keys(), ...this.lastSentHashes.keys()].filter(p => p.startsWith(prefix)));
    for (const oldChild of children) {
      const newChild = newPath + '/' + oldChild.slice(prefix.length);
      this.dropTombstone(newChild);
      const known = this.knownHashes(oldChild);
      if (this.detachForRename(oldChild) && online) {
        this.renaming.set(newChild, oldChild);
        this.lastSentHashes.set(newChild, known[0]);
      }
    }
    if (online) this.send({ type: 'rename_folder', oldPath, newPath });
    else if (children.size > 0) this.deletedFolders.add(oldPath);
    await this.saveSettings();
  }

  // rename が通った：古いパスの版を新しいパスの base として引き継ぐ
  async finishRename(oldPath: string, newPath: string, serverHash: string) {
    if (this.renaming.get(newPath) !== oldPath) {
      // すぐに続けて改名された（A→B→C の A→B）。A がサーバーから無くなったことだけ記録に反映
      if (this.tombstones.delete(oldPath)) this.scheduleSaveHashes();
      return;
    }
    this.renaming.delete(newPath);
    const known = this.tombstones.get(oldPath) || [];
    this.tombstones.delete(oldPath);
    const file = this.getFile(newPath);
    if (!file) {
      // 応答を待つ間にさらに改名・削除された → 新しいパスのほうも消えたことを伝える
      this.tombstones.set(newPath, [...known, serverHash]);
      this.send({ type: 'delete_file', path: newPath, knownHashes: known.concat(serverHash) });
      await this.saveSettings();
      return;
    }
    if (known.includes(serverHash)) {
      this.markSynced(newPath, serverHash);
    } else {
      if (known.length > 0) this.serverFileHashes.set(newPath, known[0]);
      await this.onServerVersion(newPath, serverHash);
    }
    await this.uploadFile(file);
  }

  // rename が通らなかった：新しいファイルとして送り、古いほうは消す
  async fallbackRename(oldPath: string, newPath: string) {
    if (this.renaming.get(newPath) !== oldPath) return;
    this.renaming.delete(newPath);
    const file = this.getFile(newPath);
    if (file) await this.uploadFile(file);
    const known = this.tombstones.get(oldPath);
    if (known) this.send({ type: 'delete_file', path: oldPath, knownHashes: known });
  }

  // ---- サーバー → ローカル ----

  // サーバーに path の hash という版がある、と知らされたとき
  async onServerVersion(path: string, hash: string) {
    // 送信・改名の応答待ちなら、その応答（保存完了か競合）で決着がつく
    if (this.inflight.has(path) || this.renaming.has(path)) return;
    if ([...this.renaming.values()].includes(path)) return;

    const tomb = this.tombstones.get(path);
    if (tomb) {
      if (tomb.includes(hash)) return; // こちらで消した版のまま → 削除を送れば済む
      this.tombstones.delete(path);    // 消したあとに他で編集された → 編集を優先して受け取る
    }

    // 応答は受け取れなかったが、送った版は届いていた
    if (this.lastSentHashes.get(path) === hash) this.markSynced(path, hash);

    if (this.serverFileHashes.get(path) === hash) return;

    let localHash: string | undefined;
    const file = this.getFile(path);
    if (file) {
      localHash = md5OfBuffer(await this.app.vault.readBinary(file));
      if (localHash === hash) {
        this.markSynced(path, hash);
        return;
      }
    }
    if (this.send({ type: 'get_file', path, localHash })) this.requested.add(path);
  }

  // サーバー版の中身を書き込む。ローカルに独自の編集があれば先に競合コピーへ退避する
  async applyServerContent(message: any, localIsKnownToServer: (localHash: string) => boolean) {
    const vault = this.app.vault;
    const path: string = message.path;
    const incoming: ArrayBuffer = message.binary
      ? base64ToArrayBuffer(message.content)
      : new TextEncoder().encode(message.content).buffer as ArrayBuffer;
    let copied: string | null = null;

    for (let attempt = 0; ; attempt++) {
      const existing = this.getFile(path);
      if (!existing) {
        await this.ensureFolder(path);
        if (message.binary) await vault.createBinary(path, incoming);
        else await vault.create(path, message.content);
        break;
      }
      const stat = statKey(existing);
      const localBuffer = await vault.readBinary(existing);
      const localHash = md5OfBuffer(localBuffer);
      if (localHash === message.hash) break;

      const unedited = localHash === this.serverFileHashes.get(path);
      if (this.settings.sendEnabled && !unedited && localHash !== copied && !localIsKnownToServer(localHash)) {
        // 退避に失敗したら例外で抜け、ローカル版には手を付けない
        const conflictPath = await this.saveConflictCopy(path, localBuffer);
        copied = localHash;
        new Notice(`PoetSync: 競合を検出。ローカル版を「${conflictPath}」に保存しました`);
        console.log(`PoetSync: Conflict detected, local copy saved as ${conflictPath}`);
      }
      // 読んでから書くまでの間に編集が入っていたら、書き込まずに読み直しからやり直す
      if (await this.replaceIfUnchanged(existing, stat, localBuffer, message, incoming)) break;
      if (attempt >= 20) throw new Error(`${path} keeps changing`);
    }
    this.markSynced(path, message.hash);
    console.log(`PoetSync: Synced ${path}`);
  }

  async replaceIfUnchanged(file: TFile, stat: string, before: ArrayBuffer, message: any, incoming: ArrayBuffer): Promise<boolean> {
    if (this.getFile(file.path) !== file || statKey(file) !== stat) return false;
    const beforeText = message.binary ? null : decodeText(before);
    if (beforeText === null) {
      if (message.binary) await this.app.vault.modifyBinary(file, incoming);
      else await this.app.vault.modify(file, message.content);
      return true;
    }
    // process は「読む→書く」の間に他の書き込みが入らないことを Obsidian が保証する
    let replaced = false;
    await this.app.vault.process(file, current => {
      replaced = current === beforeText;
      return replaced ? message.content : current;
    });
    return replaced;
  }

  async saveConflictCopy(path: string, content: ArrayBuffer): Promise<string> {
    const first = makeConflictPath(path);
    let target = first;
    for (let i = 2; this.app.vault.getAbstractFileByPath(target); i++) {
      target = first.replace(/(\(競合 [^)]*)\)/, `$1-${i})`);
    }
    await this.app.vault.createBinary(target, content);
    return target;
  }

  async ensureFolder(filePath: string) {
    const dir = filePath.split('/').slice(0, -1).join('/');
    if (dir && !this.app.vault.getAbstractFileByPath(dir)) {
      try {
        await this.app.vault.createFolder(dir);
      } catch (err) {
        console.log(`PoetSync: createFolder ${dir}: ${err}`);
      }
    }
  }

  // サーバーで消えたファイルをローカルでも消す。未送信の編集があれば消さずに送り直す
  async applyServerDelete(path: string) {
    this.requested.delete(path);
    if (this.tombstones.delete(path)) this.scheduleSaveHashes();
    if (this.renaming.has(path)) return;
    const file = this.getFile(path);
    if (!file) {
      this.forget(path);
      return;
    }
    // 送信中の版は、このあとサーバーに書き戻される
    if (this.inflight.has(path)) return;

    if (this.settings.sendEnabled) {
      const stat = statKey(file);
      const localHash = md5OfBuffer(await this.app.vault.readBinary(file));
      // 消してよいのは base と同じ（＝サーバーが受け取ったと確かめた）内容だけ。
      // 送っただけで応答のない版は、断られていてここにしか無いのかもしれない
      if (localHash !== this.serverFileHashes.get(path) || statKey(file) !== stat) {
        console.log(`PoetSync: ${path} was deleted elsewhere but has local edits, keeping`);
        this.forget(path);
        await this.uploadFile(file);
        return;
      }
    }
    this.forget(path);
    await this.app.vault.delete(file);
    console.log(`PoetSync: Deleted ${path}`);
  }

  filesUnder(folderPath: string): TFile[] {
    const prefix = folderPath + '/';
    return this.app.vault.getFiles().filter(f => f.path.startsWith(prefix));
  }

  async applyServerRename(oldPath: string, newPath: string) {
    const file = this.getFile(oldPath);
    const base = this.serverFileHashes.get(oldPath);
    const sent = this.lastSentHashes.get(oldPath);
    if (!file || this.app.vault.getAbstractFileByPath(newPath)) {
      // 手元に元ファイルがない、または移動先に別のファイルがある
      // → 改名としては扱わず、古いほうの削除＋新しいほうの受信に分ける
      await this.applyServerDelete(oldPath);
      if (this.send({ type: 'get_file', path: newPath })) this.requested.add(newPath);
      return;
    }
    // 先に記録を移しておけば、このあとの rename イベントは「伝えることなし」になる
    this.forget(oldPath);
    this.requested.delete(oldPath);
    this.inflight.delete(oldPath);
    this.tombstones.delete(newPath);
    if (base) this.serverFileHashes.set(newPath, base);
    if (sent) this.lastSentHashes.set(newPath, sent);
    await this.ensureFolder(newPath);
    await this.app.vault.rename(file, newPath);
    console.log(`PoetSync: Renamed ${oldPath} -> ${newPath}`);
  }

  // 接続時の一覧を受け取り終えたあとの突き合わせ
  async reconcile() {
    const serverPaths = this.syncingPaths;
    this.syncingPaths = new Set();
    this.ready = true;

    for (const file of this.app.vault.getFiles()) {
      const path = file.path;
      if (this.getFile(path) !== file) continue;
      if (this.serverFileHashes.has(path) && !serverPaths.has(path)) {
        // 同期済みだったファイルがサーバーにない → 他で削除された
        await this.applyServerDelete(path);
        continue;
      }
      if (this.migrating && this.serverFileHashes.has(path) && !this.legacyPending.has(path)) {
        const hash = md5OfBuffer(await this.app.vault.readBinary(file));
        if (hash !== this.serverFileHashes.get(path)) this.forget(path);
      }
      await this.uploadFile(file);
    }

    if (this.settings.sendEnabled) {
      for (const [path, known] of [...this.tombstones]) {
        if (this.getFile(path)) continue;
        if (serverPaths.has(path)) this.send({ type: 'delete_file', path, knownHashes: known });
        else this.tombstones.delete(path);
      }
      for (const path of [...this.deletedFolders]) {
        if (this.send({ type: 'delete_folder', path, ifEmpty: true })) this.deletedFolders.delete(path);
      }
    }
    this.migrating = false;
    await this.saveSettings();
  }

  async handleMessage(message: any) {
    switch (message.type) {
      case 'sync_start':
        this.ready = false;
        this.syncingPaths = new Set();
        this.inflight.clear();
        this.requested.clear();
        this.renaming.clear();
        // 記録を書き出す前にアプリが終了すると、「消した」記録と実物が食い違うことがある。
        // 実物があるなら消えていない
        for (const path of [...this.tombstones.keys()]) {
          if (this.getFile(path)) this.dropTombstone(path);
        }
        break;

      case 'file_added':
      case 'file_changed':
        if (!this.ready) this.syncingPaths.add(message.path);
        await this.onServerVersion(message.path, message.hash);
        break;

      case 'sync_end':
        await this.reconcile();
        break;

      case 'file_content': {
        // 待っていない中身（途中で改名・削除した等）は使わない
        if (!this.requested.delete(message.path)) break;
        const tomb = this.tombstones.get(message.path);
        if (tomb) {
          if (tomb.includes(message.hash)) break;
          this.tombstones.delete(message.path);
        }
        // 応答を受け取れなかった送信が実は届いていて、そのあと他で更新された場合だけ、
        // 手元の版はサーバーの履歴に含まれているので退避しなくてよい
        const lastSent = this.lastSentHashes.get(message.path);
        await this.applyServerContent(message, localHash =>
          !!message.localKnown && localHash === message.localHash && localHash === lastSent);
        break;
      }

      case 'file_missing':
        // 中身を頼んだ直後にサーバーで消えた。削除の通知は別に届く
        this.requested.delete(message.path);
        break;

      case 'file_saved': {
        this.inflight.delete(message.path);
        const file = this.getFile(message.path);
        if (!file) {
          // 応答を待つ間に手元から無くなった。自分で消した・改名したなら削除の記録があり、
          // ここでは何も起きない。他の端末の改名と行き違ったのなら受け取り直す
          await this.onServerVersion(message.path, message.hash);
          break;
        }
        this.markSynced(message.path, message.hash);
        // 応答を待つ間に続きを書いていれば、ここで送る
        await this.uploadFile(file);
        break;
      }

      case 'save_conflict': {
        this.inflight.delete(message.path);
        // 送った版は採用されていないので「送信済み」の根拠にしない
        if (this.lastSentHashes.get(message.path) === message.sentHash) this.lastSentHashes.delete(message.path);
        const file = this.getFile(message.path);
        if (!file) break;
        await this.applyServerContent(message, () => false);
        break;
      }

      case 'delete_done':
        if (this.tombstones.delete(message.path)) this.scheduleSaveHashes();
        break;

      case 'file_deleted':
        await this.applyServerDelete(message.path);
        break;

      case 'folder_deleted': {
        for (const file of this.filesUnder(message.path)) await this.applyServerDelete(file.path);
        const folder = this.app.vault.getAbstractFileByPath(message.path);
        if (folder instanceof TFolder && this.filesUnder(message.path).length === 0) {
          await this.app.vault.delete(folder, true);
          console.log(`PoetSync: Deleted folder ${message.path}`);
        }
        break;
      }

      case 'file_renamed':
        await this.applyServerRename(message.oldPath, message.newPath);
        break;

      case 'folder_renamed': {
        const folder = this.app.vault.getAbstractFileByPath(message.oldPath);
        if (!(folder instanceof TFolder)) break;
        const prefix = message.oldPath + '/';
        for (const file of this.filesUnder(message.oldPath)) {
          await this.applyServerRename(file.path, message.newPath + '/' + file.path.slice(prefix.length));
        }
        if (this.app.vault.getAbstractFileByPath(message.oldPath) && this.filesUnder(message.oldPath).length === 0) {
          await this.app.vault.delete(folder, true);
        }
        break;
      }

      case 'rename_done':
        await this.finishRename(message.oldPath, message.newPath, message.hash);
        break;

      case 'folder_rename_done': {
        const oldPrefix = message.oldPath + '/';
        const newPrefix = message.newPath + '/';
        for (const [newPath, oldPath] of [...this.renaming]) {
          if (!newPath.startsWith(newPrefix) || !oldPath.startsWith(oldPrefix)) continue;
          const hash = message.files[newPath];
          if (hash) await this.finishRename(oldPath, newPath, hash);
          else await this.fallbackRename(oldPath, newPath);
        }
        // サーバー側にだけあったファイルも一緒に移動している
        for (const newPath of Object.keys(message.files)) {
          if (!this.getFile(newPath)) await this.onServerVersion(newPath, message.files[newPath]);
        }
        await this.saveSettings();
        break;
      }

      case 'rename_rejected':
        if (message.folder) {
          for (const [newPath, oldPath] of [...this.renaming]) {
            if (oldPath.startsWith(message.oldPath + '/') && newPath.startsWith(message.newPath + '/')) {
              await this.fallbackRename(oldPath, newPath);
            }
          }
          this.send({ type: 'delete_folder', path: message.oldPath, ifEmpty: true });
        } else {
          await this.fallbackRename(message.oldPath, message.newPath);
        }
        break;

      case 'request_failed':
        console.error('PoetSync: Server failed', message.request, message.path || message.oldPath);
        // 待ち状態だけ解く。内容は次の編集か次の接続のときに送り直される
        if (message.path) {
          this.inflight.delete(message.path);
          this.requested.delete(message.path);
        }
        break;
    }
  }

  // ---- 接続 ----

  buildServerUrl(): string {
    const token = this.settings.authToken.trim();
    if (!token) return this.settings.serverUrl;
    const sep = this.settings.serverUrl.includes('?') ? '&' : '?';
    return `${this.settings.serverUrl}${sep}token=${encodeURIComponent(token)}`;
  }

  forceReconnect() {
    new Notice('PoetSync: 再接続中...');
    this.closeSocket();
    this.connect();
  }

  // 今の接続を捨てる。閉じた接続から遅れて届くイベントでは何も起きないようにする
  closeSocket() {
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const ws = this.ws;
    this.ws = null;
    this.ready = false;
    this.isConnecting = false;
    if (ws) ws.close();
  }

  connect() {
    if (this.isConnecting || this.unloaded) return;
    this.isConnecting = true;
    this.ready = false;

    try {
      const ws = new WebSocket(this.buildServerUrl());
      this.ws = ws;

      ws.onopen = () => {
        if (this.ws !== ws) return;
        this.isConnecting = false;
        new Notice('PoetSync: サーバーに接続しました ✅');
        console.log('PoetSync: Connected');
      };

      ws.onmessage = (event) => {
        this.enqueue(async () => {
          if (this.ws !== ws) return;
          await this.handleMessage(JSON.parse(event.data));
        });
      };

      ws.onclose = () => {
        if (this.ws !== ws) return;
        this.isConnecting = false;
        this.ready = false;
        console.log('PoetSync: Disconnected, reconnecting in 5s...');
        this.reconnectTimer = window.setTimeout(() => this.connect(), 5000);
      };

      ws.onerror = (err) => {
        if (this.ws !== ws) return;
        this.isConnecting = false;
        console.error('PoetSync: WebSocket error', err);
      };

    } catch (err) {
      this.isConnecting = false;
      console.error('PoetSync: Connection failed', err);
    }
  }

  // ---- 記録の保存 ----

  scheduleSaveHashes() {
    if (this.hashSaveTimer) window.clearTimeout(this.hashSaveTimer);
    this.hashSaveTimer = window.setTimeout(() => this.saveSettings(), 3000);
  }

  onunload() {
    this.unloaded = true;
    if (this.hashSaveTimer) window.clearTimeout(this.hashSaveTimer);
    this.closeSocket();
    console.log('PoetSync plugin unloaded');
  }

  async loadSettings() {
    const data = await this.loadData();
    this.settings = {
      serverUrl: data?.serverUrl ?? DEFAULT_SETTINGS.serverUrl,
      enabled: data?.enabled ?? DEFAULT_SETTINGS.enabled,
      sendEnabled: data?.sendEnabled ?? DEFAULT_SETTINGS.sendEnabled,
      authToken: data?.authToken ?? DEFAULT_SETTINGS.authToken,
    };
    this.serverFileHashes = new Map(Object.entries(data?.serverFileHashes ?? {}));
    this.lastSentHashes = new Map(Object.entries(data?.lastSentHashes ?? {}));
    this.syncedStats = new Map(Object.entries(data?.syncedStats ?? {}));
    this.tombstones = new Map(Object.entries(data?.tombstones ?? {}));
    this.deletedFolders = new Set(data?.deletedFolders ?? []);
    this.legacyPending = new Set(data?.pendingPaths ?? []);
    this.migrating = this.serverFileHashes.size > 0 && !data?.syncedStats;
    console.log(`PoetSync: Loaded ${this.serverFileHashes.size} cached hashes`);
  }

  async saveSettings() {
    await this.saveData({
      ...this.settings,
      serverFileHashes: Object.fromEntries(this.serverFileHashes),
      lastSentHashes: Object.fromEntries(this.lastSentHashes),
      // 引き継ぎの突き合わせが終わるまでは書かない（途中で閉じても次回やり直せる）
      ...(this.migrating ? { pendingPaths: [...this.legacyPending] } : { syncedStats: Object.fromEntries(this.syncedStats) }),
      tombstones: Object.fromEntries(this.tombstones),
      deletedFolders: [...this.deletedFolders],
    });
  }
}

class PoetSyncSettingTab extends PluginSettingTab {
  plugin: PoetSyncPlugin;

  constructor(app: App, plugin: PoetSyncPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl('h2', { text: 'PoetSync 設定' });

    new Setting(containerEl)
      .setName('サーバーURL')
      .setDesc('PoetSyncサーバーのWebSocket URL')
      .addText(text => text
        .setPlaceholder('ws://localhost:27124')
        .setValue(this.plugin.settings.serverUrl)
        .onChange(async (value) => {
          this.plugin.settings.serverUrl = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('認証トークン')
      .setDesc('サーバー側で POETSYNC_TOKEN を設定した場合のみ入力（空欄なら認証なし）')
      .addText(text => text
        .setPlaceholder('（未設定）')
        .setValue(this.plugin.settings.authToken)
        .onChange(async (value) => {
          this.plugin.settings.authToken = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('同期を有効化')
      .setDesc('サーバーへの接続を有効にする')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.enabled)
        .onChange(async (value) => {
          this.plugin.settings.enabled = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('送信を有効化')
      .setDesc('このデバイスの変更をサーバーに送信する（UbuntuはオフでOK）')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.sendEnabled)
        .onChange(async (value) => {
          this.plugin.settings.sendEnabled = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('再接続')
      .setDesc('WebSocket接続を切り直して再接続する（同期が止まったときに使う）')
      .addButton(button => button
        .setButtonText('再接続')
        .setCta()
        .onClick(() => {
          this.plugin.forceReconnect();
        }));

    new Setting(containerEl)
      .setName('キャッシュをクリア')
      .setDesc('ハッシュキャッシュをリセットして全ファイルを再同期する（サーバーと内容が違うノートは競合コピーとして残る）')
      .addButton(button => button
        .setButtonText('クリア')
        .onClick(async () => {
          this.plugin.serverFileHashes.clear();
          this.plugin.lastSentHashes.clear();
          this.plugin.syncedStats.clear();
          await this.plugin.saveSettings();
          if (this.plugin.ws) this.plugin.ws.close();
          new Notice('PoetSync: キャッシュをクリアしました。5秒後に再接続して全ファイルを再同期します。');
        }));
  }
}
