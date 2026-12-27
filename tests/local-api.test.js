import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalApi } from '../src/local-api.js';
test('local cycle life cycle and persistence', async () => {
  const storage = new Map();
  const api = createLocalApi({getItem: k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}, ()=>'synthetic-id');
  const cycle = await api('/cycles', {method:'POST',body:JSON.stringify({startDate:'2026-01-01',flow:'medium'})});
  assert.equal(cycle._id,'synthetic-id');
  await assert.rejects(api('/cycles',{method:'POST',body:'{}'}));
  await assert.rejects(api('/cycles/synthetic-id',{method:'PUT',body:'{"endDate":"2025-12-31"}'}));
  await api('/cycles/synthetic-id',{method:'PUT',body:'{"endDate":"2026-01-05"}'});
  assert.equal((await api('/cycles'))[0].endDate,'2026-01-05');
  await api('/cycles/synthetic-id',{method:'DELETE'});
  assert.equal((await api('/cycles')).length,0);
});
test('settings and mood validate and persist', async () => {
  const storage = new Map();
  const api = createLocalApi({getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}, ()=>'demo');
  await assert.rejects(api('/settings',{method:'PUT',body:'{"avgCycleLength":0,"avgPeriodLength":5}'}));
  await api('/moods',{method:'POST',body:'{"date":"2026-01-01","mood":"good"}'});
  await api('/moods',{method:'POST',body:'{"date":"2026-01-01","mood":"great"}'});
  assert.equal((await api('/moods')).length,1);
  assert.equal((await api('/moods'))[0].mood,'great');
});
