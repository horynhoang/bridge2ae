const fs=require('fs');
let s=fs.readFileSync('run.js','utf8');
s=s.split("// 1. build grid from main comp")[0];
s+=`
btn('Build grid').onClick();
const liteR = proj.items.find((i) => i.name === 'BOTTLE_LITE');
const B = main.layersArr.filter((l) => l.source === liteR)[2]; main.selectedLayersArr=[B];
{const cbm=all('checkbox').find(c=>c.text==='Motion'); cbm.value=true; cbm.onClick();}
const rig = proj.items.find((i) => i.name === 'BOTTLE_RIG');
const ov=B.property('ADBE Layer Overrides');
[2,3,4,5].forEach((c,i)=>{ov.property(['Tier 1 (Bottom)','Tier 2','Tier 3','Tier 4 (Top)'][i])._v=c; ov.property('Tier '+(i+1)+' Fill %')._v=100; ov.property('Tier '+(i+1)+' Hidden')._v=0;});
ov.property('Tier 2 Hidden')._v=1; ov.property('Tier 2 Reveal %')._v=0;
`+fs.readFileSync('run.js','utf8').split("// ------------- expression evaluator")[1].split("function runColors")[0].replace(/^[^\n]*\n/,"")+`
const icon=(o)=>Object.keys(o).filter(k=>k.indexOf('HIDDEN_ICON')===0&&/Opacity$/.test(k)).map(k=>Math.round(o[k])).reduce((a,b)=>Math.max(a,b),0);
const row=[];
for (const a of [0,5,10,15,20,25,30,45,-12,-30,350,0]) { ov.property('Tilt')._v=a; const R=evalRig(B,0); if(R.errs.length) {console.log('ERR',R.errs[0]);process.exit(1);} row.push(a+'°='+icon(R.out)); }
console.log('? opacity theo góc nghiêng:', row.join('  '));
// panel: đổi góc 10 -> 30
const e=all('edittext'); const i0=e.findIndex(x=>x.max===90); e[i0].text='10'; e[i0+1].text='30'; e[i0].onChange();
const row2=[]; for (const a of [0,10,20,30]) { ov.property('Tilt')._v=a; row2.push(a+'°='+icon(evalRig(B,0).out)); }
console.log('sau khi đặt 10°→30°:', row2.join('  '), alerts.slice(1));
`;
fs.writeFileSync('icon_run.js',s);
