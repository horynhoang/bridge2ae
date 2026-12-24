// reuse run.js environment by requiring it would re-run tests; instead quick inline copy of setup via eval
const fs=require('fs');
let s=fs.readFileSync('run.js','utf8');
s=s.split("// 1. build grid from main comp")[0];   // setup only
s+=`
btn('Build grid').onClick();
const liteR = proj.items.find((i) => i.name === 'BOTTLE_LITE');
const bottles = main.layersArr.filter((l) => l.source === liteR);
const B = bottles[3]; main.selectedLayersArr=[B];
{const cbm=all('checkbox').find(c=>c.text==='Motion'); cbm.value=true; cbm.onClick();}
const rig = proj.items.find((i) => i.name === 'BOTTLE_RIG');
const ov=B.property('ADBE Layer Overrides');
[2,3,4,5].forEach((c,i)=>{ov.property(['Tier 1 (Bottom)','Tier 2','Tier 3','Tier 4 (Top)'][i])._v=c; ov.property('Tier '+(i+1)+' Fill %')._v=100;});
`+fs.readFileSync('run.js','utf8').split("// ------------- expression evaluator")[1].split("function runColors")[0].replace(/^[^\n]*\n/,'')+`
function col3(t){const R=evalRig(B,t);return R.out['LIQUID>Contents/Run 3/Contents/Fill/Color'];}
btn('Read').onClick();
const cbs = all('checkbox').filter((c) => c.text === '');
cbs[1].value=true; cbs[1].onClick();   // T3 hidden
console.log('A) Đổ ra tại 1s:');
main.time=1; btn('▼ Out').onClick(); main.time=0;
const rp=ov.property('Tier 3 Reveal %'); console.log('   reveal keys', JSON.stringify(rp.keys.map(k=>[+k.t.toFixed(2),k.v])));
for (const t of [1.2,1.4,1.5,1.6,1.7,1.8,1.9,2.0]) { const c=evalRig(B,t).out; const run3=c['LIQUID>Contents/Run 3/Contents/Fill/Color']; console.log('   t',t,'T3 color',run3&&run3.slice(0,3).map(x=>x.toFixed(2)).join(','), ' ?opac', Math.round(c['HIDDEN_ICON 1>Transform/Opacity']||0), Math.round(c['HIDDEN_ICON 3>Transform/Opacity']||0)); }
console.log('B) kéo Fill T4 về 0 (không key):');
rp.keys=[]; rp._v=0; ov.property('Tier 4 Fill %').keys=[]; ov.property('Tier 4 Fill %')._v=100;
main.time=2; const sl=all('slider'); const s4=all('edittext').filter(e=>e.max===100)[0]; s4.text='0'; s4.onChange(); main.time=0;
console.log('   reveal keys', JSON.stringify(rp.keys.map(k=>[+k.t.toFixed(2),k.v])), 'static', rp._v);
console.log(alerts);
`;
fs.writeFileSync('fade_run.js',s);
