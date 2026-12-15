const { chromium } = require('playwright');
const OUT='/projects/sandbox/devsarun/presentation/assets/', SS='/projects/sandbox/devsarun/screenshots/';
const URL='file:///projects/sandbox/devsarun/website/index.html';
(async()=>{ const b = await chromium.launch({executablePath:process.env.CH, args:['--no-sandbox','--disable-crash-reporter','--disable-crashpad','--no-zygote']});
async function page(w,h,dsf){ const c = await b.newContext({viewport:{width:w,height:h}, deviceScaleFactor:dsf, reducedMotion:'reduce'}); const p = await c.newPage(); await p.goto(URL); await p.waitForTimeout(600); return p; }
async function at(p, sel, off){ await p.evaluate(([s,o])=>{ const el=document.querySelector(s); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - o); }, [sel, off||0]); await p.waitForTimeout(250); }
// desktop
let d = await page(1440, 900, 1.5);
await d.screenshot({path: OUT+'d-hero.jpg', type:'jpeg', quality:86});
await at(d,'#shop .sports',150); await d.screenshot({path: OUT+'d-shop.jpg', type:'jpeg', quality:86});
await at(d,'#collection .col-bar',90); await d.screenshot({path: OUT+'d-collection.jpg', type:'jpeg', quality:86});
await d.hover('#p-dhaka .product__stage'); await d.waitForTimeout(100);
await at(d,'#customize .custom__grid',100); await d.click('#t2'); await d.screenshot({path: OUT+'d-custom.jpg', type:'jpeg', quality:86});
await d.click('#t4'); await d.screenshot({path: OUT+'d-custom-review.jpg', type:'jpeg', quality:86});
await at(d,'#sublimation',80); await d.screenshot({path: OUT+'d-sub.jpg', type:'jpeg', quality:86});
await at(d,'#team-orders .team__grid',100); await d.screenshot({path: OUT+'d-team.jpg', type:'jpeg', quality:86});
await at(d,'#how',70); await d.screenshot({path: OUT+'d-how.jpg', type:'jpeg', quality:86});
await at(d,'#contact',70); await d.screenshot({path: OUT+'d-contact.jpg', type:'jpeg', quality:86});
await d.click('[data-add="summit"]'); await d.click('[data-add="crease"]'); await d.click('#bag-btn'); await d.waitForTimeout(500); await d.screenshot({path: OUT+'d-bag.jpg', type:'jpeg', quality:86}); await d.keyboard.press('Escape');
await d.click('[data-open="search-dlg"]'); await d.fill('#search-input','football'); await d.waitForTimeout(300); await d.screenshot({path: OUT+'d-search.jpg', type:'jpeg', quality:86}); await d.keyboard.press('Escape');
let f = await page(1440, 900, 1); await f.addStyleTag({content:'.header{position:relative!important}'}); await f.screenshot({path: OUT+'d-full.png', fullPage:true});
await f.screenshot({path: SS+'desktop-full-page.png', fullPage:true});
await d.evaluate(()=>window.scrollTo(0,0)); await d.waitForTimeout(200); await d.screenshot({path: SS+'desktop-hero.png'});
// tablet
let t = await page(820, 1180, 1); await t.screenshot({path: SS+'tablet-hero.png'});
// mobile
let m = await page(390, 844, 2);
await m.screenshot({path: OUT+'m-hero.jpg', type:'jpeg', quality:86}); await m.screenshot({path: SS+'mobile-hero.png'});
await at(m,'#shop .sports',90); await m.screenshot({path: OUT+'m-shop.jpg', type:'jpeg', quality:86});
await at(m,'#collection .products',80); await m.screenshot({path: OUT+'m-collection.jpg', type:'jpeg', quality:86});
await at(m,'#viewer',80); await m.screenshot({path: OUT+'m-custom.jpg', type:'jpeg', quality:86});
await at(m,'#team-orders',64); await m.screenshot({path: OUT+'m-team.jpg', type:'jpeg', quality:86});
await m.click('.menu-btn'); await m.waitForTimeout(500); await m.screenshot({path: OUT+'m-menu.jpg', type:'jpeg', quality:86}); await m.keyboard.press('Escape');
let mf = await page(390, 844, 1); await mf.addStyleTag({content:'.header{position:relative!important}'}); await mf.screenshot({path: SS+'mobile-full-page.png', fullPage:true});
await b.close(); console.log('done'); })();
