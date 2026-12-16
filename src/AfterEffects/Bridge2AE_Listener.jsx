// Bridge2AE loader - After Effects STARTUP script.
// Loads the current code from the Bridge2AE panel folder (kept up to date by the panel).
$.global.B2AE_JSX_DIR = null;
(function () {
    var dirs = [
        Folder.userData.fsName + "/Adobe/CEP/extensions/Bridge2AE/jsx/",
        Folder.commonFiles.fsName + "/Adobe/CEP/extensions/Bridge2AE/jsx/"
    ];
    for (var i = 0; i < dirs.length; i++) {
        if (new File(dirs[i] + "ae_listener.jsx").exists) { $.global.B2AE_JSX_DIR = dirs[i]; return; }
    }
})();
if ($.global.B2AE_JSX_DIR) {
    $.evalFile(new File($.global.B2AE_JSX_DIR + "ae_receiver.jsx"));
    $.evalFile(new File($.global.B2AE_JSX_DIR + "ae_listener.jsx"));
    $.global.B2AE_RX_start();
}
