/*  WaterSort_Panel.jsx  —  After Effects 2020 (17.0)+
    Water-sort bottle control panel for bootle_1.psb

    Dockable install: copy this file to
        Win: C:\Program Files\Adobe\Adobe After Effects <ver>\Support Files\Scripts\ScriptUI Panels\
        Mac: /Applications/Adobe After Effects <ver>/Scripts/ScriptUI Panels/
    then restart AE > Window > WaterSort_Panel.jsx
    (or File > Scripts > Run Script File... for a floating window)
*/
(function (thisObj) {

    var WS_VERSION = "2026.12.31.2";        // tăng số này mỗi bản phát hành
    var WS_SETTINGS = "WaterSortPanel";
    var WS_DEFAULT_SOURCE = "https://raw.githubusercontent.com/horynhoang/bridge2ae/watersort/WaterSort_Panel.jsx";

    var LIB = "var C=thisComp.layer(\"CTRL\"), P=thisComp.layer(\"PIVOT\"), PAL=thisComp.layer(\"PALETTE\");\nfunction gv(n){return C.effect(n)(1).value;}\nfunction gs(n,d){try{return C.effect(n)(1).value;}catch(e){return d;}}\n// m\u00e0u c\u1ee7a 1 kh\u1ed1i: tr\u1ed9n gi\u1eefa m\u00e0u th\u1eadt v\u00e0 m\u00e0u Hidden theo m\u1ee9c \u0111ang \u1ea9n h (1 = \u1ea9n h\u1eb3n)\nfunction pcol(run,kind){var a=PAL.effect(NAMES[run.c-1]+\" \"+kind)(\"Color\").value;if(run.h<=0.0005)return a;\n var b=PAL.effect(\"Hidden \"+kind)(\"Color\").value,h=run.h;return [a[0]+(b[0]-a[0])*h,a[1]+(b[1]-a[1])*h,a[2]+(b[2]-a[2])*h,1];}\nvar NAMES=[\"Empty\",\"Red\",\"Blue\",\"Green\",\"Yellow\",\"Cyan\",\"Purple\",\"Pink\",\"Orange\",\"Dark Green\",\"Magenta\",\"Brown\",\"Beige\",\"Turquoise\",\"Indigo\",\"Blue Gray\",\"Neon Green\",\"Hidden\"];\nvar HIDDEN=18, XL=-119.5, XR=119.5, TOP=-253.5, BC=253.5, RY=45, BASEW=239;\nfunction tc(p){return P.toComp(p);}\nfunction depth(A,w,h,th){var s=Math.abs(Math.sin(th)),c=Math.abs(Math.cos(th));\n if(s<1e-4)return A/w; if(c<1e-4)return A/h;\n var a=w*s,b=h*c,m=Math.min(a,b),M=Math.max(a,b),k=1/(s*c),Lm=m*k,tot=w*h; A=clamp(A,0,tot);\n var A1=k*m*m/2; if(A<=A1)return Math.sqrt(2*A/k); if(A<=A1+Lm*(M-m))return m+(A-A1)/Lm;\n return (a+b)-Math.sqrt(Math.max(0,2*(tot-A)/k));}\nfunction chord(y,Q){var xs=[],i,a,b;\n for(i=0;i<4;i++){a=Q[i];b=Q[(i+1)%4];\n  if((a[1]-y)*(b[1]-y)<=0&&Math.abs(b[1]-a[1])>1e-6)xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));}\n if(xs.length<2){xs=[];var W=[[Q[0],Q[3]],[Q[1],Q[2]]];\n  for(i=0;i<2;i++){a=W[i][0];b=W[i][1];if(Math.abs(b[1]-a[1])>1e-6)xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));}\n  if(xs.length<2)return [(Q[0][0]+Q[1][0])/2,0];}\n var mn=Math.min.apply(null,xs),mx=Math.max.apply(null,xs);return [(mn+mx)/2,mx-mn];}\nfunction liquid(){\n var t=[gv(\"Tier 1 (Bottom)\"),gv(\"Tier 2\"),gv(\"Tier 3\"),gv(\"Tier 4 (Top)\")],merge=gv(\"Merge Same Colors\"),runs=[],i;\n var f=[gv(\"Tier 1 Fill %\"),gv(\"Tier 2 Fill %\"),gv(\"Tier 3 Fill %\"),gv(\"Tier 4 Fill %\")];\n for(i=0;i<4;i++){var c=Math.round(t[i]),fi=clamp(f[i],0,100)/100;if(c<=1||fi<=0.001)continue;\n  var h=(c==HIDDEN)?1:(gs(\"Tier \"+(i+1)+\" Hidden\",0)?1-clamp(gs(\"Tier \"+(i+1)+\" Reveal %\",0),0,100)/100:0);\n  var r=runs.length?runs[runs.length-1]:null;\n  if(r&&merge&&r.c==c&&c!=HIDDEN&&h<0.001&&r.h<0.001)r.n+=fi;else runs.push({c:c,n:fi,h:h});}\n var tierH=gv(\"Tier Height\");\n var Q=[tc([XL,BC]),tc([XR,BC]),tc([XR,TOP]),tc([XL,TOP])];\n var w=length(Q[0],Q[1]),h=length(Q[0],Q[3]),sc=w/(XR-XL);\n var th=Math.atan2(Q[1][1]-Q[0][1],Q[1][0]-Q[0][0]);\n var low=Math.max(Q[0][1],Q[1][1],Q[2][1],Q[3][1]),cth=Math.abs(Math.cos(th)),Lfull=w/Math.max(cth,0.05);\n var y=[low],cum=0;\n for(i=0;i<runs.length;i++){cum+=w*runs[i].n*tierH*sc;y.push(low-depth(cum,w,h,th));}\n var cx=[],L=[],ry=[],mx0=(Q[0][0]+Q[2][0])/2;\n for(i=0;i<y.length;i++){var ch=chord(y[i]-(i==0?0.01:0),Q);cx.push(ch[0]);L.push(ch[1]);ry.push(RY*sc*clamp(ch[1]/Lfull,0,1));}\n // ch\u1eb7n NaN/Infinity (AE t\u1eaft expression n\u1ebfu k\u1ebft qu\u1ea3 kh\u00f4ng ph\u1ea3i s\u1ed1)\n function F(v,d){return (typeof v==\"number\"&&isFinite(v))?v:d;}\n for(i=0;i<y.length;i++){y[i]=F(y[i],low);cx[i]=F(cx[i],mx0);L[i]=F(L[i],0);ry[i]=F(ry[i],0);}\n return {runs:runs,y:y,cx:cx,L:L,ry:ry,Q:Q,sc:sc,cth:cth,low:low,W:(w+h)*4,mx:(Q[0][0]+Q[2][0])/2};}\nvar L=liquid(),n=L.runs.length;\n";
    var SOLVER_NAME = "_SOLVER";   // chỉ để dọn layer cũ

    var NAMES = ["Empty", "Red", "Blue", "Green", "Yellow", "Cyan", "Purple", "Pink", "Orange", "Dark Green",
                 "Magenta", "Brown", "Beige", "Turquoise", "Indigo", "Blue Gray", "Neon Green", "Hidden"];
    // tên folder màu trong PSD (stack_1..3: "red", stack_4: "red_solid")
    var PSDN = ["", "red", "blue", "green", "yellow", "cyan", "purple", "pink", "orange", "dark-green",
                "magenta", "brown", "beige", "turquoise", "indigo", "blue-gray", "neon green", "hidden"];
    // màu dự phòng (đọc từ PSD của bạn): [thân, mặt]
    var PAL = [
        [[206, 22, 25], [255, 73, 73]],   [[3, 100, 216], [55, 135, 255]],  [[14, 154, 48], [29, 232, 81]],
        [[254, 190, 10], [255, 202, 56]], [[5, 175, 209], [53, 223, 255]],  [[136, 67, 212], [182, 119, 255]],
        [[239, 64, 149], [255, 111, 199]], [[234, 105, 3], [255, 145, 60]], [[4, 99, 51], [18, 157, 87]],
        [[166, 26, 122], [229, 69, 180]], [[122, 42, 17], [183, 74, 44]],   [[246, 194, 160], [247, 202, 178]],
        [[19, 197, 152], [37, 255, 199]], [[63, 49, 177], [112, 89, 240]],  [[132, 142, 195], [180, 188, 240]],
        [[138, 199, 5], [188, 254, 41]],  [[2, 1, 24], [4, 2, 43]]
    ];
    var TIERS = ["Tier 1 (Bottom)", "Tier 2", "Tier 3", "Tier 4 (Top)"];
    var PICK = NAMES.slice(0, NAMES.length - 1);   // Empty + 16 màu (bỏ "Hidden")
    var FILLS = ["Tier 1 Fill %", "Tier 2 Fill %", "Tier 3 Fill %", "Tier 4 Fill %"];
    var HIDS = ["Tier 1 Hidden", "Tier 2 Hidden", "Tier 3 Hidden", "Tier 4 Hidden"];
    var REVS = ["Tier 1 Reveal %", "Tier 2 Reveal %", "Tier 3 Reveal %", "Tier 4 Reveal %"];
    var HEAD = 140;   // khoảng trống phía trên cho nắp rơi xuống
    var DOC_PIVOT = [132.5, 393.5], RIG_W = 760, RIG_H = 760 + HEAD, OFF = [248, 24.5 + HEAD];
    var PIV = [DOC_PIVOT[0] + OFF[0], DOC_PIVOT[1] + OFF[1]];

    // Nắp: chỉ hiện khi 4 tầng cùng 1 màu và đầy, mức hiện do "Cap %" (keyframe được)
    var CAP_COND = [
        'var C=thisComp.layer("CTRL"); function gv(n){return C.effect(n)(1).value;}',
        'var T=["Tier 1 (Bottom)","Tier 2","Tier 3","Tier 4 (Top)"], ok=true, c0=Math.round(gv(T[0]));',
        'for(var i=0;i<4;i++){ if(Math.round(gv(T[i]))!=c0 || gv("Tier "+(i+1)+" Fill %")<99.5) ok=false; }',
        'if(c0<=1||c0==18) ok=false;',
        'for(i=1;i<=4;i++){try{ if(C.effect("Tier "+i+" Hidden")(1).value && C.effect("Tier "+i+" Reveal %")(1).value<99.9) ok=false; }catch(e){}}',
        'var cap=ok?clamp(gv("Cap %"),0,100):0;'].join("\n");
    var CAP_OPACITY = CAP_COND + "\ncap;";
    var CAP_POSITION = CAP_COND + "\nadd(value,[0,-(1-cap/100)*120]);";   // rơi xuống 120px (theo trục bình)
    function rigCap(capLayer) {
        if (!capLayer) return;
        capLayer.transform.opacity.expression = CAP_OPACITY;
        capLayer.transform.position.expression = CAP_POSITION;
    }

    // Gợn sóng: Turbulent Displace trên adjustment layer, mask là dải quanh mặt nước trên cùng
    var WAVE_FX = [
        ["Wave Auto", "check", 1], ["Wave Manual %", "slider", 0], ["Wave Amount", "slider", 25],
        ["Wave Size", "slider", 40], ["Wave Complexity", "slider", 2], ["Wave Speed", "slider", 1.5],
        ["Wave Ramp In (s)", "slider", 0.3], ["Wave Ramp Out (s)", "slider", 0.8],
        ["Wave Depth", "slider", 50], ["Wave Feather", "slider", 25]
    ];
    var WAVE_EGP = ["Wave Auto", "Wave Manual %", "Wave Amount", "Wave Size", "Wave Complexity", "Wave Speed", "Wave Ramp In (s)", "Wave Ramp Out (s)"];
    // độ mạnh sóng 0..1: tự động khi Fill các tầng đang thay đổi (đổ vào/ra), lên dần theo Ramp In, tắt dần theo Ramp Out
    var WAVE_ENV = [
        'var C=thisComp.layer("CTRL"); function g(n,t){return C.effect(n)(1).valueAtTime(t);}',
        'var env=0, man=clamp(g("Wave Manual %",time),0,100)/100;',
        'if(g("Wave Auto",time)){',
        ' var rin=Math.max(0.01,g("Wave Ramp In (s)",time)), rout=Math.max(0.01,g("Wave Ramp Out (s)",time));',
        ' rin=Math.min(rin,5); rout=Math.min(rout,5);',
        ' var st=Math.max(thisComp.frameDuration,(rin+rout)/24), N=Math.ceil((rin+rout)/st)+1, F=[], A=[], i, j;',
        ' for(i=0;i<=N;i++){var t=time-i*st; F.push(g("Tier 1 Fill %",t)+g("Tier 2 Fill %",t)+g("Tier 3 Fill %",t)+g("Tier 4 Fill %",t));}',
        ' for(i=0;i<N;i++) A.push(Math.abs(F[i]-F[i+1])>0.001?1:0);',
        ' var nin=Math.max(1,Math.round(rin/st)), nout=Math.max(1,Math.round(rout/st));',
        ' for(var s=0;s<=nout&&s<N;s++){var c=0; for(j=s;j<s+nin&&j<N;j++) c+=A[j]; env=Math.max(env,(c/nin)*(1-s/nout));}',
        '}',
        'Math.max(env,man);'].join("\n");
    var WAVE_NAME = "WAVE (Turbulent Displace)";
    function layerByName(c, n) { for (var i = 1; i <= c.numLayers; i++) if (c.layer(i).name === n) return c.layer(i); return null; }
    function tdp(fx, i) { var p = null; try { p = fx.property("ADBE Turbulent Displace-000" + i); } catch (e) {} return p || fx.property(i); }
    function addWave(rig) {
        var ctl = layerByName(rig, "CTRL"); if (!ctl) return false;
        var i, created = [];
        for (i = 0; i < WAVE_FX.length; i++) {
            var d = WAVE_FX[i];
            if (parade(ctl).property(d[0])) continue;
            if (d[1] === "check") addCheck(ctl, d[0], d[2]); else addSlider(ctl, d[0], d[2]);
            created.push(d[0]);
        }
        if (!parade(ctl).property("Wave Env")) addSlider(ctl, "Wave Env", 0);
        fxProp(ctl, "Wave Env").expression = WAVE_ENV;
        for (i = 0; i < WAVE_EGP.length; i++) {
            for (var j = 0; j < created.length; j++) if (created[j] === WAVE_EGP[i]) {
                var pr = fxProp(ctl, WAVE_EGP[i]);
                if (pr.canAddToMotionGraphicsTemplate(rig)) pr.addToMotionGraphicsTemplateAs(rig, WAVE_EGP[i]);
            }
        }
        var wv = layerByName(rig, WAVE_NAME);
        if (!wv) {
            wv = rig.layers.addSolid([1, 1, 1], WAVE_NAME, rig.width, rig.height, rig.pixelAspect);
            wv.adjustmentLayer = true;
            var fx = parade(wv).addProperty("ADBE Turbulent Displace");
            try { tdp(fx, 1).setValue(8); } catch (e1) {}           // Vertical Displacement Smoother
            var CR = 'var C=thisComp.layer("CTRL"); function v(n){return C.effect(n)(1).value;}\n';
            tdp(fx, 2).expression = CR + 'v("Wave Amount")*v("Wave Env");';
            tdp(fx, 3).expression = CR + 'Math.max(2,v("Wave Size"));';
            tdp(fx, 5).expression = CR + 'clamp(v("Wave Complexity"),1,10);';
            tdp(fx, 6).expression = CR + 'time*v("Wave Speed")*360;';
            var mk = wv.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            mk.name = "Top surface band";
            mk.property("ADBE Mask Feather").expression = 'var f=thisComp.layer("CTRL").effect("Wave Feather")(1).value; [f,f];';
        }
        try {
            var mk2 = wv.property("ADBE Mask Parade").property(1);
            mk2.property("ADBE Mask Shape").expression = E([
                'var Z=[[0,0],[0,0],[0,0],[0,0]], r=createPath([[0,0],[1,0],[1,1],[0,1]],Z,Z,true);',
                'if(n&&gv("Wave Env")>0.0005){var hw=L.L[n]/2+12, a=L.y[n]-L.ry[n]-15, b=L.y[n]+L.ry[n]+gv("Wave Depth"), x0=L.cx[n]-hw, x1=L.cx[n]+hw;',
                ' r=createPath([[x0,a],[x1,a],[x1,b],[x0,b]],Z,Z,true);}',
                'r;'].join("\n"));
        } catch (eM) {}
        // đặt ngay trên cặp (matte + layer nước) cao nhất, dưới icon và thủy tinh phía trước
        var top = 0;
        for (i = 1; i <= rig.numLayers; i++) {
            var L = rig.layer(i);
            if (L !== wv && L.trackMatteType !== TrackMatteType.NO_TRACK_MATTE) { top = i; break; }
        }
        if (top > 1) wv.moveBefore(rig.layer(top - 1));
        return true;
    }

    // Thêm các điều khiển còn thiếu vào CTRL (rig cũ), đưa vào Essential Properties khi mới tạo
    function ensureCtrl(rig) {
        var ctl = layerByName(rig, "CTRL"); if (!ctl) return;
        var need = [], k;
        for (k = 0; k < 4; k++) { need.push([FILLS[k], "slider", 100]); need.push([HIDS[k], "check", 0]); need.push([REVS[k], "slider", 0]); }
        need.push(["Cap %", "slider", 0]);
        need.push(["Icon Fade Start", "slider", 0, true]);   // dấu ? bắt đầu mờ khi nghiêng quá góc này (dùng chung)
        need.push(["Icon Fade End", "slider", 25, true]);    // tới góc này thì mất hẳn
        for (k = 0; k < need.length; k++) {
            var d = need[k];
            if (parade(ctl).property(d[0])) continue;
            if (d[1] === "check") addCheck(ctl, d[0], d[2]); else addSlider(ctl, d[0], d[2]);
            if (d[3]) continue;   // thông số chung, không đưa vào Essential Properties
            var pr = fxProp(ctl, d[0]);
            if (pr.canAddToMotionGraphicsTemplate(rig)) pr.addToMotionGraphicsTemplateAs(rig, d[0]);
        }
    }
    function findRoot() {
        var proj = app.project;
        for (var i = 1; i <= proj.numItems; i++) if (isPsdComp(proj.item(i))) return proj.item(i);
        return null;
    }
    // tìm các phần của rig theo tên, hoặc theo nguồn footage trong PSD (rig cũ có tên khác)
    function findRigParts(rig, root) {
        var P = {liq: layerByName(rig, "LIQUID"), piv: layerByName(rig, "PIVOT"), surf: null, surfY: null, surfM: null, icons: [], cap: null};
        var S = [], j, capS = null;
        if (root) {
            for (j = 0; j < ART.length; j++) { var r = findLayer(root, ART[j].path(), [0, 0]); S[j] = r ? r.layer.source : null; }
            var rc = findLayer(root, ["bottle_cap"], [0, 0]); capS = rc ? rc.layer.source : null;
        }
        for (j = 1; j <= rig.numLayers; j++) {
            var L = rig.layer(j);
            if (L.name === "SURFACE" || (S[0] && L.source === S[0])) P.surf = L;
            else if (L.name === "SURFACE_YELLOW" || (S[1] && L.source === S[1])) P.surfY = L;
            else if (L.name === "SURFACE_MILK" || (S[2] && L.source === S[2])) P.surfM = L;
            else if (L.name.indexOf("HIDDEN_ICON") === 0 || (S[3] && L.source === S[3])) P.icons.push(L);
            else if (L.name === "bottle_cap" || (capS && L.source === capS)) P.cap = L;
        }
        P.icons.sort(function (a, b) {
            var x = parseInt((/(\d+)$/.exec(a.name) || [0, 99])[1], 10), y = parseInt((/(\d+)$/.exec(b.name) || [0, 99])[1], 10);
            return x - y;
        });
        return P;
    }
    // Gắn (hoặc cập nhật) toàn bộ expression của rig theo logic mới nhất
    function applyRig(rig, root, missing) {
        var P = findRigParts(rig, root), k;
        var sv = layerByName(rig, "_SOLVER"); if (sv) sv.remove();   // bỏ cách tính _SOLVER (bản .5/.6)
        if (P.liq) {
            var RV = P.liq.property("ADBE Root Vectors Group");
            var okOld = RV.property("Run 1") && vecs(RV.property("Run 1")).property("Top");
            if (!okOld) {   // dựng lại: mỗi khối = 2 elip + chữ nhật + merge Add + fill
                for (k = RV.numProperties; k >= 1; k--) RV.property(k).remove();
                for (k = 4; k >= 1; k--) {
                    var gi = P.liq.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").propertyIndex;
                    P.liq.property("ADBE Root Vectors Group").property(gi).name = "Run " + k;
                    var GV = function () { return vecs(P.liq.property("ADBE Root Vectors Group").property(gi)); };
                    GV().addProperty("ADBE Vector Shape - Ellipse").name = "Top";
                    GV().addProperty("ADBE Vector Shape - Ellipse").name = "Bottom";
                    GV().addProperty("ADBE Vector Shape - Rect").name = "Band";
                    GV().addProperty("ADBE Vector Filter - Merge").name = "Add";
                    GV().addProperty("ADBE Vector Graphic - Fill").name = "Fill";
                }
            }
        }
        if (P.piv) P.piv.transform.rotation.expression = 'thisComp.layer("CTRL").effect("Tilt")(1)';
        rigCap(P.cap);
        if (P.liq) for (k = 1; k <= 4; k++) {
            var R = vecs(P.liq.property("ADBE Root Vectors Group").property("Run " + k));
            var K = 'var k=' + k + ';\n';
            R.property("Top").property("ADBE Vector Ellipse Size").expression = E(K + 'var r=[0,0]; if(k<=n) r=[L.L[k],2*L.ry[k]]; r;');
            R.property("Top").property("ADBE Vector Ellipse Position").expression = E(K + 'var r=[0,0]; if(k<=n) r=[L.cx[k],L.y[k]]; r;');
            R.property("Bottom").property("ADBE Vector Ellipse Size").expression = E(K + 'var r=[0,0]; if(k<=n&&k>1) r=[L.L[k-1],2*L.ry[k-1]]; r;');
            R.property("Bottom").property("ADBE Vector Ellipse Position").expression = E(K + 'var r=[0,0]; if(k<=n&&k>1) r=[L.cx[k-1],L.y[k-1]]; r;');
            R.property("Band").property("ADBE Vector Rect Size").expression = E(K + 'var r=[0,0]; if(k<=n){var b=(k==1)?L.low+400:L.y[k-1]; r=[L.W,Math.max(0,b-L.y[k])];} r;');
            R.property("Band").property("ADBE Vector Rect Position").expression = E(K + 'var r=[0,0]; if(k<=n){var b=(k==1)?L.low+400:L.y[k-1]; r=[L.mx,(b+L.y[k])/2];} r;');
            R.property("Add").property("ADBE Vector Merge Type").setValue(2);
            R.property("Fill").property("ADBE Vector Fill Color").expression = E(K + 'var r=[0,0,0,1]; if(k<=n) r=pcol(L.runs[k-1],"body"); r;');
        }
        // mặt nước trên cùng: màu riêng vàng/sữa chỉ dùng khi khối trên cùng đã lộ màu hẳn
        var TOPC = 'var tr=n?L.runs[n-1]:null, tcI=(tr&&tr.h<0.001)?tr.c:0;\n';
        function rigSurface(ly, cond, colorize) {
            if (!ly) return;
            ly.transform.position.expression = E('var r=value; if(n) r=[L.cx[n],L.y[n]]; r;');
            ly.transform.scale.expression = E('var r=[100,100]; if(n) r=[L.L[n]/BASEW*100, L.ry[n]/RY*100]; r;');
            ly.transform.rotation.setValue(0);
            ly.transform.opacity.expression = E(TOPC + '(' + cond + ')?100:0;');
            if (!colorize) return;
            var COL = E(TOPC + 'var r=[1,1,1,1]; if(n) r=pcol(tr,"surface"); r;');
            var cp = readOverlay(ly), done = false;
            if (cp) { try { cp.expression = COL; done = true; } catch (eX) {} }
            if (!done) {
                var ti = parade(ly).property("ADBE Tint") || parade(ly).addProperty("ADBE Tint");
                ti.property(1).setValue([0, 0, 0, 1]);
                ti.property(2).expression = COL;
                if (missing) missing.push("SURFACE: no editable Color Overlay -> using Tint (import the PSB with 'Editable Layer Styles')");
            }
        }
        rigSurface(P.surf, 'n&&tcI!=5&&tcI!=13', true);
        rigSurface(P.surfY, 'n&&tcI==5', false);
        rigSurface(P.surfM, 'n&&tcI==13', false);
        // icon "?": hiện theo mức còn ẩn của khối, mờ dần khi lộ màu
        for (k = 0; k < P.icons.length && k < 4; k++) {
            var ic = P.icons[k], K2 = 'var k=' + (k + 1) + ';\n';
            ic.transform.position.expression = E(K2 + 'var r=value; if(k<=n){var yy=(L.y[k-1]+L.y[k])/2+42*L.cth*L.sc; var ch=chord(yy,L.Q); r=[ch[0],yy];} r;');
            ic.transform.opacity.expression = E(K2 + [
                'var r=0; if(k<=n){var u=L.runs[k-1]; r=Math.max(u.c==HIDDEN?1:0,u.h)*clamp(u.n,0,1)*100;}',
                '// dấu ? mờ dần khi bình nghiêng: từ Icon Fade Start tới Icon Fade End độ thì mất hẳn',
                'var ang=Math.abs(((gv("Tilt")%360)+540)%360-180), s0=gs("Icon Fade Start",0), s1=Math.max(s0+0.1,gs("Icon Fade End",25));',
                'var q=clamp((ang-s0)/(s1-s0),0,1); r*(1-q*q*(3-2*q));'].join("\n"));
            ic.transform.rotation.setValue(0);
        }
        // AE tắt expression từng bị lỗi -> bật lại sau khi gắn mới
        try { eachExpr(rig, function (pr) { if (!pr.expressionEnabled) pr.expressionEnabled = true; }); } catch (eE) {}

    }

    // ======================================================================
    // helpers
    // ======================================================================
    function parade(l) { return l.property("ADBE Effect Parade"); }
    function fxProp(l, n) { return parade(l).property(n).property(1); }
    function addFx(l, m, n) { var fx = parade(l).addProperty(m); fx.name = n; return fx.propertyIndex; }
    function addSlider(l, n, v) { addFx(l, "ADBE Slider Control", n); fxProp(l, n).setValue(v); }
    function addCheck(l, n, v) { addFx(l, "ADBE Checkbox Control", n); fxProp(l, n).setValue(v); }
    function addAngle(l, n, v) { addFx(l, "ADBE Angle Control", n); fxProp(l, n).setValue(v); }
    function addPoint(l, n, v) { addFx(l, "ADBE Point Control", n); fxProp(l, n).setValue(v); }
    function addColor(l, n, c) { addFx(l, "ADBE Color Control", n); fxProp(l, n).setValue([c[0] / 255, c[1] / 255, c[2] / 255, 1]); }
    function addDropdown(l, n, items, v) {
        var idx = addFx(l, "ADBE Dropdown Control", n);
        parade(l).property(idx).property(1).setPropertyParameters(items);
        var fx = parade(l).property(idx); fx.name = n; fx.property(1).setValue(v);
    }
    function vecs(g) { return g.property("ADBE Vectors Group"); }
    function E(body) { return LIB + "\n" + body; }

    function isPsdComp(c) {
        if (!(c instanceof CompItem)) return false;
        var a = false, b = false;
        for (var i = 1; i <= c.numLayers; i++) {
            if (c.layer(i).name === "liquid_solid-fill") a = true;
            if (c.layer(i).name === "bottle_front") b = true;
        }
        return a && b;
    }
    function nameMatch(n, cand) {
        if (cand instanceof Array) { for (var i = 0; i < cand.length; i++) if (n === cand[i]) return true; return false; }
        return n === cand;
    }
    // tìm layer theo đường dẫn (mỗi bước có thể là mảng tên thay thế), cộng dồn offset precomp
    function findLayer(comp, path, off) {
        for (var k = 1; k <= comp.numLayers; k++) {
            var ly = comp.layer(k);
            if (!nameMatch(ly.name, path[0])) continue;
            if (path.length === 1) return {layer: ly, off: off};
            if (ly.source instanceof CompItem) {
                var p = ly.transform.position.value, a = ly.transform.anchorPoint.value;
                var r = findLayer(ly.source, path.slice(1), [off[0] + p[0] - a[0], off[1] + p[1] - a[1]]);
                if (r) return r;
            }
        }
        return null;
    }
    // điểm tâm art (toạ độ tài liệu PSD, stack_1) để đặt anchor đúng tâm elip / icon
    var ART = [
        {path: function () { return colorPath("stack_1", 1, "liquid_surface"); }, c: [132.5, 536]},
        {path: function () { return colorPath("stack_1", 4, "liquid_surface_yellow"); }, c: [132, 535.5]},
        {path: function () { return colorPath("stack_1", 12, "liquid_surface_milk"); }, c: [132, 535.5]},
        {path: function () { return colorPath("stack_1", 17, "icn_bottle_question"); }, c: [130, 633]}
    ];
    // anchor (toạ độ layer) ứng với điểm D (toạ độ tài liệu) của layer nguồn r
    function anchorFor(r, D) {
        var a = r.layer.transform.anchorPoint.value, p = r.layer.transform.position.value, s = r.layer.transform.scale.value;
        return [a[0] + (D[0] - (p[0] + r.off[0])) * 100 / s[0], a[1] + (D[1] - (p[1] + r.off[1])) * 100 / s[1]];
    }
    function colorPath(stack, ci, leaf) {
        return ["liquid_solid-fill", stack, [PSDN[ci], PSDN[ci] + "_solid"], leaf];
    }
    // Color Overlay dùng được (không bị ẩn): thử ghi lại expression hiện có, ẩn thì AE báo lỗi
    function usable(prop) { try { var e = prop.expression; prop.expression = e; return true; } catch (x) { return false; } }
    function readOverlay(ly) {
        try {
            var ls = ly.property("ADBE Layer Styles");
            for (var s = 1; ls && s <= ls.numProperties; s++) {
                var st = ls.property(s);
                if (st.matchName.indexOf("solidFill") !== 0) continue;
                var cp = st.property("solidFill/color");
                if (cp && usable(cp)) return cp;
            }
        } catch (e) {}
        return null;
    }

    // ======================================================================
    // BUILD
    // ======================================================================
    // ====================================================================
    // Tạo comp rig: lite = bình nhẹ (layout / màu), không lite = Motion đầy đủ
    // ====================================================================
    var LITE_NAME = "BOTTLE_LITE", MOTION_NAME = "BOTTLE_RIG";
    function isLite(c) { return (c instanceof CompItem) && ((c.comment || "").indexOf("WS_LITE") >= 0 || c.name === LITE_NAME); }
    function isRigComp(c) { return (c instanceof CompItem) && !!(layerByName(c, "CTRL") && layerByName(c, "PIVOT") && layerByName(c, "LIQUID")); }
    function isMotion(c) { return isRigComp(c) && !isLite(c); }
    function findRigComp(lite) {
        var proj = app.project;
        for (var i = 1; i <= proj.numItems; i++) { var it = proj.item(i); if (isRigComp(it) && isLite(it) === lite) return it; }
        return null;
    }
    function copyInto(root, path, rig, newName, D, missing) {
        var r = findLayer(root, path, [0, 0]);
        if (!r) { var t = []; for (var q = 0; q < path.length; q++) t.push(path[q] instanceof Array ? path[q].join("|") : path[q]); missing.push(t.join(" > ")); return null; }
        var src = r.layer, oldC = src.comment, tok = "WSR_" + (new Date().getTime()) + "_" + Math.floor(Math.random() * 1e9);
        src.comment = tok;
        src.copyToComp(rig);
        src.comment = oldC;
        var nl = null;
        for (var q2 = 1; q2 <= rig.numLayers; q2++) if (rig.layer(q2).comment === tok) { nl = rig.layer(q2); break; }
        if (!nl) { missing.push("copy failed: " + src.name); return null; }
        nl.comment = "";
        nl.moveToBeginning();
        nl.enabled = true;
        nl.name = newName || r.layer.name;
        var p = r.layer.transform.position.value;
        nl.transform.position.setValue([p[0] + r.off[0] + OFF[0], p[1] + r.off[1] + OFF[1]]);
        if (D) {
            nl.transform.anchorPoint.setValue(anchorFor(r, D));
            nl.transform.position.setValue([D[0] + OFF[0], D[1] + OFF[1]]);
        }
        return nl;
    }
    function makeRig(root, lite, missing, folder) {
        var proj = app.project, k;
        try { if (proj.expressionEngine !== "javascript-1.0") proj.expressionEngine = "javascript-1.0"; } catch (e0) {}
        var rig = proj.items.addComp(lite ? LITE_NAME : MOTION_NAME, RIG_W, RIG_H, root.pixelAspect, root.duration, root.frameRate);
        if (folder) rig.parentFolder = folder;
        rig.bgColor = [0.05, 0.06, 0.15];
        if (lite) rig.comment = "WS_LITE";
        function cp(path, name, D) { return copyInto(root, path, rig, name, D, missing); }

        var piv = rig.layers.addNull(); piv.name = "PIVOT";
        piv.transform.anchorPoint.setValue([0, 0]);
        piv.transform.position.setValue(PIV);
        var back = cp(["bottle_back"]); if (back) back.parent = piv;

        var liq = rig.layers.addShape(); liq.name = "LIQUID";
        liq.transform.position.setValue([0, 0]);
        for (k = 4; k >= 1; k--) {
            var gi = liq.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").propertyIndex;
            liq.property("ADBE Root Vectors Group").property(gi).name = lite ? "Tier " + k : "Run " + k;
            var RV = function () { return vecs(liq.property("ADBE Root Vectors Group").property(gi)); };
            RV().addProperty("ADBE Vector Shape - Ellipse").name = "Top";
            RV().addProperty("ADBE Vector Shape - Ellipse").name = "Bottom";
            RV().addProperty("ADBE Vector Shape - Rect").name = "Band";
            if (lite) RV().addProperty("ADBE Vector Shape - Rect").name = "Extra";
            RV().addProperty("ADBE Vector Filter - Merge").name = "Add";
            RV().addProperty("ADBE Vector Graphic - Fill").name = "Fill";
        }
        var masks = [];
        function addMask() {
            var m = cp(["bottle_liquid-mask"], "bottle_liquid-mask (matte)");
            if (m) { m.parent = piv; m.transform.opacity.setValue(100); masks.push(m); }
            return m;
        }
        addMask();
        var surf = cp(ART[0].path(), "SURFACE", ART[0].c);
        addMask();
        var surfY = cp(ART[1].path(), "SURFACE_YELLOW", ART[1].c);
        addMask();
        var surfM = cp(ART[2].path(), "SURFACE_MILK", ART[2].c);
        addMask();
        for (k = 1; k <= 4; k++) cp(ART[3].path(), "HIDDEN_ICON " + k, ART[3].c);
        var mid2 = cp(["bottle_middle_2"]); if (mid2) mid2.parent = piv;
        var mid1 = cp(["bottle_middle_1"]); if (mid1) mid1.parent = piv;
        if (!lite) { var cap = cp(["bottle_cap"]); if (cap) cap.parent = piv; }
        var front = cp(["bottle_front"]); if (front) front.parent = piv;

        var pal = rig.layers.addNull(); pal.name = "PALETTE";
        for (k = 1; k < NAMES.length; k++) {
            var bodyC = PAL[k - 1][0], surfC = PAL[k - 1][1];
            try {
                var rb = findLayer(root, colorPath("stack_1", k, "liquid_height"), [0, 0]);
                var cb = rb && readOverlay(rb.layer);
                if (cb) { var v = cb.value; bodyC = [v[0] * 255, v[1] * 255, v[2] * 255]; }
                var rs = findLayer(root, colorPath("stack_1", k, "liquid_surface"), [0, 0]);
                var cs = rs && readOverlay(rs.layer);
                if (cs) { var w2 = cs.value; surfC = [w2[0] * 255, w2[1] * 255, w2[2] * 255]; }
            } catch (eP) {}
            addColor(pal, NAMES[k] + " body", bodyC);
            addColor(pal, NAMES[k] + " surface", surfC);
        }
        var ctl = rig.layers.addNull(); ctl.name = "CTRL";
        for (k = 0; k < 4; k++) addDropdown(ctl, TIERS[k], NAMES, k + 2);
        for (k = 0; k < 4; k++) addSlider(ctl, FILLS[k], 100);
        if (!lite) { addAngle(ctl, "Tilt", 0); addSlider(ctl, "Cap %", 0); }
        addCheck(ctl, "Merge Same Colors", 1);
        addSlider(ctl, "Tier Height", 110);
        for (k = 0; k < 4; k++) { addCheck(ctl, HIDS[k], 0); addSlider(ctl, REVS[k], 0); }

        if (lite) applyLite(rig); else { ensureCtrl(rig); applyRig(rig, root, missing); }
        var cons = [liq, surf, surfY, surfM];
        for (k = 0; k < cons.length; k++) {
            if (!cons[k]) continue;
            if (typeof cons[k].setTrackMatte === "function" && masks[k]) cons[k].setTrackMatte(masks[k], TrackMatteType.ALPHA);
            else cons[k].trackMatteType = TrackMatteType.ALPHA;
        }
        var EGP = [];
        for (k = 0; k < 4; k++) EGP.push(TIERS[k], FILLS[k], HIDS[k], REVS[k]);
        if (!lite) EGP.push("Tilt", "Cap %");
        for (k = 0; k < EGP.length; k++) {
            var pr = parade(ctl).property(EGP[k]); if (!pr) continue; pr = pr.property(1);
            if (pr.canAddToMotionGraphicsTemplate(rig)) { try { pr.addToMotionGraphicsTemplateAs(rig, EGP[k]); } catch (eG) {} }
        }
        if (!lite) addWave(rig);
        return rig;
    }
    // Expression nhẹ cho bình Lite: khối màu cố định, chỉ đổi màu / ẩn hiện (không nghiêng, không tính mực nước)
    function applyLite(rig) {
        var X0 = PIV[0], YB = PIV[1] + 253.5, TH0 = 110, YT = YB - TH0, IX = 130 + OFF[0], IY = 633 + OFF[1], k;
        var H = [
            'var C=thisComp.layer("CTRL"),PAL=thisComp.layer("PALETTE");',
            'function gv(n){return C.effect(n)(1).value;} function gs(n,d){try{return C.effect(n)(1).value;}catch(e){return d;}}',
            'var NAMES=["' + NAMES.join('","') + '"],HIDDEN=' + NAMES.length + ',TN=["Tier 1 (Bottom)","Tier 2","Tier 3","Tier 4 (Top)"],TH=gs("Tier Height",110);',
            'function tier(i){var c=Math.round(gv(TN[i])),f=gv("Tier "+(i+1)+" Fill %");',
            ' var h=(c==HIDDEN)?1:(gs("Tier "+(i+1)+" Hidden",0)?1-clamp(gs("Tier "+(i+1)+" Reveal %",0),0,100)/100:0);',
            ' return {c:c,on:c>1&&f>0.5,h:h};}',
            'var T=[tier(0),tier(1),tier(2),tier(3)],S=[],cnt=0,i;',
            'for(i=0;i<4;i++){S.push(T[i].on?cnt:-1);if(T[i].on)cnt++;}',
            'function col(t,kind){var a=PAL.effect(NAMES[t.c-1]+" "+kind)("Color").value;if(t.h<=0.0005)return a;',
            ' var b=PAL.effect("Hidden "+kind)("Color").value,h=t.h;return [a[0]+(b[0]-a[0])*h,a[1]+(b[1]-a[1])*h,a[2]+(b[2]-a[2])*h,1];}',
            'var top=-1;for(i=3;i>=0;i--)if(T[i].on){top=i;break;}'].join("\n");
        var liq = layerByName(rig, "LIQUID");
        for (k = 1; k <= 4; k++) {
            var G = liq.property("ADBE Root Vectors Group").property("Tier " + k), V = vecs(G), K = '\nvar k=' + (k - 1) + ';\n';
            V.property("Top").property("ADBE Vector Ellipse Size").setValue([239, 90]);
            V.property("Top").property("ADBE Vector Ellipse Position").setValue([X0, YT]);
            V.property("Bottom").property("ADBE Vector Ellipse Size").setValue([239, 90]);
            V.property("Bottom").property("ADBE Vector Ellipse Position").setValue([X0, YB]);
            V.property("Band").property("ADBE Vector Rect Size").setValue([239, TH0]);
            V.property("Band").property("ADBE Vector Rect Position").setValue([X0, (YT + YB) / 2]);
            V.property("Extra").property("ADBE Vector Rect Position").setValue([X0, YB + 200]);
            V.property("Extra").property("ADBE Vector Rect Size").expression = H + K + '[239, S[k]==0?400:0];';
            V.property("Add").property("ADBE Vector Merge Type").setValue(2);
            V.property("Fill").property("ADBE Vector Fill Color").expression = H + K + 'T[k].on?col(T[k],"body"):[0,0,0,1];';
            var TG = G.property("ADBE Vector Transform Group");
            TG.property("ADBE Vector Position").expression = H + K + '[0,-(S[k]<0?0:S[k])*TH];';
            TG.property("ADBE Vector Group Opacity").expression = H + K + 'S[k]>=0?100:0;';
        }
        var SP = H + '\nvar tc=(top>=0&&T[top].h<0.001)?T[top].c:0, kind=(tc==5)?1:((tc==13)?2:0);\n';
        var sl = [["SURFACE", 0], ["SURFACE_YELLOW", 1], ["SURFACE_MILK", 2]];
        for (k = 0; k < sl.length; k++) {
            var L = layerByName(rig, sl[k][0]); if (!L) continue;
            L.transform.position.expression = SP + 'top<0?value:[' + X0 + ',' + YT + '-S[top]*TH];';
            L.transform.opacity.expression = SP + '(top>=0&&kind==' + sl[k][1] + ')?100:0;';
            if (sl[k][1] === 0) {
                var COL = SP + 'top<0?value:col(T[top],"surface");', cpo = readOverlay(L), done = false;
                if (cpo) { try { cpo.expression = COL; done = true; } catch (eX) {} }
                if (!done) { var ti = parade(L).property("ADBE Tint") || parade(L).addProperty("ADBE Tint"); ti.property(1).setValue([0, 0, 0, 1]); ti.property(2).expression = SP + 'top<0?[1,1,1,1]:col(T[top],"surface");'; }
            }
        }
        for (k = 1; k <= 4; k++) {
            var ic = layerByName(rig, "HIDDEN_ICON " + k); if (!ic) continue;
            var K3 = '\nvar k=' + (k - 1) + ';\n';
            ic.transform.position.expression = H + K3 + '[' + IX + ',' + IY + '-(S[k]<0?0:S[k])*TH];';
            ic.transform.opacity.expression = H + K3 + 'T[k].on?Math.max(T[k].c==HIDDEN?1:0,T[k].h)*100:0;';
        }
    }
    function getRig(lite) {
        var r = findRigComp(lite); if (r) return r;
        var root = findRoot(); if (!root) { alert("PSD comp bootle_1 not found in this project."); return null; }
        var miss = [], folder = null;
        var other = findRigComp(!lite); if (other && other.parentFolder) folder = other.parentFolder;
        r = makeRig(root, lite, miss, folder);
        if (miss.length) STATUS("Warning: " + miss.join("; "));
        return r;
    }
    // Đổi bình giữa Lite <-> Motion, giữ màu / fill / hidden / keyframe (thông số chỉ có ở Motion được cất trong comment)
    function snapOverrides(L) {
        var ov = L.property("ADBE Layer Overrides"), out = {};
        for (var i = 1; i <= ov.numProperties; i++) {
            var p = ov.property(i), keys = [];
            for (var k = 1; k <= p.numKeys; k++) keys.push([p.keyTime(k), p.keyValue(k)]);
            out[p.name] = {v: p.valueAtTime(0, false), keys: keys};
        }
        return out;
    }
    function restoreOverrides(L, snap) {
        var ov = L.property("ADBE Layer Overrides"), rest = {};
        for (var n in snap) {
            if (!snap.hasOwnProperty(n)) continue;
            var p = ov.property(n);
            if (!p) { rest[n] = snap[n]; continue; }
            var d = snap[n], hold = false;
            for (var h2 = 0; h2 < 4; h2++) if (n === TIERS[h2] || n === HIDS[h2]) hold = true;
            try {
                while (p.numKeys) p.removeKey(1);
                if (d.keys.length) { for (var k = 0; k < d.keys.length; k++) setProp(p, d.keys[k][1], d.keys[k][0], true, hold); }
                else p.setValue(d.v);
            } catch (e) {}
        }
        return rest;
    }
    function setMotion(list, on) {
        var target = getRig(!on); if (!target) return 0;
        var n = 0;
        app.beginUndoGroup(on ? "Water Sort: Motion on" : "Water Sort: Motion off");
        try {
            for (var i = 0; i < list.length; i++) {
                var L = list[i];
                if (L.source === target) continue;
                var snap = snapOverrides(L);
                var m = /WS_STASH=(.*)$/m.exec(L.comment || ""), stash = {};
                if (m) { try { stash = eval("(" + m[1] + ")"); } catch (eS) {} }
                for (var nm in stash) if (stash.hasOwnProperty(nm) && !snap.hasOwnProperty(nm)) snap[nm] = stash[nm];
                var anc = L.transform.anchorPoint.value;
                L.replaceSource(target, false);
                if (L.transform.anchorPoint.numKeys === 0) L.transform.anchorPoint.setValue(anc);
                var rest = restoreOverrides(L, snap);
                var c = (L.comment || "").replace(/\n?WS_STASH=.*$/m, "");
                var js = rest.toSource ? rest.toSource() : "";
                if (js && js !== "({})") c += "\nWS_STASH=" + js;
                L.comment = c;
                n++;
            }
        } catch (e) { alert("Motion switch error: " + e.toString() + (e.line ? " (line " + e.line + ")" : "")); }
        app.endUndoGroup();
        return n;
    }

    function build(COLS, ROWS, RANDOM, GX, GY) {
        var proj = app.project, root = null, i, k, missing = [], layoutComp = null, tpl = null;
        var act = proj.activeItem;
        if (act instanceof CompItem && !isPsdComp(act)) {
            for (i = 1; i <= act.numLayers; i++) {
                var cand = act.layer(i);
                if (cand.source && isPsdComp(cand.source) && !cand.guideLayer) { tpl = cand; root = cand.source; layoutComp = act; break; }
            }
        }
        if (!root && act && isPsdComp(act)) root = act;
        if (!root) for (i = 0; i < proj.selection.length; i++) if (isPsdComp(proj.selection[i])) { root = proj.selection[i]; break; }
        if (!root) for (i = 1; i <= proj.numItems; i++) if (isPsdComp(proj.item(i))) { root = proj.item(i); break; }
        if (!root) {
            var f = File.openDialog("Choose bootle_1.psb");
            if (!f) return;
            var io = new ImportOptions(f);
            io.importAs = io.canImportAs(ImportAsType.COMP_CROPPED_LAYERS) ? ImportAsType.COMP_CROPPED_LAYERS : ImportAsType.COMP;
            root = proj.importFile(io);
            if (!isPsdComp(root)) { alert("'liquid_solid-fill' / 'bottle_front' not found in the file."); return; }
        }

        app.beginUndoGroup("Water Sort: Build rig");
        try {
            var folder = proj.items.addFolder("WaterSort_Rig");
            var rig = findRigComp(true) || makeRig(root, true, missing, folder);   // bình Lite (nhẹ) cho layout

            // ---- layout ----
            var mc, MW, MH, sx, sy, ox, oy, scl;
            var rigAnchor = [132 + OFF[0], 355.5 + OFF[1]];   // tâm bootle_1 trong BOTTLE_RIG
            if (layoutComp) {
                // dàn lưới ngay trong comp chính, bình đầu tiên đúng vị trí + scale của layer bootle_1
                mc = layoutComp; MW = mc.width; MH = mc.height;
                var p0 = tpl.transform.position.value, s0 = tpl.transform.scale.value, a0 = tpl.transform.anchorPoint.value;
                rigAnchor = [a0[0] + OFF[0], a0[1] + OFF[1]];
                scl = s0[0];
                ox = p0[0]; oy = p0[1];
                sx = COLS > 1 ? (MW - 2 * ox) / (COLS - 1) : 0;
                sy = ROWS > 1 ? (MH - 2 * oy) / (ROWS - 1) : 0;
                if (!(sx > 0)) sx = 264 * scl / 100 * 1.35;   // layer mẫu nằm quá giữa -> khoảng cách theo kích thước bình
                if (!(sy > 0)) sy = 711 * scl / 100 * 1.15;
                tpl.enabled = false;  // ẩn layer bootle_1 gốc (giữ lại làm mẫu)
            } else {
                MW = 1080; MH = 1920;
                mc = proj.items.addComp("WATER_SORT_LAYOUT", MW, MH, 1, root.duration, root.frameRate);
                mc.parentFolder = folder;
                mc.layers.addSolid([0.03, 0.04, 0.12], "BG", MW, MH, 1).moveToEnd();
                sx = COLS > 1 ? Math.min(118, (MW - 120) / (COLS - 1)) : 0;
                sy = ROWS > 1 ? Math.min(265, (MH - 280) / (ROWS - 1)) : 0;
                scl = Math.min(33, (sy > 0 ? sy : 265) / 7.9, (sx > 0 ? sx : 118) / 3.2);
                ox = (MW - (COLS - 1) * sx) / 2; oy = (MH - (ROWS - 1) * sy) / 2;
            }
            // khoảng cách người dùng nhập (px, tâm-tới-tâm) thay cho tự động
            // khoảng cách nhập tay: số khác 0 (âm = xếp sang trái / lên trên)
            if (isFinite(GX) && GX !== 0) { sx = GX; if (!layoutComp) ox = (MW - (COLS - 1) * sx) / 2; }
            if (isFinite(GY) && GY !== 0) { sy = GY; if (!layoutComp) oy = (MH - (ROWS - 1) * sy) / 2; }
            var warn = "";
            for (i = COLS * ROWS - 1; i >= 0; i--) {
                var B = mc.layers.add(rig);
                B.name = "Bottle " + (i + 1);
                B.transform.position.setValue([ox + (i % COLS) * sx, oy + Math.floor(i / COLS) * sy]);
                B.transform.scale.setValue([scl, scl]);
                B.transform.anchorPoint.setValue(rigAnchor);
                B.comment = "WS_ANCHOR=" + rigAnchor[0] + "," + rigAnchor[1];
                if (RANDOM) {
                    try {
                        var ov = B.property("ADBE Layer Overrides");
                        var opts = [4, 4, 4, 4, 3, 3, 2, 1, 0], filled = opts[Math.floor(Math.random() * opts.length)];
                        for (var t = 0; t < 4; t++) { ov.property(TIERS[t]).setValue(t < filled ? 2 + Math.floor(Math.random() * 16) : 1); ov.property(FILLS[t]).setValue(t < filled ? 100 : 0); }
                    } catch (eR) { warn = "\n(Random colors failed: " + eR.toString() + ")"; }
                }
            }
            mc.openInViewer();
            var msg = "Done: " + COLS + "x" + ROWS + " Lite bottles in '" + mc.name + "'.\nSelect bottles in the timeline to edit them; tick Motion for bottles that need animation." + warn;
            if (missing.length) msg += "\n\nWarnings:\n- " + missing.join("\n- ");
            alert(msg);
        } catch (e) {
            alert("Build error: " + e.toString() + (e.line ? " (line " + e.line + ")" : ""));
        }
        app.endUndoGroup();
    }

    // Duyệt mọi thuộc tính có expression trong 1 comp
    function eachExpr(comp, fn) {
        function walk(g, L) {
            for (var i = 1; i <= g.numProperties; i++) {
                var pr = g.property(i);
                if (pr.propertyType === PropertyType.PROPERTY) { if (pr.canSetExpression && pr.expression !== "") fn(pr, L); }
                else walk(pr, L);
            }
        }
        for (var j = 1; j <= comp.numLayers; j++) walk(comp.layer(j), comp.layer(j));
    }
    // Bật lại expression bị AE tắt do lỗi, gắn lại track matte bằng bottle_liquid-mask; trả về báo cáo
    function repairRig(rig) {
        var rep = [], reenabled = 0;
        eachExpr(rig, function (pr, L) {
            var err = ""; try { err = pr.expressionError; } catch (e) {}
            if (!pr.expressionEnabled) { try { pr.expressionEnabled = true; reenabled++; } catch (e2) {} }
            if (err) rep.push(L.name + " > " + pr.name + ": " + err);
        });
        // track matte: LIQUID + SURFACE* phải dùng 1 layer bottle_liquid-mask
        var cons = [], masks = [], i;
        for (i = 1; i <= rig.numLayers; i++) {
            var L2 = rig.layer(i);
            if (L2.name.indexOf("bottle_liquid-mask") === 0) masks.push(L2);
            if (L2.name === "LIQUID" || L2.name.indexOf("SURFACE") === 0 || L2.name.indexOf("liquid_surface") === 0) cons.push(L2);
        }
        for (i = 0; i < cons.length; i++) {
            var c = cons[i], above = c.index > 1 ? rig.layer(c.index - 1) : null;
            var ok = above && above.name.indexOf("bottle_liquid-mask") === 0 && c.trackMatteType === TrackMatteType.ALPHA;
            if (typeof c.setTrackMatte === "function" && c.trackMatteLayer) ok = c.trackMatteLayer.name.indexOf("bottle_liquid-mask") === 0;
            if (ok) continue;
            if (!masks.length) { rep.push("Missing bottle_liquid-mask for " + c.name); continue; }
            var m = masks[Math.min(i, masks.length - 1)];
            if (typeof c.setTrackMatte === "function") c.setTrackMatte(m, TrackMatteType.ALPHA);
            else { m.moveBefore(c); c.trackMatteType = TrackMatteType.ALPHA; }
            m.transform.opacity.setValue(100);
            rep.push("Re-linked matte for " + c.name);
        }
        if (reenabled) rep.unshift("Re-enabled " + reenabled + " expression(s) switched off by errors");
        return rep;
    }
    function diagnose() {
        var b = getBottles(); if (!b.list.length) return;
        var L0 = b.list[0], ov = L0.property("ADBE Layer Overrides"), t0 = b.comp.time, out = [], k;
        out.push("Bottle: " + L0.name + "  (time " + timeToCurrentFormat(t0, b.comp.frameRate) + ")");
        for (k = 3; k >= 0; k--) {
            var cp = ov.property(TIERS[k]), fp = ov.property(FILLS[k]);
            var ci = Math.round(cp.valueAtTime(t0, false));
            out.push("T" + (k + 1) + ": " + (NAMES[ci - 1] || ("?" + ci)) + "  Fill " + Math.round(fp.valueAtTime(t0, false)) +
                     "  (color keys " + cp.numKeys + ", fill keys " + fp.numKeys + ")");
        }
        if (!L0.enabled) out.push("! Bottle layer is hidden (eye off)");
        if (L0.transform.opacity.value < 1) out.push("! Bottle layer opacity = 0");
        app.beginUndoGroup("Water Sort: Check");
        var r = repairRig(L0.source);
        app.endUndoGroup();
        out.push("");
        out.push("Rig '" + L0.source.name + "':");
        if (r.length) for (k = 0; k < r.length && k < 12; k++) out.push("- " + r[k]); else out.push("- no expression / matte errors");
        alert(out.join("\n"));
    }

    // Thêm khoảng trống d px phía trên rig cũ, giữ nguyên chỗ hiển thị của các bình ngoài comp chính
    function expandRig(rig, d) {
        rig.height = rig.height + d;
        var piv = layerByName(rig, "PIVOT");
        if (piv) { var pv = piv.transform.position.value; piv.transform.position.setValue([pv[0], pv[1] + d]); }
        var wv = layerByName(rig, WAVE_NAME); if (wv) wv.remove();   // addWave tạo lại theo kích thước mới
        var used = rig.usedIn;
        for (var i = 0; i < used.length; i++) {
            for (var j = 1; j <= used[i].numLayers; j++) {
                var L = used[i].layer(j);
                if (L.source !== rig) continue;
                var ap = L.transform.anchorPoint;
                if (ap.numKeys === 0) { var a = ap.value; ap.setValue([a[0], a[1] + d]); L.comment = "WS_ANCHOR=" + a[0] + "," + (a[1] + d); }
            }
        }
    }

    // Kiểm tra trước khi render: lỗi expression, expression trỏ tới layer không còn (vd _SOLVER cũ), expression bị tắt
    function preflight() {
        var proj = app.project, errs = [], dis = 0, solver = 0, rigs = 0, i, nErr = 0;
        try { if ($.global.__wsTask) app.cancelTask($.global.__wsTask); } catch (eT) {}
        for (i = 1; i <= proj.numItems; i++) {
            var it = proj.item(i);
            if (!(it instanceof CompItem)) continue;
            if (isRigComp(it)) rigs++;
            eachExpr(it, function (pr, L) {
                var e = ""; try { e = pr.expressionError; } catch (x) {}
                if (pr.expression.indexOf("_SOLVER") >= 0 && !layerByName(it, "_SOLVER")) solver++;
                if (!pr.expressionEnabled) dis++;
                if (e) { nErr++; if (errs.length < 8) errs.push(it.name + " > " + L.name + " > " + pr.name + ": " + e); }
            });
        }
        var msg = ["Pre-render check", "",
                   "Rig comps: " + rigs,
                   "Expression errors: " + nErr,
                   "Disabled expressions: " + dis,
                   "Old _SOLVER references: " + solver];
        if (errs.length) msg.push("", errs.join("\n"));
        var bad = nErr + dis + solver;
        if (bad && confirm(msg.join("\n") + "\n\nRepair now (Fix / upgrade rigs)?")) { fixOld(); return; }
        if (!bad) msg.push("", "OK - nothing from WaterSort should block rendering.\nTip: untick 'Live' while rendering.");
        alert(msg.join("\n"));
    }

    // Sửa rig đã tạo: anchor mặt nước/icon + gỡ expression lưới khỏi position/scale (giữ vị trí hiện tại)
    function fixOld() {
        var proj = app.project, root = null, i, j, nFix = 0, nGrid = 0;
        for (i = 1; i <= proj.numItems; i++) if (isPsdComp(proj.item(i))) { root = proj.item(i); break; }
        app.beginUndoGroup("Water Sort: Fix rig");
        try {
            var src = [];
            if (root) for (j = 0; j < ART.length; j++) { var r = findLayer(root, ART[j].path(), [0, 0]); if (r) src.push({r: r, c: ART[j].c}); }
            var capSrc = root ? findLayer(root, ["bottle_cap"], [0, 0]) : null, nCap = 0, nWave = 0, nExp = 0;
            for (i = 1; i <= proj.numItems; i++) {
                var it = proj.item(i);
                if (!(it instanceof CompItem)) continue;
                var isRig = isMotion(it);
                if (isLite(it) && isRigComp(it)) { applyLite(it); repairRig(it); }
                if (isRig) ensureCtrl(it);
                for (j = 1; j <= it.numLayers; j++) {
                    var L = it.layer(j);
                    if (isRig) {
                        for (var q = 0; q < src.length; q++) {
                            if (L.source && L.source === src[q].r.layer.source) {
                                L.transform.anchorPoint.setValue(anchorFor(src[q].r, src[q].c)); nFix++;
                            }
                        }
                    }
                    var ps = [L.transform.position, L.transform.scale];
                    for (var w = 0; w < 2; w++) {
                        var pr = ps[w];
                        if (pr.expression && pr.expression.indexOf("GRID_CTRL") >= 0) {
                            var cur = pr.valueAtTime(it.time, false);
                            pr.expression = "";
                            if (pr.numKeys === 0) pr.setValue(cur);
                            nGrid++;
                        }
                    }
                }
                try { var g = layerByName(it, "GRID_CTRL"); if (g) g.remove(); } catch (e2) {}
                if (isRig && it.height < RIG_H) { expandRig(it, RIG_H - it.height); nExp++; }
                if (isRig) { applyRig(it, root, null); nCap++; if (addWave(it)) nWave++; repairRig(it); }
            }
        } catch (e) { alert("Error: " + e.toString()); }
        app.endUndoGroup();
        var nA = fixAnchors();
        if (proj.file && confirm("Rigs fixed. Save the project now (recommended)?")) proj.save();
        alert("Done.\nAnchors fixed: " + nA + " bottles, " + nFix + " surface/icon layers\nMotion rigs updated: " + nCap + " (waves: " + nWave + ", headroom: " + nExp + ")\nOld grid expressions removed: " + nGrid);
    }

    // ======================================================================
    // điều khiển bình đang chọn
    // ======================================================================
    // các layer bình đang được chọn trong 1 comp
    function selBottles(c) {
        var out = [];
        if (!(c instanceof CompItem)) return out;
        var sel = c.selectedLayers;
        for (var i = 0; i < sel.length; i++) {
            var ov = sel[i].property("ADBE Layer Overrides");
            if (ov && ov.property(TIERS[0]) && isRigComp(sel[i].source)) out.push(sel[i]);
        }
        return out;
    }
    // Khi bấm vào panel, AE có thể không còn coi comp chính là activeItem -> dùng comp lần trước, rồi tìm comp có bình đang chọn
    function getBottles(quiet) {
        var proj = app.project, c = proj.activeItem, out = selBottles(c), i;
        if (!out.length && $.global.__wsLastComp) {
            try { var lc = $.global.__wsLastComp; if (lc && lc.numLayers >= 0) { var o2 = selBottles(lc); if (o2.length) { c = lc; out = o2; } } } catch (eL) { $.global.__wsLastComp = null; }
        }
        if (!out.length) {
            for (i = 1; i <= proj.numItems; i++) {
                var it = proj.item(i);
                if (!(it instanceof CompItem) || it.selectedLayers.length === 0) continue;
                var o3 = selBottles(it);
                if (o3.length) { c = it; out = o3; break; }
            }
        }
        if (out.length) $.global.__wsLastComp = c;
        if (!(c instanceof CompItem)) {
            if (!quiet) alert("Select one or more bottle layers in the timeline.");
            return {comp: null, list: []};
        }
        if (!out.length && !quiet) alert("Select one or more bottle layers in the timeline.");
        // rig cũ chưa có điều khiển Ẩn/Lộ màu -> tự nâng cấp 1 lần
        var seen = [];
        for (i = 0; i < out.length; i++) {
            var rig = out[i].source, done = false;
            for (var q = 0; q < seen.length; q++) if (seen[q] === rig) done = true;
            if (done) continue; seen.push(rig);
            if (!quiet && isMotion(rig) && (!out[i].property("ADBE Layer Overrides").property(HIDS[0]) || layerByName(rig, SOLVER_NAME) || !parade(layerByName(rig, "CTRL")).property("Icon Fade Start"))) {
                app.beginUndoGroup("Water Sort: Upgrade rig");
                try { ensureCtrl(rig); applyRig(rig, findRoot(), null); addWave(rig); } catch (eU) {}
                app.endUndoGroup();
            }
        }
        return {comp: c, list: out};
    }
    function setProp(prop, v, t, key, hold) {
        if (!prop) return;
        if (key || prop.numKeys > 0) {
            prop.setValueAtTime(t, v);
            if (hold) { try { var ki = prop.nearestKeyIndex(t); prop.setInterpolationTypeAtKey(ki, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD); } catch (e) {} }
        } else prop.setValue(v);
    }
    function applyOverride(name, v, key, hold, label) {
        var b = getBottles(); if (!b.list.length) return;
        app.beginUndoGroup("Water Sort: " + label);
        var miss = 0;
        try {
            for (var i = 0; i < b.list.length; i++) {
                var pr = b.list[i].property("ADBE Layer Overrides").property(name);
                if (!pr) { miss++; continue; }
                setProp(pr, v, b.comp.time, key, hold);
            }
            if (miss) {
                var nl = 0; for (var j2 = 0; j2 < b.list.length; j2++) if (isLite(b.list[j2].source)) nl++;
                STATUS(nl ? nl + " Lite bottle(s): turn on Motion to use '" + name + "'." : miss + " bottle(s) missing '" + name + "' - run Fix / upgrade rigs.");
            }
        }
        catch (e) { alert(e.toString()); }
        app.endUndoGroup();
    }
    // Dàn lại các bình đang chọn theo lưới (bình có index nhỏ nhất làm gốc). Bình có key position: dời cả bộ key.
    function relayout(cols, gx, gy) {
        var b = getBottles(); if (!b.list.length) return;
        var L = b.list.slice(0); L.sort(function (a, c) { return a.index - c.index; });
        // trống -> tự lấy khoảng cách hiện có giữa các bình (hoặc theo kích thước bình); cho phép số âm
        var sc0 = Math.abs(L[0].transform.scale.value[0]) / 100 || 0.33;
        if (!isFinite(gx) || gx === 0) gx = Math.round(264 * sc0 * 1.35);
        if (!isFinite(gy) || gy === 0) gy = Math.round(711 * sc0 * 1.15);
        var o = L[0].transform.position.valueAtTime(0, false);
        app.beginUndoGroup("Water Sort: Relayout");
        try {
            for (var i = 0; i < L.length; i++) {
                var p = L[i].transform.position;
                if (p.expression !== "") p.expression = "";
                var tgt = [o[0] + (i % cols) * gx, o[1] + Math.floor(i / cols) * gy];
                if (p.numKeys === 0) { var v = p.value; p.setValue(v.length > 2 ? [tgt[0], tgt[1], v[2]] : tgt); }
                else {
                    var cur = p.valueAtTime(0, false), d = [tgt[0] - cur[0], tgt[1] - cur[1]];
                    for (var k = 1; k <= p.numKeys; k++) { var kv = p.keyValue(k); kv[0] += d[0]; kv[1] += d[1]; p.setValueAtKey(k, kv); }
                }
            }
        } catch (e) { alert(e.toString()); }
        app.endUndoGroup();
    }
    // Sửa vị trí bình sau khi AE crash / rig bị đổi kích thước: đưa anchor về đúng tâm bình
    function fixAnchors() {
        var proj = app.project, n = 0;
        app.beginUndoGroup("Water Sort: Fix anchors");
        try {
            for (var i = 1; i <= proj.numItems; i++) {
                var it = proj.item(i);
                if (!(it instanceof CompItem)) continue;
                for (var j = 1; j <= it.numLayers; j++) {
                    var L = it.layer(j);
                    if (!(L.source instanceof CompItem) || !layerByName(L.source, "CTRL") || !layerByName(L.source, "PIVOT")) continue;
                    var ap = L.transform.anchorPoint; if (ap.numKeys) continue;
                    var want = null, m = /WS_ANCHOR=([-\d.]+),([-\d.]+)/.exec(L.comment || "");
                    if (m) want = [parseFloat(m[1]), parseFloat(m[2])];
                    else if (L.source.height === RIG_H) want = [132 + OFF[0], 355.5 + OFF[1]];
                    if (!want) continue;
                    var a = ap.value;
                    if (Math.abs(a[0] - want[0]) > 0.5 || Math.abs(a[1] - want[1]) > 0.5) { ap.setValue(want); n++; }
                    L.comment = "WS_ANCHOR=" + want[0] + "," + want[1];
                }
            }
        } catch (e) { alert(e.toString()); }
        app.endUndoGroup();
        return n;
    }

    // ---------- Hidden: lộ màu ----------
    var STATUS = function (t) {};
    // AE đang render (Render Queue) -> panel không đọc / ghi project
    function isRendering() { try { return !!(app.project && app.project.renderQueue && app.project.renderQueue.rendering); } catch (e) { return true; } }
    // số an toàn: bool -> 0/1, NaN/Infinity/mảng lỗi -> giá trị mặc định
    function fnum(v, d) {
        if (v === true) return 1; if (v === false) return 0;
        if (v instanceof Array) v = v[0];
        var x = Number(v);
        return (isFinite(x)) ? x : d;
    }
    function clampN(v, a, b, d) { var x = fnum(v, d); return x < a ? a : (x > b ? b : x); }   // panel gán lại để hiện thông báo
    var REVEAL = {delay: 4, dur: 18, ease: 1};   // ease: 0 đều, 1 êm, 2 nhanh→chậm, 3 chậm→nhanh
    var AUTO_REVEAL = {on: true};   // frame, chỉnh trên panel
    function exposedTop(ov, t) {          // tầng cao nhất còn nước tại t (-1 nếu rỗng)
        for (var k = 3; k >= 0; k--) {
            if (Math.round(ov.property(TIERS[k]).valueAtTime(t, false)) > 1 && ov.property(FILLS[k]).valueAtTime(t, false) > 0.5) return k;
        }
        return -1;
    }
    function isHiddenAt(ov, k, t) {
        try { return ov.property(HIDS[k]).valueAtTime(t, false) > 0.5 && ov.property(REVS[k]).valueAtTime(t, false) < 99.9; } catch (e) { return false; }
    }
    // tạo key lộ màu cho tầng k bắt đầu tại t
    function keyReveal(ov, k, t, fd) {
        var rp = ov.property(REVS[k]), t0 = t + REVEAL.delay * fd, t1 = t0 + Math.max(1, REVEAL.dur) * fd;
        setProp(rp, 0, t0, true, false);
        setProp(rp, 100, t1, true, false);
        shapeFade(rp, rp.nearestKeyIndex(t0), rp.nearestKeyIndex(t1));
    }
    // kiểu mờ dần giữa 2 key: đều / êm / nhanh→chậm / chậm→nhanh
    function shapeFade(rp, a, b) {
        try {
            if (REVEAL.ease === 0) {
                rp.setInterpolationTypeAtKey(a, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
                rp.setInterpolationTypeAtKey(b, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
                return;
            }
            var outA = [10, 75, 10, 85][REVEAL.ease], inB = [10, 75, 85, 10][REVEAL.ease];
            rp.setInterpolationTypeAtKey(a, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
            rp.setInterpolationTypeAtKey(b, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
            rp.setTemporalEaseAtKey(a, rp.keyInTemporalEase(a), [new KeyframeEase(0, outA)]);
            rp.setTemporalEaseAtKey(b, [new KeyframeEase(0, inB)], rp.keyOutTemporalEase(b));
        } catch (e) {}
    }
    // Quét keyframe Fill/màu của bình: lúc 1 tầng Hidden thành tầng trên cùng -> key mờ dần lớp che.
    // actT: playhead của thao tác. Nếu tầng lộ ra do chỉnh tĩnh (không có key), lớp che mờ dần từ actT.
    function bakeReveal(L, comp, actT) {
        var ov = L.property("ADBE Layer Overrides"), fd = comp.frameDuration, k, q, n = 0;
        if (!ov.property(REVS[0]) || !ov.property(HIDS[0])) return -1;
        if (actT === undefined || actT === null) actT = comp.time;
        var times = [0];
        for (k = 0; k < 4; k++) {
            var fp = ov.property(FILLS[k]); for (q = 1; q <= fp.numKeys; q++) times.push(fp.keyTime(q));
            var cp = ov.property(TIERS[k]); for (q = 1; q <= cp.numKeys; q++) times.push(cp.keyTime(q));
        }
        times.sort(function (a, b) { return a - b; });
        var hid = [], exp = [null, null, null, null];
        for (k = 0; k < 4; k++) hid[k] = ov.property(HIDS[k]).value > 0.5 || ov.property(HIDS[k]).numKeys > 0;
        for (q = 0; q < times.length; q++) {
            var t = times[q], top = exposedTop(ov, t + fd * 0.5);
            if (top < 0 || !hid[top] || exp[top] !== null) continue;
            if (ov.property(HIDS[top]).valueAtTime(t, false) < 0.5) continue;
            exp[top] = t;
        }
        for (k = 0; k < 4; k++) {
            if (!hid[k]) continue;
            var rp = ov.property(REVS[k]);
            if (exp[k] === null) { while (rp.numKeys) rp.removeKey(1); rp.setValue(0); continue; }   // chưa lộ -> còn che
            if (exp[k] <= 0) {                                       // lộ do chỉnh tĩnh
                if (rp.numKeys >= 2) { n++; continue; }              // đã có chuyển động mờ -> giữ nguyên
                while (rp.numKeys) rp.removeKey(1);
                keyReveal(ov, k, actT, fd); n++; continue;
            }
            while (rp.numKeys) rp.removeKey(1);
            rp.setValue(0);
            keyReveal(ov, k, exp[k], fd); n++;
        }
        return n;
    }

    // bình có tầng bị che -> tạo lại key lộ màu theo timeline hiện tại
    function autoReveal(bottles) {
        if (!AUTO_REVEAL.on) return;
        var b = bottles || getBottles(true); if (!b.list.length) return;
        app.beginUndoGroup("Water Sort: Auto reveal");
        try {
            for (var i = 0; i < b.list.length; i++) {
                var ov = b.list[i].property("ADBE Layer Overrides"), any = false;
                for (var k = 0; k < 4; k++) { var hp = ov.property(HIDS[k]); if (hp && (hp.value > 0.5 || hp.numKeys)) any = true; }
                if (any) bakeReveal(b.list[i], b.comp, b.comp.time);
            }
        } catch (e) {}
        app.endUndoGroup();
    }

    // Đóng / mở nắp: chỉ cho bình đã 1 màu + đầy tại playhead
    function capAnim(close, frames) {
        var b = motionOnly(getBottles()); if (!b.list.length) return;
        var t0 = b.comp.time, t1 = t0 + frames * b.comp.frameDuration, skipped = 0;
        app.beginUndoGroup(close ? "Water Sort: Close cap" : "Water Sort: Open cap");
        try {
            for (var i = 0; i < b.list.length; i++) {
                var ov = b.list[i].property("ADBE Layer Overrides");
                if (!ov.property("Cap %")) { skipped++; continue; }
                var c0 = Math.round(ov.property(TIERS[0]).valueAtTime(t0, false)), ok = c0 > 1 && c0 !== NAMES.length;
                for (var k = 0; k < 4; k++) {
                    if (Math.round(ov.property(TIERS[k]).valueAtTime(t0, false)) !== c0 || ov.property(FILLS[k]).valueAtTime(t0, false) < 99.5) ok = false;
                }
                if (close && !ok) { skipped++; continue; }
                var cp = ov.property("Cap %");
                setProp(cp, close ? 0 : cp.valueAtTime(t0, false), t0, true, false);
                setProp(cp, close ? 100 : 0, t1, true, false);
            }
        } catch (e) { alert(e.toString()); }
        app.endUndoGroup();
        if (skipped) STATUS(skipped + " bottle(s) skipped: cap needs 4 full tiers of one color, none hidden.");
    }

    // Đổ vào: tầng trống thấp nhất nhận màu, Fill 0 -> 100.
    // Đổ ra : tầng cao nhất còn nước (hoặc cả khối cùng màu) Fill hiện tại -> 0.
    // chỉ giữ bình Motion; báo số bình Lite bị bỏ qua
    function motionOnly(b) {
        var keep = [], lite = 0;
        for (var i = 0; i < b.list.length; i++) { if (isMotion(b.list[i].source)) keep.push(b.list[i]); else lite++; }
        if (lite) STATUS(lite + " Lite bottle(s) skipped - turn on Motion first.");
        return {comp: b.comp, list: keep};
    }
    function pour(isIn, color, frames, wholeRun) {
        var b = motionOnly(getBottles()); if (!b.list.length) return;
        var t0 = b.comp.time, t1 = t0 + frames * b.comp.frameDuration, skipped = 0;
        app.beginUndoGroup(isIn ? "Water Sort: Pour in" : "Water Sort: Pour out");
        try {
            for (var i = 0; i < b.list.length; i++) {
                var ov = b.list[i].property("ADBE Layer Overrides");
                var cols = [], fills = [], k;
                for (k = 0; k < 4; k++) {
                    cols[k] = Math.round(ov.property(TIERS[k]).valueAtTime(t0, false));
                    fills[k] = ov.property(FILLS[k]).valueAtTime(t0, false);
                }
                var top = -1;
                for (k = 3; k >= 0; k--) if (cols[k] > 1 && fills[k] > 0.001) { top = k; break; }
                if (isIn) {
                    var tgt = top + 1;
                    if (tgt > 3) { skipped++; continue; }
                    setProp(ov.property(TIERS[tgt]), color, t0, true, true);
                    setProp(ov.property(FILLS[tgt]), 0, t0, true, false);
                    setProp(ov.property(FILLS[tgt]), 100, t1, true, false);
                } else {
                    if (top < 0) { skipped++; continue; }
                    var lo = top;
                    if (wholeRun && cols[top] !== NAMES.length) while (lo > 0 && cols[lo - 1] === cols[top] && fills[lo - 1] > 0.001) lo--;
                    for (k = lo; k <= top; k++) {
                        setProp(ov.property(FILLS[k]), fills[k], t0, true, false);
                        setProp(ov.property(FILLS[k]), 0, t1, true, false);
                    }

                }
            }
        } catch (e) { alert(e.toString()); }
        app.endUndoGroup();
        autoReveal(b);
        if (skipped) STATUS(skipped + " bottle(s) skipped (" + (isIn ? "full" : "empty") + ").");
    }

    // ======================================================================
    // Tự cập nhật phiên bản panel
    // Nguồn: đường dẫn file (thư mục chung / Google Drive / Dropbox đồng bộ trên máy) hoặc link tải trực tiếp (http/https)
    // ======================================================================
    function getSetting(k, d) { try { return app.settings.haveSetting(WS_SETTINGS, k) ? app.settings.getSetting(WS_SETTINGS, k) : d; } catch (e) { return d; } }
    function setSetting(k, v) { try { app.settings.saveSetting(WS_SETTINGS, k, String(v)); } catch (e) {} }
    function verOf(txt) { var m = /WS_VERSION\s*=\s*"([0-9.]+)"/.exec(txt || ""); return m ? m[1] : null; }
    function newer(a, b) {   // a > b ?
        var x = a.split("."), y = b.split(".");
        for (var i = 0; i < Math.max(x.length, y.length); i++) {
            var p = parseInt(x[i] || "0", 10), q = parseInt(y[i] || "0", 10);
            if (p !== q) return p > q;
        }
        return false;
    }
    function readText(f) { f.encoding = "UTF-8"; if (!f.open("r")) return null; var t = f.read(); f.close(); return t; }
    function canWrite() {
        try { return app.preferences.getPrefAsLong("Main Pref Section", "Pref_SCRIPTING_FILE_NETWORK_SECURITY") === 1; } catch (e) { return true; }
    }
    function fetchSource(src) {
        src = (src || "").replace(/^\s+|\s+$/g, "");
        if (!src) return {err: "No update source set."};
        if (/^https?:\/\//i.test(src)) {
            var tmp = new File(Folder.temp.fsName + "/WaterSort_Panel_update.jsx");
            try { if (tmp.exists) tmp.remove(); } catch (e0) {}
            var q = '"';
            var url = src + (src.indexOf("?") >= 0 ? "&" : "?") + "nocache=" + new Date().getTime();   // tránh bản cũ trong cache
            var cmd = ($.os.indexOf("Windows") >= 0 ? "curl.exe" : "/usr/bin/curl") + " -L -s -f --connect-timeout 4 --max-time 8 -H " + q + "Cache-Control: no-cache" + q + " -o " + q + tmp.fsName + q + " " + q + url + q;
            try { system.callSystem(cmd); } catch (e1) { return {err: "curl failed: " + e1.toString()}; }
            if (!tmp.exists) return {err: "Download failed (check network / direct link)."};
            return {text: readText(tmp)};
        }
        var f = new File(src);
        if (!f.exists) return {err: "File not found: " + src};
        return {text: readText(f)};
    }
    // quiet = true: chỉ báo khi có bản mới
    function checkUpdate(quiet) {
        var src = getSetting("updateSource", WS_DEFAULT_SOURCE);
        if (!src) { if (!quiet) alert("Enter an update source (file path or download link) first."); return; }
        if (!canWrite()) {
            if (!quiet) alert("Enable Edit > Preferences > Scripting & Expressions > 'Allow Scripts to Write Files and Access Network', then retry.");
            return;
        }
        var r = fetchSource(src);
        if (r.err) { if (!quiet) alert(r.err); return; }
        var txt = r.text, v = verOf(txt);
        if (!txt || txt.length < 20000 || txt.indexOf("WaterSort_Panel") < 0 || !v) {
            if (!quiet) alert("Downloaded file is not a valid WaterSort_Panel (the link may return a web page).");
            return;
        }
        if (!newer(v, WS_VERSION)) { if (!quiet) alert("You are on the latest version (" + WS_VERSION + ")."); return; }
        if (!confirm("New version " + v + " available (current " + WS_VERSION + "). Update now?")) return;
        var me = new File($.fileName);
        try {
            var bak = new File(me.fsName.replace(/\.jsx(bin)?$/i, "") + "_" + WS_VERSION + ".bak");
            if (bak.exists) bak.remove();
            me.copy(bak.fsName);
            me.encoding = "UTF-8";
            if (!me.open("w")) throw new Error("cannot write: " + me.fsName);
            me.write(txt); me.close();
        } catch (e2) {
            alert("Could not write the update: " + e2.toString() + "\n(If the panel is in Program Files, run AE as Administrator once or copy the file manually.)");
            return;
        }
        $.global.__wsNewFile = me.fsName;
        try { if ($.global.__wsTask) app.cancelTask($.global.__wsTask); } catch (eT) {}
        app.scheduleTask("$.global.__wsDoReload()", 60, false);   // nạp lại panel sau khi nút bấm xong
    }

    // nạp lại panel bằng file mới: panel dock thì vẽ lại trong cùng ô, cửa sổ nổi thì mở cửa sổ mới
    $.global.__wsDoReload = function () {
        var f = new File($.global.__wsNewFile || $.fileName), host = $.global.__wsHostPanel;
        try {
            if (host && host instanceof Panel) {
                while (host.children.length) host.remove(host.children[0]);
                $.global.__wsReloadHost = host;
                try { $.evalFile(f); } finally { $.global.__wsReloadHost = null; }
                host.layout.layout(true); host.layout.resize();
            } else {
                try { if (host) host.close(); } catch (e0) {}
                $.evalFile(f);
            }
        } catch (e) { alert("Updated, but reload failed: " + e.toString() + "\nClose and reopen the panel."); }
    };

    // ======================================================================
    // UI
    // ======================================================================
    function buildUI(thisObj) {
        var w = (thisObj instanceof Panel) ? thisObj : new Window("palette", "WaterSort", undefined, {resizeable: true});
        w.orientation = "column"; w.alignChildren = ["fill", "top"]; w.spacing = 4; w.margins = 6;
        $.global.__wsHostPanel = w;

        // ---------- 60-30-10 colours: 60% nền tối, 30% khối phụ, 10% điểm nhấn ----------
        var C60 = [0.118, 0.122, 0.141], C30 = [0.165, 0.176, 0.208], C10 = [0.180, 0.769, 0.714], TXT = [0.82, 0.84, 0.88], DIM = [0.55, 0.58, 0.64];
        function bg(el, c) { try { el.graphics.backgroundColor = el.graphics.newBrush(el.graphics.BrushType.SOLID_COLOR, c); } catch (e) {} }
        function fg(el, c) { try { el.graphics.foregroundColor = el.graphics.newPen(el.graphics.PenType.SOLID_COLOR, c, 1); } catch (e) {} }
        bg(w, C60);

        // ---------- UI helpers ----------
        function tip(parent, text) {
            var b = parent.add("button", undefined, "?"); b.preferredSize = [20, 18]; b.helpTip = text;
            b.onClick = function () { alert(text); };
            return b;
        }
        function box(parent, title, help) {   // khối 30%: tiêu đề màu nhấn + nút ?
            var g = parent.add("group"); g.orientation = "column"; g.alignChildren = ["fill", "top"]; g.margins = [6, 4, 6, 6]; g.spacing = 3;
            bg(g, C30);
            var h = g.add("group"); h.alignment = ["fill", "top"]; h.margins = 0;
            var t = h.add("statictext", undefined, title.toUpperCase()); t.alignment = ["fill", "center"]; fg(t, C10);
            try { t.graphics.font = ScriptUI.newFont(t.graphics.font.name, "BOLD", t.graphics.font.size); } catch (e) {}
            if (help) tip(h, help).alignment = ["right", "center"];
            return g;
        }
        function row(parent) { var g = parent.add("group"); g.spacing = 4; g.alignChildren = ["left", "center"]; g.margins = 0; return g; }
        function lbl(parent, text, wdt, dim) { var t = parent.add("statictext", undefined, text); if (wdt) t.preferredSize.width = wdt; fg(t, dim ? DIM : TXT); return t; }
        function num(s) { var v = parseFloat(s); return isNaN(v) ? NaN : v; }
        // ô số thay thanh kéo: gõ số, hoặc ↑/↓ (Shift = x10). onCommit(v) chạy khi đổi.
        function numField(parent, val, min, max, step, chars, onCommit) {
            var e = parent.add("edittext", undefined, String(val)); e.characters = chars || 4;
            e.min = min; e.max = max;
            function commit(v) { v = Math.max(min, Math.min(max, v)); e.text = String(Math.round(v * 100) / 100); if (onCommit) onCommit(v); }
            e.onChange = function () { var v = num(e.text); if (!isNaN(v)) commit(v); };
            try {
                e.addEventListener("keydown", function (k) {
                    var d = 0; if (k.keyName === "Up") d = 1; else if (k.keyName === "Down") d = -1; else return;
                    var v = num(e.text); if (isNaN(v)) v = 0;
                    commit(v + d * step * (k.shiftKey ? 10 : 1)); k.preventDefault();
                });
            } catch (eK) {}
            e.setNum = function (v) { e.text = String(Math.round(fnum(v, 0) * 100) / 100); };
            return e;
        }
        function keyBtn(parent, help) { var b = parent.add("button", undefined, "◆"); b.preferredSize = [22, 20]; b.helpTip = help || "Set keyframe at playhead"; return b; }

        // ---------- top bar ----------
        var top = row(w);
        var bRead = top.add("button", undefined, "Read"); bRead.preferredSize = [48, 22]; bRead.helpTip = "Read the selected bottle";
        var bDiag = top.add("button", undefined, "Check"); bDiag.preferredSize = [52, 22]; bDiag.helpTip = "Check & repair the selected bottle";
        var cbAuto = top.add("checkbox", undefined, "Auto-key"); fg(cbAuto, TXT);
        var cbLive = top.add("checkbox", undefined, "Live"); fg(cbLive, TXT); cbLive.value = getSetting("liveRead", "1") === "1";
        cbLive.helpTip = "Re-read the selected bottle every second";
        tip(top, "Read: load the selected bottle into the panel.\nCheck: tier report, re-enable broken expressions, re-link mattes.\nAuto-key: every change sets a keyframe at the playhead.\nLive: re-read the selection every second (turn off while rendering).\nWith several bottles selected, changes apply to all of them.\nNumber fields: type a value or use Up/Down arrows (Shift = x10).");

        var tp = w.add("tabbedpanel"); tp.alignChildren = ["fill", "top"]; tp.margins = [2, 4, 2, 2];
        var T1 = tp.add("tab", undefined, "Bottle"), T2 = tp.add("tab", undefined, "Effects"), T3 = tp.add("tab", undefined, "Setup");
        T1.alignChildren = T2.alignChildren = T3.alignChildren = ["fill", "top"]; T1.spacing = T2.spacing = T3.spacing = 4;

        // ================= TAB Bottle =================
        var pM = box(T1, "Mode", "Lite (default): light bottle for layout and colors only (no animation).\nMotion: full rig - tilt, pour, waves, cap, Hidden fade. Colors stay editable.\nSwitching keeps colors, fill, hidden and keyframes; Motion-only values are stored and restored.\nSelect several bottles to switch them together.");
        var gM = row(pM);
        var cbMotion = gM.add("checkbox", undefined, "Motion"); fg(cbMotion, TXT);
        var stM = lbl(gM, "Lite - colors + layout", 180, true);

        var pT = box(T1, "Tiers", "One row per tier (T4 top, T1 bottom).\nColor: real color of the tier (Empty = none).\nFill %: 0 = hidden, 100 = full. Picking a color on an empty tier fills it to 100.\nHid: cover the tier with '?' - it opens when the tiers above are emptied.\n◆: key color + fill of this tier.\nEmpty tiers are skipped, liquid above falls down.");
        var gh = row(pT);
        lbl(gh, "", 18, true); lbl(gh, "Color", 104, true); lbl(gh, "Fill %", 44, true); lbl(gh, "Hid", 26, true); lbl(gh, "Key", 22, true);
        var dd = [], eF = [], bKF = [], cH = [], sw = [], LBL = ["T1", "T2", "T3", "T4"];
        for (var t = 3; t >= 0; t--) {
            var g = row(pT);
            lbl(g, LBL[t], 18);
            sw[t] = g.add("group"); sw[t].preferredSize = [10, 18]; sw[t].margins = 0;
            dd[t] = g.add("dropdownlist", undefined, PICK); dd[t].selection = 0; dd[t].preferredSize.width = 90;
            eF[t] = numField(g, 100, 0, 100, 5, 3, null);
            var hg = g.add("group"); hg.preferredSize.width = 26; hg.alignChildren = ["center", "center"]; hg.margins = 0;
            cH[t] = hg.add("checkbox", undefined, ""); cH[t].helpTip = "Hidden: cover this tier with '?'";
            bKF[t] = keyBtn(g, "Key color + fill of this tier");
        }
        function paintSwatch(ti) {
            try {
                var ci = dd[ti].selection ? dd[ti].selection.index + 1 : 1;
                var c = ci > 1 ? PAL[ci - 2][0] : null;
                if (cH[ti].value) c = PAL[PAL.length - 1][0];
                bg(sw[ti], c ? [c[0] / 255, c[1] / 255, c[2] / 255] : C60);
                sw[ti].visible = false; sw[ti].visible = true;
            } catch (e) {}
        }
        var bKeyAll = pT.add("button", undefined, "◆ Key all (colors, fill, tilt, cap)");

        var pP = box(T1, "Pour", "Keys from the playhead over 'Frames'.\n▲ In: lowest empty tier gets the chosen color, Fill 0 → 100.\n▼ Out: top tier (or the whole same-color block) Fill → 0.\nMotion bottles only. Hidden tiers that get exposed fade open (Effects tab).");
        var gP1 = row(pP);
        var ddPour = gP1.add("dropdownlist", undefined, PICK.slice(1)); ddPour.selection = 0; ddPour.preferredSize.width = 90;
        var bIn = gP1.add("button", undefined, "▲ In"); bIn.preferredSize.width = 54;
        var bOut = gP1.add("button", undefined, "▼ Out"); bOut.preferredSize.width = 54;
        var gP2 = row(pP);
        lbl(gP2, "Frames", 46, true);
        var eDur = numField(gP2, 20, 1, 600, 1, 3, null);
        var cbRun = gP2.add("checkbox", undefined, "Whole color block"); cbRun.value = true; fg(cbRun, TXT);

        // ================= TAB Effects =================
        var pR = box(T2, "Tilt / Cap", "Tilt (°): liquid stays level and keeps its volume. Writes the bottle's 'Tilt' (not layer Rotation).\nCap %: only shows when all 4 tiers are one color, full and not hidden. 0 = off, 100 = closed.\nClose / Open: key the cap from the playhead over 'Frames' (Bottle tab). Motion bottles only.");
        var gR = row(pR);
        lbl(gR, "Tilt °", 40, true);
        var eRot = numField(gR, 0, -180, 180, 1, 4, function (v) { applyOverride("Tilt", v, cbAuto.value, false, "Rotation"); });
        var bKeyRot = keyBtn(gR);
        lbl(gR, "  Cap %", 44, true);
        var eCap = numField(gR, 0, 0, 100, 5, 3, function (v) { applyOverride("Cap %", v, cbAuto.value, false, "Cap"); });
        var bKeyCap = keyBtn(gR);
        var gC2 = row(pR);
        var bCapOn = gC2.add("button", undefined, "Close cap");
        var bCapOff = gC2.add("button", undefined, "Open cap");

        var pV = box(T2, "Hidden", "Tiers with 'Hid' show a dark cover with '?'. When the tiers above are emptied, the cover fades out (opacity) to the real color and the '?' fades too.\nDelay / Fade: frames to wait / frames to fade.\nEase: Linear / Smooth / Fast→slow / Slow→fast.\nCover %: manual cover of one tier (100 = covered, 0 = open), ◆ to key.\n'?' tilt fade: the '?' fades from angle 1 and is gone at angle 2, comes back upright.\nAuto: every panel edit recalculates the fade keys (overwrites hand-made reveal keys).\nBake: use when you keyed Fill outside the panel.  Reveal now: open the top hidden tier at the playhead.");
        var gV1 = row(pV);
        var cbRv = gV1.add("checkbox", undefined, "Auto"); cbRv.value = true; fg(cbRv, TXT);
        lbl(gV1, "Delay", 34, true); var eRD = numField(gV1, 4, 0, 600, 1, 3, null);
        lbl(gV1, "Fade", 30, true); var eRT = numField(gV1, 18, 1, 600, 1, 3, null);
        var gV0 = row(pV);
        lbl(gV0, "Ease", 34, true);
        var ddEase = gV0.add("dropdownlist", undefined, ["Linear", "Smooth", "Fast→slow", "Slow→fast"]); ddEase.selection = 1; ddEase.preferredSize.width = 90;
        lbl(gV0, "Cover", 36, true);
        var ddCT = gV0.add("dropdownlist", undefined, ["T4", "T3", "T2", "T1"]); ddCT.selection = 0;
        var eCO = numField(gV0, 100, 0, 100, 5, 3, function (v) { setCover(v, cbAuto.value); });
        var bKCO = keyBtn(gV0);
        var gV4 = row(pV);
        lbl(gV4, "'?' tilt fade", 70, true);
        var eIF0 = numField(gV4, 0, 0, 90, 1, 3, null); lbl(gV4, "° →", 22, true);
        var eIF1 = numField(gV4, 25, 0.1, 90, 1, 3, null); lbl(gV4, "°", 10, true);
        var gV2 = row(pV);
        var bBake = gV2.add("button", undefined, "Bake keys");
        var bRvNow = gV2.add("button", undefined, "Reveal now");

        var pW = box(T2, "Waves", "Turbulent Displace on the top liquid surface (Motion bottles).\nAuto: waves while Fill is changing (pouring), ramp in / out in seconds.\nManual %: waves without pouring (keyable).\nValues apply to the selected bottles immediately.");
        var gW1 = row(pW);
        var cbWA = gW1.add("checkbox", undefined, "Auto"); cbWA.value = true; fg(cbWA, TXT);
        lbl(gW1, "Manual %", 54, true);
        var eWM = numField(gW1, 0, 0, 100, 5, 3, function (v) { applyOverride("Wave Manual %", v, cbAuto.value, false, "Wave Manual"); });
        var bKWM = keyBtn(gW1);
        var WF = [["Wave Amount", "Amount", 25, 0, 500, 1], ["Wave Size", "Size", 40, 2, 1000, 1], ["Wave Complexity", "Detail", 2, 1, 10, 1],
                  ["Wave Speed", "Speed", 1.5, 0, 20, 0.1], ["Wave Ramp In (s)", "In s", 0.3, 0, 5, 0.1], ["Wave Ramp Out (s)", "Out s", 0.8, 0, 5, 0.1]];
        var eW = [];
        for (var wi = 0; wi < WF.length; wi += 3) {
            var gw = row(pW);
            for (var wj = wi; wj < wi + 3; wj++) {
                lbl(gw, WF[wj][1], 42, true);
                (function (k2) { eW[k2] = numField(gw, WF[k2][2], WF[k2][3], WF[k2][4], WF[k2][5], 3, function (v) { applyOverride(WF[k2][0], v, cbAuto.value, false, WF[k2][0]); }); })(wj);
            }
        }
        var bKW = pW.add("button", undefined, "◆ Key wave values");

        // ================= TAB Setup =================
        var pS = box(T3, "Grid", "Open the main comp that holds the bootle_1 layer, then Build: the first bottle uses its position + scale, the rest are spread evenly (Lite bottles).\nGap X/Y: center-to-center px (negative = leftwards / upwards, empty = auto).\nRe-layout: arrange the selected bottles by Cols + Gap (keyed positions move as a whole).");
        var gS1 = row(pS);
        lbl(gS1, "Cols", 30, true); var eC = numField(gS1, 9, 1, 50, 1, 3, null);
        lbl(gS1, "Rows", 32, true); var eR = numField(gS1, 7, 1, 50, 1, 3, null);
        var cbR = gS1.add("checkbox", undefined, "Random colors"); cbR.value = true; fg(cbR, TXT);
        var gS2 = row(pS);
        lbl(gS2, "Gap X", 36, true); var eGX = gS2.add("edittext", undefined, ""); eGX.characters = 4;
        lbl(gS2, "Gap Y", 36, true); var eGY = gS2.add("edittext", undefined, ""); eGY.characters = 4;
        eGX.helpTip = eGY.helpTip = "px between bottle centers. Negative = to the left / upwards. Empty = automatic.";
        var gS3 = row(pS);
        var bBuild = gS3.add("button", undefined, "Build grid");
        var bRelay = gS3.add("button", undefined, "Re-layout selected");

        var pF = box(T3, "Repair", "Pre-render check: scans the whole project for expression errors, disabled expressions and leftovers from old versions that can block exporting, and offers to repair them.\nUpdate every BOTTLE_LITE / BOTTLE_RIG in the project to the latest logic (positions and keys kept): surfaces, hidden, cap, waves, cap headroom, anchors after a crash, old grid expressions.\nAsks to save the project afterwards.");
        var gF = row(pF);
        var bFix = gF.add("button", undefined, "Fix / upgrade rigs");
        var bPre = gF.add("button", undefined, "Pre-render check"); bPre.helpTip = "Scan the whole project for expression errors / leftovers that can stop a render, and repair them";

        var pU = box(T3, "Update  v" + WS_VERSION, "Source: direct download link (default = GitHub channel) or a file path / shared folder.\nCheck: if newer, download, keep a .bak and reload the panel.\nNeeds Preferences > Scripting & Expressions > 'Allow Scripts to Write Files and Access Network'.");
        var gU1 = row(pU);
        var eUS = gU1.add("edittext", undefined, getSetting("updateSource", WS_DEFAULT_SOURCE)); eUS.preferredSize.width = 150;
        var bUB = gU1.add("button", undefined, "..."); bUB.preferredSize = [24, 20];
        var bUD = gU1.add("button", undefined, "Default");
        var gU2 = row(pU);
        var bUC = gU2.add("button", undefined, "Check update");
        var cbUA = gU2.add("checkbox", undefined, "Check on open"); cbUA.value = getSetting("autoCheck", "1") === "1"; fg(cbUA, TXT);

        // ---------- status (10% accent) ----------
        var info = w.add("statictext", undefined, "Select a bottle in the timeline.", {multiline: true});
        info.preferredSize.height = 40; fg(info, C10);
        var STICKY = {t: 0, m: ""};
        STATUS = function (t) { STICKY.t = new Date().getTime(); STICKY.m = t; try { info.text = t; } catch (e) {} };

        // ================= events =================
        for (t = 0; t < 4; t++) (function (ti) {
            dd[ti].onChange = function () {
                if (!dd[ti].selection) return;
                paintSwatch(ti);
                var ci = dd[ti].selection.index + 1;
                applyOverride(TIERS[ti], ci, cbAuto.value, true, "Color " + (ti + 1));
                if (ci > 1) {
                    var b = getBottles(true);
                    app.beginUndoGroup("Water Sort: Fill");
                    for (var q = 0; q < b.list.length; q++) {
                        var fp = b.list[q].property("ADBE Layer Overrides").property(FILLS[ti]);
                        if (fp && fp.numKeys === 0 && fp.value < 0.5) fp.setValue(100);
                    }
                    app.endUndoGroup();
                    eF[ti].setNum(100);
                }
                autoReveal();
            };
            eF[ti].onChange = function () { var v = num(eF[ti].text); if (isNaN(v)) return; v = Math.max(0, Math.min(100, v)); eF[ti].setNum(v); applyOverride(FILLS[ti], v, cbAuto.value, false, "Fill " + (ti + 1)); autoReveal(); };
            cH[ti].onClick = function () {
                paintSwatch(ti);
                applyOverride(HIDS[ti], cH[ti].value ? 1 : 0, cbAuto.value, true, "Hidden " + (ti + 1));
                var b = getBottles(true);
                app.beginUndoGroup("Water Sort: Hidden");
                for (var q = 0; q < b.list.length; q++) {
                    var rp = b.list[q].property("ADBE Layer Overrides").property(REVS[ti]);
                    if (rp && rp.numKeys === 0) rp.setValue(cH[ti].value ? 0 : 100);
                }
                app.endUndoGroup();
            };
            bKF[ti].onClick = function () {
                if (dd[ti].selection) applyOverride(TIERS[ti], dd[ti].selection.index + 1, true, true, "Key Color");
                applyOverride(FILLS[ti], num(eF[ti].text) || 0, true, false, "Key Fill");
            };
        })(t);

        function keyColors() {
            for (var t2 = 0; t2 < 4; t2++) {
                if (dd[t2].selection) applyOverride(TIERS[t2], dd[t2].selection.index + 1, true, true, "Key Color");
                applyOverride(FILLS[t2], num(eF[t2].text) || 0, true, false, "Key Fill");
            }
        }
        bKeyAll.onClick = function () {
            keyColors();
            applyOverride("Tilt", num(eRot.text) || 0, true, false, "Key Rotation");
            applyOverride("Cap %", num(eCap.text) || 0, true, false, "Key Cap");
        };
        bIn.onClick = function () { pour(true, ddPour.selection ? ddPour.selection.index + 2 : 2, num(eDur.text) || 20, cbRun.value); refresh(); };
        bOut.onClick = function () { pour(false, 0, num(eDur.text) || 20, cbRun.value); refresh(); };
        cbMotion.onClick = function () {
            var b = getBottles(); if (!b.list.length) { cbMotion.value = !cbMotion.value; return; }
            var n = setMotion(b.list, cbMotion.value);
            STATUS((cbMotion.value ? "Motion on for " : "Back to Lite: ") + n + " bottle(s).");
            lastSig = ""; try { readUI(true); } catch (e) {}
        };

        bKeyRot.onClick = function () { applyOverride("Tilt", num(eRot.text) || 0, true, false, "Key Rotation"); };
        bKeyCap.onClick = function () { applyOverride("Cap %", num(eCap.text) || 0, true, false, "Key Cap"); };
        bCapOn.onClick = function () { capAnim(true, num(eDur.text) || 20); refresh(); };
        bCapOff.onClick = function () { capAnim(false, num(eDur.text) || 20); refresh(); };

        function syncReveal() {
            REVEAL.delay = Math.max(0, num(eRD.text) || 0);
            REVEAL.dur = Math.max(1, num(eRT.text) || 18);
            REVEAL.ease = ddEase.selection ? ddEase.selection.index : 1;
            AUTO_REVEAL.on = cbRv.value;
        }
        eRD.onChange = eRT.onChange = ddEase.onChange = function () { syncReveal(); autoReveal(); };
        cbRv.onClick = syncReveal;
        function coTier() { return 3 - (ddCT.selection ? ddCT.selection.index : 0); }
        function setCover(v, key) {
            var k = coTier();
            if (v > 0 && !cH[k].value) { applyOverride(HIDS[k], 1, false, true, "Hidden " + (k + 1)); cH[k].value = true; paintSwatch(k); }
            applyOverride(REVS[k], 100 - Math.max(0, Math.min(100, v)), key, false, "Cover");
        }
        bKCO.onClick = function () { setCover(num(eCO.text) || 0, true); };
        ddCT.onChange = function () { lastSig = ""; try { readUI(true); } catch (e) {} };
        function setIconFade() {
            var a0 = num(eIF0.text), a1 = num(eIF1.text);
            if (isNaN(a0) || isNaN(a1)) return;
            var b = getBottles(); if (!b.list.length) return;
            app.beginUndoGroup("Water Sort: Icon fade");
            try {
                var done = [];
                for (var q = 0; q < b.list.length; q++) {
                    var rig = b.list[q].source, seen = false;
                    if (!isMotion(rig)) continue;
                    for (var z = 0; z < done.length; z++) if (done[z] === rig) seen = true;
                    if (seen) continue; done.push(rig);
                    ensureCtrl(rig);
                    var ctl = layerByName(rig, "CTRL");
                    fxProp(ctl, "Icon Fade Start").setValue(Math.max(0, a0));
                    fxProp(ctl, "Icon Fade End").setValue(Math.max(a0 + 0.1, a1));
                }
            } catch (e) { alert(e.toString()); }
            app.endUndoGroup();
        }
        eIF0.onChange = eIF1.onChange = function () { eIF0.setNum(Math.max(0, num(eIF0.text) || 0)); setIconFade(); };
        bBake.onClick = function () {
            syncReveal();
            var b = getBottles(); if (!b.list.length) return;
            var tot = 0, old = 0;
            app.beginUndoGroup("Water Sort: Bake reveal");
            try { for (var q = 0; q < b.list.length; q++) { var r = bakeReveal(b.list[q], b.comp, b.comp.time); if (r < 0) old++; else tot += r; } }
            catch (e) { alert(e.toString()); }
            app.endUndoGroup();
            STATUS("Reveal fades created: " + tot + (old ? ". " + old + " old rig(s): run Fix / upgrade rigs." : "."));
        };
        bRvNow.onClick = function () {
            syncReveal();
            var b = getBottles(); if (!b.list.length) return;
            app.beginUndoGroup("Water Sort: Reveal now");
            try {
                for (var q = 0; q < b.list.length; q++) {
                    var ov = b.list[q].property("ADBE Layer Overrides"), tp0 = exposedTop(ov, b.comp.time);
                    var save = REVEAL.delay; REVEAL.delay = 0;
                    if (tp0 >= 0 && isHiddenAt(ov, tp0, b.comp.time)) keyReveal(ov, tp0, b.comp.time, b.comp.frameDuration);
                    REVEAL.delay = save;
                }
            } catch (e) { alert(e.toString()); }
            app.endUndoGroup();
            refresh();
        };

        cbWA.onClick = function () { applyOverride("Wave Auto", cbWA.value ? 1 : 0, false, true, "Wave Auto"); };
        bKWM.onClick = function () { applyOverride("Wave Manual %", num(eWM.text) || 0, true, false, "Key Wave Manual"); };
        bKW.onClick = function () {
            for (var k3 = 0; k3 < WF.length; k3++) applyOverride(WF[k3][0], num(eW[k3].text) || 0, true, false, "Key Wave");
            applyOverride("Wave Manual %", num(eWM.text) || 0, true, false, "Key Wave");
        };

        bBuild.onClick = function () { build(Math.max(1, parseInt(eC.text, 10) || 9), Math.max(1, parseInt(eR.text, 10) || 7), cbR.value, num(eGX.text), num(eGY.text)); };
        bRelay.onClick = function () { relayout(Math.max(1, parseInt(eC.text, 10) || 9), num(eGX.text), num(eGY.text)); };
        bFix.onClick = fixOld;
        bPre.onClick = preflight;
        bDiag.onClick = function () { diagnose(); refresh(); };

        eUS.onChange = function () { setSetting("updateSource", eUS.text); };
        bUB.onClick = function () { var f = File.openDialog("Choose the newest WaterSort_Panel.jsx", "*.jsx"); if (f) { eUS.text = f.fsName; setSetting("updateSource", f.fsName); } };
        bUD.onClick = function () { eUS.text = WS_DEFAULT_SOURCE; setSetting("updateSource", WS_DEFAULT_SOURCE); };
        bUC.onClick = function () { setSetting("updateSource", eUS.text); checkUpdate(false); };
        cbUA.onClick = function () { setSetting("autoCheck", cbUA.value ? "1" : "0"); };

        // ================= read bottle into panel =================
        var lastSig = "";
        function readUI(quiet) {
            var b = getBottles(quiet);
            if (!b.list.length) { if (quiet && lastSig !== "none") { info.text = "No bottle selected."; lastSig = "none"; } return; }
            var L0 = b.list[0], ov = L0.property("ADBE Layer Overrides"), t0 = b.comp.time, q;
            function val(n, d) { try { var p = ov.property(n); return p ? fnum(p.valueAtTime(t0, false), d) : d; } catch (e) { return d; } }
            var cols = [], fills = [], hid = [], rev = [];
            for (q = 0; q < 4; q++) { cols[q] = Math.round(val(TIERS[q], 1)); fills[q] = val(FILLS[q], 0); hid[q] = val(HIDS[q], 0); rev[q] = val(REVS[q], 100); }
            var rot = val("Tilt", 0), cap = val("Cap %", 0);
            var sig = [String(b.comp.name), String(L0.index), String(L0.source.name), String(b.list.length), String(Math.round(fnum(t0, 0) * 1000)),
                       cols.join(","), fills.join(","), hid.join(","), rev.join(","), String(rot), String(cap)].join("|");
            if (quiet && sig === lastSig) return;
            lastSig = sig;
            for (q = 0; q < 4; q++) {
                var h = dd[q].onChange; dd[q].onChange = null;
                try { if (cols[q] >= 1 && cols[q] <= PICK.length) dd[q].selection = cols[q] - 1; else dd[q].selection = null; } catch (e1) {}
                dd[q].onChange = h;
                eF[q].setNum(clampN(fills[q], 0, 100, 0));
                try { cH[q].value = hid[q] > 0.5; } catch (e3) {}
                paintSwatch(q);
            }
            eCap.setNum(clampN(cap, 0, 100, 0));
            eRot.setNum(Math.round(fnum(rot, 0) * 10) / 10);
            try {
                var ctl0 = layerByName(L0.source, "CTRL");
                if (ctl0 && parade(ctl0).property("Icon Fade Start")) { eIF0.setNum(fxProp(ctl0, "Icon Fade Start").value); eIF1.setNum(fxProp(ctl0, "Icon Fade End").value); }
            } catch (e8) {}
            try { var ct = coTier(); eCO.setNum(hid[ct] > 0.5 ? clampN(100 - rev[ct], 0, 100, 0) : 0); } catch (e5) {}
            try {
                if (ov.property("Wave Auto")) {
                    cbWA.value = val("Wave Auto", 1) > 0.5;
                    eWM.setNum(clampN(val("Wave Manual %", 0), 0, 100, 0));
                    for (var k4 = 0; k4 < WF.length; k4++) eW[k4].setNum(val(WF[k4][0], WF[k4][2]));
                }
            } catch (e7) {}
            var mot = isMotion(L0.source);
            cbMotion.value = mot;
            stM.text = mot ? "Motion - full animation" : "Lite - colors + layout";
            var vis = [];
            for (q = 0; q < 4; q++) if (cols[q] > 1 && fills[q] > 0.1) {
                var hq = hid[q] > 0.5 ? 100 - rev[q] : 0;
                vis.push((hq > 0.5 ? "?" : "") + NAMES[cols[q] - 1] + (hq > 0.5 && hq < 99.5 ? "(" + Math.round(100 - hq) + "%)" : "") + (fills[q] < 99.5 ? " " + Math.round(fills[q]) + "%" : ""));
            }
            var oldH = []; for (q = 0; q < 4; q++) if (cols[q] === NAMES.length) oldH.push("T" + (q + 1));
            var stick = (new Date().getTime() - STICKY.t < 6000) ? STICKY.m + "\n" : "";
            info.text = stick + (mot ? "[Motion] " : "[Lite] ") + L0.name + (b.list.length > 1 ? " (+" + (b.list.length - 1) + ")" : "") + ": " + (vis.length ? vis.join(" | ") : "empty") +
                        (oldH.length ? "\n! " + oldH.join(",") + " use old 'Hidden' color: pick the real color + tick Hid." : "");
        }
        function refresh() { if (isRendering()) return; lastSig = ""; try { readUI(true); } catch (e) {} }
        bRead.onClick = function () {
            lastSig = "";
            try { readUI(false); } catch (e) { alert("Could not read bottle: " + e.toString() + (e.line ? " (line " + e.line + ")" : "")); }
        };

        // Live read (optional) - stops itself if the panel is closed or errors
        function stopLive() { try { if ($.global.__wsTask) app.cancelTask($.global.__wsTask); } catch (eT) {} $.global.__wsTask = null; }
        stopLive();
        $.global.__wsPoll = function () {
            try {
                if (!cbLive.value) { stopLive(); return; }
                if (isRendering()) return;   // không chạy khi đang render
                readUI(true);
            } catch (eP) { stopLive(); try { cbLive.value = false; } catch (eQ) {} }
        };
        function startLive() { stopLive(); if (cbLive.value) $.global.__wsTask = app.scheduleTask("$.global.__wsPoll()", 1000, true); }
        cbLive.onClick = function () { setSetting("liveRead", cbLive.value ? "1" : "0"); startLive(); refresh(); };
        startLive();
        function soft() { if (isRendering()) return; try { readUI(true); } catch (e) {} }
        tp.onChange = soft;
        try { w.addEventListener("mousedown", soft, true); } catch (eD) {}
        try { w.onActivate = soft; } catch (eA) {}

        w.onResizing = w.onResize = function () { this.layout.resize(); };
        for (var q0 = 0; q0 < 4; q0++) paintSwatch(q0);
        refresh();
        return w;
    }

    var win = buildUI(thisObj);
    try { if (!isRendering() && getSetting("autoCheck", "1") === "1" && getSetting("updateSource", WS_DEFAULT_SOURCE)) checkUpdate(true); } catch (eU) {}
    if (win instanceof Window) { win.center(); win.show(); } else { win.layout.layout(true); }

})($.global.__wsReloadHost || this);
