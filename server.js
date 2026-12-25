const WebSocket = require('ws');
const chokidar = require('chokidar');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// 環境変数は試験用（test/sim.js が一時フォルダと別ポートで起動する）
const CONFIG = {
  port: Number(process.env.POETSYNC_PORT) || 27124,
  host: process.env.POETSYNC_HOST || '0.0.0.0',
  vaultPath: process.env.POETSYNC_VAULT || '/home/hideharu/Obsidian/JW',
};

// .env の POETSYNC_TOKEN が設定されている場合のみ認証を要求する
let AUTH_TOKEN = process.env.POETSYNC_TOKEN || null;
if (!process.env.POETSYNC_VAULT) try {
  const envText = fs.readFileSync(path.join(__dirname, '.env'), 'utf8');
  const m = envText.match(/^POETSYNC_TOKEN=(.+)$/m);
  if (m) AUTH_TOKEN = m[1].trim();
} catch {}

console.log('=================================');
console.log('PoetSync Server starting...');
console.log(`Vault: ${CONFIG.vaultPath}`);
console.log(`Port: ${CONFIG.port}`);
console.log(`Auth: ${AUTH_TOKEN ? 'enabled' : 'disabled'}`);
console.log('=================================');

const wss = new WebSocket.Server({ host: CONFIG.host, port: CONFIG.port });
const clients = new Set();
const fileHashes = new Map();
const pendingSyncClients = new Set();

function getFileHash(filePath) {
  try {
    if (!fs.statSync(filePath).isFile()) return null;
    const content = fs.readFileSync(filePath);
    return crypto.createHash('md5').update(content).digest('hex');
  } catch { return null; }
}

// 各ファイルが過去に取った内容のハッシュ（サーバー起動後の分だけ）。
// 端末の「送ったが応答を受け取れなかった版」が本当に届いていたかを答えるために使う
const HISTORY_LIMIT = 50;
const hashHistory = new Map();

function setHash(relPath, hash) {
  fileHashes.set(relPath, hash);
  const list = hashHistory.get(relPath) || [];
  if (list[list.length - 1] !== hash) list.push(hash);
  if (list.length > HISTORY_LIMIT) list.shift();
  hashHistory.set(relPath, list);
}

function moveHash(oldPath, newPath, hash) {
  const list = hashHistory.get(oldPath);
  fileHashes.delete(oldPath);
  hashHistory.delete(oldPath);
  if (list) hashHistory.set(newPath, list);
  setHash(newPath, hash);
}

function md5(buffer) {
  return crypto.createHash('md5').update(buffer).digest('hex');
}

// ファイルの中身を送信用の形にする。ハッシュは必ず「いま読んだ中身」から計算する
// （監視が追いつく前だと fileHashes は1つ古い版のことがある）。
// UTF-8 として往復できないものは、文字化けさせないようバイナリとして送る
function readForSend(filePath) {
  const buffer = fs.readFileSync(filePath);
  const hash = md5(buffer);
  if (!isBinaryFile(filePath)) {
    const text = buffer.toString('utf8');
    if (Buffer.from(text, 'utf8').equals(buffer)) return { content: text, hash };
  }
  return { content: buffer.toString('base64'), hash, binary: true };
}

// フォルダの中にファイルが1つも残っていないか（空のサブフォルダは無視）
function hasNoFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true })
    .every(e => e.isDirectory() && hasNoFiles(path.join(dir, e.name)));
}

// Vault 外へのパストラバーサルを防ぐ。不正なら null
function resolveVaultPath(relPath) {
  if (typeof relPath !== 'string' || relPath.length === 0) return null;
  const abs = path.resolve(CONFIG.vaultPath, relPath);
  if (abs === CONFIG.vaultPath) return null;
  if (!abs.startsWith(CONFIG.vaultPath + path.sep)) return null;
  return abs;
}

const BINARY_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'ico', 'tiff',
  'pdf', 'zip', 'gz', 'tar',
  'mp3', 'mp4', 'wav', 'ogg', 'mov', 'avi', 'mkv',
]);

function isBinaryFile(filePath) {
  const ext = path.extname(filePath).slice(1).toLowerCase();
  return BINARY_EXTENSIONS.has(ext);
}

function broadcast(message, excludeClient = null) {
  const data = JSON.stringify(message);
  clients.forEach(client => {
    if (client !== excludeClient && client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

// 監視より先にディスクの新しい版に気づいたとき。記録だけ直すと、あとから来る監視の通知が
// 「変化なし」になって他の端末に伝わらないので、ここで知らせる
function noticeHash(relPath, hash, excludeClient = null) {
  if (fileHashes.get(relPath) === hash) return;
  setHash(relPath, hash);
  console.log(`[CHANGE] ${relPath}`);
  broadcast({ type: 'file_changed', path: relPath, hash, timestamp: Date.now() }, excludeClient);
}

// 接続時: sync_start → file_added × N → sync_end の順で送信
// クライアントは sync_end 受信後にサーバーにないローカルファイルを整理できる
function sendInitialSync(ws, remoteAddress) {
  if (ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify({ type: 'sync_start', timestamp: Date.now() }));
  fileHashes.forEach((hash, relativePath) => {
    ws.send(JSON.stringify({ type: 'file_added', path: relativePath, hash, timestamp: Date.now() }));
  });
  ws.send(JSON.stringify({ type: 'sync_end', timestamp: Date.now() }));
  console.log(`[SYNC] Sent ${fileHashes.size} file_added events to ${remoteAddress}`);
}

// フォルダ移動・改名の共通処理（rename_folder と、旧クライアントがフォルダに送る rename_file の両方から使う）。
// 結果は送り主に返す。移動先がすでにある・移動元がないときは何もせず rename_rejected を返し、
// 端末側が「新しいファイルを送る＋古いほうを消す」に切り替える
function renameFolder(oldPath, newPath, senderWs) {
  const oldDir = resolveVaultPath(oldPath);
  const newDir = resolveVaultPath(newPath);
  const reject = () => senderWs.send(JSON.stringify({ type: 'rename_rejected', oldPath, newPath, folder: true, timestamp: Date.now() }));
  if (!oldDir || !newDir) { console.log(`[BLOCKED] rename_folder ${oldPath} -> ${newPath}`); reject(); return; }
  if (!fs.existsSync(oldDir) || !fs.statSync(oldDir).isDirectory() || fs.existsSync(newDir)) {
    console.log(`[RENAME-REJECTED] ${oldPath} -> ${newPath}`);
    reject();
    return;
  }
  fs.mkdirSync(path.dirname(newDir), { recursive: true });
  fs.renameSync(oldDir, newDir);
  const prefix = oldPath + '/';
  const files = {};
  for (const key of [...fileHashes.keys()]) {
    if (key.startsWith(prefix)) {
      const newKey = newPath + '/' + key.slice(prefix.length);
      const hash = fileHashes.get(key);
      moveHash(key, newKey, hash);
      files[newKey] = getFileHash(path.join(CONFIG.vaultPath, newKey)) || hash;
    }
  }
  console.log(`[RENAMED-DIR] ${oldPath} -> ${newPath}`);
  broadcast({ type: 'folder_renamed', oldPath, newPath, timestamp: Date.now() }, senderWs);
  for (const p of Object.keys(files)) noticeHash(p, files[p], senderWs);
  senderWs.send(JSON.stringify({ type: 'folder_rename_done', oldPath, newPath, files, timestamp: Date.now() }));
}

// 通常ファイルの監視（隠しフォルダを除外）
const watcher = chokidar.watch(CONFIG.vaultPath, {
  ignored: /(^|[\/\\])\../,
  persistent: true,
  ignoreInitial: false,
  usePolling: true,
  interval: 1000,
});

// 書き終わるのを待ってから処理する（2秒間、更新時刻と大きさが変わらなければ完了とみなす）。
// chokidar の awaitWriteFinish は使わない。待っている間にファイルが一瞬消えて作り直されると
// 内部の「待ち中」の印が残り、以後そのファイルの変更をサーバー再起動まで知らせなくなるため
const SETTLE_MS = 2000;
const settling = new Map();

function whenSettled(filePath, callback) {
  clearTimeout(settling.get(filePath));
  const snapshot = () => {
    try { const s = fs.statSync(filePath); return `${s.mtimeMs}:${s.size}`; } catch { return null; }
  };
  const before = snapshot();
  if (before === null) { settling.delete(filePath); return; }
  settling.set(filePath, setTimeout(() => {
    if (snapshot() !== before) { whenSettled(filePath, callback); return; }
    settling.delete(filePath);
    callback();
  }, SETTLE_MS));
}

// .trashフォルダを別途監視（削除検知用）
const trashWatcher = chokidar.watch(path.join(CONFIG.vaultPath, '.trash'), {
  persistent: true,
  ignoreInitial: true,
  usePolling: true,
  interval: 1000,
});

trashWatcher.on('add', filePath => {
  const fileName = path.basename(filePath);
  // .trash にはファイル名しか残らないため、同名ファイルが複数ある場合は
  // どれが削除されたか特定できない → 誤削除を避けるためスキップ
  const matches = [...fileHashes.keys()].filter(p => path.basename(p) === fileName);
  if (matches.length === 1) {
    // 本体がまだ残っているなら、ゴミ箱に入ったのは別の（同名の）ファイル
    if (fs.existsSync(path.join(CONFIG.vaultPath, matches[0]))) return;
    console.log(`[TRASH→DELETE] ${matches[0]}`);
    broadcast({ type: 'file_deleted', path: matches[0], timestamp: Date.now() });
    fileHashes.delete(matches[0]);
  } else if (matches.length > 1) {
    console.log(`[TRASH-AMBIGUOUS] ${fileName} は ${matches.length} 件に一致するためスキップ: ${matches.join(', ')}`);
  }
});

watcher
  .on('add', filePath => {
    const relativePath = path.relative(CONFIG.vaultPath, filePath);
    if (!watcher.initialized) {
      const hash = getFileHash(filePath);
      if (hash !== null) setHash(relativePath, hash);
      return;
    }
    whenSettled(filePath, () => {
      const hash = getFileHash(filePath);
      if (hash === null || fileHashes.get(relativePath) === hash) return;
      setHash(relativePath, hash);
      console.log(`[ADD] ${relativePath}`);
      broadcast({ type: 'file_added', path: relativePath, hash, timestamp: Date.now() });
    });
  })
  .on('change', filePath => {
    whenSettled(filePath, () => {
      const hash = getFileHash(filePath);
      if (hash !== null) noticeHash(path.relative(CONFIG.vaultPath, filePath), hash);
    });
  })
  .on('unlink', filePath => {
    const relativePath = path.relative(CONFIG.vaultPath, filePath);
    if (!fileHashes.has(relativePath)) return;
    // 監視は1秒ごとなので、通知が届くころには同じ名前で作り直されていることがある
    if (fs.existsSync(filePath)) return;
    fileHashes.delete(relativePath);
    console.log(`[DELETE] ${relativePath}`);
    broadcast({ type: 'file_deleted', path: relativePath, timestamp: Date.now() });
  })
  .on('unlinkDir', dirPath => {
    const relativePath = path.relative(CONFIG.vaultPath, dirPath);
    // 移動してすぐ元に戻した場合など、いま実在するフォルダを「消えた」と知らせない
    if (fs.existsSync(dirPath)) return;
    const prefix = relativePath + '/';
    for (const key of fileHashes.keys()) {
      if (key.startsWith(prefix)) fileHashes.delete(key);
    }
    console.log(`[DELETE-DIR] ${relativePath}`);
    broadcast({ type: 'folder_deleted', path: relativePath, timestamp: Date.now() });
  })
  .on('ready', () => {
    watcher.initialized = true;
    console.log(`[READY] Watching ${CONFIG.vaultPath} (${fileHashes.size} files)`);
    // スキャン完了前に接続したクライアントへ、完全なファイル一覧を送る
    pendingSyncClients.forEach(ws => sendInitialSync(ws, 'pending client'));
    pendingSyncClients.clear();
  });

wss.on('connection', (ws, req) => {
  if (AUTH_TOKEN) {
    let token = null;
    try { token = new URL(req.url, 'ws://localhost').searchParams.get('token'); } catch {}
    if (token !== AUTH_TOKEN) {
      console.log(`[AUTH-FAIL] ${req.socket.remoteAddress}`);
      ws.close(4001, 'unauthorized');
      return;
    }
  }

  console.log(`[CONNECT] ${req.socket.remoteAddress}`);
  clients.add(ws);
  ws.send(JSON.stringify({ type: 'connected', message: 'PoetSync Server connected', timestamp: Date.now() }));

  // Vault スキャン完了前に不完全な一覧を送ると、クライアントが
  // 「サーバーにないファイル」を誤って大量削除する恐れがある → ready まで待つ
  if (watcher.initialized) {
    sendInitialSync(ws, req.socket.remoteAddress);
  } else {
    console.log(`[SYNC-WAIT] ${req.socket.remoteAddress} (vault scan in progress)`);
    pendingSyncClients.add(ws);
  }

  ws.on('message', (data) => {
    let message = null;
    try {
      message = JSON.parse(data);

      if (message.type === 'get_file') {
        const filePath = resolveVaultPath(message.path);
        if (!filePath) { console.log(`[BLOCKED] get_file ${message.path}`); return; }
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          console.log(`[GET] ${message.path}`);
          const file = readForSend(filePath);
          // 端末がいま持っている版（localHash）を、サーバーが過去に受け取ったことがあるか
          const localKnown = !!message.localHash && (hashHistory.get(message.path) || []).includes(message.localHash);
          ws.send(JSON.stringify({ type: 'file_content', path: message.path, ...file, localHash: message.localHash, localKnown, timestamp: Date.now() }));
        } else {
          console.log(`[GET-MISS] ${message.path} (not a file)`);
          ws.send(JSON.stringify({ type: 'file_missing', path: message.path, timestamp: Date.now() }));
        }
      }

      if (message.type === 'get_file_list') {
        const files = {};
        fileHashes.forEach((hash, relativePath) => { files[relativePath] = hash; });
        console.log(`[FILE_LIST] Sending to ${req.socket.remoteAddress} (${Object.keys(files).length} files)`);
        ws.send(JSON.stringify({ type: 'file_list', files }));
      }

      if (message.type === 'save_file') {
        const filePath = resolveVaultPath(message.path);
        if (!filePath) { console.log(`[BLOCKED] save_file ${message.path}`); return; }
        const dir = path.dirname(filePath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        const buffer = message.binary
          ? Buffer.from(message.content, 'base64')
          : Buffer.from(message.content, 'utf8');
        const newHash = md5(buffer);
        // 比べる相手は fileHashes ではなくディスクの実物。TP の Claude が書いた直後は
        // 監視がまだ気づいておらず、fileHashes が古いことがある
        const currentHash = getFileHash(filePath);
        if (currentHash === newHash) {
          noticeHash(message.path, newHash, ws);
          console.log(`[SKIP] ${message.path} (no change)`);
          // クライアントは file_saved で送信済みマークを外すため、スキップ時も返す
          ws.send(JSON.stringify({ type: 'file_saved', path: message.path, hash: newHash, timestamp: Date.now() }));
          return;
        }
        // knownHashes = 端末がもとにした版。いまの版がそこに無ければ、端末の知らない変更が
        // 入っている → 上書きせず、いまの版を返して端末側で両方残してもらう。
        // （v1.3.1 以前の端末は knownHashes を送らないので従来どおり上書き。
        //   サーバーで消えたファイルへの編集は、編集を優先して書き戻す）
        if (Array.isArray(message.knownHashes) && currentHash !== null && !message.knownHashes.includes(currentHash)) {
          console.log(`[CONFLICT] ${message.path}`);
          ws.send(JSON.stringify({ type: 'save_conflict', path: message.path, sentHash: newHash, ...readForSend(filePath), timestamp: Date.now() }));
          return;
        }
        // 書き込みが失敗した場合にハッシュだけ残らないよう、書き込み成功後に登録する
        fs.writeFileSync(filePath, buffer);
        setHash(message.path, newHash);
        console.log(`[SAVED] ${message.path}`);
        ws.send(JSON.stringify({ type: 'file_saved', path: message.path, hash: newHash, timestamp: Date.now() }));
        broadcast({ type: 'file_changed', path: message.path, hash: newHash, timestamp: Date.now() }, ws);
      }

      if (message.type === 'delete_file') {
        const filePath = resolveVaultPath(message.path);
        if (!filePath) { console.log(`[BLOCKED] delete_file ${message.path}`); return; }
        const currentHash = getFileHash(filePath);
        // 端末が知らない版になっている＝消したあとに他で編集された → 編集を優先して消さない
        const refused = currentHash !== null && Array.isArray(message.knownHashes) && !message.knownHashes.includes(currentHash);
        if (currentHash !== null && !refused) {
          fs.unlinkSync(filePath);
          fileHashes.delete(message.path);
          console.log(`[DELETED] ${message.path}`);
          broadcast({ type: 'file_deleted', path: message.path, timestamp: Date.now() }, ws);
        }
        ws.send(JSON.stringify({ type: 'delete_done', path: message.path, timestamp: Date.now() }));
        if (refused) {
          console.log(`[DELETE-REFUSED] ${message.path}`);
          noticeHash(message.path, currentHash, ws);
          ws.send(JSON.stringify({ type: 'file_changed', path: message.path, hash: currentHash, timestamp: Date.now() }));
        }
      }

      if (message.type === 'delete_folder') {
        const dirPath = resolveVaultPath(message.path);
        if (!dirPath) { console.log(`[BLOCKED] delete_folder ${message.path}`); return; }
        // v1.4.0 以降の端末は中のファイルを1つずつ delete_file で送ってから ifEmpty を付けてくる。
        // 端末の知らないファイルが残っていれば、フォルダごとは消さない
        if (message.ifEmpty && fs.existsSync(dirPath) && !hasNoFiles(dirPath)) {
          console.log(`[KEEP-DIR] ${message.path}`);
          return;
        }
        if (fs.existsSync(dirPath)) {
          fs.rmSync(dirPath, { recursive: true, force: true });
          const prefix = message.path + '/';
          for (const key of fileHashes.keys()) {
            if (key.startsWith(prefix)) fileHashes.delete(key);
          }
          console.log(`[DELETED-DIR] ${message.path}`);
          broadcast({ type: 'folder_deleted', path: message.path, timestamp: Date.now() }, ws);
        }
      }

      if (message.type === 'rename_file') {
        const oldFilePath = resolveVaultPath(message.oldPath);
        const newFilePath = resolveVaultPath(message.newPath);
        if (!oldFilePath || !newFilePath) { console.log(`[BLOCKED] rename_file ${message.oldPath} -> ${message.newPath}`); return; }
        // 移動元がない、または移動先に別のファイルがある（そのまま改名すると移動先が消える）
        if (!fs.existsSync(oldFilePath) || (fs.existsSync(newFilePath) && fs.statSync(oldFilePath).isFile())) {
          console.log(`[RENAME-REJECTED] ${message.oldPath} -> ${message.newPath}`);
          ws.send(JSON.stringify({ type: 'rename_rejected', oldPath: message.oldPath, newPath: message.newPath, timestamp: Date.now() }));
          return;
        }
        // 旧バージョンのプラグインはフォルダの改名も rename_file で送ってくる
        if (fs.statSync(oldFilePath).isDirectory()) {
          renameFolder(message.oldPath, message.newPath, ws);
          return;
        }
        const dir = path.dirname(newFilePath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.renameSync(oldFilePath, newFilePath);
        const hash = getFileHash(newFilePath);
        const knownHash = fileHashes.get(message.oldPath);
        moveHash(message.oldPath, message.newPath, knownHash || hash);
        console.log(`[RENAMED] ${message.oldPath} -> ${message.newPath}`);
        broadcast({ type: 'file_renamed', oldPath: message.oldPath, newPath: message.newPath, timestamp: Date.now() }, ws);
        noticeHash(message.newPath, hash, ws);
        ws.send(JSON.stringify({ type: 'rename_done', oldPath: message.oldPath, newPath: message.newPath, hash, timestamp: Date.now() }));
      }

      if (message.type === 'rename_folder') {
        renameFolder(message.oldPath, message.newPath, ws);
      }

    } catch (err) {
      console.error('[ERROR]', message?.type, message?.path || message?.oldPath, err.message);
      // 応答がないと端末はそのファイルを「送信中」のまま待ち続けるので、失敗も知らせる
      if (message?.type && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'request_failed', request: message.type, path: message.path, oldPath: message.oldPath, newPath: message.newPath, timestamp: Date.now() }));
      }
    }
  });

  ws.on('close', () => {
    console.log(`[DISCONNECT] ${req.socket.remoteAddress}`);
    clients.delete(ws);
    pendingSyncClients.delete(ws);
  });
});

console.log(`PoetSync Server listening on ws://0.0.0.0:${CONFIG.port}`);
