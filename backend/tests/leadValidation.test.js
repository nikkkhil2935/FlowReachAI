import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLeadPagination, validateAndMapLead } from '../lib/leadValidation.js';

test('bulk lead import skips malformed entries rather than throwing', () => {
  for (const value of [null, undefined, [], 42, {}, {name: ' ', email: 'a@b.com'}, {name: 'A', email: ['a@b.com']}]) assert.equal(validateAndMapLead(value).valid, false);
  const result = validateAndMapLead({name: ' A ', email: ' a@b.com '});
  assert.equal(result.valid, true);
  assert.equal(result.data.name, 'A');
  assert.equal(result.data.email, 'a@b.com');
});
test('pagination rejects invalid and excessive ranges', () => {
  for (const [page, limit] of [[0, 50], [-1, 50], [1, 0], [1, 1001], [1.5, 20], ['NaN', 50], [Number.MAX_SAFE_INTEGER, 1000], [['1'], 50]]) assert.equal(parseLeadPagination(page, limit), null);
  assert.deepEqual(parseLeadPagination('2', '50'), {pageNum: 2, limitNum: 50, offset: 50});
});
