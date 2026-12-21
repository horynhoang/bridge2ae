/* Bridge2AE panel (CEP). Runs inside Photoshop and Illustrator. */
(function () {
  "use strict";
  var cep = window.__adobe_cep__;
  var $ = function (id) { return document.getElementById(id); };
  var host = "ILST";
  var busy = false;
  var FIELDS = ["vectorMode", "textMode", "groupMode", "pngScale", "comp", "align", "fps", "duration", "exactFx", "includeHidden", "fileMode"];
  function val(id) { var el = $(id); return el.type === "checkbox" ? el.checked : el.value; }
  function setVal(id, v) { var el = $(id); if (el.type === "checkbox") el.checked = !!v; else el.value = v; }

  // ---------- CEP helpers (no CSInterface.js needed) ----------
  function evalES(code) {
    return new Promise(function (resolve) {
      if (!cep) { resolve("error:not running inside Adobe app"); return; }
      cep.evalScript(code, function (r) { resolve(r); });
    });
  }
  function extensionPath() {
    var p = decodeURI(cep.getSystemPath("extension"));
    p = p.replace(/^file:\/\//, "");
    if (/^\/[A-Za-z]:/.test(p)) p = p.substr(1); // Windows: /C:/... -> C:/...
    return p;
  }
  function hostEnv() {
    try { return JSON.parse(cep.getHostEnvironment()); } catch (e) { return {}; }
  }

  // (re)load host scripts at global level, so a panel update always brings new host code
  function loadHost() {
    var ext = extensionPath();
    return evalES("$.evalFile(new File(" + JSON.stringify(ext + "/jsx/host.jsx") + ")); B2AE_init(" + JSON.stringify(ext) + ")");
  }

  // ---------- log ----------
  function log(msg, cls) {
    var d = new Date();
    var t = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) + ":" + ("0" + d.getSeconds()).slice(-2);
    var el = document.createElement("div");
    el.className = "e " + (cls || "");
    el.innerHTML = "<time>" + t + "</time>";
    el.appendChild(document.createTextNode(msg));
    var box = $("log");
    box.insertBefore(el, box.firstChild);
  }

  // ---------- settings ----------
  function storeKey() { return "bridge2ae.settings.v3." + host; }
  function loadSettings() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(storeKey()) || "{}"); } catch (e) {}
    FIELDS.forEach(function (k) { if (s[k] !== undefined && $(k)) setVal(k, s[k]); });
  }
  function saveSettings() {
    var s = {};
    FIELDS.forEach(function (k) { s[k] = val(k); });
    try { localStorage.setItem(storeKey(), JSON.stringify(s)); } catch (e) {}
  }
  function readOptions(override) {
    var o = {
      vectorMode: $("vectorMode").value,
      textMode: $("textMode").value,
      groupMode: $("groupMode").value,
      pngScale: Number($("pngScale").value) || 1,
      comp: $("comp").value,
      align: $("align").value,
      fps: Number($("fps").value) || 30,
      duration: Number($("duration").value) || 10,
      exactFx: $("exactFx").checked,
      includeHidden: $("includeHidden").checked,
      fileMode: $("fileMode").value,
      mergeAll: false,
      wholeFile: false
    };
    if (override) Object.keys(override).forEach(function (k) { o[k] = override[k]; });
    return o;
  }
  function refreshVisibility() {
    $("fps").closest(".new-only").classList.toggle("hidden", $("comp").value !== "new");
  }

  // ---------- AE status ----------
  var lastStatusRaw = "";
  function checkAE() {
    return evalES("B2AE_aeStatus()").then(function (r) {
      lastStatusRaw = r;
      var on = false, via = "";
      try { var j = JSON.parse(r); on = j.running; via = j.via || ""; } catch (e) {}
      var b = $("aeDot");
      b.classList.toggle("on", on);
      b.classList.toggle("off", !on);
      b.querySelector("span").textContent = on ? (via === "receiver" ? "AE ✓" : "AE (BT)") : "AE";
      b.title = on
        ? (via === "receiver" ? "Đã kết nối qua Bridge2AE Receiver trong After Effects" : "Đã thấy After Effects qua BridgeTalk")
        : "Chưa kết nối được After Effects – bấm để kiểm tra lại";
      return on;
    });
  }

  function diagnose() {
    log("Đang chẩn đoán…");
    evalES("B2AE_diag()").then(function (r) {
      var txt = r, d = {};
      try { d = JSON.parse(r); txt = JSON.stringify(d, null, 1); } catch (e) {}
      var el = document.createElement("div");
      el.className = "e";
      el.appendChild(document.createTextNode("Kết quả chẩn đoán (bôi đen để copy gửi lại):"));
      var pre = document.createElement("pre");
      pre.textContent = txt + "\nstatus: " + lastStatusRaw + "\nhost: " + (cep ? cep.getHostEnvironment().slice(0, 120) : "-");
      el.appendChild(pre);
      $("log").insertBefore(el, $("log").firstChild);
      if (d.initError) log("Script chưa nạp được: " + d.initError, "bad");
      else if (d.receiverAlive) log("Kết nối AE qua Receiver: OK", "ok");
      else if (d.aeRunningVia && d.aeRunningVia !== "none") log("Kết nối AE qua BridgeTalk: " + d.aeRunningVia, "ok");
      else log("Không thấy AE. Hãy cài/mở Bridge2AE Receiver trong After Effects (xem hướng dẫn).", "bad");
    });
  }

  // ---------- messages ----------
  var NOTE_TEXT = {
    "vector-to-png": "Không chuyển được thành vector (gradient/pattern/nét đứt/clipping…), đã chuyển sang PNG",
    "text-to-png": "Không outline được chữ, đã chuyển sang PNG",
    "selected": "Số layer đang chọn nhận được",
    "skip-adjustment": "Bỏ qua adjustment layer",
    "styled-to-png": "Có mask (hoặc đang gộp layer style) nên nội dung chuyển sang PNG – layer style vẫn giữ sửa được",
    "style-partial": "Hiệu ứng AE chưa hỗ trợ đã được gộp vào ảnh, các hiệu ứng còn lại vẫn là layer style sửa được",
    "style-baked": "Có hiệu ứng nằm ngoài hình mà AE chưa hỗ trợ, nên gộp toàn bộ hiệu ứng của layer vào ảnh",
    "group-to-png": "Group có mask / layer style nên đã chuyển thành 1 PNG",
    "clipgroup-to-png": "Clipping mask phức tạp nên đã chuyển sang PNG",
    "pathtext-to-png": "Chữ chạy theo path nên đã chuyển sang PNG",
    "error": "Lỗi"
  };
  function explainNote(n) {
    var i = n.indexOf(":");
    var k = i > 0 ? n.substr(0, i) : n;
    var rest = i > 0 ? n.substr(i + 1) : "";
    return (NOTE_TEXT[k] || k) + (rest ? " – " + rest : "");
  }
  var CODE_TEXT = {
    NO_DOC: "Chưa mở file nào.",
    NEED_SAVE: "Hãy lưu file Illustrator (Ctrl+S) rồi bấm lại – After Effects import từ file đã lưu.",
    NO_SELECTION: "Hãy chọn layer / đối tượng cần chuyển (hoặc bấm “Nhập nguyên file”).",
    NOTHING: "Không có gì để chuyển (đối tượng ẩn hoặc trống).",
    AE_NOT_RUNNING: "Không kết nối được After Effects. Mở AE và kiểm tra Bridge2AE Receiver đang chạy (dữ liệu đã lưu, có thể nhập lại thủ công).",
    AE_TIMEOUT: "Đã gửi nhưng AE chưa phản hồi (có thể AE đang bận hoặc đang mở hộp thoại).",
    AE_ERROR: "After Effects báo lỗi:",
    SCRIPT_ERROR: "Lỗi script:",
    NOT_LOADED: "Script của panel chưa được nạp. Hãy đóng và mở lại panel."
  };

  // ---------- send ----------
  function send(override, label) {
    if (busy) return;
    busy = true;
    setButtons(true);
    var opts = readOptions(override);
    saveSettings();
    log("Đang chuyển" + (label ? " (" + label + ")" : "") + "…");
    var call = "B2AE_runSafe(" + JSON.stringify(opts) + ")";
    evalES(call).then(function (raw) {
      // host scripts may have been lost (e.g. after an update): load them again and retry once
      if (/^EvalScript error/i.test(String(raw))) {
        return loadHost().then(function () { return evalES(call); });
      }
      return raw;
    }).then(function (raw) {
      var r;
      try { r = JSON.parse(raw); } catch (e) { log("Phản hồi lạ: " + raw + " – hãy bấm “chẩn đoán” và gửi kết quả.", "bad"); return; }
      (r.notes || []).forEach(function (n) { log(explainNote(n), /^selected:/.test(n) ? "" : "warn"); });
      if (r.ok) {
        // detail = "OK|created|compName|errors"
        var parts = String(r.detail || "").split("|");
        log("Xong: " + (parts[1] || r.count) + " layer → comp \"" + (parts[2] || "") + "\"" + (r.via ? " (qua " + (r.via === "receiver" ? "Receiver" : "BridgeTalk") + ")" : ""), "ok");
        if (parts[3]) log("AE: " + parts[3], "warn");
      } else {
        log((CODE_TEXT[r.code] || r.code) + (r.detail ? " " + r.detail : ""), "bad");
        if (r.folder) log("Gói dữ liệu: " + r.folder);
      }
    }).then(done, done); // (no Promise.finally in older CEP/Chromium)
    function done() {
      busy = false;
      setButtons(false);
      checkAE();
    }
  }
  function setButtons(dis) {
    ["btnFile", "btnSend", "btnPng", "btnMerge"].forEach(function (id) { $(id).disabled = dis; });
  }

  // ---------- theme: follow host panel colour ----------
  function applySkin(env) {
    try {
      var c = env.appSkinInfo.panelBackgroundColor.color;
      var r = Math.round(c.red), g = Math.round(c.green), b = Math.round(c.blue);
      document.documentElement.style.setProperty("--bg", "rgb(" + r + "," + g + "," + b + ")");
      var dk = function (v) { return Math.max(0, v - 10); };
      document.documentElement.style.setProperty("--card", "rgb(" + dk(r) + "," + dk(g) + "," + dk(b) + ")");
    } catch (e) {}
  }

  // ---------- updates ----------
  var UPD = window.B2AE_UPDATER || { available: false };
  var pendingUpdate = null, updating = false;

  function setUpdBusy(on) { $("btnUpdTop").classList.toggle("spin", !!on); $("btnUpdTop").disabled = !!on; }

  function showBanner(info) {
    pendingUpdate = info;
    $("btnUpdTop").classList.add("has-update");
    $("verTop").textContent = "Cập nhật " + info.version;
    $("updText").textContent = "Có bản mới " + info.version + (info.notes ? " – " + info.notes : "");
    $("updBanner").classList.remove("hidden");
  }

  function reloadPanel() {
    loadHost().then(function () {
      setTimeout(function () {
        var base = location.href.split("?")[0].split("#")[0];
        location.replace(base + "?t=" + Date.now()); // fresh load, no cached files
      }, 400);
    });
  }

  function afterInstall(v) {
    try { localStorage.setItem("bridge2ae.justUpdated", v); } catch (e) {}
    log("Đã cập nhật lên bản " + v + ". Đang tải lại panel…", "ok");
    $("updBanner").classList.add("hidden");
    setTimeout(reloadPanel, 900);
  }

  function runUpdate(info) {
    if (updating || busy) return;
    updating = true;
    $("btnUpdNow").disabled = true;
    setUpdBusy(true);
    UPD.downloadAndInstall(info, log).then(afterInstall, function (e) {
      log("Cập nhật thất bại: " + e.message, "bad");
    }).then(function () { updating = false; $("btnUpdNow").disabled = false; setUpdBusy(false); });
  }

  function checkUpdates(manual, install) {
    if (!UPD.available) { if (manual) log("Bản panel này chưa bật Node.js nên chưa tự cập nhật được. Hãy cài lại bằng file cài đặt.", "bad"); return; }
    if (manual) setUpdBusy(true);
    UPD.check().then(function (info) {
      setUpdBusy(false);
      try { localStorage.setItem("bridge2ae.lastCheck", String(Date.now())); } catch (e) {}
      if (!info.hasUpdate) {
        if (manual) log("Bạn đang dùng bản mới nhất (" + UPD.diskVersion() + ").", "ok");
        // files on disk newer than what is running -> just reload
        if (manual && UPD.cmp(UPD.diskVersion(), UPD.loadedVersion) > 0) reloadPanel();
        return;
      }
      log("Có bản mới " + info.version + (info.notes ? ": " + info.notes : ""), "ok");
      if (install || ($("autoUpd").checked && !manual)) runUpdate(info); else showBanner(info);
    }, function (e) {
      setUpdBusy(false);
      if (e.message === "NO_URL") { if (manual) log("Chưa có nguồn cập nhật online. Dùng “Cập nhật từ file .zip…” với file được gửi cho bạn, hoặc dán link vào mục Nguồn cập nhật.", "warn"); }
      else if (manual) log("Không kiểm tra được cập nhật: " + e.message, "bad");
    });
  }

  function updateFromZip() {
    if (!UPD.available) { checkUpdates(true); return; }
    var p = UPD.pickZip();
    if (!p) return;
    updating = true;
    log("Đang cài từ file " + p + "…");
    UPD.installZip(p, log).then(afterInstall, function (e) { log("Cập nhật thất bại: " + e.message, "bad"); })
      .then(function () { updating = false; });
  }

  // another panel (PS / AI) installed a new version -> reload this one too
  function watchDiskVersion() {
    if (!UPD.available || busy || updating) return;
    try {
      if (UPD.cmp(UPD.diskVersion(), UPD.loadedVersion) !== 0) {
        log("Phát hiện bản mới đã được cài (" + UPD.diskVersion() + "), đang tải lại…", "ok");
        reloadPanel();
      }
    } catch (e) {}
  }

  function initUpdates() {
    if (UPD.available) {
      UPD.init(extensionPath());
      $("verTag").textContent = "v" + UPD.loadedVersion;
      $("verTop").textContent = "v" + UPD.loadedVersion;
      var ju = null;
      try { ju = localStorage.getItem("bridge2ae.justUpdated"); localStorage.removeItem("bridge2ae.justUpdated"); } catch (e) {}
      if (ju) log("Panel đã được tải lại với bản mới " + UPD.loadedVersion + ".", "ok");
      $("updUrl").value = UPD.updateUrl();
    } else {
      $("verTag").textContent = "chưa bật tự cập nhật";
    }
    try { $("autoUpd").checked = localStorage.getItem("bridge2ae.autoUpd") !== "0"; } catch (e) {}
    $("autoUpd").onchange = function () { try { localStorage.setItem("bridge2ae.autoUpd", this.checked ? "1" : "0"); } catch (e) {} };
    $("btnCheck").onclick = function () { checkUpdates(true, true); };
    $("btnUpdTop").onclick = function () { if (pendingUpdate) runUpdate(pendingUpdate); else checkUpdates(true, true); };
    $("btnReload").onclick = reloadPanel;
    $("btnZip").onclick = updateFromZip;
    $("btnUpdNow").onclick = function () { if (pendingUpdate) runUpdate(pendingUpdate); };
    $("btnSaveUrl").onclick = function () {
      UPD.setUpdateUrl && UPD.setUpdateUrl($("updUrl").value);
      log("Đã lưu nguồn cập nhật.", "ok");
      checkUpdates(true);
    };
    // check at start (at most every 2 h) and every 2 h while open
    var last = 0;
    try { last = Number(localStorage.getItem("bridge2ae.lastCheck")) || 0; } catch (e) {}
    if (Date.now() - last > 2 * 3600 * 1000) setTimeout(function () { checkUpdates(false); }, 3000);
    setInterval(function () { checkUpdates(false); }, 2 * 3600 * 1000);
    setInterval(watchDiskVersion, 10000);
  }

  // ---------- init ----------
  function init() {
    if (!cep) { log("Panel này phải chạy bên trong Photoshop hoặc Illustrator.", "bad"); return; }
    var env = hostEnv();
    host = env.appName || "ILST";
    applySkin(env);
    var isAI = host === "ILST";
    $("hostTag").textContent = isAI ? "Ai" : "Ps"; $("hostTag").title = isAI ? "Illustrator" : "Photoshop";

    document.querySelectorAll(".ai-only").forEach(function (el) { el.classList.toggle("hidden", !isAI); });
    document.querySelectorAll(".ps-only").forEach(function (el) { el.classList.toggle("hidden", isAI); });
    if (!isAI) {
      var opt = document.querySelector('#groupMode option[data-host="ai"]');
      if (opt) opt.remove();
    }
    loadSettings();
    refreshVisibility();
    initUpdates();

    loadHost().then(function (r) {
      if (String(r).indexOf("ok") !== 0) { log("Không nạp được script: " + r + " | đường dẫn: " + extensionPath(), "bad"); return; }
      log("Sẵn sàng. Chọn layer rồi bấm Gửi.");
      checkAE();
    });

    $("btnFile").onclick = function () { send({ wholeFile: true }, "nguyên file"); };
    $("btnSend").onclick = function () { send(null, "vùng chọn"); };
    $("btnPng").onclick = function () { send({ vectorMode: "png", textMode: "png", groupMode: "png" }, "tất cả PNG"); };
    $("btnMerge").onclick = function () { send({ mergeAll: true }, "gộp 1 PNG"); };
    $("aeDot").onclick = function () { checkAE().then(function (on) { log(on ? "Đã thấy After Effects." : "Chưa thấy After Effects đang chạy.", on ? "ok" : "bad"); }); };
    $("btnDiag").onclick = diagnose;
    $("btnClear").onclick = function () { $("log").innerHTML = ""; };
    FIELDS.forEach(function (k) { $(k).addEventListener("change", function () { saveSettings(); refreshVisibility(); }); });
    setInterval(function () { if (!busy) checkAE(); }, 15000);
  }

  init();
})();
