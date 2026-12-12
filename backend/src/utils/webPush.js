const webpush = require('web-push');
const db = require('../config/database');
const mysqlSchema = require('../db/schema-mysql');
const postgresSchema = require('../db/schema-postgres');

let tableEnsured = false;
let vapidConfigured = false;
let cachedKeys = null;

async function ensurePushTable() {
  if (tableEnsured) return;
  const schema = db.isPostgres ? postgresSchema : mysqlSchema;
  const ddl = schema.TABLES.find((t) => t.includes('push_subscriptions'));
  if (ddl) {
    await db.query(ddl);
  }
  tableEnsured = true;
}

async function getVapidKeys() {
  if (cachedKeys) return cachedKeys;

  const envPub = process.env.VAPID_PUBLIC_KEY?.trim();
  const envPriv = process.env.VAPID_PRIVATE_KEY?.trim();
  if (envPub && envPriv) {
    cachedKeys = { publicKey: envPub, privateKey: envPriv };
    return cachedKeys;
  }

  const [rows] = await db.query(
    "SELECT clave, valor FROM configuracion WHERE clave IN ('vapid_public_key', 'vapid_private_key')"
  );
  const map = {};
  rows.forEach((r) => {
    map[r.clave] = r.valor;
  });

  if (map.vapid_public_key && map.vapid_private_key) {
    cachedKeys = {
      publicKey: map.vapid_public_key,
      privateKey: map.vapid_private_key,
    };
    return cachedKeys;
  }

  const generated = webpush.generateVAPIDKeys();
  const upsertSql = db.sql.upsert('configuracion', ['clave', 'valor'], ['clave'], ['valor']);
  await db.query(upsertSql, ['vapid_public_key', generated.publicKey]);
  await db.query(upsertSql, ['vapid_private_key', generated.privateKey]);

  cachedKeys = generated;
  return cachedKeys;
}

async function configureWebPush() {
  const keys = await getVapidKeys();
  if (!vapidConfigured) {
    const subject = process.env.VAPID_SUBJECT || 'mailto:admin@tiendaonline.com';
    webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);
    vapidConfigured = true;
  }
  return keys;
}

async function getPublicVapidKey() {
  const keys = await configureWebPush();
  return keys.publicKey;
}

async function saveSubscription({ usuarioId, subscription, userAgent }) {
  await ensurePushTable();
  const endpoint = subscription?.endpoint;
  const p256dh = subscription?.keys?.p256dh;
  const auth = subscription?.keys?.auth;
  if (!endpoint || !p256dh || !auth) {
    throw new Error('Suscripción push inválida');
  }

  const upsertSql = db.sql.upsert(
    'push_subscriptions',
    ['usuario_id', 'endpoint', 'p256dh', 'auth', 'user_agent'],
    ['endpoint'],
    ['usuario_id', 'p256dh', 'auth', 'user_agent']
  );
  await db.query(upsertSql, [
    usuarioId || null,
    endpoint,
    p256dh,
    auth,
    userAgent ? String(userAgent).slice(0, 250) : null,
  ]);
}

async function removeSubscription(endpoint) {
  if (!endpoint) return;
  await ensurePushTable();
  await db.query('DELETE FROM push_subscriptions WHERE endpoint = ?', [endpoint]);
}

async function enviarPushAdmins({ title, body, url = '/admin/pedidos', tag = 'nuevo-pedido', badgeCount = null }) {
  try {
    await ensurePushTable();
    await configureWebPush();

    const [subs] = await db.query('SELECT id, endpoint, p256dh, auth FROM push_subscriptions');
    if (!subs.length) return { sent: 0, total: 0 };

    const payload = JSON.stringify({
      title,
      body,
      url,
      tag,
      badgeCount,
      timestamp: Date.now(),
    });

    let sent = 0;
    const expiredIds = [];

    await Promise.allSettled(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payload
          );
          sent += 1;
        } catch (err) {
          if (err?.statusCode === 404 || err?.statusCode === 410) {
            expiredIds.push(sub.id);
          } else {
            console.error('Error enviando Web Push:', err?.statusCode || err?.message);
          }
        }
      })
    );

    if (expiredIds.length > 0) {
      const placeholders = expiredIds.map(() => '?').join(',');
      await db.query(`DELETE FROM push_subscriptions WHERE id IN (${placeholders})`, expiredIds);
    }

    return { sent, total: subs.length };
  } catch (err) {
    console.error('Error general en enviarPushAdmins:', err.message);
    return { sent: 0, total: 0 };
  }
}

module.exports = {
  getPublicVapidKey,
  saveSubscription,
  removeSubscription,
  enviarPushAdmins,
};
