#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),Room=require('./web/engine');
(async()=>{
  const [op,file,value,source]=process.argv.slice(2);
  if(!file||!['lock','verify','resolve'].includes(op))throw Error('Usage: node cli.js lock|verify|resolve file.json [yes|no "source"]');
  const r=JSON.parse(fs.readFileSync(file,'utf8'));
  let output;
  if(op==='lock')output=await Room.lock(r);
  if(op==='verify'){
    const record=await Room.verify(r);
    output={record,scores:record.outcome?Room.score(record):null};
  }
  if(op==='resolve'){
    if(!['yes','no'].includes(value))throw Error('Use yes or no and cite a source.');
    output=await Room.resolve(await Room.verify(r),value==='yes',source);
  }
  console.log(JSON.stringify(output,null,2));
})().catch(e=>{console.error(e.message);process.exitCode=1;});
