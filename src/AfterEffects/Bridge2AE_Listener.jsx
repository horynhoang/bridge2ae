// Bridge2AE loader - After Effects STARTUP script.
// Never needs updating: it loads the current code from the Bridge2AE panel folder,
// which the panel's "Cap nhat" button keeps up to date.
(function () {
    var dirs = [
        Folder.userData.fsName + "/Adobe/CEP/extensions/Bridge2AE/jsx/",
        Folder.commonFiles.fsName + "/Adobe/CEP/extensions/Bridge2AE/jsx/"
    ];
    for (var i = 0; i < dirs.length; i++) {
        var lib = new File(dirs[i] + "ae_receiver.jsx"), lis = new File(dirs[i] + "ae_listener.jsx");
        if (lib.exists && lis.exists) {
            $.global.B2AE_JSX_DIR = dirs[i];
            $.evalFile(lib);
            $.evalFile(lis);
            B2AE_RX_start();
            return;
        }
    }
})();
