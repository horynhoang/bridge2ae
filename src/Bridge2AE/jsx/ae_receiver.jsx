// Bridge2AE - After Effects builder (library)
// B2AE_AE_main(pathToDataJson) builds the layers described by a package.
// Used by BridgeTalk messages and by the AE listener (Startup script / ScriptUI panel).
//
// Coordinates in the package are document pixels, origin = top-left of the
// PSD canvas / AI artboard. Layers are listed BOTTOM -> TOP; shape "groups"
// TOP -> BOTTOM. Item types: shape, text, image, group (-> precomp).

function B2AE_AE_main(pkgPath) {
    var f = new File(pkgPath);
    if (!f.exists) return "ERROR|Package not found: " + pkgPath;
    f.encoding = "UTF-8";
    f.open("r");
    var src = f.read().replace(/^\uFEFF/, "");
    f.close();
    var pkg = eval("(" + src + ")");
    var opts = pkg.opts || {};
    var pkgFolder = f.parent;
    var ctx = { pkg: pkg, created: 0, errors: [], binFolder: null, assetFolder: pkgFolder, styleJobs: [] };

    if (pkg.items.length === 1 && pkg.items[0].type === "native") return B2AE_AE_native(pkg, pkgFolder, ctx);

    app.beginUndoGroup("Bridge2AE import");
    var comp;
    try {
        // ---- target comp ----
        comp = app.project.activeItem;
        var newComp = opts.wholeFile || opts.comp === "new" || !(comp && comp instanceof CompItem);
        if (newComp) {
            comp = app.project.items.addComp(B2AE_AE_compName(pkg.docName || "Bridge2AE"),
                B2AE_AE_dim(pkg.docW), B2AE_AE_dim(pkg.docH), 1,
                Number(opts.duration) || 10, Number(opts.fps) || 30);
            comp.parentFolder = B2AE_AE_bin(ctx);
        }
        var off = [0, 0];
        if (!newComp && opts.align === "center") {
            off = [(comp.width - pkg.docW) / 2, (comp.height - pkg.docH) / 2];
        }

        // ---- footage: copy next to the saved .aep when possible ----
        try {
            if (app.project.file) {
                var imgs = [];
                B2AE_AE_collectImages(pkg.items, imgs);
                if (imgs.length) {
                    var dst = new Folder(app.project.file.parent.fsName + "/Bridge2AE_Assets/" + pkgFolder.name);
                    if (!dst.exists) dst.create();
                    var allCopied = true;
                    for (var q = 0; q < imgs.length; q++) {
                        if (!new File(pkgFolder.fsName + "/" + imgs[q]).copy(dst.fsName + "/" + imgs[q])) allCopied = false;
                    }
                    if (allCopied) ctx.assetFolder = dst;
                }
            }
        } catch (eCopy) { ctx.assetFolder = pkgFolder; }

        B2AE_AE_build(comp, pkg.items, off, ctx);
        if (ctx.styleJobs.length) B2AE_AE_applyAllStyles(ctx);
        if (newComp || ctx.styleJobs.length) comp.openInViewer();
    } finally {
        app.endUndoGroup();
    }
    return "OK|" + ctx.created + "|" + (comp ? comp.name : "") + "|" + ctx.errors.join(" ; ");
}

// ---------- whole file the AE way (File > Import > Composition - Retain Layer Sizes) ----------
function B2AE_AE_native(pkg, pkgFolder, ctx) {
    var it = pkg.items[0];
    var file = it.path ? new File(it.path) : new File(pkgFolder.fsName + "/" + it.file);
    if (!file.exists) return "ERROR|File not found: " + file.fsName;
    // keep the PSD copy next to the saved project, like other Bridge2AE assets
    try {
        if (!it.path && app.project.file) {
            var dst = new Folder(app.project.file.parent.fsName + "/Bridge2AE_Assets/" + pkgFolder.name);
            if (!dst.exists) dst.create();
            if (file.copy(dst.fsName + "/" + file.name)) file = new File(dst.fsName + "/" + file.name);
        }
    } catch (eC) {}
    app.beginUndoGroup("Bridge2AE import file");
    var comp = null;
    try {
        var io = new ImportOptions(file);
        var mode = null;
        try { if (io.canImportAs(ImportAsType.COMP_CROPPED_LAYERS)) mode = ImportAsType.COMP_CROPPED_LAYERS; } catch (e0) {}
        if (!mode) { try { if (io.canImportAs(ImportAsType.COMP)) mode = ImportAsType.COMP; } catch (e1) {} }
        if (!mode) return "ERROR|After Effects cannot import this file as a composition: " + file.fsName;
        io.importAs = mode;
        var res = app.project.importFile(io);
        comp = B2AE_AE_findComp(res, file);
        if (!comp) return "ERROR|Import finished but no composition was found";
        comp.openInViewer();
        if (it.textLayers && it.textLayers.length) B2AE_AE_convertText(comp, it.textLayers, ctx);
        if (it.toShapes) B2AE_AE_toShapes(comp, ctx);
        comp.openInViewer();
    } catch (e) {
        ctx.errors.push(e.toString());
    } finally {
        app.endUndoGroup();
    }
    if (!comp) return "ERROR|" + ctx.errors.join(" ; ");
    return "OK|" + comp.numLayers + "|" + comp.name + "|" + ctx.errors.join(" ; ");
}

function B2AE_AE_findComp(res, file) {
    if (res && res instanceof CompItem) return res;
    var base = decodeURI(file.name).replace(/\.[^.]+$/, "");
    var best = null;
    for (var i = app.project.numItems; i >= 1; i--) { // newest items are last
        var c = app.project.item(i);
        if (c instanceof CompItem && c.name.indexOf(base) === 0) { best = c; break; }
    }
    return best;
}

// all comps reachable from comp (comp + nested precomps of the import)
function B2AE_AE_compTree(comp) {
    var out = [comp], seen = {};
    seen[comp.id] = true;
    for (var k = 0; k < out.length; k++) {
        for (var i = 1; i <= out[k].numLayers; i++) {
            var src = out[k].layer(i).source;
            if (src && src instanceof CompItem && !seen[src.id]) { seen[src.id] = true; out.push(src); }
        }
    }
    return out;
}

function B2AE_AE_runOnLayers(comp, test, cmdName, ctx) {
    var cmd = 0;
    try { cmd = app.findMenuCommandId(cmdName); } catch (e) {}
    if (!cmd) { ctx.errors.push("menu '" + cmdName + "' not found"); return; }
    var comps = B2AE_AE_compTree(comp);
    for (var c = 0; c < comps.length; c++) {
        var cp = comps[c], targets = [];
        for (var i = 1; i <= cp.numLayers; i++) { var L = cp.layer(i); if (test(L)) targets.push(L); }
        if (!targets.length) continue;
        cp.openInViewer();
        var sel = cp.selectedLayers;
        for (var s = 0; s < sel.length; s++) sel[s].selected = false;
        for (var t = 0; t < targets.length; t++) targets[t].selected = true;
        try { app.executeCommand(cmd); } catch (eX) { ctx.errors.push(cmdName + ": " + eX.toString()); }
    }
}

// PSD text layers -> editable AE text (Layer > Create > Convert to Editable Text)
function B2AE_AE_convertText(comp, names, ctx) {
    var set = {};
    for (var i = 0; i < names.length; i++) set[names[i]] = true;
    B2AE_AE_runOnLayers(comp, function (L) {
        return L.source && L.source instanceof FootageItem && set[L.name] === true;
    }, "Convert to Editable Text", ctx);
}

// AI layers -> shape layers (Layer > Create > Create Shapes from Vector Layer)
function B2AE_AE_toShapes(comp, ctx) {
    B2AE_AE_runOnLayers(comp, function (L) {
        return L.source && L.source instanceof FootageItem && /\.(ai|eps|pdf)$/i.test(L.source.file ? L.source.file.name : "");
    }, "Create Shapes from Vector Layer", ctx);
}

function B2AE_AE_dim(v) { return Math.max(4, Math.min(30000, Math.round(v))); }

function B2AE_AE_compName(n) { return String(n).substr(0, 200); }

function B2AE_AE_bin(ctx) {
    if (!ctx.binFolder) ctx.binFolder = app.project.items.addFolder("Bridge2AE - " + (ctx.pkg.docName || "import"));
    return ctx.binFolder;
}

function B2AE_AE_collectImages(items, out) {
    for (var i = 0; i < items.length; i++) {
        if (items[i].type === "image") out.push(items[i].file);
        else if (items[i].type === "group") B2AE_AE_collectImages(items[i].items || [], out);
    }
}

// Build a list of items (bottom -> top) into comp.
function B2AE_AE_build(comp, items, off, ctx) {
    var base = null; // last non-clipped layer (for PS clipping masks)
    for (var i = 0; i < items.length; i++) {
        var it = items[i];
        try {
            var layer = null;
            if (it.type === "shape") layer = B2AE_AE_shape(comp, it, off);
            else if (it.type === "text") layer = B2AE_AE_text(comp, it, off);
            else if (it.type === "image") layer = B2AE_AE_image(comp, it, off, ctx);
            else if (it.type === "group") layer = B2AE_AE_group(comp, it, off, ctx);
            if (!layer) continue;
            B2AE_AE_common(layer, it);
            ctx.created++;
            if (it.styles && it.styles.list && it.styles.list.length) {
                ctx.styleJobs.push({ comp: comp, layer: layer, styles: it.styles, fillOpacity: it.fillOpacity, name: it.name });
            }
            if (it.clip && base) {
                try {
                    layer.setTrackMatte(base, TrackMatteType.ALPHA); // AE 2023+
                    base.enabled = true;                             // keep the base layer visible (like PS)
                } catch (eClip) {
                    ctx.errors.push((it.name || "layer") + ": clipping mask needs AE 2023+");
                }
            } else if (!it.clip) {
                base = layer;
            }
        } catch (eItem) {
            ctx.errors.push((it.name || it.type) + ": " + eItem.toString());
        }
    }
}

function B2AE_AE_common(layer, it) {
    try { if (it.name) layer.name = String(it.name).substr(0, 250); } catch (e) {}
    if (it.opacity !== undefined && it.opacity !== null && it.opacity < 100) {
        layer.property("ADBE Transform Group").property("ADBE Opacity").setValue(Math.max(0, it.opacity));
    }
    if (it.blend && it.blend !== "NORMAL") {
        try { layer.blendingMode = BlendingMode[it.blend]; } catch (e2) {}
    }
    if (it.hidden) { try { layer.enabled = false; } catch (e3) {} } // hidden in PS / AI -> eye off
}

// ---------- Photoshop layer styles -> live AE layer styles ----------
var B2AE_AE_STYLE_CMD = {
    dropShadow: "Drop Shadow", innerShadow: "Inner Shadow", outerGlow: "Outer Glow", innerGlow: "Inner Glow",
    bevelEmboss: "Bevel and Emboss", chromeFX: "Satin", solidFill: "Color Overlay", frameFX: "Stroke"
};
var B2AE_AE_STYLE_ENUMS = {
    "frameFX/style": { outsetFrame: 1, insetFrame: 2, centeredFrame: 3 },
    "bevelEmboss/bevelStyle": { outerBevel: 1, innerBevel: 2, emboss: 3, pillowEmboss: 4, strokeEmboss: 5 },
    "bevelEmboss/bevelTechnique": { softMatte: 1, preciseMatte: 2, slopeLimitMatte: 3 },
    "bevelEmboss/bevelDirection": { stampIn: 1, stampOut: 2 },
    "innerGlow/innerGlowSource": { centerGlow: 1, edgeGlow: 2 }
};

function B2AE_AE_findProp(group, re) {
    for (var i = 1; i <= group.numProperties; i++) {
        var p = group.property(i);
        if (re.test(p.name) || re.test(p.matchName)) return p;
        if (p.numProperties) { var r = B2AE_AE_findProp(p, re); if (r) return r; }
    }
    return null;
}

// Turn on one layer style on the (selected) layer; returns its property group or null
function B2AE_AE_addStyle(layer, type, cmdName) {
    function group() { try { return layer.property("ADBE Layer Styles").property(type + "/enabled"); } catch (e) { return null; } }
    function isOn(g) { try { return g && g.enabled !== false; } catch (e) { return !!g; } }
    var g = group();
    if (g && isOn(g) && g.numProperties) { // maybe already there
        try { if (layer.property("ADBE Layer Styles").enabled && g.enabled) return g; } catch (e0) {}
    }
    var fx = layer.property("ADBE Effect Parade"), nFx = fx.numProperties;
    var cmd = 0;
    try { cmd = app.findMenuCommandId(cmdName); } catch (e1) {}
    if (cmd) {
        try { app.executeCommand(cmd); } catch (e2) {}
        // a same-named EFFECT may have been added instead (e.g. Generate > Stroke): undo that
        while (fx.numProperties > nFx) { try { fx.property(fx.numProperties).remove(); } catch (e3) { break; } }
    }
    g = group();
    if (g && !isOn(g)) { try { g.enabled = true; } catch (e4) {} }
    try { if (!layer.property("ADBE Layer Styles").enabled) layer.property("ADBE Layer Styles").enabled = true; } catch (e5) {}
    g = group();
    return (g && isOn(g)) ? g : null;
}

function B2AE_AE_applyAllStyles(ctx) {
    var currentComp = null;
    for (var j = 0; j < ctx.styleJobs.length; j++) {
        var job = ctx.styleJobs[j];
        try {
            if (job.comp !== currentComp) { job.comp.openInViewer(); currentComp = job.comp; }
            B2AE_AE_applyStyles(job, ctx);
        } catch (e) {
            ctx.errors.push((job.name || "layer") + " style: " + e.toString());
        }
    }
}

function B2AE_AE_applyStyles(job, ctx) {
    var comp = job.comp, layer = job.layer;
    var sel = comp.selectedLayers;
    for (var i = 0; i < sel.length; i++) sel[i].selected = false;
    layer.selected = true;
    var list = job.styles.list;
    for (var s = 0; s < list.length; s++) {
        var st = list[s], cmdName = B2AE_AE_STYLE_CMD[st.type];
        if (!cmdName) continue;
        var grp = B2AE_AE_addStyle(layer, st.type, cmdName);
        if (!grp) { ctx.errors.push(job.name + ": could not add layer style " + cmdName); continue; }
        for (var k in st.props) {
            if (!st.props.hasOwnProperty(k)) continue;
            var p = grp.property(st.type + "/" + k);
            if (!p) continue;
            var v = st.props[k];
            if (v instanceof Array && v.length === 3) v = [v[0], v[1], v[2], 1];
            try { p.setValue(v); } catch (eV) {}
        }
        for (var en in st.enums) {
            if (!st.enums.hasOwnProperty(en)) continue;
            var map = B2AE_AE_STYLE_ENUMS[st.type + "/" + en];
            if (!map || map[st.enums[en]] === undefined) continue;
            try { grp.property(st.type + "/" + en).setValue(map[st.enums[en]]); } catch (eE) {}
        }
    }
    if (job.fillOpacity !== undefined && job.fillOpacity < 100) {
        try {
            var fo = B2AE_AE_findProp(layer.property("ADBE Layer Styles"), /Fill Opacity/i);
            if (fo) fo.setValue(job.fillOpacity);
        } catch (eF) {}
    }
    layer.selected = false;
}

function B2AE_AE_makeShape(P, dx, dy) {
    var sh = new Shape();
    var verts = [];
    for (var k = 0; k < P.v.length; k++) verts.push([P.v[k][0] - dx, P.v[k][1] - dy]);
    sh.vertices = verts;
    sh.inTangents = P.i;
    sh.outTangents = P.o;
    sh.closed = !!P.closed;
    return sh;
}

// Group (PS layer group / AI group or layer) -> precomp the size of the document.
// The precomp's (0,0) sits exactly on the document's (0,0), so nothing moves.
function B2AE_AE_group(comp, it, off, ctx) {
    var pc = app.project.items.addComp(B2AE_AE_compName(it.name || "Group"),
        B2AE_AE_dim(ctx.pkg.docW), B2AE_AE_dim(ctx.pkg.docH), 1, comp.duration, comp.frameRate);
    pc.parentFolder = B2AE_AE_bin(ctx);
    B2AE_AE_build(pc, it.items || [], [0, 0], ctx);
    var layer = comp.layers.add(pc);
    var tg = layer.property("ADBE Transform Group");
    tg.property("ADBE Anchor Point").setValue([0, 0]);
    tg.property("ADBE Position").setValue([off[0], off[1]]);
    if (it.passThrough) { try { layer.collapseTransformation = true; } catch (e0) {} }
    if (it.masks && it.masks.length) { // AI clipping path -> layer masks (layer space = document space)
        for (var m = 0; m < it.masks.length; m++) {
            var mk = layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            mk.property("ADBE Mask Shape").setValue(B2AE_AE_makeShape(it.masks[m], 0, 0));
            mk.maskMode = m === 0 ? MaskMode.ADD : MaskMode.DIFFERENCE;
        }
    }
    return layer;
}

function B2AE_AE_shape(comp, it, off) {
    // anchor/position at the shape's centre; vertices stay exact
    var minX = 1e12, minY = 1e12, maxX = -1e12, maxY = -1e12, g, p, k;
    for (g = 0; g < it.groups.length; g++) {
        for (p = 0; p < it.groups[g].paths.length; p++) {
            var V = it.groups[g].paths[p].v;
            for (k = 0; k < V.length; k++) {
                if (V[k][0] < minX) minX = V[k][0];
                if (V[k][0] > maxX) maxX = V[k][0];
                if (V[k][1] < minY) minY = V[k][1];
                if (V[k][1] > maxY) maxY = V[k][1];
            }
        }
    }
    var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    var layer = comp.layers.addShape();
    function root() { return layer.property("ADBE Root Vectors Group"); }

    function addGroup(name, G, withFill, withStroke, offsetAmount) {
        root().addProperty("ADBE Vector Group");
        var gi = root().numProperties;
        try { root().property(gi).name = name; } catch (eN) {}
        var contents = function () { return root().property(gi).property("ADBE Vectors Group"); };
        for (var a = 0; a < G.paths.length; a++) {
            var pg = contents().addProperty("ADBE Vector Shape - Group");
            pg.property("ADBE Vector Shape").setValue(B2AE_AE_makeShape(G.paths[a], cx, cy));
        }
        if (offsetAmount) { // PS inside / outside stroke: offset the path, stroke stays centred on it
            var of = contents().addProperty("ADBE Vector Filter - Offset");
            of.property("ADBE Vector Offset Amount").setValue(offsetAmount);
            try { of.property("ADBE Vector Offset Line Join").setValue(G.join || 1); } catch (eJ) {}
        }
        if (withStroke && G.stroke) { // stroke before fill -> on top of it
            var st = contents().addProperty("ADBE Vector Graphic - Stroke");
            st.property("ADBE Vector Stroke Color").setValue([G.stroke[0], G.stroke[1], G.stroke[2], 1]);
            st.property("ADBE Vector Stroke Width").setValue(G.sw || 1);
            try { st.property("ADBE Vector Stroke Line Cap").setValue(G.cap || 1); } catch (e1) {}
            try { st.property("ADBE Vector Stroke Line Join").setValue(G.join || 1); } catch (e2) {}
        }
        if (withFill && G.fill) {
            var fl = contents().addProperty("ADBE Vector Graphic - Fill");
            fl.property("ADBE Vector Fill Color").setValue([G.fill[0], G.fill[1], G.fill[2], 1]);
            if (G.evenodd) { try { fl.property("ADBE Vector Fill Rule").setValue(2); } catch (e3) {} }
        }
        if (G.op !== undefined && G.op !== null && G.op < 100) {
            root().property(gi).property("ADBE Vector Transform Group")
                .property("ADBE Vector Group Opacity").setValue(Math.max(0, G.op));
        }
    }

    for (g = 0; g < it.groups.length; g++) { // top -> bottom
        var G = it.groups[g];
        var nm = G.name || ("Group " + (g + 1));
        if (G.stroke && (G.strokeAlign === "inside" || G.strokeAlign === "outside")) {
            var amt = (G.strokeAlign === "outside" ? 1 : -1) * (G.sw || 1) / 2;
            addGroup(nm + " stroke", G, false, true, amt); // stroke group above
            if (G.fill) addGroup(nm, G, true, false, 0);
        } else {
            addGroup(nm, G, true, true, 0);
        }
    }
    var tg = layer.property("ADBE Transform Group");
    tg.property("ADBE Anchor Point").setValue([0, 0]);
    tg.property("ADBE Position").setValue([cx + off[0], cy + off[1]]);
    return layer;
}

function B2AE_AE_text(comp, it, off) {
    var layer = comp.layers.addText(String(it.text || " "));
    var prop = layer.property("ADBE Text Properties").property("ADBE Text Document");
    var td = prop.value;
    try { td.resetCharStyle(); } catch (e0) {}
    try { if (it.font) td.font = it.font; } catch (e1) {}
    td.fontSize = Math.max(0.1, it.size || 12);
    td.applyFill = true;
    td.fillColor = it.color || [0, 0, 0];
    td.applyStroke = false;
    if (it.just === "CENTER") td.justification = ParagraphJustification.CENTER_JUSTIFY;
    else if (it.just === "RIGHT") td.justification = ParagraphJustification.RIGHT_JUSTIFY;
    else td.justification = ParagraphJustification.LEFT_JUSTIFY;
    try { if (it.tracking) td.tracking = it.tracking; } catch (e2) {}
    try { if (it.leading) { td.autoLeading = false; td.leading = it.leading; } } catch (e3) {}
    try { if (it.hScale && it.hScale !== 100) td.horizontalScale = it.hScale / 100; } catch (e4) {}
    try { if (it.vScale && it.vScale !== 100) td.verticalScale = it.vScale / 100; } catch (e5) {}
    try { if (it.baselineShift) td.baselineShift = it.baselineShift; } catch (e6) {}
    prop.setValue(td);
    var tg = layer.property("ADBE Transform Group");
    tg.property("ADBE Anchor Point").setValue([0, 0]); // = first baseline at the alignment point
    tg.property("ADBE Position").setValue([it.x + off[0], it.y + off[1]]);
    if (it.rot) tg.property("ADBE Rotate Z").setValue(it.rot);
    return layer;
}

function B2AE_AE_image(comp, it, off, ctx) {
    var file = new File(ctx.assetFolder.fsName + "/" + it.file);
    var io = new ImportOptions(file);
    io.importAs = ImportAsType.FOOTAGE;
    var footage = app.project.importFile(io);
    footage.parentFolder = B2AE_AE_bin(ctx);
    var layer = comp.layers.add(footage, comp.duration);
    var s = 100 / (it.scale || 1);
    var tg = layer.property("ADBE Transform Group");
    // anchor at the top-left pixel -> position = exact top-left in the document
    tg.property("ADBE Anchor Point").setValue([0, 0]);
    tg.property("ADBE Position").setValue([it.x + off[0], it.y + off[1]]);
    if (s !== 100) tg.property("ADBE Scale").setValue([s, s]);
    return layer;
}

// Make every function global, even when this file is loaded with $.evalFile from inside a function
$.global.B2AE_AE_main = B2AE_AE_main;
$.global.B2AE_AE_native = B2AE_AE_native;
$.global.B2AE_AE_findComp = B2AE_AE_findComp;
$.global.B2AE_AE_compTree = B2AE_AE_compTree;
$.global.B2AE_AE_runOnLayers = B2AE_AE_runOnLayers;
$.global.B2AE_AE_convertText = B2AE_AE_convertText;
$.global.B2AE_AE_toShapes = B2AE_AE_toShapes;
$.global.B2AE_AE_dim = B2AE_AE_dim;
$.global.B2AE_AE_compName = B2AE_AE_compName;
$.global.B2AE_AE_bin = B2AE_AE_bin;
$.global.B2AE_AE_collectImages = B2AE_AE_collectImages;
$.global.B2AE_AE_build = B2AE_AE_build;
$.global.B2AE_AE_common = B2AE_AE_common;
$.global.B2AE_AE_findProp = B2AE_AE_findProp;
$.global.B2AE_AE_addStyle = B2AE_AE_addStyle;
$.global.B2AE_AE_applyAllStyles = B2AE_AE_applyAllStyles;
$.global.B2AE_AE_applyStyles = B2AE_AE_applyStyles;
$.global.B2AE_AE_makeShape = B2AE_AE_makeShape;
$.global.B2AE_AE_group = B2AE_AE_group;
$.global.B2AE_AE_shape = B2AE_AE_shape;
$.global.B2AE_AE_text = B2AE_AE_text;
$.global.B2AE_AE_image = B2AE_AE_image;
$.global.B2AE_AE_STYLE_CMD = B2AE_AE_STYLE_CMD;
$.global.B2AE_AE_STYLE_ENUMS = B2AE_AE_STYLE_ENUMS;
