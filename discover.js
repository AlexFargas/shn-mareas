// Temporal: abre las páginas nuevas del SHN y lista qué datos cargan, para adaptar fetch_shn.py.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const url of [
    'https://www.hidro.gob.ar/oceanografia/AlturasHorarias.asp',
    'https://www.hidro.gob.ar/oceanografia/pronostico.asp',
  ]) {
    const p = await b.newPage();
    const seen = [];
    p.on('response', async (r) => {
      const t = r.request().resourceType();
      if (!['xhr', 'fetch', 'script', 'document'].includes(t)) return;
      let body = '';
      try {
        body = (await r.text()).slice(0, t === 'script' ? 300 : 2000);
      } catch (e) {}
      seen.push(`== ${t} ${r.status()} ${r.request().method()} ${r.url()}\n${r.request().postData() || ''}\n${body}\n`);
    });
    console.log('\n########## PAGE', url);
    await p.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    await p.waitForTimeout(5000);
    seen.forEach((s) => console.log(s));
    console.log('---- TEXT ----');
    console.log((await p.innerText('body')).slice(0, 5000));
    const links = await p.$$eval('a', (as) =>
      as.map((a) => `${a.textContent.trim()} -> ${a.href} ${a.getAttribute('onclick') || ''}`),
    );
    console.log('---- LINKS ----\n' + links.filter((l) => /csv|descarg|tabla|json/i.test(l)).join('\n'));
    await p.close();
  }
  await b.close();
})();
