// Bridge2AE loader - After Effects ScriptUI panel (Window > Bridge2AE Receiver.jsx).
// Never needs updating: it loads the current code from the Bridge2AE panel folder.
$.global.B2AE_PANEL_THIS = this;
(function () {
    var dirs = [
        Folder.userData.fsName + "/Adobe/CEP/extensions/Bridge2AE/jsx/",
        Folder.commonFiles.fsName + "/Adobe/CEP/extensions/Bridge2AE/jsx/"
    ];
    for (var i = 0; i < dirs.length; i++) {
        var ui = new File(dirs[i] + "ae_panel_ui.jsx");
        if (ui.exists) {
            $.global.B2AE_JSX_DIR = dirs[i];
            $.evalFile(new File(dirs[i] + "ae_receiver.jsx"));
            $.evalFile(new File(dirs[i] + "ae_listener.jsx"));
            $.evalFile(ui);
            return;
        }
    }
    alert("Bridge2AE: panel folder not found. Please run the Bridge2AE installer.");
})();
