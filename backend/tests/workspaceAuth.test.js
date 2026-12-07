import test from 'node:test';
import assert from 'node:assert/strict';
import { authorizeWorkspace, isPublicApiRequest } from '../lib/workspaceAuth.js';
const getUser = async token => token === 'valid' ? { data: { user: { id: 'operator' } } } : { error: true };
test('workspace operator authorization fails closed', async () => {
  assert.equal(await authorizeWorkspace(undefined, 'operator', getUser), 401);
  assert.equal(await authorizeWorkspace('valid', '', getUser), 503);
  assert.equal(await authorizeWorkspace('invalid', 'operator', getUser), 401);
  assert.equal(await authorizeWorkspace('valid', 'other', getUser), 403);
  assert.equal(await authorizeWorkspace('valid', 'other, operator', getUser), 200);
  assert.equal(await authorizeWorkspace('valid', 'operator', async () => { throw Error('offline'); }), 503);
});
test('only exact provider callbacks and tracking routes bypass workspace auth', () => {
  assert.equal(isPublicApiRequest('POST', '/channels/webhook/slack'), true);
  assert.equal(isPublicApiRequest('GET', '/features/track/open/123'), true);
  assert.equal(isPublicApiRequest('GET', '/credentials/123'), false);
  assert.equal(isPublicApiRequest('POST', '/channels/accounts'), false);
  assert.equal(isPublicApiRequest('GET', '/channels/webhook/slack'), false);
  assert.equal(isPublicApiRequest('POST', '/channels/webhook/slack/extra'), false);
});
