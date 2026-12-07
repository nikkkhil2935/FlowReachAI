import test from 'node:test';
import assert from 'node:assert/strict';
import { publicSupabaseConfig } from '../../frontend/src/lib/publicSupabaseConfig.js';
const url='https://example.supabase.co';
const jwt=role=>'header.'+Buffer.from(JSON.stringify({role})).toString('base64url')+'.signature';
test('browser accepts only public credentials',()=>{
  assert.equal(publicSupabaseConfig(url,jwt('anon')).key,jwt('anon'));
  assert.equal(publicSupabaseConfig(url,'sb_publishable_fixture').key,'sb_publishable_fixture');
  for(const key of [undefined,'','sb_secret_fixture',jwt('service_role'),jwt('authenticated'),'invalid']) assert.throws(()=>publicSupabaseConfig(url,key),/public Supabase/);
});
test('rejects missing and insecure remote endpoints',()=>{
  assert.throws(()=>publicSupabaseConfig(undefined,'sb_publishable_fixture'));
  assert.throws(()=>publicSupabaseConfig('http://example.com','sb_publishable_fixture'));
  assert.equal(publicSupabaseConfig('http://localhost:54321','sb_publishable_fixture').url,'http://localhost:54321');
});
