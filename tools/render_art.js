const { chromium } = require('playwright');
const OUT='/projects/sandbox/devsarun/presentation/assets/';
(async()=>{ const b = await chromium.launch({executablePath:process.env.CH, args:['--no-sandbox','--disable-crash-reporter','--disable-crashpad','--no-zygote']});
const a = await (await b.newContext({viewport:{width:1000,height:1200}})).newPage();
await a.goto('file:///projects/sandbox/devsarun/website/index.html');
const L = {a1:{sport:'football',primary:'#111214',secondary:'#FF9F1C',pattern:'contour',team:'NEPTHREAD',number:'10'},
 a2:{sport:'football',view:'back',primary:'#F1EDE4',secondary:'#C8102E',trim:'#111214',pattern:'dhaka',name:'YOUR NAME',number:'07'},
 a3:{sport:'cricket',primary:'#0F2A4A',secondary:'#2BB3A3',pattern:'fade',team:'STRIKERS',number:'18'},
 a4:{sport:'basketball',primary:'#1F4D3A',secondary:'#E9C46A',pattern:'peaks',team:'PEAKS',number:'8'},
 a5:{sport:'basketball',primary:'#B5122B',secondary:'#111214',pattern:'stripes',team:'HOOPS',number:'23'},
 a6:{sport:'other',primary:'#3B2A6B',secondary:'#FF9F1C',pattern:'raglan',team:'RALLY',number:'4'}};
for (const [id,o] of Object.entries(L)) {
  await a.evaluate((o)=>{ document.body.innerHTML='<div id="x" style="width:900px">'+NTJersey.render(o)+'</div>'; document.body.style.cssText='margin:0;background:transparent'; document.documentElement.style.background='transparent'; }, o);
  await a.waitForTimeout(100);
  await (await a.$('#x')).screenshot({path: OUT+'j-'+id+'.png', omitBackground:true});
}
await a.setViewportSize({width:1920,height:1080});
await a.evaluate(()=>{ let o=''; for(let i=0;i<30;i++){ let pts=[]; for(let x=-40;x<=1960;x+=40){ const y=330+i*26-Math.max(0,260*(1-Math.abs(x-1250)/700))*(1-i/30)-Math.max(0,120*(1-Math.abs(x-420)/380))*(1-i/30)+Math.sin(x/90+i)*7; pts.push(x+','+y.toFixed(1)); } o+='<polyline points="'+pts.join(' ')+'" fill="none" stroke="#F3F0E9" stroke-opacity="'+(i%5===0?0.16:0.07)+'" stroke-width="1.4"/>'; }
 document.body.innerHTML='<svg id="x" width="1920" height="1080" viewBox="0 0 1920 1080">'+o+'</svg><svg id="mk" width="400" height="400" viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="#F3F0E9"/><polyline points="11,28 11,12 29,28 29,12" fill="none" stroke="#0D0E10" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="M8 34h24" stroke="#FF9F1C" stroke-width="2" stroke-dasharray="3 2.5"/></svg>'; });
await (await a.$('#x')).screenshot({path: OUT+'bg-contour.png', omitBackground:true});
await (await a.$('#mk')).screenshot({path: OUT+'mark.png', omitBackground:true});
await b.close(); })();
