// Runs WaterSort_Panel.jsx inside the mock and exercises the main flows.
'use strict';
const fs = require('fs'), vm = require('vm');
const M = require('./mock_ae.js');
const file = process.argv[2] || '/home/claude/WaterSort_Panel.jsx';
let src = fs.readFileSync(file, 'utf8');

const alerts = [];
const ctx = {
  app: M.app, alert: (m) => alerts.push(String(m)), confirm: () => false, prompt: () => '',
  Panel: M.Panel, Window: M.Window, ScriptUI: M.ScriptUI, CompItem: M.CompItem, FolderItem: M.FolderItem,
  TrackMatteType: M.TrackMatteType, BlendingMode: {SOFT_LIGHT: 1},
  KeyframeInterpolationType: {LINEAR: 'LINEAR', BEZIER: 'BEZIER', HOLD: 'HOLD'},
  KeyframeEase: function (s, i) { this.speed = s; this.influence = i; },
  PropertyType: {PROPERTY: 'PROPERTY', INDEXED_GROUP: 'INDEXED_GROUP', NAMED_GROUP: 'NAMED_GROUP'},
  ImportOptions: function () {}, ImportAsType: {COMP: 1, COMP_CROPPED_LAYERS: 2},
  File: function (p) { this.fsName = p; this.exists = false; }, Folder: {temp: {fsName: '/tmp'}},
  system: {callSystem: () => ''}, timeToCurrentFormat: (t) => String(t),
  console,
};

ctx.File.openDialog = () => null;
ctx.$ = {global: {}, fileName: file, os: 'Windows', evalFile() {}};
ctx.$.global = ctx;   // $.global.* visible as globals
vm.createContext(ctx);
vm.runInContext("Object.prototype.toSource = function () { return '(' + JSON.stringify(this) + ')'; };", ctx);

// ------------- fake PSD comp (structure of bootle_1.psb) -------------
const proj = M.project;
const DOC = [264, 711];
function precomp(name, w = DOC[0], h = DOC[1]) { return proj.items.addComp(name, w, h, 1, 10, 60); }
function footage(comp, name, center, size, overlay) {
  const l = comp.layers.add({name, width: size[0], height: size[1]});
  l.name = name; l.transform.position._v = center.slice(); l.transform.anchorPoint._v = [size[0] / 2, size[1] / 2];
  if (overlay) { const ls = M.G(l.root, 'Layer Styles', 'ADBE Layer Styles'); const so = M.G(ls, 'Color Overlay', 'solidFill/enabled'); M.P(so, 'Color', 'solidFill/color', overlay); }
  return l;
}
const root = precomp('bootle_1');
const names = ['red', 'blue', 'green', 'yellow', 'cyan', 'purple', 'pink', 'orange', 'dark-green', 'magenta', 'brown', 'beige', 'turquoise', 'indigo', 'blue-gray', 'neon green', 'hidden'];
const fill = precomp('liquid_solid-fill');
for (let s = 1; s <= 4; s++) {
  const st = precomp('stack_' + s);
  names.forEach((n, ni) => {
    const cg = precomp(s === 4 ? n + '_solid' : n);
    const oc = [(ni + 1) / 20, 0.5, 0.5, 1];
    const dy = (s - 1) * -110;
    footage(cg, 'liquid_bottom', [132.5, 647 + dy], [239, 90], oc);
    footage(cg, 'liquid_height', [132.5, 592 + dy], [239, 112], oc);
    footage(cg, 'liquid_surface', [132.5, 536 + dy], [239, 90], [0.9, 0.4, 0.4, 1]);
    if (n === 'yellow') footage(cg, 'liquid_surface_yellow', [132, 355.5], DOC, null);   // doc-size layer (anchor bug case)
    if (n === 'beige') footage(cg, 'liquid_surface_milk', [132, 355.5], DOC, null);
    if (n === 'hidden') footage(cg, 'icn_bottle_question', [130, 633 + dy], [34, 54], null);
    const L = st.layers.add(cg); L.name = cg.name; L.transform.position._v = [DOC[0] / 2, DOC[1] / 2]; L.transform.anchorPoint._v = [DOC[0] / 2, DOC[1] / 2];
  });
  const L = fill.layers.add(st); L.name = 'stack_' + s; L.transform.position._v = [DOC[0] / 2, DOC[1] / 2]; L.transform.anchorPoint._v = [DOC[0] / 2, DOC[1] / 2];
}
footage(root, 'bottle_back', [130, 376], [261, 663]);
const lf = root.layers.add(fill); lf.name = 'liquid_solid-fill'; lf.transform.position._v = [DOC[0] / 2, DOC[1] / 2]; lf.transform.anchorPoint._v = [DOC[0] / 2, DOC[1] / 2];
footage(root, 'bottle_liquid-mask', [132, 370], [242, 648]);
footage(root, 'bottle_middle_2', [132, 90], [120, 40]);
footage(root, 'bottle_middle_1', [132, 80], [120, 40]);
footage(root, 'bottle_cap', [132, 40], [90, 80]);
footage(root, 'bottle_front', [130, 381], [261, 654]);

// main comp with template layer
const main = proj.items.addComp('FB_WaterShop', 1080, 1920, 1, 30, 60);
const tpl = main.layers.add(root); tpl.name = 'bootle_1'; tpl.transform.position._v = [70, 120]; tpl.transform.scale._v = [30, 30]; tpl.transform.anchorPoint._v = [132, 355.5];
proj.activeItem = main;

// ------------- load the panel -------------
src = src.replace(/\}\)\(\$\.global\.__wsReloadHost \|\| this\);\s*$/, '})(__HOST__);');
ctx.__HOST__ = new M.Panel();
const t0 = Date.now();
try { vm.runInContext(src, ctx, {filename: 'WaterSort_Panel.jsx'}); }
catch (e) { console.log('LOAD ERROR', e.stack.split('\n').slice(0, 4).join('\n')); process.exit(1); }
const W = ctx.__HOST__;
const btn = (txt) => { const b = M.findUI(W, (e) => e.type === 'button' && e.text.indexOf(txt) === 0)[0]; if (!b) throw new Error('no button ' + txt); return b; };
const all = (type) => M.findUI(W, (e) => e.type === type);
const results = [];
function step(name, fn) {
  alerts.length = 0;
  try { fn(); results.push(['OK  ', name, alerts.slice()]); }
  catch (e) { results.push(['FAIL', name, [e.message, (e.stack || '').split('\n')[1]]]); }
}

// 1. build grid from main comp
step('Build grid 9x7', () => {
  const tf = M.findUI(W, (e) => e.type === 'edittext');
  btn('Build grid').onClick();
  const n = main.layersArr.filter((l) => l.source && l.source.name === 'BOTTLE_LITE').length;
  if (n !== 63) throw new Error('bottles = ' + n);
  if (tpl.enabled) throw new Error('template not hidden');
});
const lite = proj.items.find((i) => i.name === 'BOTTLE_LITE');
const bottles = main.layersArr.filter((l) => l.source && /BOTTLE_/.test(l.source.name));
step('Build makes only Lite rig + Lite bottles', () => {
  if (!lite) throw new Error('no BOTTLE_LITE');
  if (proj.items.find((i) => i.name === 'BOTTLE_RIG')) throw new Error('motion rig should be lazy');
  if (bottles.length !== 63 || bottles.some((b) => b.source !== lite)) throw new Error('bottles not lite');
  const need = ['CTRL', 'PALETTE', 'PIVOT', 'LIQUID', 'SURFACE', 'SURFACE_YELLOW', 'SURFACE_MILK', 'bottle_front', 'bottle_back', 'HIDDEN_ICON 1'];
  const miss = need.filter((n) => !lite.layer(n)); if (miss.length) throw new Error('missing ' + miss);
  if (lite.layer('bottle_cap') || lite.layer('WAVE (Turbulent Displace)')) throw new Error('lite has motion-only layers');
  ['LIQUID', 'SURFACE', 'SURFACE_YELLOW', 'SURFACE_MILK'].forEach((n) => { const L = lite.layer(n); if (L.trackMatteType !== 'alpha') throw new Error(n + ' no matte'); });
});
// select a bottle, turn Motion on
const B = bottles[5];
main.selectedLayersArr = [B];
let rig = null;
step('Motion on keeps colours + keys', () => {
  const ov = B.property('ADBE Layer Overrides');
  ov.property('Tier 1 (Bottom)')._v = 12; ov.property('Tier 2')._v = 7; ov.property('Tier 3')._v = 6; ov.property('Tier 4 (Top)')._v = 3;
  ['Tier 1 Fill %', 'Tier 2 Fill %', 'Tier 3 Fill %', 'Tier 4 Fill %'].forEach((n) => ov.property(n)._v = 100);
  ov.property('Tier 2 Fill %').setValueAtTime(1, 100); ov.property('Tier 2 Fill %').setValueAtTime(2, 0);
  const cb = all('checkbox').find((c) => c.text === 'Motion'); cb.value = true; cb.onClick();
  rig = proj.items.find((i) => i.name === 'BOTTLE_RIG');
  if (!rig || B.source !== rig) throw new Error('not switched');
  const o2 = B.property('ADBE Layer Overrides');
  if (o2.property('Tier 1 (Bottom)').value !== 12 || o2.property('Tier 4 (Top)').value !== 3) throw new Error('colours lost');
  if (o2.property('Tier 2 Fill %').numKeys !== 2) throw new Error('keys lost');
  o2.property('Tier 2 Fill %').keys = []; o2.property('Tier 2 Fill %')._v = 100;
});
step('Rig structure', () => {
  const need = ['CTRL', 'PALETTE', 'PIVOT', 'LIQUID', 'SURFACE', 'SURFACE_YELLOW', 'SURFACE_MILK', 'bottle_front', 'bottle_back', 'bottle_cap', 'WAVE (Turbulent Displace)'];
  const miss = need.filter((n) => !rig.layer(n)); if (miss.length) throw new Error('missing ' + miss);
  const egp = rig._egp.map((e) => e.name);
  ['Tier 1 (Bottom)', 'Tier 4 (Top)', 'Tier 1 Fill %', 'Tier 1 Hidden', 'Tier 4 Reveal %', 'Tilt', 'Cap %', 'Wave Amount'].forEach((n) => { if (egp.indexOf(n) < 0) throw new Error('EGP missing ' + n); });
  ['LIQUID', 'SURFACE', 'SURFACE_YELLOW', 'SURFACE_MILK'].forEach((n) => {
    const L = rig.layer(n); if (L.trackMatteType !== 'alpha') throw new Error(n + ' no matte');
  });
});
step('Read bottle (Đọc)', () => {
  const ov = B.property('ADBE Layer Overrides');
  ov.property('Tier 1 (Bottom)')._v = 12; ov.property('Tier 2')._v = 7; ov.property('Tier 3')._v = 6; ov.property('Tier 4 (Top)')._v = 3;
  ['Tier 1 Fill %', 'Tier 2 Fill %', 'Tier 3 Fill %', 'Tier 4 Fill %'].forEach((n) => ov.property(n)._v = 100);
  btn('Read').onClick();
  const dds = all('dropdownlist');
  const shown = dds.slice(0, 4).map((d) => d.selection && d.selection.text);
  if (shown.join() !== 'Blue,Cyan,Purple,Brown') throw new Error('panel shows ' + shown);
});
step('Read when activeItem is not the comp (poll)', () => {
  proj.activeItem = null;
  const ov = B.property('ADBE Layer Overrides'); ov.property('Tier 4 (Top)')._v = 2;
  ctx.__wsPoll();
  const d = all('dropdownlist')[0].selection;
  if (!d || d.text !== 'Red') throw new Error('poll did not update: ' + (d && d.text));
  proj.activeItem = main;
});
step('Weird values (NaN / bool) do not break read', () => {
  const ov = B.property('ADBE Layer Overrides'); ov.property('Tilt')._v = NaN; ov.property('Tier 1 Hidden')._v = true;
  btn('Read').onClick();
  if (alerts.length) throw new Error(alerts[0]);
  ov.property('Tilt')._v = 0; ov.property('Tier 1 Hidden')._v = 0;
});
step('Choose colour on empty tier -> fill 100', () => {
  const ov = B.property('ADBE Layer Overrides'); ov.property('Tier 3 Fill %')._v = 0;
  const dd = all('dropdownlist')[1]; dd.selection = 4; dd.onChange();
  if (ov.property('Tier 3').value !== 5 || ov.property('Tier 3 Fill %').value !== 100) throw new Error('tier3 ' + ov.property('Tier 3').value + ' fill ' + ov.property('Tier 3 Fill %').value);
});
step('Hidden tick + pour out reveals', () => {
  const ov = B.property('ADBE Layer Overrides');
  const cbs = all('checkbox').filter((c) => c.text === '' );
  cbs[1].value = true; cbs[1].onClick();       // T3 hidden
  if (ov.property('Tier 3 Hidden').value !== 1) throw new Error('hidden not set');
  main.time = 1;
  btn('▼ Out').onClick();
  const rv = ov.property('Tier 3 Reveal %');
  if (rv.numKeys < 2) throw new Error('no reveal keys (' + rv.numKeys + ')');
  if (ov.property('Tier 4 Fill %').valueAtTime(2) > 0.5) throw new Error('tier4 not poured out');
  main.time = 0;
});
step('Pour in', () => {
  const ov = B.property('ADBE Layer Overrides');
  main.time = 3; btn('▲ In').onClick(); main.time = 0;
});
step('Cap close (should skip, mixed colours)', () => { btn('Close cap').onClick(); });
step('Bake reveal button', () => { btn('Bake keys').onClick(); });
step('Cover % field', () => {
  const co = all('edittext').find((e) => e.max === 100 && e.parent.children.some((c) => c.type === 'dropdownlist' && c.items.length === 4 && c.items[0].text === 'T4'));
  if (!co) throw new Error('no cover field'); co.text = '40'; co.onChange();
  if (Math.round(B.property('ADBE Layer Overrides').property('Tier 4 Reveal %').value) !== 60) throw new Error('cover not applied');
});
step('Wave fields', () => { const e = all('edittext').find((x) => x.text === '25' && x.max === 500); e.text = '30'; e.onChange(); if (B.property('ADBE Layer Overrides').property('Wave Amount').value !== 30) throw new Error('wave not applied'); });
step('No sliders left in UI', () => { const n = all('slider').length; if (n) throw new Error(n + ' sliders'); });
step('Arrow keys step number fields', () => { const e = all('edittext').find((x) => x.max === 180); e.text = '10'; e.listeners.keydown({keyName: 'Up', shiftKey: true, preventDefault() {}}); if (e.text !== '20' || B.property('ADBE Layer Overrides').property('Tilt').value !== 20) throw new Error('arrow ' + e.text); e.text='0'; e.onChange(); });
step('Fix / upgrade rig', () => { btn('Fix / upgrade').onClick(); });
step('Diagnose', () => { btn('Check').onClick(); if (!alerts.length || alerts[0].indexOf('T4:') < 0) throw new Error('diag ' + alerts[0]); });
step('Relayout selected', () => { const e = M.findUI(W, (x) => x.type === 'edittext'); main.selectedLayersArr = bottles.slice(0, 5); e.forEach((x) => { if (x.text === '') x.text = '120'; }); btn('Re-layout').onClick(); main.selectedLayersArr = [B]; });
step('Key all', () => { btn('◆ Key all').onClick(); });
step('Old rig upgrade path (remove Hidden controls)', () => {
  // simulate an old rig: remove Hidden EGP + effect
  const ctl = rig.layer('CTRL'); const par = ctl.property('ADBE Effect Parade');
  par.children = par.children.filter((c) => c.name.indexOf('Hidden') < 0);
  rig._egp = rig._egp.filter((e) => e.name.indexOf('Hidden') < 0);
  B.root.property('ADBE Layer Overrides').children = B.root.property('ADBE Layer Overrides').children.filter((c) => c.name.indexOf('Hidden') < 0);
  const cbs = all('checkbox').filter((c) => c.text === '' ); cbs[0].value = true; cbs[0].onClick();
  if (!B.property('ADBE Layer Overrides').property('Tier 4 Hidden')) throw new Error('not upgraded');
});


// ------------- expression evaluator (runs rig expressions for one bottle instance) -------------
function evalRig(inst, time) {
  const rigC = inst.source, errs = [], out = {};
  const ovr = inst.property('ADBE Layer Overrides');
  function propVal(p, t) {
    const e = rigC._egp.find((x) => x.prop === p);
    if (e) { const o = ovr.property(e.name); return o.valueAtTime(t); }
    if (p.expression) return evalProp(p, t);
    return p.valueAtTime(t);
  }
  function layerObj(L) {
    return {
      name: L.name,
      effect(n) { const fx = L.property('ADBE Effect Parade').property(typeof n === 'number' ? n : n); if (!fx) throw new Error('effect not found: ' + n);
        return (i) => { const p = fx.property(i); if (!p) throw new Error('effect param ' + i);
          return { get value() { return propVal(p, time); }, valueAtTime: (t) => propVal(p, t) }; }; },
      toComp(pt) { const pos = L.transform.position.value; let rot = 0;
        if (L.name === 'PIVOT') rot = propVal(rigC.layer('CTRL').property('ADBE Effect Parade').property('Tilt').property(1), time) * Math.PI / 180;
        return [pos[0] + pt[0] * Math.cos(rot) - pt[1] * Math.sin(rot), pos[1] + pt[0] * Math.sin(rot) + pt[1] * Math.cos(rot)]; },
      text: L.property('ADBE Text Properties') ? { sourceText: { get value() { return evalProp(L.property('ADBE Text Properties').property(1), time); } } } : undefined,
    };
  }
  const cache = new Map();
  function evalProp(p, t) {
    const key = p; if (cache.has(key)) return cache.get(key);
    const thisComp = { layer: (n) => { const L = rigC.layer(n); if (!L) throw new Error('layer not found ' + n); return layerObj(L); }, frameDuration: rigC.frameDuration, width: rigC.width, height: rigC.height };
    const sb = { thisComp, value: p._v, time: t, Math, JSON, String, Number, isFinite, isNaN,
      clamp: (x, a, b) => Math.min(b, Math.max(a, x)), length: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
      add: (a, b) => a.map((v, i) => v + b[i]), createPath: (pts, it, ot, c) => ({pts, it, ot, c}),
      seedRandom() {}, random: (a, b) => (a + b) / 2, noise: () => 0 };
    let r;
    try { r = vm.runInNewContext(p.expression, sb, {timeout: 200}); }
    catch (e) { errs.push((p.parentProperty && p.parentProperty.name) + '/' + p.name + ': ' + e.message); r = p._v; }
    const bad = (v) => (typeof v === 'number' && !isFinite(v)) || (Array.isArray(v) && v.some((x) => typeof x === 'number' && !isFinite(x)));
    if (bad(r)) errs.push(p.name + ': NaN result ' + JSON.stringify(r));
    cache.set(key, r); return r;
  }
  rigC.layersArr.forEach((L) => {
    (function walk(g, path) { g.children.forEach((c) => { if (c instanceof M.Prop) { if (c.expression) { const v = evalProp(c, time); out[L.name + '>' + path + c.name] = v; } } else walk(c, path + c.name + '/'); }); })(L.root, '');
  });
  return {errs, out};
}
function runColors(out) { const r = []; for (let k = 1; k <= 4; k++) { const v = out['LIQUID>Contents/Run ' + k + '/Contents/Fill/Color']; r.push(v ? v.slice(0, 3).map((x) => Math.round(x * 255)).join(',') : '-'); } return r; }
step('Expressions: upright, 4 colours', () => {
  const ov = B.property('ADBE Layer Overrides');
  [12, 7, 6, 3].forEach((c, i) => { const p = ov.property(['Tier 1 (Bottom)', 'Tier 2', 'Tier 3', 'Tier 4 (Top)'][i]); p.keys = []; p._v = c; });
  for (let i = 1; i <= 4; i++) { const p = ov.property('Tier ' + i + ' Fill %'); p.keys = []; p._v = 100; const h = ov.property('Tier ' + i + ' Hidden'); h.keys = []; h._v = 0; const rv = ov.property('Tier ' + i + ' Reveal %'); rv.keys = []; rv._v = 0; }
  ov.property('Tilt')._v = 0; ov.property('Tilt').keys = [];
  const R = evalRig(B, 0); if (R.errs.length) throw new Error(R.errs.slice(0, 3).join(' | '));
  const cols = runColors(R.out);
  console.log('   run colours (bottom->top):', cols.join('  '));
  const exp = [11, 6, 5, 2].map((i) => Math.round(i / 20 * 255) + ',128,128');   // brown, cyan(6->idx5), purple, blue in PSD order
  if (cols.join() !== ['140,128,128', '77,128,128', '64,128,128', '26,128,128'].join()) throw new Error('colours ' + cols);
});
step('Expressions: tilt 35, merged + hidden', () => {
  const ov = B.property('ADBE Layer Overrides');
  [2, 2, 6, 6].forEach((c, i) => ov.property(['Tier 1 (Bottom)', 'Tier 2', 'Tier 3', 'Tier 4 (Top)'][i])._v = c);
  ov.property('Tier 3 Hidden')._v = 1; ov.property('Tilt')._v = 35;
  const R = evalRig(B, 0); if (R.errs.length) throw new Error(R.errs.slice(0, 3).join(' | '));
  const cols = runColors(R.out); console.log('   run colours:', cols.join('  '));
  const icons = Object.keys(R.out).filter((k) => k.indexOf('HIDDEN_ICON') === 0 && k.indexOf('Opacity') > 0).map((k) => Math.round(R.out[k]));
  console.log('   icon opacity:', icons.join(','), ' surface opac:', ['SURFACE', 'SURFACE_YELLOW', 'SURFACE_MILK'].map((n) => R.out[n + '>Transform/Opacity']).join(','));
  ov.property('Tier 3 Hidden')._v = 0; ov.property('Tilt')._v = 0;
});
step('Expressions: every bottle, random states', () => {
  let e = 0, first = '';
  bottles.forEach((b) => { const R = evalRig(b, 0.5); if (R.errs.length) { e++; if (!first) first = R.errs[0]; } });
  if (e) throw new Error(e + ' bottles with errors: ' + first);
});
step('Expressions: pour animation frames', () => {
  for (let t = 0; t <= 4; t += 0.25) { const R = evalRig(B, t); if (R.errs.length) throw new Error('t=' + t + ' ' + R.errs[0]); }
});

step('Expressions: stress (tilt -180..180, empty, partial, old Hidden=18)', () => {
  const ov = B.property('ADBE Layer Overrides'); const T = ['Tier 1 (Bottom)', 'Tier 2', 'Tier 3', 'Tier 4 (Top)'];
  const states = [[1, 1, 1, 1], [2, 1, 1, 1], [18, 18, 3, 1], [5, 5, 5, 5], [13, 2, 13, 13], [2, 3, 4, 5]];
  const fills = [[100, 100, 100, 100], [100, 0, 50, 100], [0, 0, 0, 0], [3, 100, 0.5, 99.9]];
  let n = 0;
  for (const st of states) for (const f of fills) for (let a = -180; a <= 180; a += 15) {
    st.forEach((c, i) => ov.property(T[i])._v = c); f.forEach((v, i) => ov.property('Tier ' + (i + 1) + ' Fill %')._v = v);
    ov.property('Tilt')._v = a;
    const R = evalRig(B, 0); n++;
    if (R.errs.length) throw new Error('state ' + st + ' fill ' + f + ' tilt ' + a + ': ' + R.errs[0]);
  }
  console.log('   ' + n + ' states evaluated, no errors / NaN');
  ov.property('Tilt')._v = 0;
});

step('Lite expressions: colours / slots / gravity', () => {
  const L2 = bottles[7]; const ov = L2.property('ADBE Layer Overrides');
  [12, 1, 6, 3].forEach((c, i) => { ov.property(['Tier 1 (Bottom)', 'Tier 2', 'Tier 3', 'Tier 4 (Top)'][i])._v = c; ov.property('Tier ' + (i + 1) + ' Fill %')._v = 100; });
  ov.property('Tier 3 Hidden')._v = 1;
  const R = evalRig(L2, 0); if (R.errs.length) throw new Error(R.errs[0]);
  const pos = [1, 2, 3, 4].map((k) => { const p = R.out['LIQUID>Contents/Tier ' + k + '/Transform/Position']; const o = R.out['LIQUID>Contents/Tier ' + k + '/Transform/Opacity']; return (o ? p[1] : 'x'); });
  const icon3 = R.out['HIDDEN_ICON 3>Transform/Opacity'];
  console.log('   lite tier y-offset (T1..T4, x=ẩn):', pos.join(','), ' icon T3:', icon3, ' surface y:', R.out['SURFACE>Transform/Position'][1]);
  if (pos.join() !== '0,x,-110,-220') throw new Error('slots ' + pos);
  if (icon3 !== 100) throw new Error('icon');
  let n = 0; for (const st of [[1,1,1,1],[2,2,2,2],[18,3,1,5],[13,13,5,1]]) for (const f of [[100,100,100,100],[0,100,0,100]]) { st.forEach((c,i)=>ov.property(['Tier 1 (Bottom)','Tier 2','Tier 3','Tier 4 (Top)'][i])._v=c); f.forEach((v,i)=>ov.property('Tier '+(i+1)+' Fill %')._v=v); const Rx = evalRig(L2,0); n++; if (Rx.errs.length) throw new Error(st+' '+f+': '+Rx.errs[0]); }
  console.log('   ' + n + ' lite states ok');
});
step('Lite expression count vs Motion', () => {
  const cnt = (c) => { let n = 0; c.layersArr.forEach((L) => (function w(g) { g.children.forEach((x) => x instanceof M.Prop ? (x.expression && n++) : w(x)); })(L.root)); return n; };
  const tm = (inst) => { const t = Date.now(); for (let i = 0; i < 20; i++) evalRig(inst, i * 0.1); return (Date.now() - t) / 20; };
  console.log('   expressions: Lite', cnt(lite), ' Motion', cnt(rig), ' | mock eval ms/frame: Lite', tm(bottles[7]).toFixed(1), ' Motion', tm(B).toFixed(1));
});
step('Motion off -> Lite keeps colours, stashes tilt', () => {
  const ov = B.property('ADBE Layer Overrides'); ov.property('Tilt')._v = 30;
  const cb = all('checkbox').find((c) => c.text === 'Motion'); main.selectedLayersArr = [B]; btn('Read').onClick(); cb.value = false; cb.onClick();
  if (B.source !== lite) throw new Error('not lite');
  const c4 = B.property('ADBE Layer Overrides').property('Tier 4 (Top)').value;
  if (!/WS_STASH=/.test(B.comment)) throw new Error('no stash: ' + JSON.stringify(B.comment).slice(0,200) + ' alerts ' + alerts.join('/'));
  cb.value = true; cb.onClick();
  if (B.property('ADBE Layer Overrides').property('Tilt').value !== 30) throw new Error('tilt not restored: ' + B.property('ADBE Layer Overrides').property('Tilt').value);
  console.log('   T4 colour kept:', c4, ' tilt restored 30');
});
step('Pour on Lite bottle is skipped', () => {
  main.selectedLayersArr = [bottles[7]]; btn('▼ Out').onClick();
  const st = M.findUI(W, (e) => e.type === 'statictext' && /Lite bottle/.test(e.text));
  if (!st.length) throw new Error('no message');
  main.selectedLayersArr = [B];
});

step('Live read is paused while rendering', () => {
  const info = M.findUI(W, (e) => e.type === 'statictext' && e.preferredSize.height === 40)[0]; ctx.__wsPoll();
  const before = info.text; proj.renderQueue.rendering = true;
  B.property('ADBE Layer Overrides').property('Tier 4 (Top)')._v = 9;
  ctx.__wsPoll(); const during = info.text; proj.renderQueue.rendering = false;
  if (during !== before) throw new Error('panel touched project during render');
  ctx.__wsPoll(); if (info.text === before) throw new Error('did not resume after render');
});
step('Pre-render check finds _SOLVER leftovers and repairs', () => {
  const L = rig.layer('SURFACE'); L.transform.position.expression = 'var S=JSON.parse(thisComp.layer("_SOLVER").text.sourceText); [0,0];';
  ctx.confirm = () => true; alerts.length = 0;
  btn('Pre-render check').onClick();
  ctx.confirm = () => false;
  if (L.transform.position.expression.indexOf('_SOLVER') >= 0) throw new Error('not repaired');
  alerts.length = 0; btn('Pre-render check').onClick();
  if (!/OK - nothing/.test(alerts[0])) throw new Error('second check: ' + alerts[0]);
});

step('Re-layout with negative / empty gaps', () => {
  const sel = bottles.slice(10, 16); main.selectedLayersArr = sel;
  const gx = all('edittext').find((e) => /Negative/.test(e.helpTip)); const idx = all('edittext').indexOf(gx); const gy = all('edittext')[idx + 1];
  const cols = all('edittext').find((e) => e.max === 50);   // Cols
  cols.text = '3'; gx.text = '-100'; gy.text = '20'; alerts.length = 0;
  btn('Re-layout').onClick();
  if (alerts.length) throw new Error(alerts[0]);
  const P = sel.slice().sort((a, b) => a.index - b.index).map((l) => l.transform.position.value);
  if (Math.round(P[1][0] - P[0][0]) !== -100 || Math.round(P[3][1] - P[0][1]) !== 20) throw new Error('positions ' + JSON.stringify(P));
  gx.text = ''; gy.text = ''; btn('Re-layout').onClick(); if (alerts.length) throw new Error('empty gaps: ' + alerts[0]);
  main.selectedLayersArr = [B];
});
step('Build grid with negative gap', () => { const gx = all('edittext').find((e) => /Negative/.test(e.helpTip)); gx.text = '-120'; alerts.length = 0; btn('Build grid').onClick(); if (!/Done/.test(alerts[0] || '')) throw new Error(alerts[0]); gx.text = ''; });

results.forEach((r) => console.log(r[0], r[1], r[2].length ? JSON.stringify(r[2]).slice(0, 300) : ''));
console.log('time ms', Date.now() - t0);
console.log(results.filter((r) => r[0] === 'FAIL').length + ' failures');
