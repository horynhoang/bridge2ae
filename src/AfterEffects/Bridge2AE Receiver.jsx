// Bridge2AE loader - After Effects ScriptUI panel (Window > Bridge2AE Receiver.jsx).
$.global.B2AE_PANEL_THIS = this;
$.global.B2AE_JSX_DIR = null;
(function () {
    var dirs = [
        Folder.userData.fsName + "/Adobe/CEP/extensions/Bridge2AE/jsx/",
        Folder.commonFiles.fsName + "/Adobe/CEP/extensions/Bridge2AE/jsx/"
    ];
    for (var i = 0; i < dirs.length; i++) {
        if (new File(dirs[i] + "ae_panel_ui.jsx").exists) { $.global.B2AE_JSX_DIR = dirs[i]; return; }
    }
})();
if ($.global.B2AE_JSX_DIR) {
    $.evalFile(new File($.global.B2AE_JSX_DIR + "ae_receiver.jsx"));
    $.evalFile(new File($.global.B2AE_JSX_DIR + "ae_listener.jsx"));
    $.evalFile(new File($.global.B2AE_JSX_DIR + "ae_panel_ui.jsx"));
} else {
    alert("Bridge2AE: panel folder not found. Please run the Bridge2AE installer.");
}
