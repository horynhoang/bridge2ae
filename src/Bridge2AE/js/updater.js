/* Bridge2AE updater (CEP + Node.js).
 * - Online: reads <updateUrl> (update.json: {version, zip, notes}), downloads the zip,
 *   unpacks it over the installed extension folder, refreshes the AE loader scripts.
 * - Offline: "Cập nhật từ file .zip…" installs a release zip received by hand.
 * Every running panel (PS and AI) notices a new version on disk and reloads itself.
 */
(function () {
  "use strict";
  var nodeReq = (window.cep_node && window.cep_node.require) || (typeof require === "function" ? require : null);
  var U = window.B2AE_UPDATER = { available: !!nodeReq };
  if (!nodeReq) return;

  var fs = nodeReq("fs"), path = nodeReq("path"), os = nodeReq("os"), cp = nodeReq("child_process");
  var https = nodeReq("https"), http = nodeReq("http"), urlMod = nodeReq("url");
  var BUNDLE_ID = "com.bridge2ae.panel";

  // ---------- small fs helpers (work on old Node in CEP 9 too) ----------
  function mkdirp(d) {
    if (fs.existsSync(d)) return;
    mkdirp(path.dirname(d));
    fs.mkdirSync(d);
  }
  function copyDir(src, dst) {
    mkdirp(dst);
    fs.readdirSync(src).forEach(function (n) {
      var s = path.join(src, n), t = path.join(dst, n);
      if (fs.statSync(s).isDirectory()) copyDir(s, t);
      else fs.writeFileSync(t, fs.readFileSync(s));
    });
  }
  function rmDir(d) {
    if (!fs.existsSync(d)) return;
    fs.readdirSync(d).forEach(function (n) {
      var p = path.join(d, n);
      if (fs.lstatSync(p).isDirectory()) rmDir(p); else fs.unlinkSync(p);
    });
    fs.rmdirSync(d);
  }
  function readJSON(p) { return JSON.parse(String(fs.readFileSync(p)).replace(/^\uFEFF/, "")); }

  U.cmp = function (a, b) {
    var x = String(a).split("."), y = String(b).split(".");
    for (var i = 0; i < Math.max(x.length, y.length); i++) {
      var d = (parseInt(x[i], 10) || 0) - (parseInt(y[i], 10) || 0);
      if (d) return d > 0 ? 1 : -1;
    }
    return 0;
  };

  U.init = function (extPath) {
    U.extPath = extPath;
    U.local = readLocal();
    U.loadedVersion = U.local.version;
  };
  function readLocal() {
    try { return readJSON(path.join(U.extPath, "version.json")); } catch (e) { return { version: "0.0.0", updateUrl: "" }; }
  }
  U.diskVersion = function () { return readLocal().version; };
  U.updateUrl = function () {
    var o = "";
    try { o = localStorage.getItem("bridge2ae.updateUrl") || ""; } catch (e) {}
    return (o || U.local.updateUrl || "").trim();
  };
  U.setUpdateUrl = function (u) { try { localStorage.setItem("bridge2ae.updateUrl", (u || "").trim()); } catch (e) {} };

  // ---------- network ----------
  function get(url, dest, hops) {
    return new Promise(function (resolve, reject) {
      hops = hops || 0;
      var mod = /^https:/i.test(url) ? https : http;
      var req = mod.get(url, { headers: { "User-Agent": "Bridge2AE-Updater", "Cache-Control": "no-cache" } }, function (res) {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          if (hops > 6) return reject(new Error("Quá nhiều chuyển hướng"));
          return resolve(get(urlMod.resolve(url, res.headers.location), dest, hops + 1));
        }
        if (res.statusCode !== 200) { res.resume(); return reject(new Error("HTTP " + res.statusCode)); }
        if (dest) {
          var out = fs.createWriteStream(dest);
          res.pipe(out);
          out.on("finish", function () { out.close(function () { resolve(dest); }); });
          out.on("error", reject);
        } else {
          var chunks = [];
          res.on("data", function (c) { chunks.push(c); });
          res.on("end", function () { resolve(Buffer.concat(chunks).toString("utf8")); });
        }
      });
      req.on("error", reject);
      req.setTimeout(30000, function () { req.abort(); reject(new Error("Hết thời gian chờ mạng")); });
    });
  }

  // -> {hasUpdate, version, zip, notes} ; throws if no URL / network error
  U.check = function () {
    var url = U.updateUrl();
    if (!url) return Promise.reject(new Error("NO_URL"));
    var sep = url.indexOf("?") >= 0 ? "&" : "?";
    return get(url + sep + "t=" + Date.now()).then(function (txt) {
      var r = JSON.parse(txt.replace(/^\uFEFF/, ""));
      r.zip = r.zip ? urlMod.resolve(url, r.zip) : "";
      r.hasUpdate = !!r.version && !!r.zip && U.cmp(r.version, U.diskVersion()) > 0;
      return r;
    });
  };

  // ---------- install ----------
  function extract(zip, dir) {
    return new Promise(function (resolve, reject) {
      var cmd, args;
      if (os.platform() === "win32") {
        var q = function (s) { return "'" + s.replace(/'/g, "''") + "'"; };
        cmd = "powershell.exe";
        args = ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command",
          "Expand-Archive -LiteralPath " + q(zip) + " -DestinationPath " + q(dir) + " -Force"];
      } else if (os.platform() === "darwin") {
        cmd = "/usr/bin/ditto";
        args = ["-x", "-k", zip, dir];
      } else {
        cmd = "unzip";
        args = ["-o", "-q", zip, "-d", dir];
      }
      cp.execFile(cmd, args, { windowsHide: true }, function (err, so, se) {
        if (err) reject(new Error("Giải nén lỗi: " + (se || err.message))); else resolve(dir);
      });
    });
  }

  function findExtRoot(dir, depth) {
    var man = path.join(dir, "CSXS", "manifest.xml");
    if (fs.existsSync(man) && String(fs.readFileSync(man)).indexOf(BUNDLE_ID) >= 0) return dir;
    if (depth >= 4) return null;
    var names = fs.readdirSync(dir);
    for (var i = 0; i < names.length; i++) {
      var p = path.join(dir, names[i]);
      if (fs.statSync(p).isDirectory()) {
        var r = findExtRoot(p, depth + 1);
        if (r) return r;
      }
    }
    return null;
  }

  // copy the AE loader scripts into every After Effects user Scripts folder
  function installAELoaders(srcDir, log) {
    var files = ["Bridge2AE_Listener.jsx", "Bridge2AE Receiver.jsx"];
    if (!srcDir || !fs.existsSync(path.join(srcDir, files[0]))) return;
    var base = os.platform() === "win32"
      ? path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "Adobe", "After Effects")
      : path.join(os.homedir(), "Library", "Preferences", "Adobe", "After Effects");
    if (!fs.existsSync(base)) return;
    fs.readdirSync(base).forEach(function (v) {
      if (!/^\d/.test(v)) return;
      try {
        var su = path.join(base, v, "Scripts", "Startup"), ui = path.join(base, v, "Scripts", "ScriptUI Panels");
        mkdirp(su); mkdirp(ui);
        fs.writeFileSync(path.join(su, files[0]), fs.readFileSync(path.join(srcDir, files[0])));
        fs.writeFileSync(path.join(ui, files[1]), fs.readFileSync(path.join(srcDir, files[1])));
      } catch (e) { log("Không chép được loader AE " + v + ": " + e.message, "warn"); }
    });
  }

  // zipPath: local file. Returns the new version string.
  U.installZip = function (zipPath, log) {
    var work = path.join(os.tmpdir(), "bridge2ae_update_" + Date.now());
    var unpack = path.join(work, "unpack"), backup = path.join(work, "backup");
    mkdirp(unpack);
    return extract(zipPath, unpack).then(function () {
      var root = findExtRoot(unpack, 0);
      if (!root) throw new Error("File zip không phải bản Bridge2AE");
      var newVer = readJSON(path.join(root, "version.json")).version;
      copyDir(U.extPath, backup);
      try {
        copyDir(root, U.extPath);
      } catch (e) {
        try { copyDir(backup, U.extPath); } catch (e2) {}
        throw new Error("Không ghi được vào thư mục panel (" + U.extPath + "): " + e.message);
      }
      installAELoaders(path.join(path.dirname(root), "AfterEffects"), log);
      try { rmDir(work); } catch (e3) {}
      U.local = readLocal();
      return newVer;
    });
  };

  U.downloadAndInstall = function (info, log) {
    var zip = path.join(os.tmpdir(), "bridge2ae_" + info.version + "_" + Date.now() + ".zip");
    log("Đang tải bản " + info.version + "…");
    return get(info.zip, zip).then(function () {
      log("Đang cài đặt…");
      return U.installZip(zip, log);
    }).then(function (v) {
      try { fs.unlinkSync(zip); } catch (e) {}
      return v;
    });
  };

  U.pickZip = function () {
    try {
      var r = window.cep.fs.showOpenDialogEx(false, false, "Chọn file cập nhật Bridge2AE (.zip)", "", ["zip"]);
      return r && r.data && r.data.length ? r.data[0] : null;
    } catch (e) {
      var r2 = window.cep.fs.showOpenDialog(false, false, "Chọn file cập nhật Bridge2AE (.zip)", "", ["zip"]);
      return r2 && r2.data && r2.data.length ? r2.data[0] : null;
    }
  };
})();
