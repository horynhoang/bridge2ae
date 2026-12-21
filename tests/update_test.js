'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const M = require('./mock_ae.js');
const dir = '/tmp/wsupd'; fs.rmSync(dir, {recursive: true, force: true}); fs.mkdirSync(dir);
const panelPath = dir + '/WaterSort_Panel.jsx';
const cur = fs.readFileSync('/home/claude/WaterSort_Panel.jsx', 'utf8');
fs.writeFileSync(panelPath, cur);
const newer = cur.replace(/WS_VERSION = "([0-9.]+)"/, 'WS_VERSION = "2099.1.1.1"');
fs.writeFileSync(dir + '/source.jsx', newer);
const alerts = [];
function MFile(p) { this.fsName = p; this.encoding = ''; this._mode = null; }
Object.defineProperty(MFile.prototype, 'exists', {get() { return fs.existsSync(this.fsName); }});
MFile.prototype.open = function (m) { this._mode = m; if (m === 'w') this._buf = ''; return m === 'w' || fs.existsSync(this.fsName); };
MFile.prototype.read = function () { return fs.readFileSync(this.fsName, 'utf8'); };
MFile.prototype.write = function (t) { this._buf += t; };
MFile.prototype.close = function () { if (this._mode === 'w') fs.writeFileSync(this.fsName, this._buf); };
MFile.prototype.copy = function (to) { fs.copyFileSync(this.fsName, to); return true; };
MFile.prototype.remove = function () { fs.unlinkSync(this.fsName); return true; };
MFile.openDialog = () => null;
let scheduled = [];
const ctx = {
  app: Object.assign({}, M.app, { scheduleTask: (code) => { scheduled.push(code); return 9; }, cancelTask() {} }),
  alert: (m) => alerts.push(String(m)), confirm: () => true, Panel: M.Panel, Window: M.Window, ScriptUI: M.ScriptUI,
  CompItem: M.CompItem, TrackMatteType: M.TrackMatteType, KeyframeInterpolationType: {}, PropertyType: {PROPERTY: 'PROPERTY'},
  File: MFile, Folder: {temp: {fsName: dir}}, system: {callSystem: () => ''}, console,
};
ctx.$ = {fileName: panelPath, os: 'Windows', evalFile(f) { const src = fs.readFileSync(f.fsName || f, 'utf8').replace(/\}\)\(\$\.global\.__wsReloadHost \|\| this\);\s*$/, '})($.global.__wsReloadHost || this);'); vm.runInContext(src, ctx); }};
ctx.$.global = ctx;
vm.createContext(ctx);
M.app.settings.saveSetting('WaterSortPanel', 'updateSource', dir + '/source.jsx');
M.app.settings.saveSetting('WaterSortPanel', 'autoCheck', '0');
const host = new M.Panel(); ctx.__wsReloadHost = host;
vm.runInContext(cur.replace(/\}\)\(\$\.global\.__wsReloadHost \|\| this\);\s*$/, '})($.global.__wsReloadHost || this);'), ctx);
ctx.__wsReloadHost = null;
const verLabel = () => M.findUI(host, (e) => e.type === 'statictext' && /^Cập nhật/.test(e.text))[0].text;
console.log('before:', verLabel());
const b = M.findUI(host, (e) => e.type === 'button' && e.text === 'Kiểm tra cập nhật')[0];
b.onClick();
console.log('alerts:', alerts);
console.log('file now version:', /WS_VERSION = "([0-9.]+)"/.exec(fs.readFileSync(panelPath, 'utf8'))[1], 'bak exists:', fs.readdirSync(dir).filter((f) => f.endsWith('.bak')));
console.log('scheduled:', scheduled);
ctx.__wsDoReload();
console.log('after reload:', verLabel(), ' children:', host.children.length);
// second check: already latest
alerts.length = 0; M.findUI(host, (e) => e.type === 'button' && e.text === 'Kiểm tra cập nhật')[0].onClick(); console.log('2nd check:', alerts);
