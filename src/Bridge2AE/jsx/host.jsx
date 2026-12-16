// Bridge2AE - host loader (Photoshop / Illustrator)
// Panel calls B2AE_init(extensionPath) once at startup.

function B2AE_init(extPath) {
    try {
        $.global.B2AE_EXT = extPath;
        $.evalFile(new File(extPath + "/jsx/common.jsx"));
        if (/illustrator/i.test(app.name)) {
            $.evalFile(new File(extPath + "/jsx/ai.jsx"));
            return "ok:illustrator";
        }
        $.evalFile(new File(extPath + "/jsx/ps.jsx"));
        return "ok:photoshop";
    } catch (e) {
        return "error:" + e.toString() + " (line " + e.line + ")";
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
