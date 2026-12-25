// Runs every few minutes on Cloudflare: reads the dates from Firestore and sends what is due through Firebase Cloud Messaging.
// It has no web address. Its one secret, SERVICE_ACCOUNT, is the key file from Firebase.
import { due } from './reminders.js';

const LISTS = ['settings', 'appointments', 'visits', 'devices']; // never 'entries': they grow daily and would use up the free reads

const base64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function login({ client_email, private_key }) {
  const part = o => base64url(new TextEncoder().encode(JSON.stringify(o))), iat = Math.floor(Date.now() / 1000);
  const text = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iss: client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 600 })}`;
  const der = Uint8Array.from(atob(private_key.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0)), alg = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('pkcs8', der, alg, false, ['sign']);
  const assertion = `${text}.${base64url(new Uint8Array(await crypto.subtle.sign(alg, key, new TextEncoder().encode(text))))}`;
  const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }) });
  if (!res.ok) throw Error(`Google login failed: ${res.status}`);
  return (await res.json()).access_token;
}

// Firestore wraps every value in its type, and sends whole numbers as text.
const plain = v => ('integerValue' in v ? +v.integerValue : 'nullValue' in v ? null : v.stringValue ?? v.doubleValue ?? v.booleanValue);
const record = doc => [doc.name.split('/').pop(), Object.fromEntries(Object.entries(doc.fields).map(([k, v]) => [k, plain(v)]))];

export async function run(env, now) {
  if (!env.SERVICE_ACCOUNT) return console.log('SERVICE_ACCOUNT is not set yet, so nothing was sent.');
  const key = JSON.parse(env.SERVICE_ACCOUNT), token = await login(key);
  const DOCS = `projects/${key.project_id}/databases/(default)/documents`, STORE = `https://firestore.googleapis.com/v1/${DOCS}`;
  const call = (url, body) => fetch(url, { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, ...(body && { method: 'POST', body: JSON.stringify(body) }) });
  const must = async (what, res) => { if (!res.ok) throw Error(`${what} failed: ${res.status}`); return res; };

  const found = await must('Reading', await call(`${STORE}:runQuery`, { structuredQuery: {
    from: [{ collectionId: 'log' }],
    where: { fieldFilter: { field: { fieldPath: 'list' }, op: 'IN', value: { arrayValue: { values: LISTS.map(stringValue => ({ stringValue })) } } } },
  } }));
  const { devices, reminders } = due(new Map((await found.json()).filter(r => r.document).map(r => record(r.document))), now);

  const failed = [];
  await Promise.all(reminders.flatMap(r => devices.filter(d => !r.only || r.only === d.id).map(async d => {
    try {
      // One mark per phone, written only after Google accepted the message: a failure is tried again on the next run.
      const mark = `sent/${r.only ? '' : `${d.id}-`}${r.key}`, seen = await call(`${STORE}/${mark}`);
      if (seen.ok) return;
      if (seen.status !== 404) await must('Reading a mark', seen);
      const res = await call(`https://fcm.googleapis.com/v1/projects/${key.project_id}/messages:send`, { message: {
        token: d.token, data: { title: r.title, body: r.body, tag: r.key }, webpush: { headers: { TTL: String(Math.floor(r.ttl)), Urgency: 'high' } },
      } });
      const gone = res.status === 404; // the app was removed from that phone
      if (!gone) await must('Sending', res);
      await must('Saving a mark', await call(`${STORE}:commit`, { writes: [gone
        ? { update: { name: `${DOCS}/log/${d.id}`, fields: { deleted: { booleanValue: true } } }, updateMask: { fieldPaths: ['deleted'] }, updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }] }
        : { update: { name: `${DOCS}/${mark}`, fields: { at: { integerValue: String(now) } } } }] }));
    } catch (err) { failed.push(err.message); }
  })));
  if (failed.length) throw Error(failed.join('; ')); // shows as a failed run in Cloudflare
}

export default { scheduled: (event, env) => run(env, Date.now()) };
