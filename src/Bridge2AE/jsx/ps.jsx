// Bridge2AE - Photoshop side
// Package item order: layers BOTTOM -> TOP. Shape "groups" TOP -> BOTTOM.

B2AE.PS = {};

function cTID(s) { return charIDToTypeID(s); }
function sTID(s) { return stringIDToTypeID(s); }

B2AE.PS.selectedIDs = function () {
    var ids = [];
    var ref = new ActionReference();
    ref.putProperty(cTID("Prpr"), sTID("targetLayersIDs"));
    ref.putEnumerated(cTID("Dcmn"), cTID("Ordn"), cTID("Trgt"));
    var d = executeActionGet(ref);
    if (d.hasKey(sTID("targetLayersIDs"))) {
        var list = d.getList(sTID("targetLayersIDs"));
        for (var i = 0; i < list.length; i++) ids.push(list.getReference(i).getIdentifier());
    }
    if (!ids.length) { try { ids.push(app.activeDocument.activeLayer.id); } catch (e) {} }
    return ids;
};

B2AE.PS.desc = function (id) {
    var r = new ActionReference();
    r.putIdentifier(cTID("Lyr "), id);
    return executeActionGet(r);
};

B2AE.PS.select = function (id, add) {
    var r = new ActionReference();
    r.putIdentifier(cTID("Lyr "), id);
    var d = new ActionDescriptor();
    d.putReference(cTID("null"), r);
    if (add) d.putEnumerated(sTID("selectionModifier"), sTID("selectionModifierType"), sTID("addToSelection"));
    d.putBoolean(cTID("MkVs"), false);
    executeAction(cTID("slct"), d, DialogModes.NO);
};

B2AE.PS.selectMany = function (ids) {
    for (var i = 0; i < ids.length; i++) { try { B2AE.PS.select(ids[i], i > 0); } catch (e) {} }
};

B2AE.PS.layerById = function (id) {
    B2AE.PS.select(id, false);
    return app.activeDocument.activeLayer;
};

B2AE.PS.color = function (c) {
    // ActionDescriptor colour -> [r,g,b] 0..1 or null
    try {
        if (c.hasKey(cTID("Rd  "))) {
            return [c.getDouble(cTID("Rd  ")) / 255, c.getDouble(cTID("Grn ")) / 255, c.getDouble(cTID("Bl  ")) / 255];
        }
        if (c.hasKey(sTID("redFloat"))) {
            return [c.getDouble(sTID("redFloat")), c.getDouble(sTID("greenFloat")), c.getDouble(sTID("blueFloat"))];
        }
        if (c.hasKey(cTID("Gry "))) { var g = 1 - c.getDouble(cTID("Gry ")) / 100; return [g, g, g]; }
        if (c.hasKey(cTID("Blck"))) {
            var k = 1 - c.getDouble(cTID("Blck")) / 100;
            return [(1 - c.getDouble(cTID("Cyn ")) / 100) * k, (1 - c.getDouble(cTID("Mgnt")) / 100) * k, (1 - c.getDouble(cTID("Ylw ")) / 100) * k];
        }
    } catch (e) {}
    return null;
};

B2AE.PS.isAdjustment = function (layer) {
    var names = ["BRIGHTNESSCONTRAST", "CHANNELMIXER", "COLORBALANCE", "CURVES", "GRADIENTMAP", "HUESATURATION",
        "INVERSION", "LEVELS", "POSTERIZE", "SELECTIVECOLOR", "THRESHOLD", "PHOTOFILTER", "BLACKANDWHITE",
        "EXPOSURE", "VIBRANCE", "COLORLOOKUP"];
    var k = String(layer.kind);
    for (var i = 0; i < names.length; i++) if (k === "LayerKind." + names[i]) return true;
    return false;
};

B2AE.PS.hasFX = function (d) {
    try {
        if (!d.hasKey(sTID("layerEffects"))) return false;
        if (d.hasKey(sTID("layerFXVisible")) && !d.getBoolean(sTID("layerFXVisible"))) return false;
        return true;
    } catch (e) { return false; }
};

B2AE.PS.hasUserMask = function (d) {
    try { return d.hasKey(sTID("hasUserMask")) && d.getBoolean(sTID("hasUserMask")); } catch (e) { return false; }
};

B2AE.PS.hasVectorMask = function (d) {
    try { return d.hasKey(sTID("hasVectorMask")) && d.getBoolean(sTID("hasVectorMask")); } catch (e) { return false; }
};

B2AE.PS.bounds = function (layer) {
    var b;
    try { b = layer.boundsNoEffects; } catch (e) { b = layer.bounds; }
    return [b[0].as("px"), b[1].as("px"), b[2].as("px"), b[3].as("px")];
};

// ---------- layer styles ----------
B2AE.PS.STYLE_SUPPORTED = { dropShadow: 1, innerShadow: 1, outerGlow: 1, innerGlow: 1, bevelEmboss: 1, chromeFX: 1, solidFill: 1, frameFX: 1 };

B2AE.PS.globalLight = function () {
    var g = { angle: 120, altitude: 30 };
    try {
        var r = new ActionReference();
        r.putProperty(cTID("Prpr"), sTID("globalAngle"));
        r.putEnumerated(cTID("Dcmn"), cTID("Ordn"), cTID("Trgt"));
        var o = executeActionGet(r).getObjectValue(sTID("globalAngle"));
        g.angle = o.getUnitDoubleValue(sTID("globalLightingAngle"));
        g.altitude = o.getUnitDoubleValue(sTID("globalAltitude"));
    } catch (e) {}
    return g;
};

B2AE.PS.fxEnabled = function (e) {
    try { if (e.hasKey(sTID("enabled")) && !e.getBoolean(sTID("enabled"))) return false; } catch (x) {}
    try { if (e.hasKey(sTID("present")) && !e.getBoolean(sTID("present"))) return false; } catch (x2) {}
    return true;
};

B2AE.PS.readEffect = function (type, e, scale, light, doc) {
    var props = {}, enums = {};
    for (var i = 0; i < e.count; i++) {
        var k = e.getKey(i), name = typeIDToStringID(k), t = e.getType(k);
        try {
            if (t == DescValueType.BOOLEANTYPE) props[name] = e.getBoolean(k) ? 1 : 0;
            else if (t == DescValueType.UNITDOUBLE) {
                var v = e.getUnitDoubleValue(k), ut = typeIDToStringID(e.getUnitDoubleType(k));
                if (ut === "pointsUnit") v = v * doc.resolution / 72 * scale;
                else if (ut === "pixelsUnit") v = v * scale;
                props[name] = v;
            } else if (t == DescValueType.DOUBLETYPE || t == DescValueType.INTEGERTYPE) props[name] = e.getDouble ? Number(t == DescValueType.INTEGERTYPE ? e.getInteger(k) : e.getDouble(k)) : 0;
            else if (t == DescValueType.OBJECTTYPE && /olor/.test(name)) {
                var c = B2AE.PS.color(e.getObjectValue(k));
                if (c) props[name] = c;
            } else if (t == DescValueType.ENUMERATEDTYPE) enums[name] = typeIDToStringID(e.getEnumerationValue(k));
        } catch (err) {}
    }
    if (props.useGlobalAngle) { // AE's global light differs from the PSD's: use the PSD angle explicitly
        props.useGlobalAngle = 0;
        props.localLightingAngle = light.angle;
        if (type === "bevelEmboss") props.localLightingAltitude = light.altitude;
    }
    delete props.enabled; delete props.present; delete props.showInDialog;
    return { type: type, props: props, enums: enums };
};

// -> null | { list: [...], unsupported: [...] }
B2AE.PS.readStyles = function (d, doc) {
    if (!B2AE.PS.hasFX(d)) return null;
    var fx = d.getObjectValue(sTID("layerEffects"));
    try { if (fx.hasKey(sTID("masterFXSwitch")) && !fx.getBoolean(sTID("masterFXSwitch"))) return null; } catch (e0) {}
    var scale = 1;
    try { if (fx.hasKey(sTID("scale"))) scale = fx.getUnitDoubleValue(sTID("scale")) / 100; } catch (e1) {}
    var light = B2AE.PS.globalLight();
    var keys = {}, i, j;
    for (i = 0; i < fx.count; i++) keys[typeIDToStringID(fx.getKey(i))] = fx.getKey(i);
    var res = { list: [], unsupported: [] };
    for (var name in keys) {
        if (!keys.hasOwnProperty(name) || name === "scale" || name === "masterFXSwitch") continue;
        var base = name.replace(/Multi$/, "");
        if (base !== name || !keys[base + "Multi"]) {
            var found = [];
            var t = fx.getType(keys[name]);
            if (t == DescValueType.LISTTYPE) {
                var L = fx.getList(keys[name]);
                for (j = 0; j < L.count; j++) { var o = L.getObjectValue(j); if (B2AE.PS.fxEnabled(o)) found.push(o); }
            } else if (t == DescValueType.OBJECTTYPE) {
                var o2 = fx.getObjectValue(keys[name]);
                if (B2AE.PS.fxEnabled(o2)) found.push(o2);
            }
            if (!found.length) continue;
            if (!B2AE.PS.STYLE_SUPPORTED[base]) { res.unsupported.push(base); continue; }
            if (found.length > 1) res.unsupported.push(base + " x" + found.length);
            var eff = B2AE.PS.readEffect(base, found[0], scale, light, doc);
            if (base === "frameFX" && eff.enums.paintType && eff.enums.paintType !== "solidColor") { res.unsupported.push("frameFX gradient"); continue; }
            res.list.push(eff);
        }
    }
    if (!res.list.length && !res.unsupported.length) return null;
    return res;
};

// remove the layer style of a layer (used on the temporary export copy only)
B2AE.PS.clearStyle = function (id) {
    try {
        var d = new ActionDescriptor(), r = new ActionReference();
        r.putIdentifier(cTID("Lyr "), id);
        d.putReference(cTID("null"), r);
        executeAction(sTID("disableLayerStyle"), d, DialogModes.NO);
    } catch (e) {}
    try { return !B2AE.PS.hasFX(B2AE.PS.desc(id)); } catch (e2) { return false; }
};

// Shape layer (solid colour fill + vector mask) -> shape item, or null
B2AE.PS.shape = function (layer, doc) {
    var d = B2AE.PS.desc(layer.id);
    if (!(d.hasKey(sTID("hasVectorMask")) && d.getBoolean(sTID("hasVectorMask")))) return null;

    var g = { fill: null, stroke: null, sw: 0, cap: 1, join: 1, evenodd: false, op: layer.fillOpacity, paths: [] };
    var fillEnabled = true;
    if (d.hasKey(sTID("adjustment"))) {
        var adj = d.getList(sTID("adjustment")).getObjectValue(0);
        if (!adj.hasKey(sTID("color"))) return null; // gradient / pattern fill -> raster
        g.fill = B2AE.PS.color(adj.getObjectValue(sTID("color")));
        if (!g.fill) return null;
    } else return null;

    if (d.hasKey(sTID("AGMStrokeStyleInfo"))) {
        var s = d.getObjectValue(sTID("AGMStrokeStyleInfo"));
        try { fillEnabled = s.getBoolean(sTID("fillEnabled")); } catch (e) {}
        try {
            if (s.getBoolean(sTID("strokeEnabled"))) {
                var sw = s.getUnitDoubleValue(sTID("strokeStyleLineWidth"));
                if (s.getUnitDoubleType(sTID("strokeStyleLineWidth")) == cTID("#Pnt")) sw = sw * doc.resolution / 72;
                var sc = s.getObjectValue(sTID("strokeStyleContent"));
                if (!sc.hasKey(sTID("color"))) return null;
                g.stroke = B2AE.PS.color(sc.getObjectValue(sTID("color")));
                g.sw = sw;
                var cap = typeIDToStringID(s.getEnumerationValue(sTID("strokeStyleLineCapType")));
                var join = typeIDToStringID(s.getEnumerationValue(sTID("strokeStyleLineJoinType")));
                g.cap = cap.indexOf("Round") >= 0 ? 2 : (cap.indexOf("Square") >= 0 ? 3 : 1);
                g.join = join.indexOf("Round") >= 0 ? 2 : (join.indexOf("Bevel") >= 0 ? 3 : 1);
                var al = typeIDToStringID(s.getEnumerationValue(sTID("strokeStyleLineAlignment")));
                g.strokeAlign = al.indexOf("Inside") >= 0 ? "inside" : (al.indexOf("Outside") >= 0 ? "outside" : "center");
            }
        } catch (e2) {}
    }
    if (!fillEnabled) g.fill = null;

    // vector mask path of the active layer
    B2AE.PS.select(layer.id, false);
    var vm = null;
    for (var i = 0; i < doc.pathItems.length; i++) {
        if (doc.pathItems[i].kind == PathKind.VECTORMASK) { vm = doc.pathItems[i]; break; }
    }
    if (!vm) return null;

    var minX = 1e9, maxX = -1e9;
    for (var sp = 0; sp < vm.subPathItems.length; sp++) {
        var sub = vm.subPathItems[sp];
        try {
            var op = String(sub.operation);
            if (op.indexOf("SUBTRACT") >= 0 || op.indexOf("XOR") >= 0 || op.indexOf("INTERSECT") >= 0) g.evenodd = true;
        } catch (e3) {}
        var v = [], ti = [], to = [];
        for (var p = 0; p < sub.pathPoints.length; p++) {
            var pp = sub.pathPoints[p];
            var A = pp.anchor, L = pp.leftDirection, R = pp.rightDirection;
            v.push([A[0], A[1]]);
            ti.push([L[0] - A[0], L[1] - A[1]]);
            to.push([R[0] - A[0], R[1] - A[1]]);
            if (A[0] < minX) minX = A[0];
            if (A[0] > maxX) maxX = A[0];
        }
        g.paths.push({ closed: sub.closed, v: v, i: ti, o: to });
    }
    if (!g.paths.length) return null;

    // Path coordinates can come back in points instead of pixels when the
    // document is not 72 ppi. Compare with layer bounds and fix the scale.
    var f = doc.resolution / 72;
    if (Math.abs(f - 1) > 0.01) {
        var lb = B2AE.PS.bounds(layer);
        var lw = lb[2] - lb[0], pw = maxX - minX;
        if (pw > 0 && Math.abs(pw * f - lw) < Math.abs(pw - lw)) {
            for (var a = 0; a < g.paths.length; a++) {
                var P = g.paths[a];
                for (var b = 0; b < P.v.length; b++) {
                    P.v[b] = [P.v[b][0] * f, P.v[b][1] * f];
                    P.i[b] = [P.i[b][0] * f, P.i[b][1] * f];
                    P.o[b] = [P.o[b][0] * f, P.o[b][1] * f];
                }
            }
        }
    }
    return {
        type: "shape", name: layer.name, groups: [g],
        opacity: layer.opacity, blend: B2AE.blendName(layer.blendMode)
    };
};

B2AE.PS.text = function (layer, doc) {
    var ti = layer.textItem;
    var it = {
        type: "text", name: layer.name, text: ti.contents, font: "", size: 12, color: [0, 0, 0],
        just: "LEFT", x: 0, y: 0, rot: 0, tracking: 0, leading: 0,
        opacity: layer.opacity, blend: B2AE.blendName(layer.blendMode)
    };
    try { it.font = ti.font; } catch (e) {}
    try { it.color = [ti.color.rgb.red / 255, ti.color.rgb.green / 255, ti.color.rgb.blue / 255]; } catch (e1) {}
    var size = 12;
    try { size = Number(ti.size.as("px")); } catch (e2) { try { size = Number(ti.size); } catch (e2b) {} }
    // transform (scale / rotation) from the text descriptor
    var sc = 1;
    try {
        var tk = B2AE.PS.desc(layer.id).getObjectValue(sTID("textKey"));
        if (tk.hasKey(sTID("transform"))) {
            var tr = tk.getObjectValue(sTID("transform"));
            var xx = tr.getDouble(sTID("xx")), xy = tr.getDouble(sTID("xy"));
            sc = Math.sqrt(xx * xx + xy * xy);
            it.rot = Math.atan2(xy, xx) * 180 / Math.PI;
            if (!(sc > 0)) sc = 1;
        }
    } catch (e3) {}
    it.size = size * sc;
    try {
        var j = String(ti.justification);
        if (j.indexOf("CENTER") >= 0) it.just = "CENTER";
        else if (j.indexOf("RIGHT") >= 0) it.just = "RIGHT";
    } catch (e4) {}
    try { it.tracking = ti.tracking; } catch (e5) {}
    try { if (!ti.useAutoLeading) it.leading = Number(ti.leading.as("px")) * sc; } catch (e6) {}
    try { it.hScale = Number(ti.horizontalScale); it.vScale = Number(ti.verticalScale); } catch (e6b) {}
    try { it.baselineShift = Number(ti.baselineShift.as("px")) * sc; } catch (e6c) {}
    var srcTi = ti, dup = null;
    try {
        if (ti.kind == TextType.PARAGRAPHTEXT) {
            // Paragraph text: a point-text copy gives the exact first baseline and the real line breaks
            dup = layer.duplicate();
            dup.textItem.kind = TextType.POINTTEXT;
            srcTi = dup.textItem;
            it.text = srcTi.contents;
        }
        it.x = Number(srcTi.position[0].as("px"));
        it.y = Number(srcTi.position[1].as("px"));
    } catch (e7) {
        var bb = B2AE.PS.bounds(layer);
        it.x = bb[0]; it.y = bb[3];
    }
    if (dup) { try { dup.remove(); } catch (e8) {} }
    it.text = String(it.text).replace(/\n/g, "\r");
    return it;
};

// Duplicate the given layers into a new document, merge, crop, save PNG.
B2AE.PS.png = function (ids, doc, folder, name, keepBlend, stripFx) {
    B2AE.PS.selectMany(ids);
    var d = new ActionDescriptor();
    var r = new ActionReference();
    r.putClass(cTID("Dcmn"));
    d.putReference(cTID("null"), r);
    d.putString(cTID("Nm  "), "B2AE_tmp");
    var r2 = new ActionReference();
    r2.putEnumerated(cTID("Lyr "), cTID("Ordn"), cTID("Trgt"));
    d.putReference(cTID("Usng"), r2);
    executeAction(cTID("Mk  "), d, DialogModes.NO);
    var tmp = app.activeDocument;
    var result = null;
    try {
        // make every top-level layer visible (source layer may be hidden)
        for (var i = 0; i < tmp.layers.length; i++) { try { tmp.layers[i].visible = true; } catch (e) {} }
        // blend mode is re-applied in AE, so render the layer as Normal here
        if (keepBlend && ids.length === 1) { try { tmp.layers[0].blendMode = BlendMode.NORMAL; } catch (e0) {} }
        // also opacity: applied in AE
        var single = ids.length === 1;
        var op = 100;
        if (single) { try { op = tmp.layers[0].opacity; tmp.layers[0].opacity = 100; } catch (e1) {} }
        var fxStripped = false;
        if (stripFx && single) {
            // layer styles are rebuilt as live AE layer styles: export the content only
            try { tmp.activeLayer = tmp.layers[0]; } catch (eA) {}
            try { tmp.layers[0].fillOpacity = 100; } catch (eF) {}
            fxStripped = B2AE.PS.clearStyle(tmp.layers[0].id);
        }
        // merge into a single pixel layer (adds an empty layer so merge always works)
        tmp.artLayers.add();
        try { tmp.mergeVisibleLayers(); } catch (e2) {}
        var L = tmp.activeLayer;
        var b = [L.bounds[0].as("px"), L.bounds[1].as("px"), L.bounds[2].as("px"), L.bounds[3].as("px")];
        if (b[2] - b[0] >= 1 && b[3] - b[1] >= 1) {
            tmp.crop([UnitValue(b[0], "px"), UnitValue(b[1], "px"), UnitValue(b[2], "px"), UnitValue(b[3], "px")]);
            var file = B2AE.uniqueFile(folder, name, ".png");
            var o = new PNGSaveOptions();
            o.compression = 4;
            o.interlaced = false;
            tmp.saveAs(file, o, true, Extension.LOWERCASE);
            result = { type: "image", name: name, file: file.name, x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1], scale: 1, opacity: op, blend: "NORMAL", fxStripped: fxStripped };
        }
    } finally {
        tmp.close(SaveOptions.DONOTSAVECHANGES);
        app.activeDocument = doc;
    }
    return result;
};

// Convert text layer -> temporary shape layer, read it, delete it
B2AE.PS.textToShape = function (layer, doc) {
    var dup = layer.duplicate();
    var res = null;
    try {
        B2AE.PS.select(dup.id, false);
        var d = new ActionDescriptor();
        var r = new ActionReference();
        r.putClass(sTID("contentLayer"));
        d.putReference(cTID("null"), r);
        var r2 = new ActionReference();
        r2.putEnumerated(cTID("TxLr"), cTID("Ordn"), cTID("Trgt"));
        d.putReference(cTID("Usng"), r2);
        executeAction(cTID("Mk  "), d, DialogModes.NO);
        var shp = doc.activeLayer;
        res = B2AE.PS.shape(shp, doc);
        if (res) { res.name = layer.name; res.opacity = layer.opacity; res.blend = B2AE.blendName(layer.blendMode); }
        shp.remove();
    } catch (e) {
        try { dup.remove(); } catch (e2) {}
    }
    return res;
};

B2AE.PS.isShapeLayer = function (layer) {
    try {
        if (String(layer.kind) !== "LayerKind.SOLIDFILL") return false;
        var d = B2AE.PS.desc(layer.id);
        return d.hasKey(sTID("hasVectorMask")) && d.getBoolean(sTID("hasVectorMask"));
    } catch (e) { return false; }
};

B2AE.PS.convert = function (layer, doc, opts, folder, out, notes) {
    var name = layer.name;
    var d = B2AE.PS.desc(layer.id);
    var bakeFx = opts.exactFx === true;      // true: merge layer styles into PNG pixels
    var hidden = !layer.visible;
    var item = null, i, n0 = out.length;
    var styles = bakeFx ? null : B2AE.PS.readStyles(d, doc);
    if (styles && styles.unsupported.length) notes.push("style-partial:" + name + " (" + styles.unsupported.join(", ") + ")");
    if (styles && !styles.list.length) styles = null;
    var fillOp = 100;
    try { fillOp = layer.fillOpacity; } catch (eFo) {}

    function finish(it) {
        if (!it) return;
        if (hidden) it.hidden = true;
        try { if (layer.grouped) it.clip = true; } catch (eG) {} // clipping mask -> AE track matte
        out.push(it);
    }

    if (layer.typename === "LayerSet") {
        var gMode = opts.groupMode;
        if (gMode === "single") gMode = "precomp"; // not available in PS
        if (gMode === "split" || gMode === "precomp") {
            var masked = B2AE.PS.hasUserMask(d) || B2AE.PS.hasVectorMask(d);
            if (gMode === "precomp" && (masked || (bakeFx && B2AE.PS.hasFX(d)))) {
                notes.push("group-to-png:" + name);
            } else {
                var target = out, sub = [];
                if (gMode === "precomp") target = sub;
                for (i = layer.layers.length - 1; i >= 0; i--) { // bottom -> top
                    var child = layer.layers[i];
                    if (!child.visible && !opts.includeHidden) continue;
                    var c0 = target.length;
                    B2AE.PS.convert(child, doc, opts, folder, target, notes);
                    if (hidden && gMode === "split") for (var h = c0; h < target.length; h++) target[h].hidden = true;
                }
                if (gMode === "precomp" && sub.length) {
                    var bm = String(layer.blendMode);
                    var g = {
                        type: "group", name: name, items: sub, opacity: layer.opacity,
                        blend: B2AE.blendName(bm), passThrough: bm.indexOf("PASSTHROUGH") >= 0
                    };
                    if (styles) { g.styles = styles; g.fillOpacity = fillOp; g.passThrough = false; }
                    finish(g);
                }
                return;
            }
        }
        item = B2AE.PS.png([layer.id], doc, folder, name, true, false);
        if (item) item.blend = B2AE.blendName(layer.blendMode);
        finish(item);
        return;
    }
    if (B2AE.PS.isAdjustment(layer)) { notes.push("skip-adjustment:" + name); return; }

    var userMask = B2AE.PS.hasUserMask(d);
    var baked = bakeFx && B2AE.PS.hasFX(d);
    if (layer.kind == LayerKind.TEXT) {
        if (opts.textMode !== "png" && (baked || userMask || B2AE.PS.hasVectorMask(d))) notes.push("styled-to-png:" + name);
        else if (opts.textMode === "text") item = B2AE.PS.text(layer, doc);
        else if (opts.textMode === "shape") {
            item = B2AE.PS.textToShape(layer, doc);
            if (!item) notes.push("text-to-png:" + name);
        }
        if (item && fillOp < 100) {
            if (styles) { /* fill opacity set on the AE layer style */ }
            else item.opacity = (item.opacity === undefined ? 100 : item.opacity) * fillOp / 100;
        }
    } else if (opts.vectorMode === "shape" && B2AE.PS.isShapeLayer(layer)) {
        if (baked || userMask) notes.push("styled-to-png:" + name);
        else {
            item = B2AE.PS.shape(layer, doc);
            if (!item) notes.push("vector-to-png:" + name);
            else if (styles) item.groups[0].op = 100; // fill opacity -> AE Blending Options
        }
    }
    if (!item) {
        item = B2AE.PS.png([layer.id], doc, folder, name, true, !!styles);
        if (item) {
            item.blend = B2AE.blendName(layer.blendMode);
            if (styles && !item.fxStripped) { // could not strip: styles are already in the pixels
                styles = null;
                notes.push("style-baked:" + name);
            }
        }
    }
    if (item && styles) { item.styles = styles; item.fillOpacity = fillOp; }
    finish(item);
};

function B2AE_run(opts) {
    var prefs = null;
    try {
        if (!app.documents.length) return B2AE.stringify({ ok: false, code: "NO_DOC" });
        var doc = app.activeDocument;
        prefs = { ru: app.preferences.rulerUnits, tu: app.preferences.typeUnits };
        app.preferences.rulerUnits = Units.PIXELS;
        app.preferences.typeUnits = TypeUnits.PIXELS;

        var ids = B2AE.PS.selectedIDs();
        if (!ids.length && !opts.wholeFile) return B2AE.stringify({ ok: false, code: "NO_SELECTION" });
        // sort bottom -> top using itemIndex
        var arr = [];
        for (var i = 0; i < ids.length; i++) {
            var idx = 0;
            try { idx = B2AE.PS.desc(ids[i]).getInteger(sTID("itemIndex")); } catch (e) {}
            arr.push({ id: ids[i], idx: idx });
        }
        arr.sort(function (a, b) { return a.idx - b.idx; });

        var folder = B2AE.makePkgFolder(doc.name);
        var pkg = {
            source: "photoshop", docName: doc.name.replace(/\.[^.]+$/, ""),
            docW: doc.width.as("px"), docH: doc.height.as("px"), opts: opts, items: []
        };
        var notes = [];

        if (opts.wholeFile) {
            opts.comp = "new"; opts.align = "topleft";
            for (var w = doc.layers.length - 1; w >= 0; w--) { // bottom -> top
                var L = doc.layers[w];
                if (!L.visible && !opts.includeHidden) continue;
                try { B2AE.PS.convert(L, doc, opts, folder, pkg.items, notes); }
                catch (eW) { notes.push("error:" + L.name + " - " + eW.toString()); }
            }
        } else if (opts.mergeAll) {
            var sorted = [];
            for (var s = 0; s < arr.length; s++) sorted.push(arr[s].id);
            var one = B2AE.PS.png(sorted, doc, folder, pkg.docName + "_merged", false);
            if (one) pkg.items.push(one);
        } else {
            for (var k = 0; k < arr.length; k++) {
                var layer = null;
                try {
                    layer = B2AE.PS.layerById(arr[k].id);
                    B2AE.PS.convert(layer, doc, opts, folder, pkg.items, notes);
                } catch (e2) {
                    notes.push("error:" + (layer ? layer.name : arr[k].id) + " - " + e2.toString());
                }
            }
        }
        if (ids.length) B2AE.PS.selectMany(ids);
        return B2AE.finish(pkg, folder, notes);
    } catch (err) {
        return B2AE.stringify({ ok: false, code: "SCRIPT_ERROR", detail: err.toString() + " (line " + err.line + ")" });
    } finally {
        if (prefs) {
            try { app.preferences.rulerUnits = prefs.ru; app.preferences.typeUnits = prefs.tu; } catch (e3) {}
        }
    }
}

// Make top-level functions global (this file is loaded with $.evalFile from inside B2AE_init)
$.global.cTID = cTID;
$.global.sTID = sTID;
$.global.B2AE_run = B2AE_run;
