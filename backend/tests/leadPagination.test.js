import test from 'node:test';
import assert from 'node:assert/strict';
import { collectLeadPages } from '../../frontend/src/lib/leadPagination.js';
test('collects multiple bounded pages and deduplicates overlapping records',async()=>{
  const calls=[];
  const rows=await collectLeadPages(async(page,limit)=>{
    calls.push([page,limit]);
    return { leads: page===1?[{id:1},{id:2}]:[{id:2},{id:3}], totalPages:2 };
  },2);
  assert.deepEqual(calls,[[1,2],[2,2]]);
  assert.deepEqual(rows.map(x=>x.id),[1,2,3]);
});
test('honors cap and propagates failed page rather than silently returning partial data',async()=>{
  let calls=0;
  const rows=await collectLeadPages(async()=>[{id:++calls}],1,3);
  assert.equal(rows.length,3);
  await assert.rejects(collectLeadPages(async()=>({error:'bad'})),/Invalid lead page/);
});
