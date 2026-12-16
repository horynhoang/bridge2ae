// Bridge2AE - dockable panel UI for After Effects (Window > Bridge2AE Receiver.jsx)
(function (thisObj) {
    $.global.B2AE_RX_start();
    var w = (thisObj instanceof Panel) ? thisObj : new Window("palette", "Bridge2AE Receiver", undefined, { resizeable: true });
    w.orientation = "column";
    w.alignChildren = ["fill", "top"];
    w.spacing = 6; w.margins = 10;
    var lbl = w.add("statictext", undefined, $.global.B2AE_RX.status || "Listening...", { multiline: true });
    lbl.preferredSize = [240, 48];
    $.global.B2AE_RX.label = lbl;
    var cb = w.add("checkbox", undefined, "Auto receive from Photoshop / Illustrator");
    cb.value = $.global.B2AE_RX.task !== null;
    cb.onClick = function () { if (cb.value) $.global.B2AE_RX_start(); else $.global.B2AE_RX_stop(); };
    var btn = w.add("button", undefined, "Import a package manually...");
    btn.onClick = function () {
        var f = B2AE_RX_root().selectDlg("Bridge2AE: choose a package folder");
        if (f) { $.global.B2AE_RX_reloadLib(); $.global.B2AE_RX_setStatus($.global.B2AE_AE_main(f.fsName + "/data.json")); }
    };
    w.onResizing = w.onResize = function () { this.layout.resize(); };
    if (w instanceof Window) { w.center(); w.show(); } else { w.layout.layout(true); }
})($.global.B2AE_PANEL_THIS || this);
