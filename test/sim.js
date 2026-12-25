// PoetSync の再現テスト。サーバーを一時フォルダ＋別ポートで起動し、Obsidian のまねをした
// 端末を何台かつないで「書いたものが消えないか」を確かめる。本番の Vault には触れない。
//   npm test                 全部（並列・1分ほど）
//   node test/sim.js 名前     1つだけ
//   PLUGIN=旧main.js SERVER=旧server.js npm test   旧版で試す
const Module = require('module'), fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const orig = Module._resolveFilename;
Module._resolveFilename = function (q, ...a) { return q === 'obsidian' ? path.join(__dirname, 'obsidian-mock.js') : orig.call(this, q, ...a); };
globalThis.window = globalThis;
const O = require('./obsidian-mock.js');
const PLUGIN = path.resolve(process.env.PLUGIN || path.join(__dirname, '..', 'main.js'));
const SERVER = path.resolve(process.env.SERVER || path.join(__dirname, '..', 'server.js'));
const PluginClass = (m => m.default || m)(require(PLUGIN));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const say = console.log; console.log = () => {}; console.error = (...a) => errors.push(a.map(String).join(' '));
const errors = [];
let V, PORT;

class Vault {
  constructor() { this.nodes = new Map(); this.data = new Map(); this.h = {}; this.eventDelay = 1; }
  on(e, cb) { (this.h[e] ??= []).push(cb); }
  emit(e, ...a) { setTimeout(() => (this.h[e] || []).forEach(c => c(...a)), this.eventDelay); }
  getFiles() { return [...this.nodes.values()].filter(n => n instanceof O.TFile); }
  getAbstractFileByPath(p) { return this.nodes.get(p) || null; }
  async readBinary(f) { await sleep(1); const b = this.data.get(f.path); if (!b) throw Error('ENOENT ' + f.path); return new Uint8Array(b).buffer; }
  async read(f) { return Buffer.from(await this.readBinary(f)).toString('utf8'); }
  stamp(f, b) { f.stat = { mtime: Math.max(Date.now(), f.stat.mtime + 1), size: b.length }; }
  async create(p, s) {
    await sleep(1);
    if (this.nodes.has(p)) throw Error('File already exists.');
    const dir = p.split('/').slice(0, -1).join('/');
    if (dir && !this.nodes.has(dir)) throw Error('ENOENT no folder ' + dir);
    const f = new O.TFile(p), b = Buffer.from(s); this.stamp(f, b); this.nodes.set(p, f); this.data.set(p, b); this.emit('create', f); return f;
  }
  createBinary(p, b) { return this.create(p, Buffer.from(b)); }
  async modify(f, s) { await sleep(1); if (this.nodes.get(f.path) !== f) throw Error('gone'); const b = Buffer.from(s); this.stamp(f, b); this.data.set(f.path, b); this.emit('modify', f); }
  async process(f, fn) { await sleep(1); if (this.nodes.get(f.path) !== f) throw Error('gone'); const cur = this.data.get(f.path).toString('utf8'), next = fn(cur); if (next !== cur) { const b = Buffer.from(next); this.stamp(f, b); this.data.set(f.path, b); this.emit('modify', f); } return next; }
  modifyBinary(f, b) { return this.modify(f, Buffer.from(b)); }
  async createFolder(p) {
    await sleep(1); if (this.nodes.has(p)) throw Error('Folder already exists.');
    const parts = p.split('/'); for (let i = 1; i <= parts.length; i++) { const q = parts.slice(0, i).join('/'); if (!this.nodes.has(q)) this.nodes.set(q, new O.TFolder(q)); }
  }
  // 削除は呼んだ瞬間に起きたことにする。「確認→削除」の約1ミリ秒に編集が割り込む場合は
  // Obsidian の API では防げないため、でたらめ操作の対象から外している
  async delete(f) {
    for (const [p, n] of [...this.nodes]) if (p !== f.path && p.startsWith(f.path + '/')) { this.nodes.delete(p); this.data.delete(p); this.emit('delete', n); }
    this.nodes.delete(f.path); this.data.delete(f.path); this.emit('delete', f);
  }
  async rename(f, to) {
    await sleep(1); if (this.nodes.has(to)) throw Error('Destination file already exists!');
    const from = f.path, moved = [...this.nodes].filter(([p]) => p === from || p.startsWith(from + '/'));
    for (const [p, n] of moved) { const q = to + p.slice(from.length); this.nodes.delete(p); n.path = q; this.nodes.set(q, n); if (this.data.has(p)) { this.data.set(q, this.data.get(p)); this.data.delete(p); } this.emit('rename', n, p); }
  }
}

class Device {
  constructor(name, opt = {}) { this.name = name; this.vault = new Vault(); this.store = { data: JSON.stringify({ serverUrl: `ws://127.0.0.1:${PORT}`, ...opt }) }; }
  async start() {
    this.p = new PluginClass({ vault: this.vault, workspace: { onLayoutReady: f => setTimeout(f, 20) } }, this.store);
    await this.p.onload(); await sleep(700); return this;
  }
  // 圏外にする／戻す
  off() { const p = this.p; p.connect = () => {}; const ws = p.ws; if (ws) { ws.onclose = null; ws.close(); } p.ready = false; }
  async on() { delete this.p.connect; this.p.isConnecting = false; this.p.connect(); await sleep(1500); }
  // アプリが突然終了する（あとから記録を書き出せない）
  kill() { this.off(); this.p.dead = true; this.p.unloaded = true; this.vault.h = {}; }
  async write(p, s) { const f = this.vault.getAbstractFileByPath(p); if (f) return this.vault.modify(f, s); const d = p.split('/').slice(0, -1).join('/'); if (d && !this.vault.getAbstractFileByPath(d)) await this.vault.createFolder(d); return this.vault.create(p, s); }
  rm(p) { return this.vault.delete(this.vault.getAbstractFileByPath(p)); }
  mv(a, b) { return this.vault.rename(this.vault.getAbstractFileByPath(a), b); }
  all() { return Object.fromEntries([...this.vault.data].map(([p, b]) => [p, b.toString('utf8')]).sort()); }
}

const put = (p, s) => { fs.mkdirSync(path.dirname(path.join(V, p)), { recursive: true }); fs.writeFileSync(path.join(V, p), s); };
const disk = () => { const o = {}; const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, e.name); if (e.isDirectory()) walk(q); else o[path.relative(V, q)] = fs.readFileSync(q, 'utf8'); } }; walk(V); return Object.fromEntries(Object.entries(o).sort()); };
const POLL = 4300; // サーバーがディスクの変化に気づくまで（監視1秒＋落ち着き待ち2秒）

const fail = m => { throw Error(m); };
const same = (...devs) => { const s = JSON.stringify(disk()); for (const d of devs) if (JSON.stringify(d.all()) !== s) fail(`${d.name} とサーバーが不一致\n  サーバー ${s}\n  ${d.name} ${JSON.stringify(d.all())}`); };
const has = (...texts) => { const v = Object.values(disk()); for (const t of texts) if (!v.includes(t)) fail(`「${t}」が消えた: ${JSON.stringify(disk())}`); };
const files = (...names) => { const k = Object.keys(disk()); if (k.join() !== [...names].sort().join()) fail(`ファイル一覧が違う: ${k.join(', ')}（期待 ${names.join(', ')}）`); };
const conflicts = n => { const c = Object.keys(disk()).filter(f => f.includes('競合')).length; if (c !== n) fail(`競合コピーが${c}件（期待${n}件）: ${Object.keys(disk()).join(', ')}`); };
const device = (n = 'iPhone', o) => new Device(n, o).start();

const T = {
  // ---- 圏外 ----
  async '圏外で編集・サーバー側も編集→両方残る'() { put('a.md', '元'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); d.off(); await d.write('a.md', 'iPhoneの加筆'); put('a.md', 'サーバーの加筆'); await sleep(POLL); await d.on(); await sleep(500); has('iPhoneの加筆', 'サーバーの加筆'); conflicts(1); same(d, e); },
  async '圏外で編集・サーバーは変化なし→競合を作らず届く'() { put('a.md', '元'); await sleep(POLL); const d = await device(); await sleep(5200); d.off(); await d.write('a.md', '加筆'); await d.on(); has('加筆'); files('a.md'); same(d); },
  async '圏外で改名して加筆→改名も加筆も残る'() { put('old.md', '元'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); d.off(); await d.mv('old.md', 'new.md'); await d.write('new.md', '加筆'); await sleep(50); await d.on(); files('new.md'); has('加筆'); same(d, e); },
  async '圏外で改名・その間に他で編集→両方残る'() { put('old.md', '元'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); d.off(); await d.mv('old.md', 'new.md'); await d.write('new.md', 'iPhoneの加筆'); await e.write('old.md', 'x1の加筆'); await sleep(300); await d.on(); has('iPhoneの加筆', 'x1の加筆'); same(d, e); },
  async '圏外で削除→全端末から消える'() { put('x.md', '元'); put('y.md', '残す'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); d.off(); await d.rm('x.md'); await sleep(50); await d.on(); files('y.md'); same(d, e); },
  async '圏外で削除・その間に他で編集→編集が残る'() { put('x.md', '元'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); d.off(); await d.rm('x.md'); await e.write('x.md', 'x1の加筆'); await sleep(300); await d.on(); has('x1の加筆'); same(d, e); },
  async '圏外で編集・その間に他で削除→編集が残る'() { put('x.md', '元'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); d.off(); await d.write('x.md', 'iPhoneの加筆'); await e.rm('x.md'); await sleep(300); await d.on(); has('iPhoneの加筆'); same(d, e); },
  async '圏外でフォルダを改名して中を加筆'() { put('旧/a.md', 'A'); put('旧/子/b.md', 'B'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); d.off(); await d.mv('旧', '新'); await d.write('新/a.md', 'A加筆'); await sleep(50); await d.on(); files('新/a.md', '新/子/b.md'); has('A加筆', 'B'); same(d, e); },
  async '圏外でフォルダを削除・他が中に新規作成→新規は残る'() { put('f/a.md', 'A'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); d.off(); await d.rm('f'); await e.write('f/new.md', 'x1の新規'); await sleep(300); await d.on(); files('f/new.md'); same(d, e); },
  async '圏外で書いて直後にアプリ終了→次の起動で届く'() { put('q.md', '元'); await sleep(POLL); const d = await device(); await sleep(5200); d.off(); await d.write('q.md', '書いてすぐ終了'); await sleep(200); d.kill(); await d.start(); await sleep(800); has('書いてすぐ終了'); files('q.md'); same(d); },
  async '圏外で削除して直後にアプリ終了→次の起動で消える'() { put('q.md', '元'); put('r.md', '残す'); await sleep(POLL); const d = await device(); await sleep(5200); d.off(); await d.rm('q.md'); await sleep(200); d.kill(); await d.start(); await sleep(800); files('r.md'); same(d); },
  async '圏外で両方が同名の新規作成→両方残る'() { const d = await device(), e = await device('x1'); d.off(); await d.write('メモ.md', 'iPhoneのメモ'); await e.write('メモ.md', 'x1のメモ'); await sleep(300); await d.on(); has('iPhoneのメモ', 'x1のメモ'); conflicts(1); same(d, e); },

  // ---- 同時編集 ----
  async 'Claudeの保存直後に端末が保存→両方残る'() { put('o.md', '元'); await sleep(POLL); const d = await device(); await sleep(5200); put('o.md', 'Claudeの版'); await sleep(300); await d.write('o.md', 'iPhoneの版'); await sleep(POLL); has('Claudeの版', 'iPhoneの版'); conflicts(1); same(d); },
  async '2台が同時に保存→両方残る'() { put('o.md', '元'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); await Promise.all([d.write('o.md', 'iPhoneの版'), e.write('o.md', 'x1の版')]); await sleep(1500); has('iPhoneの版', 'x1の版'); conflicts(1); same(d, e); },
  async '続けて何度も書く→競合を作らず最後の版が残る'() { put('t.md', '元'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); for (let i = 1; i <= 40; i++) { await d.write('t.md', '版' + i); if (i % 5 === 0) await sleep(30); } await sleep(800); has('版40'); files('t.md'); same(d, e); },
  async '2台が交互に書く→競合を作らない'() { put('t.md', '元'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); for (let i = 1; i <= 6; i++) { await (i % 2 ? d : e).write('t.md', '版' + i); await sleep(400); } has('版6'); files('t.md'); same(d, e); },

  // ---- 受信直後 ----
  async '受信2秒後の編集→届く'() { put('w.md', '元'); await sleep(POLL); const d = await device(); await sleep(1300); await d.write('w.md', '受信直後の編集'); await sleep(1000); has('受信直後の編集'); files('w.md'); same(d); },
  async '受信した直後のイベントの遅れ（iOS）→競合を作らない'() { put('w.md', '元'); await sleep(POLL); const d = await device(), e = await device('x1'); d.vault.eventDelay = 6000; await e.write('w.md', '版1'); await sleep(800); d.off(); await e.write('w.md', '版2'); await sleep(6500); d.vault.eventDelay = 1; await d.on(); has('版2'); files('w.md'); same(d, e); },

  // ---- 途中で切れる ----
  async '送信の応答だけ失われた・その後他で編集→競合を作らない'() { put('l.md', '元'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); const ws = d.p.ws, on = ws.onmessage; ws.onmessage = () => {}; await d.write('l.md', 'iPhoneの版'); await sleep(400); d.off(); await e.write('l.md', 'iPhoneの版＋x1の加筆'); await sleep(300); await d.on(); has('iPhoneの版＋x1の加筆'); files('l.md'); same(d, e); },
  async '送信の応答だけ失われた・続きを圏外で書いた→競合を作らない'() { put('l.md', '元'); await sleep(POLL); const d = await device(); await sleep(5200); d.p.ws.onmessage = () => {}; await d.write('l.md', '版1'); await sleep(400); d.off(); await d.write('l.md', '版2'); await sleep(100); await d.on(); has('版2'); files('l.md'); same(d); },
  async '断られた送信の応答が失われ、その後サーバーで改名→消えない'() { put('l.md', '元'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); put('l.md', 'Claudeの版'); d.p.ws.onmessage = () => {}; await d.write('l.md', 'iPhoneの版'); await sleep(300); d.off(); await sleep(POLL); await e.mv('l.md', 'm.md'); await sleep(300); await d.on(); has('Claudeの版', 'iPhoneの版'); same(d, e); },
  async '改名の応答が失われた→改名も中身も残る'() { put('a.md', '元'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); d.p.ws.onmessage = () => {}; await d.mv('a.md', 'b.md'); await sleep(300); d.off(); await d.write('b.md', '加筆'); await sleep(50); await d.on(); files('b.md'); has('加筆'); same(d, e); },

  // ---- ふつうの操作（壊していないか） ----
  async '作成・編集・改名・移動・削除が全端末に届く'() { const d = await device(), e = await device('x1'); await d.write('a.md', 'A'); await d.write('f/b.md', 'B'); await d.write('c.md', 'C'); await sleep(500); await d.mv('a.md', 'a2.md'); await d.mv('f', 'g'); await d.rm('c.md'); await sleep(600); await d.write('g/b.md', 'B2'); await sleep(600); files('a2.md', 'g/b.md'); has('A', 'B2'); await sleep(POLL); files('a2.md', 'g/b.md'); same(d, e); },
  async '改名してすぐ元に戻す→消えない'() { put('a.md', 'A'); put('f/b.md', 'B'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); await d.mv('a.md', 'b.md'); await d.mv('b.md', 'a.md'); await d.mv('f', 'g'); await sleep(200); await d.mv('g', 'f'); await sleep(POLL); files('a.md', 'f/b.md'); same(d, e); d.off(); await d.on(); files('a.md', 'f/b.md'); same(d, e); },
  async '続けて改名（A→B→C）と改名直後の加筆'() { put('a.md', 'A'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); await d.mv('a.md', 'b.md'); await d.mv('b.md', 'c.md'); await d.write('c.md', 'A加筆'); await sleep(1500); files('c.md'); has('A加筆'); same(d, e); },
  async '消してすぐ同じ内容で作り直す→消えない'() { put('a.md', 'A'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); await d.rm('a.md'); await d.write('a.md', 'A'); await sleep(1000); files('a.md'); same(d, e); d.off(); await d.on(); files('a.md'); same(d, e); },
  async 'フォルダごと削除→全端末から消える'() { put('f/a.md', 'A'); put('f/g/b.md', 'B'); put('z.md', 'Z'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); await d.rm('f'); await sleep(1000); files('z.md'); if (fs.existsSync(path.join(V, 'f'))) fail('空フォルダが残った'); same(d, e); },
  async 'TP側で移動・削除・編集→全端末に届く'() { put('a.md', 'A'); put('f/b.md', 'B'); put('c.md', 'C'); await sleep(POLL); const d = await device(), e = await device('x1'); fs.renameSync(path.join(V, 'f'), path.join(V, 'g')); fs.unlinkSync(path.join(V, 'c.md')); put('a.md', 'A2'); await sleep(POLL + 700); files('a.md', 'g/b.md'); same(d, e); },
  async '改名先に別のノートがある→どちらも消えない'() { put('a.md', 'A'); await sleep(POLL); const d = await device(), e = await device('x1'); await sleep(5200); d.off(); await d.mv('a.md', 'b.md'); await sleep(50); await e.write('b.md', 'x1のB'); await sleep(300); await d.on(); has('A', 'x1のB'); same(d, e); },
  async '新しいフォルダに8件まとめて→全部届く'() { const d = await device(); for (let i = 0; i < 8; i++) put(`新/f${i}.md`, '内容' + i); await sleep(POLL + 500); files(...[...Array(8)].map((_, i) => `新/f${i}.md`)); same(d); },
  async '画像と文字でないファイル→壊れない'() { const raw = Buffer.from([0, 0xff, 0xd8, 0x80, 0x81, 0xfe, 1, 2]); const d = await device(), e = await device('x1'); for (const x of ['jpg', 'heic', 'm4a', 'docx']) await d.write('b.' + x, raw); await d.write('bom.md', '\ufeffBOMつき\r\n'); await sleep(1200); for (const x of ['jpg', 'heic', 'm4a', 'docx']) for (const b of [fs.readFileSync(path.join(V, 'b.' + x)), e.vault.data.get('b.' + x)]) if (!b || !b.equals(raw)) fail(x + ' が壊れた'); same(d, e); },
  async 'プラグインを止めたあとつながり直さない'() { const d = await device(); d.p.onunload(); await sleep(5600); if (d.p.ws && d.p.ws.readyState === 1) fail('つながっている'); },
  async '起動し直しても余計な送信・競合がない'() { for (let i = 0; i < 30; i++) put(`n${i}.md`, '内容' + i); await sleep(POLL); const d = await device(); await sleep(3500); d.kill(); await d.start(); await sleep(500); conflicts(0); same(d); if (/SAVED|CONFLICT/.test(serverLog)) fail('余計な送信\n' + serverLog); },

  // ---- 旧版からの引き継ぎ・混在 ----
  async '旧版の記録を引き継ぐ：ずれは両方残し、未送信は送る'() {
    const h = s => require('crypto').createHash('md5').update(s).digest('hex');
    put('同じ.md', 'S'); put('ずれ.md', 'サーバー版'); put('未送信.md', '元'); await sleep(POLL);
    const d = new Device('iPhone', { serverFileHashes: { '同じ.md': h('S'), 'ずれ.md': h('サーバー版'), '未送信.md': h('元') }, pendingPaths: ['未送信.md'], lastSentHashes: {} });
    await d.write('同じ.md', 'S'); await d.write('ずれ.md', '手元だけの版'); await d.write('未送信.md', '圏外の加筆'); await sleep(20);
    await d.start(); await sleep(800); has('S', 'サーバー版', '手元だけの版', '圏外の加筆'); conflicts(1); same(d);
  },
};

// でたらめな操作：3台＋TP側が編集・改名・移動・削除・圏外・再起動をくり返す。
// 書いた内容は1つずつ違うので、「それを見たうえで書き換えた・消した」もの以外が
// 最後にどこにも無ければ、消えたとわかる。最後は全端末がサーバーと一致すること
async function fuzz(seed) {
  let x = seed * 7919 + 1; const rnd = n => (x = (x * 48271) % 2147483647) % n;
  const devs = [await device('A'), await device('B'), await device('C')], trace = [];
  const alive = new Set(), seen = c => { if (c !== undefined) alive.delete(c.toString()); };
  const names = ['a.md', 'b.md', 'f/a.md', 'f/b.md', 'g/c.md']; let n = 0; const down = new Set();
  const mkdirs = (v, p) => { const parts = p.split('/').slice(0, -1); for (let i = 1; i <= parts.length; i++) { const q = parts.slice(0, i).join('/'); if (!v.nodes.has(q)) v.nodes.set(q, new O.TFolder(q)); } };
  for (let i = 0; i < 70; i++) {
    const d = devs[rnd(3)], v = d.vault, p = names[rnd(names.length)], k = rnd(20), c = `内容${++n}`;
    if (k < 9) { // 書く（人の操作は一瞬で起きたことにする）
      trace.push(`${d.name} 書く ${p} ${c}`); const f = v.nodes.get(p), b = Buffer.from(c);
      if (f) { seen(v.data.get(p)); v.stamp(f, b); v.data.set(p, b); v.emit('modify', f); }
      else { mkdirs(v, p); const g = new O.TFile(p); v.stamp(g, b); v.nodes.set(p, g); v.data.set(p, b); v.emit('create', g); }
      alive.add(c);
    } else if (k < 11) { const f = v.nodes.get(p); if (f) { trace.push(`${d.name} 消す ${p}`); seen(v.data.get(p)); v.nodes.delete(p); v.data.delete(p); v.emit('delete', f); }
    } else if (k < 14) { const f = v.nodes.get(p), q = names[rnd(names.length)]; if (f && !v.nodes.has(q)) { trace.push(`${d.name} 改名 ${p}→${q}`); mkdirs(v, q); v.nodes.delete(p); f.path = q; v.nodes.set(q, f); v.data.set(q, v.data.get(p)); v.data.delete(p); v.emit('rename', f, p); }
    } else if (k < 15) { const a = rnd(2) ? 'f' : 'g', b = a + rnd(3), f = v.nodes.get(a); if (f && !v.nodes.has(b)) { trace.push(`${d.name} フォルダ改名 ${a}→${b}`); await v.rename(f, b); }
    } else if (k < 17) { if (down.has(d)) { trace.push(`${d.name} 圏内`); down.delete(d); d.on(); } else { trace.push(`${d.name} 圏外`); down.add(d); d.off(); }
    } else if (k < 18) { trace.push(`${d.name} 強制終了→起動`); d.kill(); down.delete(d); await d.start();
    } else { trace.push(`TP 書く ${p} ${c}`); let old; try { old = fs.readFileSync(path.join(V, p)); } catch {} seen(old); put(p, c); alive.add(c); }
    await sleep([5, 20, 60, 250][rnd(4)]);
  }
  for (const d of down) d.on();
  await sleep(POLL + 2500);
  const texts = new Set(Object.values(disk())), lost = [...alive].filter(c => !texts.has(c));
  if (lost.length) fail(`seed ${seed}: ${lost.join(', ')} が消えた\n${trace.join('\n')}\n${JSON.stringify(disk())}`);
  try { same(...devs); } catch (e) { fail(`seed ${seed}: ${e.message}\n${trace.join('\n')}`); }
}
const SEEDS = (process.env.SEEDS || '1-6').split('-').map(Number);
for (let i = SEEDS[0]; i <= (SEEDS[1] ?? SEEDS[0]); i++) T[`でたらめ操作 ${i}`] = () => fuzz(i);

let serverLog = '';
async function runOne(name) {
  V = fs.mkdtempSync(path.join(os.tmpdir(), 'poetsync-test-'));
  PORT = await new Promise(r => { const s = require('net').createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  const env = { ...process.env, POETSYNC_PORT: PORT, POETSYNC_HOST: '127.0.0.1', POETSYNC_VAULT: V };
  const srv = spawn('node', [SERVER], { env });
  srv.stdout.on('data', x => serverLog += x); srv.stderr.on('data', x => serverLog += x);
  let ok = true;
  try {
    for (let i = 0; i < 50 && !serverLog.includes('[READY]'); i++) await sleep(100);
    if (!serverLog.includes(V)) fail('試験用フォルダで起動していない');
    await T[name]();
  } catch (e) { ok = false; say(`❌ ${name}\n   ${e.message}`); if (process.env.VERBOSE) say(serverLog, errors.join('\n')); }
  srv.kill(); fs.rmSync(V, { recursive: true, force: true });
  if (ok) say(`✅ ${name}`);
  process.exit(ok ? 0 : 1);
}

(async () => {
  if (process.argv[2]) return runOne(process.argv[2]);
  const ALL = Object.keys(T).filter(n => !process.env.ONLY || n.includes(process.env.ONLY)), names = [...ALL], LIMIT = Number(process.env.JOBS) || 6; let bad = 0;
  await Promise.all([...Array(LIMIT)].map(async () => {
    for (let n; (n = names.shift());) await new Promise(r => { const c = spawn('node', [__filename, n], { stdio: 'inherit' }); c.on('exit', x => { if (x) bad++; r(); }); });
  }));
  say(`\n${ALL.length - bad} / ${ALL.length} 件 合格`);
  process.exit(bad ? 1 : 0);
})();
