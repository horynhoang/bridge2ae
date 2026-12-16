// Bridge2AE - After Effects listener (file based, does not need BridgeTalk)
// Every second: writes a heartbeat file and imports any job dropped in
// Documents/Bridge2AE/_inbox by the Photoshop / Illustrator panel.

function B2AE_RX_root() {
    var root = new Folder(Folder.myDocuments.fsName + "/Bridge2AE");
    if (!root.exists) root.create();
    var inbox = new Folder(root.fsName + "/_inbox");
    if (!inbox.exists) inbox.create();
    return root;
}

function B2AE_RX_setStatus(t) {
    var R = $.global.B2AE_RX;
    R.status = t;
    try { if (R.label) R.label.text = t; } catch (e) {}
}

function B2AE_RX_version() {
    try {
        var f = new File($.global.B2AE_JSX_DIR + "../version.json");
        f.encoding = "UTF-8"; f.open("r"); var t = f.read(); f.close();
        var m = t.match(/"version"\s*:\s*"([^"]+)"/);
        return m ? m[1] : "?";
    } catch (e) { return "?"; }
}

// Reload the builder from disk before every job -> panel updates apply without restarting AE
function B2AE_RX_reloadLib() {
    try {
        if (!$.global.B2AE_JSX_DIR) return;
        var f = new File($.global.B2AE_JSX_DIR + "ae_receiver.jsx");
        if (f.exists) $.evalFile(f);
    } catch (e) {}
}

function B2AE_RX_start() {
    if (!$.global.B2AE_RX) $.global.B2AE_RX = { task: null, status: "", label: null };
    var R = $.global.B2AE_RX;
    if (R.task !== null) return; // already listening (startup script + panel share it)
    B2AE_RX_root();
    R.task = app.scheduleTask("try { $.global.B2AE_RX_tick(); } catch (e) {}", 1000, true);
    B2AE_RX_setStatus("Bridge2AE v" + B2AE_RX_version() + " - listening for Photoshop / Illustrator...");
}

function B2AE_RX_stop() {
    var R = $.global.B2AE_RX;
    if (R && R.task !== null) {
        try { app.cancelTask(R.task); } catch (e) {}
        R.task = null;
        B2AE_RX_setStatus("Stopped");
    }
}

function B2AE_RX_tick() {
    var root;
    try {
        root = B2AE_RX_root();
        var hb = new File(root.fsName + "/_receiver_alive.txt");
        if (hb.open("w")) { hb.write(String(new Date().getTime()) + "|" + app.version + "|" + B2AE_RX_version()); hb.close(); }
    } catch (eHb) {
        B2AE_RX_setStatus("Cannot write files: enable Preferences > Scripting & Expressions > Allow Scripts to Write Files and Access Network");
        return;
    }
    var jobs = new Folder(root.fsName + "/_inbox").getFiles("*.job");
    for (var i = 0; i < jobs.length; i++) {
        var job = jobs[i];
        // claim the job (rename fails if another listener took it)
        var claimed = job.fsName.replace(/\.job$/, ".working");
        if (!job.rename(new File(claimed).name)) continue;
        var jf = new File(claimed);
        jf.encoding = "UTF-8";
        jf.open("r");
        var pkgPath = jf.read().replace(/^\uFEFF/, "").replace(/^\s+|\s+$/g, "");
        jf.close();
        jf.remove();
        var res;
        B2AE_RX_reloadLib();
        try { res = B2AE_AE_main(pkgPath); } catch (e) { res = "ERROR|" + e.toString() + " (line " + e.line + ")"; }
        try {
            var out = new File(new File(pkgPath).parent.fsName + "/result.txt");
            out.encoding = "UTF-8";
            out.open("w"); out.write(res); out.close();
        } catch (e2) {}
        var p = String(res).split("|");
        B2AE_RX_setStatus(p[0] === "OK" ? ("Imported " + p[1] + " layer(s) into \"" + p[2] + "\"") : res);
    }
}

// Make every function global, even when this file is loaded with $.evalFile from inside a function
$.global.B2AE_RX_root = B2AE_RX_root;
$.global.B2AE_RX_setStatus = B2AE_RX_setStatus;
$.global.B2AE_RX_version = B2AE_RX_version;
$.global.B2AE_RX_reloadLib = B2AE_RX_reloadLib;
$.global.B2AE_RX_start = B2AE_RX_start;
$.global.B2AE_RX_stop = B2AE_RX_stop;
$.global.B2AE_RX_tick = B2AE_RX_tick;
