/*  WaterSplash_Rig.jsx  —  After Effects 2020 (17.0)+
    Tạo hiệu ứng rót nước: dòng nước rơi + nước bắn tung lên liên tục tại điểm chạm + vòng gợn.
    Chỉ dùng shape layer + expression (không cần plugin).

    Chạy: File > Scripts > Run Script File...
    Kết quả: comp "POUR_SPLASH" (trong folder WaterSplash) + 1 instance đặt vào comp đang mở (nếu có).
    Mỗi instance chỉnh riêng qua Essential Properties: màu, cường độ, dòng rót, độ cao bắn, ...
*/
(function () {
    if (parseFloat(app.version) < 17.0) { alert("Cần After Effects 2020 (17.0) trở lên."); return; }

    var N = 60;                    // số giọt tối đa
    var W = 600, H = 900;          // kích thước comp splash

    function parade(l) { return l.property("ADBE Effect Parade"); }
    function fxProp(l, n) { return parade(l).property(n).property(1); }
    function addFx(l, m, n) { var fx = parade(l).addProperty(m); fx.name = n; }
    function slider(l, n, v) { addFx(l, "ADBE Slider Control", n); fxProp(l, n).setValue(v); }
    function angle(l, n, v) { addFx(l, "ADBE Angle Control", n); fxProp(l, n).setValue(v); }
    function point(l, n, v) { addFx(l, "ADBE Point Control", n); fxProp(l, n).setValue(v); }
    function color(l, n, c) { addFx(l, "ADBE Color Control", n); fxProp(l, n).setValue([c[0], c[1], c[2], 1]); }
    function vecs(g) { return g.property("ADBE Vectors Group"); }
    function J(a) { return a.join("\n"); }

    // ---------- expression dùng chung ----------
    var HEAD = J([
        'var C=thisComp.layer("SPLASH_CTRL"); function v(n){return C.effect(n)(1).value;}',
        'function vt(n,t){return C.effect(n)(1).valueAtTime(t);}',
        'function mix(c,w,a){return [c[0]+(w[0]-c[0])*a,c[1]+(w[1]-c[1])*a,c[2]+(w[2]-c[2])*a,1];}'
    ]);
    // giọt thứ i: chu kỳ sống lặp, mỗi chu kỳ một hướng/tốc độ ngẫu nhiên mới, bay lên rồi rơi về mặt nước
    function DROP(i) {
        return HEAD + "\n" + J([
            'var i=' + i + ', N=' + N + ';',
            'var life=Math.max(0.05,v("Life (s)")), P=v("Impact Point"), sd=Math.round(v("Seed"));',
            'seedRandom(i*7+sd,true); var ph=random(0,life);',
            'var cyc=Math.floor((time+ph)/life), age=(time+ph)-cyc*life, born=time-age;',
            'seedRandom(i*7+cyc*131+sd*17,true);',
            'var ang=(-90+random(-1,1)*v("Spread")/2)*Math.PI/180, sp=v("Splash Height")*random(0.45,1.05);',
            'var ox=random(-0.5,0.5)*v("Stream Width"), sz=random(0.45,1.25), lit=random(0,0.35), g=v("Gravity");',
            'var x=P[0]+ox+Math.cos(ang)*sp*age, y=P[1]+Math.sin(ang)*sp*age+0.5*g*age*age;',
            'var inten=clamp(vt("Intensity %",born),0,100)/100;',
            'var on=(i+0.5)/N<=inten && y<=P[1]+2;',
            'var D={x:x,y:y,age:age,life:life,on:on,sz:sz,lit:lit};'
        ]);
    }

    app.beginUndoGroup("Water Splash Rig");
    try {
        var proj = app.project || app.newProject();
        try { if (proj.expressionEngine !== "javascript-1.0") proj.expressionEngine = "javascript-1.0"; } catch (e0) {}
        var host = (proj.activeItem instanceof CompItem) ? proj.activeItem : null;
        var fps = host ? host.frameRate : 30, dur = host ? host.duration : 10;

        var folder = proj.items.addFolder("WaterSplash");
        var cp = proj.items.addComp("POUR_SPLASH", W, H, 1, dur, fps);
        cp.parentFolder = folder;
        cp.bgColor = [0.05, 0.06, 0.15];

        // ---------- layers (từ dưới lên) ----------
        // Dòng rót
        var st = cp.layers.addShape(); st.name = "STREAM";
        st.transform.position.setValue([0, 0]);
        var sg = st.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); sg.name = "Stream";
        vecs(sg).addProperty("ADBE Vector Shape - Group");
        vecs(st.property("ADBE Root Vectors Group").property("Stream")).addProperty("ADBE Vector Graphic - Fill");

        // Vòng gợn + bọt tại điểm chạm
        var rp = cp.layers.addShape(); rp.name = "RIPPLE";
        rp.transform.position.setValue([0, 0]);
        var k;
        for (k = 1; k <= 3; k++) {
            var rg = rp.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); rg.name = (k < 3 ? "Ring " + k : "Foam");
            var RV = vecs(rp.property("ADBE Root Vectors Group").property(rg.name));
            RV.addProperty("ADBE Vector Shape - Ellipse");
            if (k < 3) vecs(rp.property("ADBE Root Vectors Group").property(rg.name)).addProperty("ADBE Vector Graphic - Stroke");
            else vecs(rp.property("ADBE Root Vectors Group").property(rg.name)).addProperty("ADBE Vector Graphic - Fill");
        }

        // Giọt bắn
        var dp = cp.layers.addShape(); dp.name = "DROPS";
        dp.transform.position.setValue([0, 0]);
        for (k = 0; k < N; k++) {
            var dg = dp.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); dg.name = "Drop " + k;
            vecs(dp.property("ADBE Root Vectors Group").property("Drop " + k)).addProperty("ADBE Vector Shape - Ellipse");
            vecs(dp.property("ADBE Root Vectors Group").property("Drop " + k)).addProperty("ADBE Vector Graphic - Fill");
        }

        // Điều khiển
        var ctl = cp.layers.addNull(); ctl.name = "SPLASH_CTRL";
        color(ctl, "Color", [0.15, 0.55, 1.0]);
        slider(ctl, "Intensity %", 100);
        slider(ctl, "Stream %", 100);
        point(ctl, "Impact Point", [W / 2, H * 0.78]);
        slider(ctl, "Stream Top Y", 0);
        slider(ctl, "Stream Width", 22);
        slider(ctl, "Stream Wobble", 3);
        slider(ctl, "Splash Height", 560);
        slider(ctl, "Spread", 80);
        slider(ctl, "Gravity", 1800);
        slider(ctl, "Life (s)", 0.75);
        slider(ctl, "Drop Size", 13);
        slider(ctl, "Ripple Size", 90);
        slider(ctl, "Highlight %", 35);
        slider(ctl, "Seed", 1);

        // ---------- expressions ----------
        // giọt
        for (k = 0; k < N; k++) {
            var G = dp.property("ADBE Root Vectors Group").property("Drop " + k);
            var V = vecs(G), T = G.property("ADBE Vector Transform Group");
            V.property("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").expression =
                HEAD + '\nvar s=v("Drop Size"); [s,s*1.12];';
            T.property("ADBE Vector Position").expression = DROP(k) + '\n[D.x,D.y];';
            T.property("ADBE Vector Scale").expression = DROP(k) + '\nvar f=D.sz*(1-0.55*D.age/D.life)*100; [f,f];';
            T.property("ADBE Vector Group Opacity").expression = DROP(k) + '\nD.on?100*Math.pow(clamp(1-D.age/D.life,0,1),0.4):0;';
            V.property("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").expression =
                DROP(k) + '\nmix(v("Color"),[1,1,1,1],D.lit*v("Highlight %")/35);';
        }

        // dòng rót: hình thang nhẹ, rung ngang theo noise, độ rộng theo Stream %
        var SG = st.property("ADBE Root Vectors Group").property("Stream");
        vecs(SG).property("ADBE Vector Shape - Group").property("ADBE Vector Shape").expression = HEAD + "\n" + J([
            'var P=v("Impact Point"), top=v("Stream Top Y"), w=v("Stream Width")*clamp(v("Stream %"),0,100)/100, wb=v("Stream Wobble");',
            'var pts=[],L=[],R=[],n=12;',
            'for(var j=0;j<=n;j++){var t=j/n, y=top+(P[1]-top)*t, ww=w*(0.75+0.25*t)/2, x=P[0]+noise([time*6,t*3])*wb*t;',
            ' L.push([x-ww,y]); R.unshift([x+ww,y]);}',
            'pts=L.concat(R); var Z=[]; for(j=0;j<pts.length;j++) Z.push([0,0]);',
            'createPath(pts,Z,Z,true);'
        ]);
        vecs(SG).property("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").expression = HEAD + '\nv("Color");';
        st.transform.opacity.expression = HEAD + '\nv("Stream %")>0.5?100:0;';

        // vòng gợn lặp + bọt
        for (k = 1; k <= 2; k++) {
            var R2 = rp.property("ADBE Root Vectors Group").property("Ring " + k);
            var RV2 = vecs(R2), RT = R2.property("ADBE Vector Transform Group");
            var PH = 'var per=0.42, a=((time+' + (k - 1) * 0.21 + ')%per)/per, I=clamp(v("Intensity %"),0,100)/100;';
            RV2.property("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").expression =
                HEAD + '\n' + PH + '\nvar s=v("Ripple Size")*(0.25+0.75*a)*(0.5+0.5*I); [s,s*0.28];';
            RV2.property("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Position").expression = HEAD + '\nv("Impact Point");';
            RV2.property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Color").expression = HEAD + '\nmix(v("Color"),[1,1,1,1],0.45);';
            RV2.property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Width").setValue(3);
            RT.property("ADBE Vector Group Opacity").expression = HEAD + '\n' + PH + '\n100*(1-a)*I;';
        }
        var F = rp.property("ADBE Root Vectors Group").property("Foam");
        vecs(F).property("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").expression = HEAD + "\n" + J([
            'var I=clamp(v("Intensity %"),0,100)/100, w=v("Stream Width")*2.2*(0.85+0.15*Math.sin(time*40));',
            '[w*(0.4+0.6*I), w*0.45*(0.4+0.6*I)];']);
        vecs(F).property("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Position").expression = HEAD + '\nv("Impact Point");';
        vecs(F).property("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").expression = HEAD + '\nmix(v("Color"),[1,1,1,1],0.55);';
        F.property("ADBE Vector Transform Group").property("ADBE Vector Group Opacity").expression =
            HEAD + '\nclamp(v("Intensity %"),0,100)*0.9;';

        // ---------- Essential Properties: mỗi instance chỉnh riêng ----------
        var EGP = ["Color", "Intensity %", "Stream %", "Impact Point", "Stream Top Y", "Stream Width",
                   "Splash Height", "Spread", "Gravity", "Drop Size", "Ripple Size", "Seed"];
        for (k = 0; k < EGP.length; k++) {
            var pr = fxProp(ctl, EGP[k]);
            if (pr.canAddToMotionGraphicsTemplate(cp)) pr.addToMotionGraphicsTemplateAs(cp, EGP[k]);
        }

        // ---------- đặt 1 instance vào comp đang mở ----------
        var msg = "Đã tạo comp POUR_SPLASH.";
        if (host) {
            var L = host.layers.add(cp);
            L.name = "Pour Splash";
            L.comment = "Chỉnh qua Essential Properties";
            msg += "\nĐã thêm layer 'Pour Splash' vào comp '" + host.name + "'.";
        }
        alert(msg + "\n\nChọn layer > Essential Properties:\n- Color: màu nước\n- Intensity %: 0 = tắt, 100 = bắn mạnh (key để bật/tắt dần)\n- Stream %: độ dày dòng rót\n- Impact Point: điểm nước chạm mặt");
    } catch (e) {
        alert("Lỗi: " + e.toString() + (e.line ? " (dòng " + e.line + ")" : ""));
    }
    app.endUndoGroup();
})();
