import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, generateKeyPairSync, sign } from 'node:crypto';
import { verifyWebhook, verifyWhatsAppChallenge } from '../lib/webhookAuth.js';
const raw = Buffer.from('{"message":"hello"}');
const now = 1700000000000, ts = String(now / 1000);
test('WhatsApp and Telegram reject missing or incorrect secrets', () => {
  const signature = 'sha256=' + createHmac('sha256','test-key').update(raw).digest('hex');
  assert.equal(verifyWebhook('whatsapp',{'x-hub-signature-256':signature},raw,{WHATSAPP_APP_SECRET:'test-key'}),true);
  assert.equal(verifyWebhook('whatsapp',{'x-hub-signature-256':signature},Buffer.from('tampered'),{WHATSAPP_APP_SECRET:'test-key'}),false);
  assert.equal(verifyWebhook('whatsapp',{},raw,{}),false);
  assert.equal(verifyWebhook('telegram',{'x-telegram-bot-api-secret-token':'test-key'},raw,{TELEGRAM_WEBHOOK_SECRET:'test-key'}),true);
  assert.equal(verifyWebhook('telegram',{},raw,{}),false);
  assert.equal(verifyWhatsAppChallenge({'hub.mode':'subscribe','hub.verify_token':'test-key','hub.challenge':'123'},'test-key'),true);
  assert.equal(verifyWhatsAppChallenge({'hub.mode':'subscribe','hub.verify_token':'flowreach-verify','hub.challenge':'123'},undefined),false);
});
test('Slack validates raw bytes and timestamp', () => {
  const headers = {'x-slack-request-timestamp':ts,'x-slack-signature':'v0='+createHmac('sha256','test-key').update('v0:'+ts+':').update(raw).digest('hex')};
  const env = {SLACK_SIGNING_SECRET:'test-key'};
  assert.equal(verifyWebhook('slack',headers,raw,env,now),true);
  assert.equal(verifyWebhook('slack',headers,raw,env,now+301000),false);
  assert.equal(verifyWebhook('slack',headers,Buffer.from('changed'),env,now),false);
});
test('Discord checks Ed25519 signature and timestamp', () => {
  const {publicKey,privateKey}=generateKeyPairSync('ed25519');
  const env={DISCORD_PUBLIC_KEY:publicKey.export({type:'spki',format:'der'}).subarray(-32).toString('hex')};
  const headers={'x-signature-timestamp':ts,'x-signature-ed25519':sign(null,Buffer.concat([Buffer.from(ts),raw]),privateKey).toString('hex')};
  assert.equal(verifyWebhook('discord',headers,raw,env,now),true);
  assert.equal(verifyWebhook('discord',headers,raw,env,now+301000),false);
  assert.equal(verifyWebhook('discord',headers,Buffer.from('changed'),env,now),false);
});
