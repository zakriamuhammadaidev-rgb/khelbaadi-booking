import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers/server.js';

const START_ISO = '2026-12-17T10:00:00+05:30';
const START_MS = Date.parse(START_ISO);
const MINUTE_MS = 60_000;

let app;

before(async () => {
  app = await startServer(START_ISO);
  app.setNow(START_ISO);
});

after(async () => {
  await app.close();
});

test('example: the health check answers', async () => {
  const res = await app.get('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
});

test('rule 4: 12-digit 91-prefixed phone normalises and counts toward hold limit', async () => {
  app.setNow(START_ISO);

  const h1 = await app.post('/api/holds', {
    slotId: 'VN-C1-2026-12-17-14',
    name: 'Aarav',
    phone: '919826012345',
  });
  assert.equal(h1.status, 201);

  const h2 = await app.post('/api/holds', {
    slotId: 'VN-C1-2026-12-17-15',
    name: 'Aarav',
    phone: '+91 98260-12345',
  });
  assert.equal(h2.status, 201);

  const h3 = await app.post('/api/holds', {
    slotId: 'VN-C1-2026-12-17-16',
    name: 'Aarav',
    phone: '09826012345',
  });
  assert.equal(h3.status, 409);
  assert.equal(h3.body?.error?.code, 'HOLD_LIMIT');

  await app.del(`/api/holds/${h1.body.holdId}`);
  await app.del(`/api/holds/${h2.body.holdId}`);
});

test('rule 3: hold placed exactly 60 minutes before slot start succeeds', async () => {
  app.setNow(START_ISO);

  const res = await app.post('/api/holds', {
    slotId: 'VN-C1-2026-12-17-11',
    name: 'Rohan',
    phone: '9826011111',
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.slotId, 'VN-C1-2026-12-17-11');

  await app.del(`/api/holds/${res.body.holdId}`);
});

test('rule 1: 23:00 slot exists at Vijay Nagar on Friday and is 404 on Thursday', async () => {
  app.setNow(START_ISO);

  const thuHold = await app.post('/api/holds', {
    slotId: 'VN-C1-2026-12-17-23',
    name: 'Neha',
    phone: '9826022222',
  });
  assert.equal(thuHold.status, 404);
  assert.equal(thuHold.body?.error?.code, 'NO_SUCH_SLOT');

  const friGrid = await app.get('/api/slots?pitch=VN-C1&date=2026-12-18');
  assert.equal(friGrid.status, 200);
  const lateSlot = friGrid.body.slots.find((s) => s.start === '23:00');
  assert.ok(lateSlot, 'expected 23:00 slot on Friday');
  assert.equal(lateSlot.slotId, 'VN-C1-2026-12-18-23');
});

test('rule 3: expired hold frees both slot and phone hold limit', async () => {
  app.setNow(START_ISO);

  const h1 = await app.post('/api/holds', {
    slotId: 'VN-C1-2026-12-18-12',
    name: 'Kabir',
    phone: '9826033333',
  });
  const h2 = await app.post('/api/holds', {
    slotId: 'VN-C1-2026-12-18-13',
    name: 'Kabir',
    phone: '9826033333',
  });
  assert.equal(h1.status, 201);
  assert.equal(h2.status, 201);

  app.setNow(new Date(START_MS + 10 * MINUTE_MS + 1000).toISOString());

  const grid = await app.get('/api/slots?pitch=VN-C1&date=2026-12-18');
  assert.equal(grid.status, 200);
  const slot12 = grid.body.slots.find((s) => s.slotId === 'VN-C1-2026-12-18-12');
  assert.equal(slot12.status, 'free');

  const h3 = await app.post('/api/holds', {
    slotId: 'VN-C1-2026-12-18-12',
    name: 'Kabir',
    phone: '9826033333',
  });
  assert.equal(h3.status, 201);

  await app.del(`/api/holds/${h3.body.holdId}`);
});

test('rule 6: releasing a hold twice returns 204 and makes slot free again', async () => {
  app.setNow(START_ISO);

  const hold = await app.post('/api/holds', {
    slotId: 'VN-C1-2026-12-18-14',
    name: 'Ananya',
    phone: '9826044444',
  });
  assert.equal(hold.status, 201);
  assert.equal((await app.del(`/api/holds/${hold.body.holdId}`)).status, 204);
  assert.equal((await app.del(`/api/holds/${hold.body.holdId}`)).status, 204);

  const grid = await app.get('/api/slots?pitch=VN-C1&date=2026-12-18');
  assert.equal(grid.status, 200);
  const slot = grid.body.slots.find((s) => s.slotId === 'VN-C1-2026-12-18-14');
  assert.equal(slot.status, 'free');
});

test('rule 2: Christmas Day Rau football pitch includes weekend/special surcharge once', async () => {
  app.setNow(START_ISO);

  const res = await app.get('/api/slots?pitch=RAU-F1&date=2026-12-25');
  assert.equal(res.status, 200);
  assert.equal(res.body.slots.find((s) => s.start === '10:00').pricePaise, 120000);
  assert.equal(res.body.slots.find((s) => s.start === '18:00').pricePaise, 180000);
});