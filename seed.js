// 留給學弟妹 (種子), on the wish tree screen (wish.js). The server is src/seeds.js; it adds
// `seeds` to the tree's state once the teacher has switched it on for the class (設定), and without it
// nothing here shows. Switched off again (open: false), what is there can be read but not changed.
//   everyone: 🌰 留給學弟妹 writes one, the seeds lie under the tree; on one's own wish 🌰 也留給學弟妹
//   teacher:  挑選 (what goes on to a later class) and 投影 (the seeds one by one, large, for the last class)
const SEED_STARTS=['我真希望第 1 週就有人告訴我，','這門課最值得撐過去的是','卡關的時候，可以試試'];
const seedState=()=>W.state&&W.state.seeds;
// v437 sent no `open`: it was always open.
const seedOpen=()=>!!seedState()&&seedState().open!==false;
const seedShared=id=>!!seedState()?.shared.some(x=>x.id===id);
function seedButton(){return seedOpen()?'<button type="button" class="btn" data-seed-make>🌰 留給學弟妹</button>':'';}
// On one's own wish card only.
function seedShareControl(w){
  if(!seedState()||!w.mine)return '';
  if(!seedOpen())return seedShared(w.id)?'<span class="seed-shared">🌰 會留給學弟妹</span>':'';
  return seedShared(w.id)?`<span class="seed-shared">🌰 會留給學弟妹 <button type="button" class="linkbtn" data-seed-unshare="${esc(w.id)}">不留了</button></span>`
    :`<button type="button" class="linkbtn" data-seed-share="${esc(w.id)}">🌰 也留給學弟妹</button>`;
}
function seedSection(){
  const s=seedState();if(!s)return '';
  const t=asTeacher(),n=s.items.length,open=seedOpen();
  return `<section class="seeds" aria-labelledby="seedTitle"><h2 id="seedTitle">🌰 留給學弟妹的種子</h2>
    <p class="hint">${n?`樹下有 ${n} 顆種子，以後修這門課的同學會看到。`:'學期快結束了，留一句話給以後修這門課的同學吧。'}${open?'':t?'現在是關閉的，同學不能再寫或收回；要重新開放，請到「設定」。':'現在不能再寫或收回；想修改的話，可以戳戳老師。'}</p>
    ${t?`<div class="chips"><button type="button" class="btn primary" data-seed-pick>挑選要傳下去的${s.waiting?`（${s.waiting} 則還沒看）`:''}</button>${n?'<button type="button" class="btn" data-seed-stage>投影給全班看</button>':''}</div>`:open?'<button type="button" class="btn" data-seed-make>✏️ 我也來留一句</button>':''}
    ${n?`<ul class="seed-list">${s.items.map(x=>`<li><p>${esc(x.text)}</p>${x.mine?`<div class="seed-own"><span class="tag">我的</span>${open?`<button type="button" class="linkbtn" data-seed-retract="${esc(x.id)}" aria-label="收回種子：${esc(x.text)}">收回</button>`:''}</div>`:''}</li>`).join('')}</ul>`:''}</section>`;
}
function seedCompose(){
  const s=seedState();if(!seedOpen())return;
  if(!s.left){toast('你的 3 顆種子都留下了。收回一顆，就能再寫一顆。','alert');return;}
  wishCloseDialog();
  const close=sheet(`<h3 id="sheetTitle">🌰 留給學弟妹</h3><form id="seedForm"><label class="f" for="seedText">想對以後修這門課的同學說什麼？（最多 80 字）</label>
    <textarea class="t" id="seedText" maxlength="80" required aria-describedby="seedHint"></textarea>
    <p class="hint">不知道怎麼開頭，可以按一句來接：</p><div class="seed-starts">${SEED_STARTS.map((x,i)=>`<button type="button" class="chip" data-start="${i}">${esc(x)}…</button>`).join('')}</div>
    <p class="hint" id="seedHint">🔒 不會顯示你的名字。同學現在就看得到；老師看過後，會留給以後修這門課的同學。請不要寫出別人的名字。${asTeacher()?'':`你還可以留 ${s.left} 顆。`}</p>
    <p class="err" id="wishErr" role="alert" hidden></p><div class="row"><button type="button" class="btn" data-close>取消</button><button type="submit" class="btn primary">留下種子</button></div></form>`);
  const form=$('seedForm'),text=$('seedText');text.focus();
  form.addEventListener('click',e=>{const b=e.target.closest('[data-start]');if(!b)return;
    // A start replaces an empty box or another start, never what the student wrote.
    if(!text.value.trim()||SEED_STARTS.includes(text.value))text.value=SEED_STARTS[+b.dataset.start];
    text.focus();text.setSelectionRange(text.value.length,text.value.length);});
  form.addEventListener('submit',e=>{e.preventDefault();
    if(SEED_STARTS.includes(text.value)){wishError({message:'再接著寫幾個字，就可以留下了。'});text.focus();return;}
    wishAction(form.querySelector('[type=submit]'),'wishSeed',{text:text.value},()=>{close();toast('種子落在樹下了 🌰');});});
}
function seedConfirm({title,body,yes,action,send,done}){
  wishCloseDialog();
  const close=sheet(`<h3 id="sheetTitle">${title}</h3><p>${body}</p><p class="err" id="wishErr" role="alert" hidden></p><div class="row"><button type="button" class="btn" data-close>先不要</button><button type="button" class="btn primary" id="seedYes">${yes}</button></div>`);
  $('seedYes').addEventListener('click',e=>wishAction(e.currentTarget,action,send,()=>{close();if(done)toast(done);}));
}

// ---- the class's switch in 設定 ----
function seedSwitchPaint(v){
  const box=$('seedSettings');if(!box)return;S.seedStatus=v;
  box.innerHTML=`<h3>🌰 留給學弟妹</h3><div class="card">
    <div class="rowline"><span class="tag ${v.on?'ok':''}">${v.on?'開放中':'關閉'}</span><span class="grow"></span>
      <button type="button" class="btn${v.on?'':' primary'}" data-seed-switch="${v.on?'off':'on'}">${v.on?'關閉':'開放同學留種子'}</button></div>
    <p class="hint">${v.on?'同學現在可以在許願樹留話給下一屆，也可以留下自己的願望。學期結束後關閉，內容會保留，就可以到許願樹做最後挑選。':'建議最後兩三週再開放。打開後，同學會在許願樹看到「🌰 留給學弟妹」。群組不會有訊息。'}</p></div>`;
}
async function loadSeedSwitch(box){
  if(!box)return;
  const prev=S.seedStatus?JSON.stringify(S.seedStatus):'';
  if(S.seedStatus)seedSwitchPaint(S.seedStatus);
  try{const v=await api('groupSeedStatus');if($('seedSettings')===box&&(!prev||JSON.stringify(v)!==prev))seedSwitchPaint(v);else if($('seedSettings')===box)S.seedStatus=v;}
  // A backend from before the switch does not know the action: no card, rather than an error.
  catch(error){
    if($('seedSettings')!==box)return;
    if(error.code==='bad_request'){S.seedStatus=null;box.innerHTML='';return;}
    if(!prev)box.innerHTML='<h3>🌰 留給學弟妹</h3>'+problem(error,'view');
  }
}

// ---- the teacher goes through them ----
function seedPickRows(){
  const s=seedState(),wishes=new Map(W.state.wishes.map(w=>[w.id,w]));
  return [...s.items.map(x=>({...x,seed:true})),...s.shared.filter(x=>wishes.has(x.id)).map(x=>({...wishes.get(x.id),pass:x.pass}))];
}
function seedPickView(){
  const rows=seedPickRows(),open=rows.filter(x=>!x.pass),kept=rows.filter(x=>x.pass==='yes').length;
  const row=x=>`<li class="${x.pass==='no'?'is-no':''}"><p class="meta">${x.seed?'🌰 種子':'🌳 同學願意留下的願望'}${x.mine?'<span class="tag">我的</span>':''}${x.pass?'':'<span class="tag wish-new">還沒看</span>'}</p><p class="seed-text">${esc(x.text)}</p>
    ${!x.seed&&x.status?`<div class="wish-response"><strong>${esc(WISH_STATUS[x.status])}</strong>${x.note?`<p>${esc(x.note)}</p>`:''}</div>`:''}
    <div class="seed-choice" role="group" aria-label="${esc(x.text)}"><button type="button" class="chip" data-seed-pass="yes" data-id="${esc(x.id)}" aria-pressed="${x.pass==='yes'}">留下</button><button type="button" class="chip" data-seed-pass="no" data-id="${esc(x.id)}" aria-pressed="${x.pass==='no'}">不留</button>${x.seed?`<button type="button" class="linkbtn" data-seed-remove="${esc(x.id)}">從樹下拿掉</button>`:''}</div></li>`;
  return `<button type="button" class="btn" data-seed-back>← 返回許願樹</button><section class="seeds" aria-labelledby="seedTitle"><h2 id="seedTitle">挑選要傳下去的</h2>
    <p class="hint">按「留下」的，以後才會傳給新的班級。「不留」的，這一班還是看得到，但投影時不會出現。提到別人名字或不適合的，可以直接拿掉。</p>
    <p class="hint" aria-live="polite">共 ${rows.length} 則：留下 ${kept}，不留 ${rows.length-kept-open.length}，還沒看 ${open.length}</p>
    ${open.length>1?`<button type="button" class="btn primary" data-seed-all>還沒看的 ${open.length} 則全部留下</button>`:''}
    ${rows.length?`<ul class="seed-list">${[...open,...rows.filter(x=>x.pass)].map(row).join('')}</ul>`:'<p class="empty">還沒有同學留下種子。</p>'}</section>`;
}

// ---- 投影: one seed at a time, large; new ones drop in while the class is writing ----
let seedStageClose=null;
function seedStage(){
  if(seedStageClose||!seedState())return;
  const back=document.activeElement,box=document.createElement('div'),key=auth&&auth.course;
  box.className='seed-stage';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','投影種子');
  box.innerHTML=`<div class="seed-bar"><span id="seedCount"></span><span id="seedNet" role="status"></span><button type="button" class="btn" data-s="close">結束投影</button></div>
    <div class="seed-scene"><svg viewBox="0 0 300 300" aria-hidden="true"><path d="M136 300Q146 238 140 168L162 168Q158 238 172 300Z" fill="#8b6345"/><g fill="#3d7a4f"><circle cx="150" cy="78" r="62"/><circle cx="84" cy="104" r="58"/><circle cx="218" cy="102" r="58"/><circle cx="64" cy="142" r="42"/><circle cx="238" cy="142" r="42"/><circle cx="150" cy="138" r="62"/></g><g fill="#4f9465"><circle cx="128" cy="62" r="34"/><circle cx="76" cy="96" r="28"/><circle cx="212" cy="88" r="30"/><circle cx="148" cy="132" r="30"/></g></svg>
    <div class="seed-say"><p class="seed-to">給下一屆的你</p><p class="seed-big" id="seedBig"></p><div class="seed-nav"><button type="button" class="btn" data-s="prev">上一顆</button><button type="button" class="btn" data-s="pause" aria-pressed="false">暫停輪播</button><button type="button" class="btn" data-s="next">下一顆</button></div></div></div>
    <div class="seed-ground" id="seedGround" aria-hidden="true"></div>`;
  document.body.append(box);document.body.classList.add('staging');
  const el=id=>box.querySelector('#'+id),list=()=>(seedState()?.items||[]).filter(x=>x.pass!=='no');
  let at=list()[0]?.id,seen=new Set(),paused=false,asking=false,shut=false;
  const paint=()=>{
    const all=list(),now=all.find(x=>x.id===at)||all[0];at=now&&now.id;
    el('seedCount').textContent=`🌰 ${all.length} 顆種子`;
    el('seedBig').textContent=now?now.text:'拿出手機，留下第一顆種子吧。';
    for(const b of el('seedGround').querySelectorAll('i'))if(!all.some(x=>x.id===b.dataset.id))b.remove();
    for(const x of all){
      if(!seen.has(x.id)){let h=0;for(const ch of x.id)h=(Math.imul(h,31)+ch.charCodeAt(0))>>>0;
        h=Math.imul(h^(h>>>15),2246822519)>>>0;h=(h^(h>>>13))>>>0;
        const i=document.createElement('i');i.dataset.id=x.id;i.textContent='🌰';i.style.left=(2+h%93)+'%';i.style.bottom=((h>>>9)%34)+'px';el('seedGround').append(i);seen.add(x.id);}
    }
    for(const b of el('seedGround').children)b.classList.toggle('on',b.dataset.id===at);
  };
  const step=n=>{const all=list();if(!all.length)return;const i=all.findIndex(x=>x.id===at);at=all[(i+n+all.length)%all.length].id;paint();};
  const restart=()=>{clearInterval(turn);turn=setInterval(()=>{if(!paused)step(1);},8000);};
  let turn;restart();
  const poll=setInterval(async()=>{
    if(asking||W.pending)return;asking=true;
    try{const st=await api('wishTree');if(shut||S.tab!=='wish'||!asTeacher()||(auth&&auth.course)!==key)return;
      wishTake(st);const fresh=list().find(x=>!seen.has(x.id));if(fresh){at=fresh.id;restart();}paint();el('seedNet').textContent='';}
    catch(error){if(!shut)el('seedNet').textContent='連線不穩，新種子會晚一點出現';}
    finally{asking=false;}
  },10000);
  const onKey=e=>{if(e.key==='Escape')close();else if(e.key==='ArrowRight'){step(1);restart();}else if(e.key==='ArrowLeft'){step(-1);restart();}
    else if(e.key==='Tab'){const b=[...box.querySelectorAll('button')],i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus();}};
  function close(){shut=true;clearInterval(turn);clearInterval(poll);document.removeEventListener('keydown',onKey);box.remove();document.body.classList.remove('staging');seedStageClose=null;
    const b=back&&back.isConnected?back:main.querySelector('[data-seed-stage]');if(b)b.focus();}
  document.addEventListener('keydown',onKey);
  box.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;const s=b.dataset.s;
    if(s==='close')close();else if(s==='pause'){paused=!paused;b.setAttribute('aria-pressed',String(paused));b.textContent=paused?'繼續輪播':'暫停輪播';}
    else{step(s==='next'?1:-1);restart();}});
  seedStageClose=close;paint();box.querySelector('[data-s=next]').focus();
}

// Called by wishClick (wish.js) for any button it does not know.
function seedClick(b){
  const d=b.dataset;
  if('seedSwitch' in d){const on=d.seedSwitch==='on';
    busy(b,async()=>{try{seedSwitchPaint(await api('groupSeedSwitch',{on}));toast(on?'已開放，同學可以留種子了':'已關閉，種子都會保留');}catch(error){toast(error.message,'alert');}});return;}
  const s=seedState();if(!s)return;
  const go=view=>{W.view=view;wishPaint();scrollTo(0,0);main.focus({preventScroll:true});};
  if('seedMake' in d)seedCompose();
  else if('seedRetract' in d)seedConfirm({title:'收回這顆種子？',body:'收回後就看不到了，你可以再寫一顆。',yes:'確認收回',action:'wishSeedRetract',send:{id:d.seedRetract}});
  else if('seedRemove' in d)seedConfirm({title:'把這顆種子拿掉？',body:'全班都不會再看到這句話，也不會傳下去。這個動作不能復原。',yes:'確認拿掉',action:'wishSeedRemove',send:{id:d.seedRemove}});
  else if('seedShare' in d)seedConfirm({title:'🌰 也留給學弟妹？',body:'這個願望和老師的回應，在老師看過後，會留給以後修這門課的同學。不會顯示你的名字，開放期間都可以改變主意。',yes:'留給學弟妹',action:'wishShare',send:{id:d.seedShare,on:true},done:'這個願望會留給學弟妹 🌰'});
  else if('seedUnshare' in d)wishAction(b,'wishShare',{id:d.seedUnshare,on:false});
  else if(!asTeacher())return;
  else if('seedPick' in d)go('pick');
  else if('seedBack' in d)go('tree');
  else if('seedStage' in d)seedStage();
  else if('seedAll' in d)wishAction(b,'wishPass',{ids:seedPickRows().filter(x=>!x.pass).map(x=>x.id),pass:'yes'});
  else if('seedPass' in d){const id=d.id,pass=b.getAttribute('aria-pressed')==='true'?'':d.seedPass;
    wishAction(b,'wishPass',{id,pass}).then(()=>{const again=main.querySelector(`[data-seed-pass="${d.seedPass}"][data-id="${id}"]`);if(again)again.focus({preventScroll:true});});}
}

// ---- demo: the same rules as src/seeds.js over made-up rows ----
const demoSeedStore=new Map(),demoSeedShut=new Set(); // open in the demo until switched off
function demoSeeds(){
  if(!demoSeedStore.has(demo.course))demoSeedStore.set(demo.course,['訪談要早點約，不要等到第 10 週。','第一版很醜沒關係，先做出來就有東西可以討論。','跟意見不同的人同一組，最後會感謝他。','老師問「為什麼」的時候，真的是想知道，不是在刁難。']
    .map((text,i)=>({id:'b'+String(i+1).padStart(15,'0'),owner:'other',text,day:taipei(-i),ms:Date.now()-(i+1)*6e4,pass:''})));
  return demoSeedStore.get(demo.course);
}
const demoSeedLive=s=>!s.removed&&!s.retracted;
const demoSeedLeft=unlimited=>unlimited?3:Math.max(0,3-demoSeeds().filter(s=>s.owner==='self'&&!s.retracted).length);
function demoSeedState(wishes,teacher,unlimited){
  const live=demoSeeds().filter(demoSeedLive),shared=wishes.filter(w=>w.share&&demoSeedLive(w)&&(teacher||w.owner==='self'));
  const open=!demoSeedShut.has(demo.course);if(!open&&!live.length&&!shared.length)return undefined;
  return {open,items:live.slice().sort((a,b)=>b.ms-a.ms).map(s=>({id:s.id,text:s.text,day:s.day,mine:s.owner==='self',...(teacher?{pass:s.pass}:{})})),left:demoSeedLeft(unlimited),
    shared:shared.map(w=>({id:w.id,...(teacher?{pass:w.pass||''}:{})})),...(teacher?{waiting:[...live,...shared].filter(x=>!x.pass).length}:{})};
}
// True when the action was one of these.
function demoSeed(action,b,wishes,teacher,unlimited){
  const err=(code,message)=>{throw Object.assign(new Error(message),{code});},seeds=demoSeeds();
  if(!['wishSeed','wishSeedRetract','wishSeedRemove','wishShare','wishPass'].includes(action))return false;
  if(['wishSeedRemove','wishPass'].includes(action)&&!teacher)err('teacher_only','這個功能只有老師能用。');
  if(['wishSeed','wishSeedRetract','wishShare'].includes(action)&&demoSeedShut.has(demo.course))err('seed_off','現在沒有開放「留給學弟妹」。想修改的話，可以戳戳老師。');
  if(action==='wishSeed'){
    const text=String(b.text??'').replace(/\s+/g,' ').trim();if(!text||[...text].length>80)err('invalid','請寫下 1 到 80 字，留給學弟妹。');
    if(!demoSeedLeft(unlimited))err('limit','每個人最多留 3 顆種子。收回一顆，就能再寫一顆。');
    seeds.push({id:'c'+Date.now().toString(16).padStart(15,'0'),owner:'self',text,day:taipei(),ms:Date.now(),pass:''});
  }else if(action==='wishShare'){
    const w=wishes.find(w=>w.id===b.id&&demoSeedLive(w));if(!w)err('no_wish','這張願望已經不在樹上了，請重新看看。');
    if(w.owner!=='self')err('not_yours','只有許願的人能決定要不要留下喔。');w.share=b.on;w.pass='';
  }else if(action==='wishPass'){
    const ids=b.ids||[b.id];[...seeds,...wishes.filter(w=>w.share)].filter(x=>demoSeedLive(x)&&ids.includes(x.id)).forEach(x=>{if(!b.ids||!x.pass)x.pass=b.pass;});
  }else{
    const s=seeds.find(s=>s.id===b.id&&demoSeedLive(s));if(!s)err('no_seed','這顆種子已經不在了，請重新看看。');
    if(action==='wishSeedRemove')s.removed=true;else if(s.owner!=='self')err('not_yours','只能收回自己留的種子喔。');else s.retracted=true;
  }
  return true;
}
