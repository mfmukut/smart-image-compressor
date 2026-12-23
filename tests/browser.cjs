const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    const unexpected = [];
    await page.route('**/*', route => {
      const url = route.request().url();
      if (url === 'http://demo.test/examples/' || url === 'http://demo.test/src/index.js') {
        const script = url.endsWith('.js');
        return route.fulfill({contentType: script ? 'text/javascript' : 'text/html',
          body: fs.readFileSync(script ? 'src/index.js' : 'examples/index.html')});
      }
      unexpected.push(url);
      return route.abort();
    });
    await page.goto('http://demo.test/examples/');
    const data = await page.evaluate(async () => {
      const {compressImage: run} = await import('/src/index.js');
      const check = (ok, label) => { if (!ok) throw Error(label); };
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 200;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'red';
      ctx.fillRect(0,0,200,200);
      ctx.fillStyle = 'blue';
      ctx.fillRect(200,0,200,200);
      const input = await new Promise(resolve => canvas.toBlob(resolve));
      const encoded = canvas.toDataURL().split(',')[1];
      const result = await run(input,{crop:{x:200,y:0,width:200,height:200},maxEdge:80,type:'image/png'});
      const decoded = await createImageBitmap(result.blob);
      ctx.drawImage(decoded,0,0);
      check(decoded.width === 80 && decoded.height === 80 && ctx.getImageData(1,1,1,1).data[2] === 255,'crop pixels');
      decoded.close();
      for (const options of [{maxBytes:1},{quality:2},{crop:{x:300,y:0,width:101,height:10}},{maxEdge:0}]) {
        await run(input,options).then(() => { throw Error('Invalid settings accepted'); },
          error => check(error instanceof RangeError,'wrong error'));
      }
      const [jpeg,webp] = await Promise.all([run(input,{type:'image/jpeg',maxEdge:100}),run(input)]);
      check(jpeg.height === 50 && jpeg.blob.type === 'image/jpeg','resize');
      check(webp.width === 400 && webp.blob.type === 'image/webp','webp');
      const small = await run(input,{maxBytes:500,type:'image/png'});
      check(small.blob.size <= 500 && small.width < 400,'byte limit');
      return encoded;
    });
    for (const width of [375,1280]) {
      await page.setViewportSize({width,height:800});
      await page.setInputFiles('#file',{name:'test.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')});
      await page.waitForFunction(() => !document.querySelector('#run').disabled);
      await page.fill('#w','200');
      await page.fill('#x','200');
      await page.click('#run');
      await page.waitForSelector('a[download]');
      assert.match(await page.textContent('[role=status]'),/200 × 200/);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.click('#resetCrop');
      assert.equal(await page.inputValue('#w'),'400');
    }
    assert.deepEqual(unexpected,[]);
    console.log('PASS: pixels, dimensions, limits, invalid settings, formats, queue, demo and network isolation');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
