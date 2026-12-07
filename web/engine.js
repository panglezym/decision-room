'use strict';
const Room=(()=>{
  const ensure=(ok,msg)=>{if(!ok)throw Error(msg);};
  function text(x,max=500){
    ensure(typeof x==='string'&&x.trim()&&x.length<=max,'Fill in all fields within the length limits.');
    return x.trim();
  }
  function draft(d){
    ensure(d&&Array.isArray(d.forecasts)&&d.forecasts.length===2,'Supply two forecasts.');
    const question=text(d.question,200),rule=text(d.rule),due=text(d.due,10);
    const date=Date.parse(due+'T00:00:00Z');
    ensure(/^20\d\d-\d\d-\d\d$/.test(due)&&Number.isFinite(date)&&new Date(date).toISOString().slice(0,10)===due,'Use a valid UTC date in 2000–2099.');
    const forecasts=d.forecasts.map(f=>{
      ensure(f&&Number.isInteger(f.probability)&&f.probability>=0&&f.probability<=100,'Enter a whole probability from 0 to 100.');
      return {name:text(f.name,40),probability:f.probability,evidence:text(f.evidence),counter:text(f.counter)};
    });
    ensure(forecasts[0].name.toLowerCase()!==forecasts[1].name.toLowerCase(),'Choose two distinct names.');
    return {question,rule,due,forecasts};
  }
  const instant=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
  async function hash(payload){
    const bytes=new TextEncoder().encode(JSON.stringify(payload));
    const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
  }
  const boundary=d=>Date.parse(d.due+'T00:00:00Z');
  async function lock(input,now=new Date().toISOString(),sample=false){
    const d=draft(input);
    ensure(instant(now)&&Date.parse(now)<boundary(d),'Lock forecasts before the decision date at 00:00 UTC.');
    const payload={schema:'decision-room/v1',sample,lockedAt:now,...d};
    return {...payload,commitment:await hash(payload)};
  }
  async function resolve(record,yes,source,now=new Date().toISOString()){
    ensure(record&&!Object.hasOwn(record,'outcome'),'This record already has an outcome.');
    const base=await verifyLock(record);
    ensure(typeof yes==='boolean','Select Yes or No.');
    ensure(instant(now)&&Date.parse(now)>=boundary(base),'Wait until the decision date at 00:00 UTC.');
    const outcome={yes,source:text(source),recordedAt:now};
    return {...base,outcome,receipt:await hash({commitment:base.commitment,outcome})};
  }
  async function verifyLock(r){
    ensure(r&&r.schema==='decision-room/v1'&&typeof r.sample==='boolean','Invalid Decision Room file.');
    const sealed=await lock(r,r.lockedAt,r.sample);
    ensure(sealed.commitment===r.commitment,'Forecast fingerprint mismatch. Check the original file.');
    return sealed;
  }
  async function verify(r){
    const base=await verifyLock(r);
    if(!Object.hasOwn(r,'outcome')){
      ensure(!Object.hasOwn(r,'receipt'),'Missing outcome.');return base;
    }
    ensure(r.outcome&&instant(r.outcome.recordedAt),'Missing outcome timestamp.');
    const confirmed=await resolve(base,r.outcome.yes,r.outcome.source,r.outcome.recordedAt);
    ensure(confirmed.receipt===r.receipt,'Outcome fingerprint mismatch.');
    return confirmed;
  }
  function score(r){
    ensure(r.outcome&&typeof r.outcome.yes==='boolean','Record an outcome first.');
    return r.forecasts.map(f=>({name:f.name,brier:(f.probability-(r.outcome.yes?100:0))**2/10000}));
  }
  return {draft,lock,resolve,verify,score,boundary};
})();
if(typeof module!=='undefined')module.exports=Room;
