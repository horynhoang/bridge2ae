// Bridge2AE - Illustrator side
// Reads the current selection, converts each item according to the panel's
// options, writes a package (data.json + PNGs) and sends it to After Effects.
//
// Package item order: layers are listed BOTTOM -> TOP (AE adds each new layer on top).
// Inside a shape item, "groups" are listed TOP -> BOTTOM (AE appends contents downward).

B2AE.AI = {};

B2AE.AI.ctx = function (doc) {
    var ab = doc.artboards[doc.artboards.getActiveArtboardIndex()];
    var r = ab.artboardRect; // [left, top, right, bottom], y up
    return { left: r[0], top: r[1], w: r[2] - r[0], h: r[1] - r[3] };
};

B2AE.AI.pt = function (ctx, p) { return [p[0] - ctx.left, ctx.top - p[1]]; };

// returns [r,g,b] 0..1, null (no colour) or "unsupported" (gradient, pattern...)
B2AE.AI.rgb = function (c) {
    if (!c) return null;
    switch (c.typename) {
        case "RGBColor": return [c.red / 255, c.green / 255, c.blue / 255];
        case "CMYKColor":
            var k = 1 - c.black / 100;
            return [(1 - c.cyan / 100) * k, (1 - c.magenta / 100) * k, (1 - c.yellow / 100) * k];
        case "GrayColor": var g = 1 - c.gray / 100; return [g, g, g];
        case "SpotColor": return B2AE.AI.rgb(c.spot.color);
        case "NoColor": return null;
        default: return "unsupported";
    }
};

B2AE.AI.pathData = function (ctx, p) {
    var pts = p.pathPoints, v = [], ti = [], to = [];
    for (var i = 0; i < pts.length; i++) {
        var A = B2AE.AI.pt(ctx, pts[i].anchor);
        var L = B2AE.AI.pt(ctx, pts[i].leftDirection);
        var R = B2AE.AI.pt(ctx, pts[i].rightDirection);
        v.push(A);
        ti.push([L[0] - A[0], L[1] - A[1]]);
        to.push([R[0] - A[0], R[1] - A[1]]);
    }
    return { closed: p.closed, v: v, i: ti, o: to };
};

// style of a PathItem -> group descriptor (without paths)
B2AE.AI.style = function (p, opacity) {
    var g = { fill: null, stroke: null, sw: 0, cap: 1, join: 1, evenodd: false, op: opacity, unsupported: false };
    try {
        if (p.filled) {
            var f = B2AE.AI.rgb(p.fillColor);
            if (f === "unsupported") g.unsupported = true; else g.fill = f;
        }
        if (p.stroked && p.strokeWidth > 0) {
            var s = B2AE.AI.rgb(p.strokeColor);
            if (s === "unsupported") g.unsupported = true;
            else if (s) {
                g.stroke = s; g.sw = p.strokeWidth;
                var cap = String(p.strokeCap), join = String(p.strokeJoin);
                g.cap = cap.indexOf("ROUND") >= 0 ? 2 : (cap.indexOf("PROJECTING") >= 0 ? 3 : 1);
                g.join = join.indexOf("ROUND") >= 0 ? 2 : (join.indexOf("BEVEL") >= 0 ? 3 : 1);
                if (p.strokeDashes && p.strokeDashes.length) g.unsupported = true; // dashes -> raster
            }
        }
        g.evenodd = !!p.evenodd;
    } catch (e) { g.unsupported = true; }
    return g;
};

// Collect vector groups (top -> bottom) from an item. Returns false if the item
// contains something that cannot be expressed as an AE shape layer.
B2AE.AI.gather = function (ctx, item, groups, parentOp) {
    var op = parentOp * (item.opacity / 100);
    var g, i;
    switch (item.typename) {
        case "PathItem":
            if (item.guides) return true;
            if (item.clipping) return false;
            if (item.pathPoints.length < 2 && !item.closed) return true;
            g = B2AE.AI.style(item, op * 100);
            if (g.unsupported) return false;
            if (!g.fill && !g.stroke) return true; // invisible path
            g.paths = [B2AE.AI.pathData(ctx, item)];
            g.name = item.name || "Path";
            groups.push(g);
            return true;
        case "CompoundPathItem":
            if (!item.pathItems.length) return false;
            g = B2AE.AI.style(item.pathItems[0], op * 100);
            if (g.unsupported) return false;
            g.paths = [];
            for (i = 0; i < item.pathItems.length; i++) g.paths.push(B2AE.AI.pathData(ctx, item.pathItems[i]));
            g.name = item.name || "Compound Path";
            groups.push(g);
            return true;
        case "GroupItem":
            if (item.clipped) return false;
            for (i = 0; i < item.pageItems.length; i++) { // pageItems[0] = top
                if (item.pageItems[i].hidden) continue;
                if (!B2AE.AI.gather(ctx, item.pageItems[i], groups, op)) return false;
            }
            return true;
        default:
            return false;
    }
};

B2AE.AI.isNormalBlend = function (item) {
    try { return String(item.blendingMode).indexOf("NORMAL") >= 0; } catch (e) { return true; }
};

// Export one or several items to a PNG whose pixels sit exactly on the
// document's pixel grid (so AE places it with zero sub-pixel drift).
// Live effects (shadows, glows...) are expanded first so they are not cropped.
B2AE.AI.png = function (items, ctx, opts, folder, name) {
    var src = app.activeDocument;
    var s = opts.pngScale || 1, i;
    var srcVB = items[0].visibleBounds;
    var tmp = app.documents.add(src.documentColorSpace, Math.max(ctx.w, 10), Math.max(ctx.h, 10));
    var result = null;
    try {
        var dups = [];
        for (i = items.length - 1; i >= 0; i--) { // bottom -> top keeps stacking order
            var dp = items[i].duplicate(tmp.layers[0], ElementPlacement.PLACEATBEGINNING);
            try { dp.hidden = false; } catch (eHd) {}
            dups.push(dp);
        }
        // translation between the two documents' coordinate systems
        var dvb = dups[dups.length - 1].visibleBounds; // copy of items[0]
        var offX = srcVB[0] - dvb[0], offY = srcVB[1] - dvb[1];
        try {
            tmp.selection = null;
            for (i = 0; i < dups.length; i++) dups[i].selected = true;
            app.executeMenuCommand("expandStyle"); // Object > Expand Appearance
            tmp.selection = null;
        } catch (eX) {}
        var l = 1e9, t = -1e9, r = -1e9, b = 1e9, pis = tmp.layers[0].pageItems;
        for (i = 0; i < pis.length; i++) {
            var vb = pis[i].visibleBounds;
            l = Math.min(l, vb[0]); t = Math.max(t, vb[1]); r = Math.max(r, vb[2]); b = Math.min(b, vb[3]);
        }
        if (r - l > 0.01 && t - b > 0.01) {
            // to document pixels (top-left origin), snapped outward to the output pixel grid
            var x0 = Math.floor(((l + offX) - ctx.left) * s + 1e-6) / s;
            var x1 = Math.ceil(((r + offX) - ctx.left) * s - 1e-6) / s;
            var y0 = Math.floor((ctx.top - (t + offY)) * s + 1e-6) / s;
            var y1 = Math.ceil((ctx.top - (b + offY)) * s - 1e-6) / s;
            if (x1 - x0 < 1 / s) x1 = x0 + 1 / s;
            if (y1 - y0 < 1 / s) y1 = y0 + 1 / s;
            tmp.artboards[0].artboardRect = [
                ctx.left + x0 - offX, ctx.top - y0 - offY,
                ctx.left + x1 - offX, ctx.top - y1 - offY
            ];
            var file = B2AE.uniqueFile(folder, name, ".png");
            var eo = new ExportOptionsPNG24();
            eo.antiAliasing = true;
            eo.transparency = true;
            eo.artBoardClipping = true;
            eo.horizontalScale = s * 100;
            eo.verticalScale = s * 100;
            tmp.exportFile(file, ExportType.PNG24, eo);
            result = {
                type: "image", name: name, file: file.name,
                x: x0, y: y0, w: x1 - x0, h: y1 - y0, scale: s,
                opacity: 100, blend: "NORMAL"
            };
        }
    } finally {
        tmp.close(SaveOptions.DONOTSAVECHANGES);
        app.activeDocument = src;
    }
    return result;
};

B2AE.AI.text = function (tf, ctx) {
    var ca = tf.textRange.characterAttributes;
    try { if (tf.textRange.characters.length) ca = tf.textRange.characters[0].characterAttributes; } catch (e) {}
    var col = B2AE.AI.rgb(ca.fillColor);
    if (col === "unsupported" || !col) col = [0, 0, 0];
    var just = "LEFT";
    try {
        var j = String(tf.paragraphs[0].paragraphAttributes.justification);
        if (j.indexOf("CENTER") >= 0) just = "CENTER";
        else if (j.indexOf("RIGHT") >= 0) just = "RIGHT";
    } catch (e2) {}
    // rotation / scale from the frame matrix
    var rot = 0, sc = 1;
    try {
        var m = tf.matrix;
        sc = Math.sqrt(m.mValueA * m.mValueA + m.mValueB * m.mValueB);
        rot = -Math.atan2(m.mValueB, m.mValueA) * 180 / Math.PI;
        if (!(sc > 0)) sc = 1;
    } catch (e3) {}
    var size = ca.size * sc;
    var pos = null, contents = tf.contents;
    if (tf.kind == TextType.POINTTEXT) {
        pos = B2AE.AI.pt(ctx, tf.anchor);
    } else { // area text: convert a copy to point text -> exact baseline + real line breaks
        var dup = tf.duplicate(), pt = null;
        try {
            pt = dup.convertAreaObjectToPointObject();
            if (!pt || pt.typename !== "TextFrame") pt = dup;
            pos = B2AE.AI.pt(ctx, pt.anchor);
            contents = pt.contents;
        } catch (eA) {}
        try { (pt || dup).remove(); } catch (eR) {}
        try { dup.remove(); } catch (eR2) {}
        if (!pos) {
            var vb = tf.geometricBounds;
            pos = [vb[0] - ctx.left, ctx.top - vb[1] + size * 0.9];
            just = "LEFT";
        }
    }
    var it = {
        type: "text", name: tf.name || tf.contents.substr(0, 24),
        text: contents, font: "", size: size, color: col, just: just,
        x: pos[0], y: pos[1], rot: rot, tracking: 0, leading: 0,
        opacity: tf.opacity, blend: B2AE.blendName(tf.blendingMode)
    };
    try { it.font = ca.textFont.name; } catch (e4) {}
    try { it.tracking = ca.tracking; } catch (e5) {}
    try { if (!ca.autoLeading) it.leading = ca.leading * sc; } catch (e6) {}
    try { it.hScale = ca.horizontalScale; it.vScale = ca.verticalScale; } catch (e7) {}
    try { it.baselineShift = ca.baselineShift * sc; } catch (e8) {}
    return it;
};

B2AE.AI.shapeItem = function (name, groups, item) {
    return {
        type: "shape", name: name, groups: groups,
        opacity: 100, // item opacity is already folded into group opacity
        blend: B2AE.blendName(item.blendingMode)
    };
};

// Convert one item. Pushes into out (bottom -> top). Hidden items are kept
// (switched off in AE) when opts.includeHidden is set.
B2AE.AI.convert = function (item, ctx, opts, folder, out, notes) {
    var hid = false;
    try { hid = !!item.hidden; } catch (eH) {}
    if (hid && !opts.includeHidden) return;
    var n0 = out.length;
    B2AE.AI.convertInner(item, ctx, opts, folder, out, notes);
    if (hid) for (var k = n0; k < out.length; k++) out[k].hidden = true;
};

B2AE.AI.convertInner = function (item, ctx, opts, folder, out, notes) {
    var name = item.name || item.typename.replace("Item", "");
    var groups, ok, i;
    if (item.typename === "PathItem" && item.guides) return;

    if (item.typename === "TextFrame") {
        if (opts.textMode === "text") {
            if (item.kind == TextType.PATHTEXT) notes.push("pathtext-to-png:" + name);
            else { out.push(B2AE.AI.text(item, ctx)); return; }
        }
        if (opts.textMode === "shape") {
            var dup = item.duplicate();
            var outl = null;
            try { dup.hidden = false; } catch (eHd) {}
            try {
                outl = dup.createOutline();
                groups = [];
                ok = B2AE.AI.gather(ctx, outl, groups, 1);
                if (ok && groups.length) {
                    out.push(B2AE.AI.shapeItem(name || "Text outline", groups, item));
                    return;
                }
            } finally {
                try { (outl || dup).remove(); } catch (e) {}
            }
            notes.push("text-to-png:" + name);
        }
        var p0 = B2AE.AI.png([item], ctx, opts, folder, name || "Text");
        if (p0) out.push(p0);
        return;
    }

    if (item.typename === "GroupItem" && opts.groupMode === "precomp") {
        var g = B2AE.AI.groupToPrecomp(item, ctx, opts, folder, notes);
        if (g === "EMPTY") return;
        if (g) { out.push(g); return; }
        notes.push("clipgroup-to-png:" + name);
    }

    if (item.typename === "GroupItem" && opts.groupMode === "split" && !item.clipped) {
        for (i = item.pageItems.length - 1; i >= 0; i--) { // bottom -> top
            B2AE.AI.convert(item.pageItems[i], ctx, opts, folder, out, notes);
        }
        return;
    }

    var isVector = item.typename === "PathItem" || item.typename === "CompoundPathItem" ||
        (item.typename === "GroupItem" && opts.groupMode === "single");

    if (isVector && opts.vectorMode === "shape") {
        groups = [];
        ok = B2AE.AI.gather(ctx, item, groups, 1);
        if (ok && groups.length) { out.push(B2AE.AI.shapeItem(name, groups, item)); return; }
        if (ok && !groups.length) return; // nothing visible
        notes.push("vector-to-png:" + name);
    }
    var p = B2AE.AI.png([item], ctx, opts, folder, name);
    if (p) {
        // PNG already contains opacity / blending of the item itself? exportFile renders
        // the item as it looks, including opacity. Keep blend mode for AE.
        if (!B2AE.AI.isNormalBlend(item)) { p.blend = B2AE.blendName(item.blendingMode); }
        out.push(p);
    }
};

// GroupItem -> precomp item. A clipping group becomes a precomp with layer masks
// (exact vector clip). Returns null when the clip path is not a simple path.
B2AE.AI.groupToPrecomp = function (item, ctx, opts, folder, notes) {
    var sub = [], masks = null, i;
    if (item.clipped) {
        var clip = null;
        for (i = 0; i < item.pageItems.length; i++) {
            var pi = item.pageItems[i];
            if ((pi.typename === "PathItem" && pi.clipping) ||
                (pi.typename === "CompoundPathItem" && pi.pathItems.length && pi.pathItems[0].clipping)) { clip = pi; break; }
        }
        if (!clip) return null;
        masks = [];
        if (clip.typename === "PathItem") masks.push(B2AE.AI.pathData(ctx, clip));
        else for (i = 0; i < clip.pathItems.length; i++) masks.push(B2AE.AI.pathData(ctx, clip.pathItems[i]));
        for (i = item.pageItems.length - 1; i >= 0; i--) {
            if (item.pageItems[i] !== clip) B2AE.AI.convert(item.pageItems[i], ctx, opts, folder, sub, notes);
        }
    } else {
        for (i = item.pageItems.length - 1; i >= 0; i--) B2AE.AI.convert(item.pageItems[i], ctx, opts, folder, sub, notes);
    }
    if (!sub.length) return "EMPTY";
    return {
        type: "group", name: item.name || (item.clipped ? "Clip Group" : "Group"), items: sub, masks: masks,
        opacity: item.opacity, blend: B2AE.blendName(item.blendingMode)
    };
};

// children of an AI layer (page items + sub-layers), ordered bottom -> top.
// Page items keep their index order (index 0 = front). Sub-layers go above or
// below the page items depending on how their stacking positions compare.
B2AE.AI.layerChildren = function (layer) {
    var items = [], subs = [], i;
    for (i = layer.pageItems.length - 1; i >= 0; i--) items.push({ o: layer.pageItems[i], isLayer: false });
    for (i = layer.layers.length - 1; i >= 0; i--) subs.push({ o: layer.layers[i], isLayer: true });
    if (!items.length || !subs.length) return items.concat(subs);
    var subsOnTop = true;
    try {
        // compare the front-most sub-layer with the front-most and back-most page items
        var zs = layer.layers[0].zOrderPosition;
        var zFront = layer.pageItems[0].zOrderPosition, zBack = layer.pageItems[layer.pageItems.length - 1].zOrderPosition;
        if (zFront !== zBack) subsOnTop = (zFront > zBack) ? zs > zFront : zs < zFront;
    } catch (e) {}
    return subsOnTop ? items.concat(subs) : subs.concat(items);
};

B2AE.AI.wasHidden = function (layer, saved) {
    for (var i = 0; i < saved.length; i++) if (saved[i].l === layer) return !saved[i].visible;
    try { return !layer.visible; } catch (e) { return false; }
};

// convert a sub-layer (or top layer) and push it: precomp group or flat items
B2AE.AI.pushLayer = function (L, ctx, opts, folder, out, notes, saved) {
    var hid = B2AE.AI.wasHidden(L, saved);
    if (hid && !opts.includeHidden) return;
    if (opts.groupMode === "precomp") {
        var sub = [];
        B2AE.AI.convertLayer(L, ctx, opts, folder, sub, notes, saved);
        if (sub.length) {
            var g = { type: "group", name: L.name, items: sub, opacity: L.opacity, blend: B2AE.blendName(L.blendingMode) };
            if (hid) g.hidden = true;
            out.push(g);
        }
    } else {
        var n0 = out.length;
        B2AE.AI.convertLayer(L, ctx, opts, folder, out, notes, saved);
        if (hid) for (var k = n0; k < out.length; k++) out[k].hidden = true;
    }
};

B2AE.AI.convertLayer = function (layer, ctx, opts, folder, out, notes, saved) {
    var kids = B2AE.AI.layerChildren(layer);
    for (var i = 0; i < kids.length; i++) {
        var k = kids[i];
        try {
            if (!k.isLayer) B2AE.AI.convert(k.o, ctx, opts, folder, out, notes);
            else B2AE.AI.pushLayer(k.o, ctx, opts, folder, out, notes, saved);
        } catch (e) {
            notes.push("error:" + (k.o.name || "item") + " - " + e.toString());
        }
    }
};

// make every layer visible + unlocked while converting (restored afterwards)
B2AE.AI.unlockAll = function (layers, saved) {
    for (var i = 0; i < layers.length; i++) {
        saved.push({ l: layers[i], locked: layers[i].locked, visible: layers[i].visible });
        try { layers[i].visible = true; } catch (e0) {}
        try { layers[i].locked = false; } catch (e) {}
        B2AE.AI.unlockAll(layers[i].layers, saved);
    }
};

function B2AE_run(opts) {
    try {
        if (!app.documents.length) return B2AE.stringify({ ok: false, code: "NO_DOC" });
        var doc = app.activeDocument;
        if (opts.wholeFile && opts.fileMode === "native") return B2AE.AI.runNative(doc, opts);
        if (opts.wholeFile) return B2AE.AI.runWholeFile(doc, opts);
        var sel = doc.selection;
        if (!sel || !sel.length || sel.typename === "TextRange") {
            return B2AE.stringify({ ok: false, code: "NO_SELECTION" });
        }
        var items = [];
        for (var i = 0; i < sel.length; i++) items.push(sel[i]); // sel[0] = top-most
        var ctx = B2AE.AI.ctx(doc);
        var folder = B2AE.makePkgFolder(doc.name);
        var pkg = {
            source: "illustrator", docName: doc.name.replace(/\.[^.]+$/, ""),
            docW: ctx.w, docH: ctx.h, opts: opts, items: []
        };
        var notes = [];

        if (opts.mergeAll) {
            var one = B2AE.AI.png(items, ctx, opts, folder, pkg.docName + "_merged");
            if (one) pkg.items.push(one);
        } else {
            for (var j = items.length - 1; j >= 0; j--) { // bottom -> top
                try {
                    B2AE.AI.convert(items[j], ctx, opts, folder, pkg.items, notes);
                } catch (e) {
                    notes.push("error:" + (items[j].name || items[j].typename) + " - " + e.toString());
                }
            }
        }
        try { doc.selection = items; } catch (e2) {}
        return B2AE.finish(pkg, folder, notes);
    } catch (err) {
        return B2AE.stringify({ ok: false, code: "SCRIPT_ERROR", detail: err.toString() + " (line " + err.line + ")" });
    }
}

B2AE.AI.runWholeFile = function (doc, opts) {
    opts.comp = "new";
    opts.align = "topleft";
    var ctx = B2AE.AI.ctx(doc);
    var folder = B2AE.makePkgFolder(doc.name);
    var pkg = {
        source: "illustrator", docName: doc.name.replace(/\.[^.]+$/, ""),
        docW: ctx.w, docH: ctx.h, opts: opts, items: []
    };
    var notes = [], saved = [], sel = null;
    try { sel = doc.selection; } catch (e0) {}
    B2AE.AI.unlockAll(doc.layers, saved);
    try {
        for (var i = doc.layers.length - 1; i >= 0; i--) { // bottom -> top
            var L = doc.layers[i];
            try { B2AE.AI.pushLayer(L, ctx, opts, folder, pkg.items, notes, saved); }
            catch (e1) { notes.push("error:" + L.name + " - " + e1.toString()); }
        }
    } finally {
        for (var j = saved.length - 1; j >= 0; j--) {
            try { saved[j].l.visible = saved[j].visible; } catch (e2) {}
            try { saved[j].l.locked = saved[j].locked; } catch (e3) {}
        }
        try { if (sel) doc.selection = sel; } catch (e3) {}
    }
    return B2AE.finish(pkg, folder, notes);
};

// Make top-level functions global (this file is loaded with $.evalFile from inside B2AE_init)
$.global.B2AE_run = B2AE_run;

// Whole file, AE-native: AE imports the saved .ai like File > Import (Composition - Retain Layer Sizes)
B2AE.AI.runNative = function (doc, opts) {
    var path = null;
    try { if (doc.saved && doc.fullName && doc.fullName.exists) path = doc.fullName.fsName; } catch (e) {}
    if (!path) return B2AE.stringify({ ok: false, code: "NEED_SAVE" });
    var ctx = B2AE.AI.ctx(doc);
    var folder = B2AE.makePkgFolder(doc.name);
    var pkg = {
        source: "illustrator", docName: doc.name.replace(/\.[^.]+$/, ""),
        docW: ctx.w, docH: ctx.h, opts: opts,
        items: [{ type: "native", kind: "ai", path: path, toShapes: opts.vectorMode === "shape" }]
    };
    return B2AE.finish(pkg, folder, []);
};
