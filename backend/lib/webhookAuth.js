import { createHash, createHmac, createPublicKey, timingSafeEqual, verify } from 'node:crypto';
const equal = (a,b) => typeof a === 'string' && typeof b === 'string' && timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
const fresh = (ts, now) => typeof ts === 'string' && /^\d{1,12}$/.test(ts) && Math.abs(now / 1000 - Number(ts)) <= 300;
export function verifyWebhook(provider, headers, raw, env = process.env, now = Date.now()) {
  if (provider === 'telegram') return !!env.TELEGRAM_WEBHOOK_SECRET && equal(headers['x-telegram-bot-api-secret-token'], env.TELEGRAM_WEBHOOK_SECRET);
  if (!Buffer.isBuffer(raw)) return false;
  if (provider === 'whatsapp') return !!env.WHATSAPP_APP_SECRET && equal(headers['x-hub-signature-256'], 'sha256=' + createHmac('sha256', env.WHATSAPP_APP_SECRET).update(raw).digest('hex'));
  if (provider === 'slack') {
    const ts = headers['x-slack-request-timestamp'];
    return !!env.SLACK_SIGNING_SECRET && fresh(ts, now) && equal(headers['x-slack-signature'], 'v0=' + createHmac('sha256', env.SLACK_SIGNING_SECRET).update('v0:' + ts + ':').update(raw).digest('hex'));
  }
  if (provider === 'discord') {
    const ts = headers['x-signature-timestamp'], sig = headers['x-signature-ed25519'], key = env.DISCORD_PUBLIC_KEY;
    if (!fresh(ts, now) || !/^[a-f0-9]{128}$/i.test(sig || '') || !/^[a-f0-9]{64}$/i.test(key || '')) return false;
    try {
      const publicKey = createPublicKey({key: Buffer.concat([Buffer.from('302a300506032b6570032100','hex'), Buffer.from(key,'hex')]), format:'der', type:'spki'});
      return verify(null, Buffer.concat([Buffer.from(ts), raw]), publicKey, Buffer.from(sig,'hex'));
    } catch { return false; }
  }
  return false;
}
export function requireWebhook(provider) {
  return (req,res,next) => verifyWebhook(provider,req.headers,req.rawBody) ? next() : res.status(401).json({error:'Webhook authentication failed'});
}
export function verifyWhatsAppChallenge(query, token) {
  return !!token && query['hub.mode'] === 'subscribe' && equal(query['hub.verify_token'],token) && typeof query['hub.challenge'] === 'string';
}
