// Renders presentation/source/deck.html to PDF (and optional PNG previews) with headless Chromium.
// Usage: node tools/render_deck.js [previewDir]
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CH, args: ['--no-sandbox', '--disable-crash-reporter', '--disable-crashpad', '--no-zygote'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  await page.goto('file://' + path.join(ROOT, 'presentation/source/deck.html'));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  // overflow check: any text box whose content is taller/wider than its box
  const issues = await page.$$eval('.txt', els => els.map((e, i) => {
    const over = e.scrollHeight - e.clientHeight > 1 || e.scrollWidth - e.clientWidth > 1;
    return over ? { slide: [...document.querySelectorAll('.slide')].indexOf(e.closest('.slide')) + 1, text: e.innerText.slice(0, 60), h: [e.scrollHeight, e.clientHeight], w: [e.scrollWidth, e.clientWidth] } : null;
  }).filter(Boolean));
  console.log('overflow issues:', JSON.stringify(issues, null, 1));
  await page.pdf({ path: path.join(ROOT, 'presentation/Nepthread-Website-Concept.pdf'), width: '1280px', height: '720px', printBackground: true, preferCSSPageSize: true });
  const out = process.argv[2];
  if (out) {
    const slides = await page.$$('.slide');
    for (let i = 0; i < slides.length; i++) await slides[i].screenshot({ path: path.join(out, 'slide-' + String(i + 1).padStart(2, '0') + '.png') });
  }
  await browser.close();
  console.log('rendered');
})();
