// Bridge2AE - host loader (Photoshop / Illustrator)
// Panel calls B2AE_init(extensionPath) once at startup.

function B2AE_init(extPath) {
    try {
        $.global.B2AE_EXT = extPath;
        $.evalFile(new File(extPath + "/jsx/common.jsx"));
        if (/illustrator/i.test(app.name)) {
            $.evalFile(new File(extPath + "/jsx/ai.jsx"));
            if (typeof $.global.B2AE_run !== "function") return "error:B2AE_run was not defined";
            return "ok:illustrator";
        }
        $.evalFile(new File(extPath + "/jsx/ps.jsx"));
        if (typeof $.global.B2AE_run !== "function") return "error:B2AE_run was not defined";
        return "ok:photoshop";
    } catch (e) {
        return "error:" + e.toString() + " (line " + e.line + ")";
    }
}

function B2AE_err(code, e) {
    var msg = String(e && e.toString ? e.toString() : e) + (e && e.line ? " (line " + e.line + ")" : "");
    return '{"ok":false,"code":"' + code + '","detail":"' + msg.replace(/[\\"]/g, "'").replace(/[\r\n]+/g, " ") + '"}';
}

// Safe entry point used by the panel: never throws, always answers JSON
function B2AE_runSafe(opts) {
    try {
        if (typeof $.global.B2AE_run !== "function") {
            if (!$.global.B2AE_EXT) return B2AE_err("NOT_LOADED", "Bridge2AE scripts are not loaded");
            B2AE_init($.global.B2AE_EXT);
            if (typeof $.global.B2AE_run !== "function") return B2AE_err("NOT_LOADED", "B2AE_run missing after reload");
        }
        return $.global.B2AE_run(opts);
    } catch (e) {
        return B2AE_err("SCRIPT_ERROR", e);
    }
}

function B2AE_aeStatus() {
    try { return B2AE.aeStatus(); } catch (e) { return '{"running":false,"error":"' + String(e).replace(/["\\]/g, "'") + '"}'; }
}

function B2AE_diag() {
    try { return B2AE.diag(); }
    catch (e) {
        var bt = (typeof BridgeTalk !== "undefined");
        return '{"initError":"' + String(e).replace(/["\\]/g, "'") + '","bridgeTalk":' + bt + ',"app":"' + app.name + '"}';
    }
}
