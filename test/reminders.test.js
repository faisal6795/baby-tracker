process.env.TZ = 'UTC'; // as on Cloudflare
import test from 'node:test';
import assert from 'node:assert/strict';
import { due } from '../worker/reminders.js';
import { run } from '../worker/index.js';

const at = s => Date.parse(`${s}+05:30`), MIN = 6e4;
const log = (...extra) => new Map([['settings', { list: 'settings', name: 'X', dob: '2026-12-02' }], ...extra]);
const titles = (records, now) => due(records, at(now)).reminders.map(r => `${r.title} | ${r.body}`);
const appt = start => ['a1', { list: 'appointments', title: 'Dr Rao', place: 'Clinic', start: at(start) }];

test('6-week vaccines: 8 am India time, 3 days before and on the day', () => {
  assert.deepEqual(titles(log(), '2027-01-10T07:59'), []);
  assert.match(titles(log(), '2027-01-10T08:00')[0], /^Vaccines at 6 weeks \| Due on Wednesday,? 13 January\. DTP 1/);
  assert.match(titles(log(), '2027-01-13T09:59')[0], /Due today\. DTP 1/);
  assert.deepEqual(titles(log(), '2027-01-13T10:00'), []);
  assert.deepEqual(titles(log(), '2027-01-11T08:00'), []);
});

test('vaccines: a moved date wins, a given visit is quiet and moves the next one', () => {
  const moved = log(['w6', { list: 'visits', due: at('2027-01-16T00:00'), given: null }]);
  assert.deepEqual(titles(moved, '2027-01-13T08:00').length, 1);
  assert.match(titles(moved, '2027-01-16T08:00')[0], /Due today/);
  const given = log(['w6', { list: 'visits', given: at('2027-01-21T12:00') }]);
  assert.deepEqual(titles(given, '2027-01-13T08:00'), []);
  assert.match(titles(given, '2027-02-18T08:00')[0], /10 weeks \| Due today/); // 28 days after the 21st
});

test('months are counted in India time', () => assert.match(titles(log(['w14', { list: 'visits', given: 1 }]), '2027-06-02T08:00')[0], /6 months \| Due today/));

test('appointments: a day and two hours before, right word around midnight, silent once begun or deleted', () => {
  assert.deepEqual(titles(log(appt('2027-01-05T10:30')), '2027-01-04T10:30'), ['Appointment tomorrow at 10:30 am | Dr Rao, Clinic']);
  assert.deepEqual(titles(log(appt('2027-01-05T10:30')), '2027-01-05T08:30'), ['Appointment today at 10:30 am | Dr Rao, Clinic']);
  assert.deepEqual(titles(log(appt('2027-01-05T23:30')), '2027-01-05T00:30'), ['Appointment today at 11:30 pm | Dr Rao, Clinic']);
  assert.equal(titles(log(appt('2027-01-05T10:30')), '2027-01-05T09:00').length, 1); // added 90 minutes ahead
  assert.deepEqual(titles(log(appt('2027-01-05T10:30')), '2027-01-05T10:30'), []);
  assert.deepEqual(titles(log(['a1', { ...appt('2027-01-05T10:30')[1], deleted: true }]), '2027-01-05T08:30'), []);
});

// The whole sender against a pretend Google.
const { privateKey, publicKey } = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const pem = Buffer.from(await crypto.subtle.exportKey('pkcs8', privateKey)).toString('base64').match(/.{1,64}/g).join('\n');
const env = { SERVICE_ACCOUNT: JSON.stringify({ project_id: 'made-up', client_email: 'x@y', private_key: `-----BEGIN PRIVATE KEY-----\n${pem}\n-----END PRIVATE KEY-----\n` }) };
function google(records) {
  const wrap = v => (v === null ? { nullValue: null } : typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: v });
  const g = { sent: [], urls: [], marks: new Set(), status: {}, jwt: '' };
  globalThis.fetch = async (url, { body } = {}) => {
    const json = (o, status = 200) => new Response(JSON.stringify(o), { status });
    g.urls.push(url);
    if (url.includes('oauth2')) { g.jwt = body.get('assertion'); return json({ access_token: 't' }); }
    if (url.endsWith(':runQuery')) return json([...[...records].map(([id, r]) => ({ document: { name: `p/log/${id}`, fields: Object.fromEntries(Object.entries(r).map(([k, v]) => [k, wrap(v)])) } })), { readTime: 'x' }]);
    if (url.includes('/sent/')) return json({}, g.marks.has(url.split('/documents/')[1]) ? 200 : 404);
    if (url.includes('fcm')) { const m = JSON.parse(body).message, s = g.status[m.token] ?? 200; if (s === 200) g.sent.push(m); return json({}, s); }
    const { update } = JSON.parse(body).writes[0], path = update.name.split('/documents/')[1];
    if (path.startsWith('sent/')) g.marks.add(path); else records.get(path.split('/')[1]).deleted = true;
    return json({});
  };
  return g;
}
const phone = (id, on = 0) => [id, { list: 'devices', token: `token-${id}`, on }];

test('each phone hears once, a failure is tried again, a moved appointment reminds again', async () => {
  const records = log(appt('2027-01-05T10:30'), phone('p1'), phone('p2')), g = google(records), now = at('2027-01-05T08:31');
  g.status['token-p2'] = 503;
  await assert.rejects(run(env, now), /Sending failed: 503/);
  g.status = {};
  await run(env, now + 5 * MIN); await run(env, now + 10 * MIN);
  assert.deepEqual(g.sent.map(m => m.token), ['token-p1', 'token-p2']);
  assert.deepEqual(g.sent[0].data, { title: 'Appointment today at 10:30 am', body: 'Dr Rao, Clinic', tag: `a1-soon-${at('2027-01-05T08:30')}` });
  records.get('a1').start = at('2027-01-05T10:40');
  await run(env, now + 15 * MIN);
  assert.equal(g.sent.length, 4);
  assert.ok(g.urls.filter(u => !u.includes('oauth2')).every(u => u.includes('/v1/projects/made-up/'))); // the project comes from the key
  const [h, c, s] = g.jwt.split('.');
  assert.ok(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', publicKey, Buffer.from(s, 'base64url'), Buffer.from(`${h}.${c}`)));
});

test('a new phone gets one hello of its own; a phone without the app is dropped', async () => {
  const now = at('2027-01-03T15:00'), records = log(phone('p1'), phone('p2', now - MIN)), g = google(records);
  await run(env, now); await run(env, now + 5 * MIN);
  assert.deepEqual(g.sent.map(m => [m.token, m.data.title]), [['token-p2', 'Reminders are on']]);
  records.set(...phone('p3', now)); g.status['token-p3'] = 404;
  await run(env, now + 6 * MIN);
  assert.equal(records.get('p3').deleted, true);
});
