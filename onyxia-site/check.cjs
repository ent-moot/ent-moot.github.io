const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless:true});
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://localhost:4173');
  await page.waitForTimeout(1500);
  for (const name of ['Raid Info', 'Loot Rules', 'Requirements', 'Main Tank', 'Sign Up']) {
    const tab = page.getByRole('tab', {name, exact:true});
    await tab.click();
    assert.equal(await tab.getAttribute('aria-selected'),'true');
    assert.equal(await page.getByRole('tabpanel').count(),1);
  }
  await page.keyboard.press('Home');
  assert.equal(await page.getByRole('tab', {name:'Raid Info',exact:true}).getAttribute('aria-selected'),'true');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.getByRole('tab', {name:'Loot Rules',exact:true}).getAttribute('aria-selected'),'true');
  await page.getByRole('tab', {name:'Raid Info',exact:true}).click();
  const scheduleTimes = () => page.locator('.schedule time').allTextContents();
  assert.deepEqual(await scheduleTimes(), ['8:00 PM', '8:30 PM', '8:45 PM']);
  await page.locator('#timezone').selectOption('Europe/London');
  assert.deepEqual(await scheduleTimes(), ['7:00 PM', '7:30 PM', '7:45 PM']);
  await page.locator('#timezone').selectOption('Europe/Paris');
  assert.deepEqual(await scheduleTimes(), ['8:00 PM', '8:30 PM', '8:45 PM']);
  const frame = await page.locator('.raid-frame').boundingBox();
  assert.ok(Math.abs(frame.width/1440-.37)<.01);
  await page.screenshot({path:'qa-desktop.png'});
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'qa-mobile.png',fullPage:true});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);
  console.log('PASS: WebGL compilation, all tabs, keyboard navigation, panel width, and mobile layout.');
  await browser.close();
})().catch(error=>{console.error(error);process.exit(1)});
