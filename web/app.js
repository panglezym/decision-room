let record;
const samples=JSON.parse($('samples').textContent);
const output=$('room');
const show=guard(async r=>{
  const v=await Room.verify(r);
  record=v;
  $('export').disabled=false;
  const scores=v.outcome?Room.score(v):null;
  $('status').textContent=(v.sample?'Fictional · ':'')+(scores?'Scored':'Locked');
  const cards=v.forecasts.map((f,i)=>'<article class="box case stack"><div class="spread"><h3>'+esc(f.name)+'</h3><strong class="prob">'+f.probability+'%</strong></div><div class="bar"><i style="width:'+f.probability+'%"></i></div><div><div class="label">Reasoning</div><p>'+esc(f.evidence)+'</p></div><div><div class="label">What would change my mind</div><p>'+esc(f.counter)+'</p></div>'+(scores?'<div class="spread line"><span class="muted">Brier score</span><strong class="score">'+scores[i].brier.toFixed(4)+'</strong></div>':'')+'</article>').join('');
  const due=Date.now()>=Room.boundary(v);
  const verdict=scores?(scores[0].brier===scores[1].brier?'Tie':esc(scores[0].brier<scores[1].brier?scores[0].name:scores[1].name)+' was closer'):'';
  const resolution=scores?'<div class="result"><h3>Outcome · '+(v.outcome.yes?'Yes':'No')+' · '+verdict+'</h3><p>'+esc(v.outcome.source)+'</p><small>Recorded '+esc(v.outcome.recordedAt)+' · Lower Brier score wins this round</small></div>':
    '<div class="stack settle"><div class="spread"><h3>Record the outcome</h3>'+(v.sample?'<button id="reveal" class="tiny">Use sample result</button>':'')+'</div>'+(due?'<div class="row"><select id="yes" aria-label="Actual outcome"><option value="">Outcome</option><option value="yes">Yes</option><option value="no">No</option></select><input id="source" maxlength="500" aria-label="Evidence source" placeholder="Cite the result and its source"><button class="primary" id="resolve">Score forecasts</button></div>':'<div class="muted">Scoring opens on '+v.due+' at 00:00 UTC. Export now and import the file when ready.</div>')+'</div>';
  output.innerHTML='<div class="spread"><span class="label">Probability of Yes</span><span class="pill good">Due '+v.due+' · UTC</span></div><h2>'+esc(v.question)+'</h2><p class="sub">'+esc(v.rule)+'</p><div class="split">'+cards+'</div>'+resolution+
    '<details class="rule"><summary>Forecast fingerprint · '+v.commitment.slice(0,12)+'</summary><p class="stamp">Locked '+v.lockedAt+'<br>SHA-256 · '+v.commitment+'</p></details><p class="fine">This tab has no autosave. Export before switching records or leaving.</p>';
  if($('reveal'))$('reveal').onclick=()=>show(samples[1]);
  if($('resolve'))$('resolve').onclick=guard(async()=>{
    if(!$('yes').value)throw Error('Select Yes or No.');
    await show(await Room.resolve(v,$('yes').value==='yes',$('source').value));
  });
});
function editor(){
  error();record=null;$('export').disabled=true;$('status').textContent='Draft';
  const date=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
  output.innerHTML='<h2>Define a yes or no question</h2><label>Question<input id="question" maxlength="200" placeholder="Will the trial reach 100 active users?"></label><label>Resolution rule<input id="rule" maxlength="500" placeholder="Specify the metric, source and threshold"></label><label>Decision date · 00:00 UTC<input id="due" type="date" value="'+date+'"></label><div class="split">'+[0,1].map(i=>'<div class="box stack"><label>Forecaster<input id="name'+i+'" maxlength="40" value="Team '+(i?'B':'A')+'"></label><label>Probability of Yes (%)<input id="p'+i+'" type="number" min="0" max="100" value="'+(i?35:65)+'"></label><label>Supporting evidence<textarea id="e'+i+'" maxlength="500"></textarea></label><label>What would change your mind?<textarea id="c'+i+'" maxlength="500"></textarea></label></div>').join('')+'</div><div class="spread"><small>After locking, export the JSON file to keep your original forecast.</small><button class="primary" id="lock">Lock forecasts</button></div>';
  $('lock').onclick=guard(async()=>{
    const forecasts=[0,1].map(i=>({name:$('name'+i).value,probability:$('p'+i).valueAsNumber,evidence:$('e'+i).value,counter:$('c'+i).value}));
    await show(await Room.lock({question:$('question').value,rule:$('rule').value,due:$('due').value,forecasts}));
  });
}
function replace(action){
  if((record?.sample||confirm('Switch records? Unsaved entries in this tab will be lost.')))action();
}
$('new').onclick=()=>replace(editor);
$('example').onclick=()=>replace(()=>show(samples[0]));
$('finished').onclick=()=>replace(()=>show(samples[1]));
$('action').onclick=()=>$('file').click();
fileInput('file',async text=>{const r=await Room.verify(JSON.parse(text));replace(()=>show(r));});
$('export').onclick=()=>download(record.outcome?'scored.json':'locked.json',record);
show(samples[0]);
