'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const context = await browser.newContext({ acceptDownloads: true, locale: 'en-IN' });
    const outbound = [];
    await context.route(/^https?:\/\//, route => {
      outbound.push(route.request().url());
      return route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, 'index.html')).href);
    await page.getByRole('heading', { name: 'CounterClose' }).waitFor();
    const download = page.getByRole('button', { name: 'Download review CSV' });
    assert.equal(await download.isEnabled(), false);
    await page.getByRole('button', { name: 'Reconcile now' }).click();
    assert.match(await page.getByRole('alert').textContent(), /Expected header: sale_id,amount_inr,reference/i);

    await page.getByRole('button', { name: 'Load fictional sample' }).click();
    assert.equal(await page.locator('#total').textContent(), '₹180.50');
    assert.equal(await page.locator('#pending').textContent(), '5');
    assert.equal(await page.locator('#unmatched').textContent(), '3');
    const csvEvent = page.waitForEvent('download');
    await download.click();
    const csv = await csvEvent;
    assert.equal(csv.suggestedFilename(), 'counterclose-review.csv');
    const data = await fs.readFile(await csv.path(), 'utf8');
    assert.match(data, /^type,id,reference,amount_inr,status\n/);
    assert.match(data, /^sale,S101,UPI001,180\.50,Matched$/m);

    await page.getByLabel('Sales ledger').fill('sale_id,amount_inr,reference\nTEST,abc,UPI_TEST');
    assert.equal(await download.isEnabled(), false);
    await page.getByRole('button', { name: 'Reconcile now' }).click();
    assert.ok((await page.getByRole('alert').textContent()).trim());
    assert.equal(await page.locator('#report').isVisible(), false);
    assert.deepEqual(errors, []);
    assert.deepEqual(outbound, []);
    console.log('PASS: empty input, fictional sample, CSV export, invalid amount, and no outbound requests.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
