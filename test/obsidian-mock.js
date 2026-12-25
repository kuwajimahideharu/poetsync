// 同期の試験に必要な分だけの Obsidian のまね
class TAbstractFile { constructor(p) { this.path = p; } }
class TFile extends TAbstractFile {
  constructor(p) { super(p); this.stat = { mtime: 0, size: 0 }; }
  get extension() { const b = this.path.split('/').pop(); return b.includes('.') ? b.split('.').pop() : ''; }
}
class TFolder extends TAbstractFile {}
class Notice { constructor(m) { Notice.all.push(m); } }
Notice.all = [];
class Plugin {
  constructor(app, store) { this.app = app; this.store = store; }
  addSettingTab() {} addRibbonIcon() {} registerEvent() {}
  async loadData() { return this.store.data ? JSON.parse(this.store.data) : null; }
  async saveData(d) { if (!this.dead) this.store.data = JSON.stringify(d); }
}
class PluginSettingTab {} class Setting {}
module.exports = { TAbstractFile, TFile, TFolder, Notice, Plugin, PluginSettingTab, Setting };
