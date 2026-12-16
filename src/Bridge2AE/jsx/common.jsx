// Bridge2AE - shared helpers for Photoshop / Illustrator (ExtendScript, ES3)

var B2AE = $.global.B2AE || {};
$.global.B2AE = B2AE;

// ---------- JSON (ExtendScript has no native JSON) ----------
B2AE.stringify = function (v) {
    var t = typeof v;
    if (v === null || v === undefined) return "null";
    if (t === "number") return isFinite(v) ? String(Math.round(v * 10000) / 10000) : "0";
    if (t === "boolean") return v ? "true" : "false";
    if (t === "string") {
        return '"' + v.replace(/\\/g, "\\\\").replace(/"/g, '\\"')
            .replace(/\r/g, "\\r").replace(/\n/g, "\\n").replace(/\t/g, "\\t")
            .replace(new RegExp("[\\u0000-\\u001f\\u2028\\u2029]", "g"), function (c) {
                var h = c.charCodeAt(0).toString(16);
                return "\\u" + ("0000" + h).slice(-4);
            }) + '"';
    }
    if (v instanceof Array) {
        var a = [];
        for (var i = 0; i < v.length; i++) a.push(B2AE.stringify(v[i]));
        return "[" + a.join(",") + "]";
    }
    var parts = [];
    for (var k in v) {
        if (v.hasOwnProperty(k) && typeof v[k] !== "function") {
            parts.push(B2AE.stringify(String(k)) + ":" + B2AE.stringify(v[k]));
        }
    }
    return "{" + parts.join(",") + "}";
};

// ---------- files ----------
B2AE.writeText = function (file, str) {
    file.encoding = "UTF-8";
    file.lineFeed = "Unix";
    if (!file.open("w")) throw new Error("Cannot write " + file.fsName);
    file.write(str);
    file.close();
};

B2AE.readText = function (file) {
    file.encoding = "UTF-8";
    if (!file.open("r")) throw new Error("Cannot read " + file.fsName);
    var s = file.read();
    file.close();
    return s.replace(/^\uFEFF/, "");
};

B2AE.safeName = function (s) {
    s = String(s || "item").replace(/\.[^.\/\\]{1,5}$/, "");
    s = s.replace(/[\\\/:*?"<>|\r\n\t]/g, "_").replace(/^\s+|\s+$/g, "");
    if (s.length > 40) s = s.substr(0, 40);
    return s || "item";
};

B2AE.pad = function (n, len) {
    var s = String(n);
    while (s.length < (len || 2)) s = "0" + s;
    return s;
};

// Package folder: ~/Documents/Bridge2AE/<doc>_<timestamp>/  (kept, not temp,
// so imported PNG footage never goes missing in AE)
B2AE.makePkgFolder = function (docName) {
    var root = new Folder(Folder.myDocuments.fsName + "/Bridge2AE");
    if (!root.exists) root.create();
    var d = new Date();
    var stamp = d.getFullYear() + B2AE.pad(d.getMonth() + 1) + B2AE.pad(d.getDate()) + "_" +
        B2AE.pad(d.getHours()) + B2AE.pad(d.getMinutes()) + B2AE.pad(d.getSeconds());
    var f = new Folder(root.fsName + "/" + B2AE.safeName(docName) + "_" + stamp);
    var n = 1;
    while (f.exists) { f = new Folder(root.fsName + "/" + B2AE.safeName(docName) + "_" + stamp + "_" + (n++)); }
    f.create();
    return f;
};

B2AE.uniqueFile = function (folder, base, ext) {
    var name = B2AE.safeName(base);
    var f = new File(folder.fsName + "/" + name + ext);
    var n = 2;
    while (f.exists) { f = new File(folder.fsName + "/" + name + "_" + (n++) + ext); }
    return f;
};

// ---------- After Effects link ----------
// Two ways to reach AE:
//  1) "receiver": the Bridge2AE listener running inside AE (startup script / panel)
//     watches Documents/Bridge2AE/_inbox. Most reliable, preferred when alive.
//  2) BridgeTalk: direct message to AE.

B2AE.root = function () {
    var root = new Folder(Folder.myDocuments.fsName + "/Bridge2AE");
    if (!root.exists) root.create();
    return root;
};

B2AE.receiverAge = function () {
    var hb = new File(B2AE.root().fsName + "/_receiver_alive.txt");
    if (!hb.exists) return -1;
    var t = 0;
    try {
        hb.open("r"); t = parseInt(hb.read().split("|")[0], 10); hb.close();
    } catch (e) {}
    if (!(t > 0)) { try { t = hb.modified.getTime(); } catch (e2) { return -1; } }
    return new Date().getTime() - t;
};

B2AE.receiverAlive = function () {
    var a = B2AE.receiverAge();
    return a >= 0 && a < 8000;
};

B2AE.aeSpecs = function () {
    var specs = ["aftereffects"];
    try { var sp = BridgeTalk.getSpecifier("aftereffects"); if (sp) specs.push(sp); } catch (e) {}
    try {
        var list = BridgeTalk.getTargets(null);
        for (var i = 0; i < list.length; i++) if (/^aftereffects/i.test(list[i])) specs.push(list[i]);
    } catch (e2) {}
    for (var v = 40; v >= 13; v--) {
        specs.push("aftereffects-" + v + ".0");
        specs.push("aftereffects-" + v + ".064");
    }
    return specs;
};

B2AE.findAE = function () {
    if (typeof BridgeTalk === "undefined") return null;
    var specs = B2AE.aeSpecs();
    for (var i = 0; i < specs.length; i++) {
        try { if (BridgeTalk.isRunning(specs[i])) return specs[i]; } catch (e) {}
    }
    return null;
};

B2AE.aeStatus = function () {
    if (B2AE.receiverAlive()) return B2AE.stringify({ running: true, via: "receiver" });
    var t = B2AE.findAE();
    return B2AE.stringify({ running: !!t, via: t ? "bridgetalk" : "", target: t || "" });
};

B2AE.sendViaReceiver = function (pkgFolder) {
    var inbox = new Folder(B2AE.root().fsName + "/_inbox");
    if (!inbox.exists) inbox.create();
    var result = new File(pkgFolder.fsName + "/result.txt");
    if (result.exists) result.remove();
    var tmp = new File(inbox.fsName + "/" + pkgFolder.name + ".tmp");
    B2AE.writeText(tmp, pkgFolder.fsName + "/data.json");
    tmp.rename(pkgFolder.name + ".job");
    var waited = 0;
    while (waited < 120000) { // wait up to 2 minutes for AE
        $.sleep(250); waited += 250;
        if (result.exists) {
            $.sleep(100);
            var body = B2AE.readText(result);
            var ok = body.indexOf("OK|") === 0;
            return { ok: ok, code: ok ? "OK" : "AE_ERROR", detail: body, via: "receiver" };
        }
    }
    return { ok: false, code: "AE_TIMEOUT", detail: "", via: "receiver" };
};

B2AE.sendViaBridgeTalk = function (pkgFolder, target) {
    var lib = B2AE.readText(new File($.global.B2AE_EXT + "/jsx/ae_receiver.jsx"));
    var bt = new BridgeTalk();
    bt.target = target;
    bt.body = lib + "\nB2AE_AE_main(" + B2AE.stringify(pkgFolder.fsName + "/data.json") + ");";
    var res = { ok: false, code: "AE_TIMEOUT", detail: "", via: "bridgetalk" };
    bt.onResult = function (m) {
        var body = String(m.body);
        var ok = body.indexOf("OK|") === 0;
        res = { ok: ok, code: ok ? "OK" : "AE_ERROR", detail: body, via: "bridgetalk" };
    };
    bt.onError = function (m) { res = { ok: false, code: "AE_ERROR", detail: String(m.body), via: "bridgetalk" }; };
    bt.send(120);
    return res;
};

B2AE.sendToAE = function (pkgFolder) {
    if (B2AE.receiverAlive()) return B2AE.sendViaReceiver(pkgFolder);
    var target = B2AE.findAE();
    if (target) return B2AE.sendViaBridgeTalk(pkgFolder, target);
    return { ok: false, code: "AE_NOT_RUNNING" };
};

B2AE.diag = function () {
    var o = {};
    try { o.app = app.name + " " + app.version; } catch (e) {}
    o.extendscript = $.version;
    o.documents = Folder.myDocuments.fsName;
    o.extension = $.global.B2AE_EXT;
    o.receiverHeartbeatMs = B2AE.receiverAge();
    o.receiverAlive = B2AE.receiverAlive();
    o.bridgeTalk = typeof BridgeTalk !== "undefined";
    if (o.bridgeTalk) {
        try { o.self = BridgeTalk.appSpecifier; } catch (e1) {}
        try { o.aeSpecifier = BridgeTalk.getSpecifier("aftereffects"); } catch (e2) { o.aeSpecifier = "error: " + e2; }
        try {
            var list = BridgeTalk.getTargets(null), ae = [];
            for (var i = 0; i < list.length; i++) if (/after/i.test(list[i])) ae.push(list[i]);
            o.targetsTotal = list.length;
            o.aeTargets = ae.join(", ");
        } catch (e3) { o.targets = "error: " + e3; }
        o.aeRunningVia = B2AE.findAE() || "none";
    }
    return B2AE.stringify(o);
};

B2AE.finish = function (pkg, pkgFolder, notes) {
    if (!pkg.items.length) {
        return B2AE.stringify({ ok: false, code: "NOTHING", notes: notes });
    }
    B2AE.writeText(new File(pkgFolder.fsName + "/data.json"), B2AE.stringify(pkg));
    var r;
    try { r = B2AE.sendToAE(pkgFolder); } catch (e) { r = { ok: false, code: "AE_ERROR", detail: e.toString() }; }
    r.count = pkg.items.length;
    r.notes = notes;
    r.folder = pkgFolder.fsName;
    return B2AE.stringify(r);
};

B2AE.blendName = function (mode) {
    // returns a neutral key understood by ae_receiver.jsx
    var s = String(mode).toUpperCase();
    var map = [
        ["COLORBURN", "COLOR_BURN"], ["COLORDODGE", "COLOR_DODGE"], ["LINEARBURN", "LINEAR_BURN"],
        ["LINEARDODGE", "ADD"], ["LINEARLIGHT", "LINEAR_LIGHT"], ["VIVIDLIGHT", "VIVID_LIGHT"],
        ["PINLIGHT", "PIN_LIGHT"], ["HARDMIX", "HARD_MIX"], ["HARDLIGHT", "HARD_LIGHT"],
        ["SOFTLIGHT", "SOFT_LIGHT"], ["DARKERCOLOR", "DARKER_COLOR"], ["LIGHTERCOLOR", "LIGHTER_COLOR"],
        ["MULTIPLY", "MULTIPLY"], ["SCREEN", "SCREEN"], ["OVERLAY", "OVERLAY"], ["DARKEN", "DARKEN"],
        ["LIGHTEN", "LIGHTEN"], ["DIFFERENCE", "DIFFERENCE"], ["EXCLUSION", "EXCLUSION"],
        ["SUBTRACT", "SUBTRACT"], ["DIVIDE", "DIVIDE"], ["HUE", "HUE"], ["SATURATIONBLEND", "SATURATION"],
        ["SATURATION", "SATURATION"], ["COLORBLEND", "COLOR"], ["LUMINOSITY", "LUMINOSITY"],
        ["DISSOLVE", "DISSOLVE"]
    ];
    for (var i = 0; i < map.length; i++) {
        if (s.indexOf(map[i][0]) >= 0) return map[i][1];
    }
    return "NORMAL";
};
