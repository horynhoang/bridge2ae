// Minimal After Effects + ScriptUI mock, enough to execute WaterSort_Panel.jsx code paths.
'use strict';
const log = [];
let idSeq = 1;

// ---------------- properties ----------------
class Prop {
  constructor(name, matchName, value, parent) {
    this.name = name; this.matchName = matchName || name; this._v = value; this.parentProperty = parent || null;
    this.propertyType = 'PROPERTY'; this.keys = []; this.expression = ''; this.expressionEnabled = true;
    this.expressionError = ''; this.canSetExpression = true; this.hidden = false; this.items = null;
  }
  get value() { return this.valueAtTime(0); }
  get numKeys() { return this.keys.length; }
  get propertyIndex() { return this.parentProperty ? this.parentProperty.children.indexOf(this) + 1 : 1; }
  setValue(v) { if (v === undefined || (typeof v === 'number' && !isFinite(v))) throw new Error('invalid numeric result (divide by zero?)'); if (this.keys.length) throw new Error('setValue on keyed prop'); this._v = v; }
  setValueAtTime(t, v) { if (v === undefined || (typeof v === 'number' && !isFinite(v))) throw new Error('invalid numeric result (divide by zero?)'); this.keys = this.keys.filter(k => Math.abs(k.t - t) > 1e-9); this.keys.push({t, v, interp: 'LINEAR'}); this.keys.sort((a, b) => a.t - b.t); }
  valueAtTime(t) {
    const K = this.keys; if (!K.length) return this._v;
    if (t <= K[0].t) return K[0].v;
    for (let i = 1; i < K.length; i++) if (t <= K[i].t) {
      const a = K[i - 1], b = K[i];
      if (a.interp === 'HOLD' || typeof a.v !== 'number') return a.v;
      return a.v + (b.v - a.v) * (t - a.t) / (b.t - a.t);
    }
    return K[K.length - 1].v;
  }
  keyTime(i) { return this.keys[i - 1].t; }
  keyValue(i) { const v = this.keys[i - 1].v; return Array.isArray(v) ? v.slice() : v; }
  setValueAtKey(i, v) { this.keys[i - 1].v = v; }
  removeKey(i) { this.keys.splice(i - 1, 1); }
  nearestKeyIndex(t) { let bi = 1, bd = 1e9; this.keys.forEach((k, i) => { const d = Math.abs(k.t - t); if (d < bd) { bd = d; bi = i + 1; } }); return bi; }
  setInterpolationTypeAtKey(i, a) { if (!this.keys[i - 1]) throw new Error('bad key index'); this.keys[i - 1].interp = a; }
  setTemporalEaseAtKey(i) { if (!this.keys[i - 1]) throw new Error('bad key index'); }
  keyInTemporalEase() { return [{}]; } keyOutTemporalEase() { return [{}]; }
  setPropertyParameters(items) { this.items = items; return this; }
  canAddToMotionGraphicsTemplate() { return true; }
  addToMotionGraphicsTemplateAs(comp, name) { comp._egp.push({name, prop: this}); return true; }
  remove() { const p = this.parentProperty; p.children.splice(p.children.indexOf(this), 1); }
}
class Group {
  constructor(name, matchName, parent, kind) { this.name = name; this.matchName = matchName || name; this.parentProperty = parent || null; this.children = []; this.propertyType = 'INDEXED_GROUP'; this.kind = kind; this.enabled = true; this.canSetEnabled = true; }
  get numProperties() { return this.children.length; }
  get propertyIndex() { return this.parentProperty ? this.parentProperty.children.indexOf(this) + 1 : 1; }
  property(x) {
    if (typeof x === 'number') return this.children[x - 1] || null;
    return this.children.find(c => c.name === x) || this.children.find(c => c.matchName === x) || (this.lazy ? this.lazy(x) : null);
  }
  addProperty(mn) { const c = makeChild(mn, this); if (!c) throw new Error('addProperty: unknown ' + mn); this.children.push(c); return c; }
  remove() { const p = this.parentProperty; p.children.splice(p.children.indexOf(this), 1); }
}
function P(g, name, mn, v) { const p = new Prop(name, mn, v, g); g.children.push(p); return p; }
function G(g, name, mn, kind) { const c = new Group(name, mn, g, kind); g.children.push(c); return c; }

function makeChild(mn, parent) {
  const g = new Group(mn, mn, parent);
  const fx = (props) => { props.forEach((pp, i) => P(g, pp[0], mn + '-000' + (i + 1), pp[1])); return g; };
  switch (mn) {
    case 'ADBE Slider Control': return fx([['Slider', 0]]);
    case 'ADBE Checkbox Control': return fx([['Checkbox', 0]]);
    case 'ADBE Angle Control': return fx([['Angle', 0]]);
    case 'ADBE Point Control': return fx([['Point', [0, 0]]]);
    case 'ADBE Color Control': return fx([['Color', [1, 1, 1, 1]]]);
    case 'ADBE Dropdown Control': return fx([['Menu', 1]]);
    case 'ADBE Ramp': return fx([['Start', [0, 0]], ['StartC', [0, 0, 0, 1]], ['End', [0, 0]], ['EndC', [1, 1, 1, 1]], ['Shape', 1]]);
    case 'ADBE Tint': return fx([['Black', [0, 0, 0, 1]], ['White', [1, 1, 1, 1]], ['Amount', 100]]);
    case 'ADBE Turbulent Displace': return fx([['Displacement', 1], ['Amount', 50], ['Size', 100], ['Offset', [0, 0]], ['Complexity', 1], ['Evolution', 0]]);
    case 'ADBE Vector Group': {
      G(g, 'Contents', 'ADBE Vectors Group');
      const t = G(g, 'Transform', 'ADBE Vector Transform Group');
      P(t, 'Position', 'ADBE Vector Position', [0, 0]); P(t, 'Scale', 'ADBE Vector Scale', [100, 100]); P(t, 'Opacity', 'ADBE Vector Group Opacity', 100);
      return g;
    }
    case 'ADBE Vector Shape - Ellipse': P(g, 'Size', 'ADBE Vector Ellipse Size', [100, 100]); P(g, 'Position', 'ADBE Vector Ellipse Position', [0, 0]); return g;
    case 'ADBE Vector Shape - Rect': P(g, 'Size', 'ADBE Vector Rect Size', [100, 100]); P(g, 'Position', 'ADBE Vector Rect Position', [0, 0]); P(g, 'Roundness', 'ADBE Vector Rect Roundness', 0); return g;
    case 'ADBE Vector Shape - Group': P(g, 'Path', 'ADBE Vector Shape', null); return g;
    case 'ADBE Vector Graphic - Fill': P(g, 'Color', 'ADBE Vector Fill Color', [1, 0, 0, 1]); P(g, 'Opacity', 'ADBE Vector Fill Opacity', 100); return g;
    case 'ADBE Vector Graphic - Stroke': P(g, 'Color', 'ADBE Vector Stroke Color', [1, 1, 1, 1]); P(g, 'Width', 'ADBE Vector Stroke Width', 2); P(g, 'Opacity', 'ADBE Vector Stroke Opacity', 100); return g;
    case 'ADBE Vector Filter - Merge': P(g, 'Mode', 'ADBE Vector Merge Type', 1); return g;
    case 'ADBE Mask Atom': P(g, 'Mask Path', 'ADBE Mask Shape', null); P(g, 'Mask Feather', 'ADBE Mask Feather', [0, 0]); return g;
  }
  return null;
}

// ---------------- layers ----------------
const TrackMatteType = {NO_TRACK_MATTE: 'none', ALPHA: 'alpha'};
class Layer {
  constructor(comp, name, kind, source) {
    this.containingComp = comp; this.name = name; this.kind = kind; this.source = source || null; this.id = idSeq++;
    this.enabled = true; this.shy = false; this.guideLayer = false; this.comment = ''; this.parent = null;
    this.trackMatteType = TrackMatteType.NO_TRACK_MATTE; this.adjustmentLayer = false; this.preserveTransparency = false; this.blendingMode = 0;
    this.root = new Group(name, 'ADBE Root', null);
    const tr = G(this.root, 'Transform', 'ADBE Transform Group');
    const cw = source && source.width ? source.width : 100, ch = source && source.height ? source.height : 100;
    P(tr, 'Anchor Point', 'ADBE Anchor Point', [cw / 2, ch / 2]);
    P(tr, 'Position', 'ADBE Position', [comp.width / 2, comp.height / 2]);
    P(tr, 'Scale', 'ADBE Scale', [100, 100]); P(tr, 'Rotation', 'ADBE Rotate Z', 0); P(tr, 'Opacity', 'ADBE Opacity', 100);
    G(this.root, 'Effects', 'ADBE Effect Parade'); G(this.root, 'Masks', 'ADBE Mask Parade');
    if (kind === 'shape') { G(this.root, 'Contents', 'ADBE Root Vectors Group'); const a = this.root.property('Transform').property('Anchor Point'); a._v = [0, 0]; }
    if (kind === 'text') { const t = G(this.root, 'Text', 'ADBE Text Properties'); P(t, 'Source Text', 'ADBE Text Document', '{}'); }
    if (source && source._egp) {   // precomp instance: Essential Properties overrides
      const ov = G(this.root, 'Essential Properties', 'ADBE Layer Overrides');
      ov.lazy = (n) => { const e = source._egp.find(x => x.name === n); if (!e) return null; const p = P(ov, n, n, e.prop.value); return p; };
      source._egp.forEach(e => ov.lazy(e.name));
    }
  }
  get index() { return this.containingComp.layersArr.indexOf(this) + 1; }
  get transform() { const t = this.root.property('Transform'); return {anchorPoint: t.property('Anchor Point'), position: t.property('Position'), scale: t.property('Scale'), rotation: t.property('Rotation'), opacity: t.property('Opacity')}; }
  property(x) { return this.root.property(x); }
  get numProperties() { return this.root.numProperties; }
  get propertyType() { return 'NAMED_GROUP'; }
  get matchName() { return 'ADBE Layer'; }
  remove() { const a = this.containingComp.layersArr; a.splice(a.indexOf(this), 1); }
  moveToBeginning() { const a = this.containingComp.layersArr; a.splice(a.indexOf(this), 1); a.unshift(this); }
  moveToEnd() { const a = this.containingComp.layersArr; a.splice(a.indexOf(this), 1); a.push(this); }
  moveBefore(o) { const a = this.containingComp.layersArr; a.splice(a.indexOf(this), 1); a.splice(a.indexOf(o), 0, this); }
  moveAfter(o) { const a = this.containingComp.layersArr; a.splice(a.indexOf(this), 1); a.splice(a.indexOf(o) + 1, 0, this); }
  copyToComp(dst) {   // AE quirk: copy NOT always at index 1 -> insert at index 2 when possible
    const c = new Layer(dst, this.name, this.kind, this.source); c.comment = this.comment;
    c.root.property('Transform').property('Position')._v = this.transform.position.value.slice();
    c.root.property('Transform').property('Anchor Point')._v = this.transform.anchorPoint.value.slice();
    if (this.root.property('Layer Styles')) { const ls = G(c.root, 'Layer Styles', 'ADBE Layer Styles'); const so = G(ls, 'Color Overlay', 'solidFill/enabled'); P(so, 'Color', 'solidFill/color', this.root.property('Layer Styles').property(1).property(1).value); }
    const a = dst.layersArr; a.splice(Math.min(1, a.length), 0, c);
  }
  setTrackMatte(m, t) { this.trackMatteLayer = m; this.trackMatteType = t; }
  replaceSource(src) {   // overrides reset to the new comp's masters (like AE)
    this.source = src;
    const old = this.root.property('ADBE Layer Overrides'); if (old) old.remove();
    const ov = G(this.root, 'Essential Properties', 'ADBE Layer Overrides');
    ov.lazy = (n) => { const e = src._egp.find(x => x.name === n); if (!e) return null; return P(ov, n, n, e.prop.value); };
    src._egp.forEach(e => ov.lazy(e.name));
  }
}
// Setting .parent keeps world position: not simulated (positions are only sanity-checked)

class FolderItem { constructor(name) { this.name = name; this.id = idSeq++; } }
class CompItem {
  constructor(name, w, h, par, dur, fps) { this.name = name; this.width = w; this.height = h; this.pixelAspect = par; this.duration = dur; this.frameRate = fps; this.frameDuration = 1 / fps; this.time = 0; this.layersArr = []; this.id = idSeq++; this._egp = []; this.comment = ''; this.bgColor = [0, 0, 0]; this.parentFolder = null; this.selectedLayersArr = []; }
  get numLayers() { return this.layersArr.length; }
  layer(x) { if (typeof x === 'number') return this.layersArr[x - 1]; return this.layersArr.find(l => l.name === x) || null; }
  get selectedLayers() { return this.selectedLayersArr.filter(l => this.layersArr.includes(l)); }
  get usedIn() { return app.project.items.filter(i => i instanceof CompItem && i.layersArr.some(l => l.source === this)); }
  openInViewer() {}
  get layers() {
    const c = this;
    const add = (l) => { c.layersArr.unshift(l); return l; };
    return {
      addNull() { const l = add(new Layer(c, 'Null', 'null')); return l; },
      addShape() { return add(new Layer(c, 'Shape Layer', 'shape')); },
      addSolid(col, name, w, h) { return add(new Layer(c, name, 'solid', {width: w, height: h})); },
      addText(t) { return add(new Layer(c, 'Text', 'text')); },
      add(src) { return add(new Layer(c, src.name, 'av', src)); },
    };
  }
}

// ---------------- project / app ----------------
const project = {
  items: [], activeItem: null, selection: [], file: null, expressionEngine: 'javascript-1.0', renderQueue: {rendering: false},
  get numItems() { return this.items.length; },
  item(i) { return this.items[i - 1]; },
  save() {}, importFile() { throw new Error('import not mocked'); },
};
project.items.addComp = (n, w, h, par, dur, fps) => { const c = new CompItem(n, w, h, par, dur, fps); project.items.push(c); return c; };
project.items.addFolder = (n) => { const f = new FolderItem(n); project.items.push(f); return f; };

const settings = {};
const app = {
  version: '24.0', project,
  beginUndoGroup() {}, endUndoGroup() {},
  scheduleTask() { return 1; }, cancelTask() {},
  settings: { haveSetting: (s, k) => (s + k) in settings, getSetting: (s, k) => settings[s + k], saveSetting: (s, k, v) => { settings[s + k] = v; } },
  preferences: { getPrefAsLong: () => 1 },
};

// ---------------- ScriptUI ----------------
class UIEl {
  constructor(type, text, extra) {
    this.type = type; this.text = text === undefined ? '' : text; this.children = []; this.helpTip = ''; this.preferredSize = {width: 0, height: 0};
    this.graphics = { font: {name: 'Arial', size: 12}, newBrush: () => ({}), newPen: () => ({}), BrushType: {SOLID_COLOR: 0}, PenType: {SOLID_COLOR: 0} };
    this.visible = true; this.value = false; this._sel = null; this.items = [];
    if (type === 'dropdownlist') { this.items = (extra || []).map((t, i) => ({text: t, index: i})); }
    if (type === 'slider') { this.value = text; this.minvalue = extra && extra[0]; this.maxvalue = extra && extra[1]; this.text = ''; }
    if (type === 'checkbox') this.value = false;
    this.listeners = {};
  }
  get selection() { return this._sel; }
  set selection(v) {
    if (v === null) { this._sel = null; return; }
    if (typeof v === 'number') { if (!(v >= 0 && v < this.items.length) || v !== Math.floor(v)) throw new Error('invalid numeric result (divide by zero?) dropdown index ' + v); this._sel = this.items[v]; }
    else this._sel = v;
  }
  add(type, bounds, text, a4, a5) {
    let el;
    if (type === 'dropdownlist') el = new UIEl(type, '', text);
    else if (type === 'slider') { el = new UIEl(type, text, [a4, a5]); }
    else el = new UIEl(type, text);
    el.parent = this; this.children.push(el); return el;
  }
  remove(c) { this.children.splice(this.children.indexOf(c), 1); }
  addEventListener(ev, fn) { this.listeners[ev] = fn; }
  get layout() { return { layout() {}, resize() {} }; }
  show() {} close() {} center() {}
}
// guard: numeric UI values must be finite (AE throws "invalid numeric result")
const desc = Object.getOwnPropertyDescriptor(UIEl.prototype, 'selection');
class Panel extends UIEl { constructor() { super('panel'); } }
class Window extends UIEl { constructor(t, title) { super('window', title); } }
const ScriptUI = { newFont: (n, s, z) => ({name: n, style: s, size: z}) };

function findUI(root, pred, out = []) { if (pred(root)) out.push(root); root.children.forEach(c => findUI(c, pred, out)); return out; }

module.exports = { Prop, Group, Layer, CompItem, FolderItem, project, app, TrackMatteType, UIEl, Panel, Window, ScriptUI, findUI, P, G, log, settings };
