const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const Room=require('../web/engine'),d=require('../examples/forecast.json'),locked=require('../examples/locked.json'),scored=require('../examples/resolved.json');
const early='2026-10-30T00:00:00.000Z',due='2026-12-01T00:00:00.000Z';
test('sample commitments and independently summed outcome',async()=>{
  const rows=fs.readFileSync('examples/orders.csv','utf8').trim().split('\n').slice(1).map(l=>l.split(','));
  const net=rows.filter(x=>x[1].startsWith('2026-11')).reduce((s,r)=>s+Number(r[4])-Number(r[5]),0);
  a.equal(net,17300);a.equal(net>=17000,scored.outcome.yes);
  a.deepEqual(await Room.verify(scored),scored);a.deepEqual(await Room.verify(locked),locked);
});
test('preserve the original when scoring and prevent a second outcome',async()=>{
  const entry=await Room.lock(d,early);
  const result=await Room.resolve(entry,false,'Monthly report',due);
  a.equal(entry.outcome,undefined);a.equal(result.commitment,entry.commitment);
  await a.rejects(Room.resolve(result,true,'Other report',due));
  a.deepEqual(Room.score(result).map(x=>x.brier),[0.5625,0.1225]);
});
test('Brier scores for a Yes outcome and endpoints',()=>{
  a.deepEqual(Room.score(scored).map(s=>s.brier),[0.0625,0.4225]);
  a.deepEqual(Room.score({outcome:{yes:true},forecasts:[{probability:100},{probability:0}]}).map(s=>s.brier),[0,1]);
});
test('clock boundaries are UTC',async()=>{
  await a.rejects(Room.lock(d,due));await a.rejects(Room.resolve(locked,true,'Report',early));
  a.equal((await Room.resolve(locked,true,'Report',due)).outcome.recordedAt,due);
});
test('detect changed text and probability',async()=>{
  await a.rejects(Room.verify({...locked,rule:'Different'}));
  const copy=structuredClone(locked);copy.forecasts[0].probability=90;
  await a.rejects(Room.verify(copy));
});
test('reject changed results, missing receipts and blank sources',async()=>{
  await a.rejects(Room.verify({...scored,outcome:{...scored.outcome,yes:false}}));
  await a.rejects(Room.verify({...scored,receipt:''}));
  await a.rejects(Room.resolve(locked,true,' ',due));
});
test('strict probabilities, names, dates and competing forecasts',()=>{
  for(const probability of [NaN,-1,101,0.1,'50'])a.throws(()=>Room.draft({...d,forecasts:[{...d.forecasts[0],probability},d.forecasts[1]]}));
  a.throws(()=>Room.draft({...d,forecasts:[d.forecasts[0],d.forecasts[0]]}));
  a.throws(()=>Room.draft({...d,due:'2026-02-29'}));
});
