import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, test } from 'node:test';
import { checkDolibarr, getProductImage } from '../src/services/dolibarrService.js';

let server;
let mode = 'ok';
let redirects = 0;
const originalUrl = process.env.DOLIBARR_API_URL;
const originalKey = process.env.DOLIBARR_API_KEY;
const picture = Buffer.alloc(400_000, 127);
const product = { id: '1', ref: 'DEMO-01-001', label: 'Producto de prueba', price_ttc: '121', stock_reel: '12', status: '1', type: '0' };

before(async () => {
  server = http.createServer((req, res) => {
    assert.equal(req.headers.dolapikey, 'local-test-key');
    res.setHeader('Connection', 'close');
    if (req.url.startsWith('/redirect-target')) redirects++;
    if (mode === 'auth') { res.writeHead(403); return res.end('{}'); }
    if (mode === 'redirect') { res.writeHead(302, { Location: '/redirect-target' }); return res.end(); }
    if (mode === 'invalid-json') return res.end('<html>Error PHP</html>');
    if (mode === 'disconnect') return req.socket.destroy();
    res.setHeader('Content-Type', 'application/json');
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/products') return res.end(JSON.stringify({ data: [product], pagination: { page: 0, page_count: 1 } }));
    if (path === '/products/1') return res.end(JSON.stringify(product));
    if (path === '/documents') return res.end(JSON.stringify([{ name: 'photo.jpg', relativename: 'produit/DEMO-01-001/photo.jpg' }]));
    if (path === '/documents/download') return res.end(JSON.stringify({ 'content-type': 'image/jpeg', encoding: 'base64', content: picture.toString('base64') }));
    res.writeHead(404); res.end('{}');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  process.env.DOLIBARR_API_URL = `http://127.0.0.1:${server.address().port}`;
  process.env.DOLIBARR_API_KEY = 'local-test-key';
});

after(async () => {
  if (originalUrl === undefined) delete process.env.DOLIBARR_API_URL; else process.env.DOLIBARR_API_URL = originalUrl;
  if (originalKey === undefined) delete process.env.DOLIBARR_API_KEY; else process.env.DOLIBARR_API_KEY = originalKey;
  await new Promise(resolve => server.close(resolve));
});

test('concurrent large images survive a server that closes every connection', async () => {
  mode = 'ok';
  for (let batch = 0; batch < 5; batch++) {
    const images = await Promise.all([getProductImage('1'), getProductImage('1')]);
    for (const image of images) {
      assert.equal(image.type, 'image/jpeg');
      assert.deepEqual(image.bytes, picture);
    }
  }
  await checkDolibarr();
});

test('reports permission errors without exposing the key', async () => {
  mode = 'auth';
  await assert.rejects(checkDolibarr(), error => error.status === 502 && !error.message.includes('local-test-key'));
});

test('rejects non-JSON responses and keeps serving later requests', async () => {
  mode = 'invalid-json';
  await assert.rejects(checkDolibarr(), error => error.status === 502 && error.message.includes('JSON'));
  mode = 'ok';
  await checkDolibarr();
});

test('does not follow redirects carrying the Dolibarr key', async () => {
  mode = 'redirect';
  await assert.rejects(checkDolibarr(), error => error.status === 502);
  assert.equal(redirects, 0);
});

test('handles a disconnected server without terminating the process', async () => {
  mode = 'disconnect';
  await assert.rejects(checkDolibarr(), error => error.status === 503);
  mode = 'ok';
  await checkDolibarr();
});
