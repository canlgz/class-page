// Anonymous wish tree sub-screen. Shared LIFF helpers live in index.html; no LINE sends here.
const WISH_STATUS={heard:'👂 聽到了',fulfilled:'🍎 願望實現',later:'🌙 這學期還沒辦法'};
const W={state:null,pending:false};
function wishEntry(teacher=false){
  // A backend from before the wish tree sends no info.wish: no entry, rather than a button that fails.
  if(!S.info.wish)return '';
  const n=S.info.wish;
  return `<button type="button" class="card wish-entry" data-wish-enter aria-label="開啟許願樹"><span class="wish-entry-icon" aria-hidden="true">🌳</span><span class="grow"><strong>許願樹</strong><span class="hint">${teacher?(n.open?`有 ${n.open} 個願望還沒回應`:'聽聽同學對這堂課的期待'):'把對這堂課的期待掛上樹，和同學一起許願'}</span></span><span aria-hidden="true">›</span></button>`;
}
VIEW.wish=async function(){
  const mine=++seq;skeleton(main,[64,360]);
  try{const state=await api('wishTree');if(mine!==seq||S.tab!=='wish')return;wishTake(state);}
  catch(error){if(mine!==seq)return;main.removeAttribute('aria-busy');main.innerHTML=wishBack()+problem(error,'view');}
};
function wishBack(){return `<button type="button" class="btn" data-wish-back aria-label="返回${asTeacher()?'總覽':'我的'}">← 返回${asTeacher()?'總覽':'我的'}</button>`;}
const wishDay=d=>`${+d.slice(5,7)}/${+d.slice(8,10)}`;
function wishNext(){return wishDay(new Date(Date.parse(monday(taipei()))+7*864e5).toISOString().slice(0,10));}
function wishQuota(st){return st.left?`這週還能許 ${st.left} 個願望`:`這週的 3 個願望都掛上了，${wishNext()}（週一）可以再許。收回或摘掉不會退回額度。`;}
function wishTake(state){
  W.state=state;S.info.wish={total:state.total,...('open' in state?{open:state.open}:{})};
  if(S.tab==='wish'){main.removeAttribute('aria-busy');wishPaint();}
}
function wishCard(w){
  const tier=w.hearts>=5?3:w.hearts>=2?2:1,t=asTeacher();
  return `<div class="wish-branch"><article class="wish-card tier-${tier}${w.status==='fulfilled'?' fruit':''}">
    <div class="wish-meta">${w.status==='fulfilled'?'<span class="wish-apple" aria-hidden="true">🍎</span>':'<span aria-hidden="true">🍃</span>'}<span>${esc(w.week)} · ${esc(wishDay(w.day))}</span>${w.mine?'<span class="tag">我的</span>':''}</div>
    ${t?`<button type="button" class="wish-open" data-wish-respond="${esc(w.id)}" aria-label="回應願望：${esc(w.text)}">${esc(w.text)}</button>`:`<p class="wish-text">${esc(w.text)}</p>`}
    ${w.status?`<div class="wish-response"><strong>${esc(WISH_STATUS[w.status]||'')}</strong>${w.note?`<p>${esc(w.note)}</p>`:''}</div>`:''}
    <div class="wish-actions">${W.state.canWish&&!w.mine?`<button type="button" class="btn wish-heart${w.hearted?' on':''}" data-wish-heart="${esc(w.id)}" aria-pressed="${w.hearted}" aria-label="${w.hearted?'取消我也許這個願':'我也許這個願'}，${w.hearts} 顆愛心">❤️ ${w.hearts}<span class="sr"> 我也許這個願</span></button>`:`<span aria-label="${w.hearts} 顆愛心">❤️ ${w.hearts}</span>`}
    ${w.mine?`<button type="button" class="linkbtn" data-wish-retract="${esc(w.id)}" aria-label="收回我的願望">收回</button>`:''}${t?`<button type="button" class="linkbtn" data-wish-respond="${esc(w.id)}" aria-label="${w.status?'修改回應':'回應這個願望'}">${w.status?'修改回應':'回應'}</button>`:''}</div>
  </article></div>`;
}
function wishPaint(){
  const st=W.state,t=asTeacher();
  main.innerHTML=wishBack()+`<section class="wish-screen" aria-labelledby="wishTitle">
    ${t?`<p class="hint wish-count" aria-live="polite">${st.total} 個願望，${st.open} 個還沒回應</p>`:''}
    <div class="wish-heading"><div><h2 id="wishTitle">🌳 許願樹</h2><p class="hint">對這堂課，你有什麼期待？</p></div>${st.canWish?'<button type="button" class="btn primary" data-wish-make aria-label="我要許願">✏️ 我要許願</button>':''}</div>
    ${st.canWish?`<p class="hint" aria-live="polite">${esc(wishQuota(st))}</p>`:''}
    <p class="hint">愛心越多，願望就掛得越高。實現的願望會結成 🍎。</p>
    <div class="wish-tree${st.wishes.length?'':' is-empty'}" aria-label="匿名願望樹"><div class="wish-crown" aria-hidden="true">🌿</div>
      ${st.wishes.length?st.wishes.map(wishCard).join(''):'<p class="wish-invite">樹枝準備好了，<br>把你對這堂課的第一個期待掛上來吧。</p>'}
      <div class="wish-roots" aria-hidden="true">一起期待，一起長大</div></div></section>`;
}
function wishError(error){const el=$('wishErr');if(el){el.textContent=error.message;el.hidden=false;}else toast(error.message,'alert');}
async function wishAction(button,action,body,close){
  if(W.pending)return;
  W.pending=true;const info=S.info,preview=S.preview;
  try{await busy(button,async()=>{try{const st=await api(action,body);if(close)close();if(S.info===info&&S.preview===preview)wishTake(st);}
    catch(error){wishError(error);}});}finally{W.pending=false;}
}
function wishCompose(){
  if(!W.state.left){toast(wishQuota(W.state),'alert');return;}
  const close=sheet(`<h3 id="sheetTitle">✏️ 我要許願</h3><form id="wishMakeForm"><label class="f" for="wishText">對這堂課的期待（最多 80 字）</label><textarea class="t" id="wishText" placeholder="我希望……" maxlength="80" required aria-describedby="wishPrivate"></textarea><p class="hint" id="wishPrivate">🔒 樹上不會顯示是誰許的願</p><p class="err" id="wishErr" role="alert" hidden></p><div class="row"><button type="button" class="btn" data-close aria-label="取消許願">取消</button><button type="submit" class="btn primary" aria-label="把願望掛上樹">掛上樹</button></div></form>`);
  $('wishText').focus();
  $('wishMakeForm').addEventListener('submit',e=>{e.preventDefault();wishAction(e.submitter||$('wishMakeForm').querySelector('[type=submit]'),'wishMake',{text:$('wishText').value},close);});
}
function wishConfirm(id,remove){
  const verb=remove?'摘掉':'收回';
  const close=sheet(`<h3 id="sheetTitle">${verb}這張願望？</h3><p>這張卡片會離開樹，這週已用的許願額度不會退回。</p><p class="err" id="wishErr" role="alert" hidden></p><div class="row"><button type="button" class="btn" data-close aria-label="保留願望">保留</button><button type="button" class="btn primary" id="wishConfirm" aria-label="確認${verb}願望">確認${verb}</button></div>`);
  $('wishConfirm').addEventListener('click',e=>wishAction(e.currentTarget,remove?'wishRemove':'wishRetract',{id},close));
}
function wishRespond(id){
  const w=W.state.wishes.find(w=>w.id===id);if(!w)return;
  const close=sheet(`<h3 id="sheetTitle">回應願望</h3><p class="wish-dialog-text">${esc(w.text)}</p><form id="wishRespondForm"><fieldset class="wish-options"><legend>老師的回應</legend>${Object.entries(WISH_STATUS).map(([key,label])=>`<label class="radio"><input type="radio" name="wishStatus" value="${key}" ${w.status===key?'checked':''}>${label}</label>`).join('')}<label class="radio"><input type="radio" name="wishStatus" value="" ${!w.status?'checked':''}>取消回應</label></fieldset><label class="f" for="wishNote">給同學的一句話（可不填，最多 100 字）</label><textarea class="t" id="wishNote" maxlength="100">${esc(w.note)}</textarea><p class="err" id="wishErr" role="alert" hidden></p><div class="row"><button type="button" class="btn" data-close aria-label="關閉回應面板">關閉</button><button type="submit" class="btn primary" aria-label="儲存老師的回應">儲存回應</button></div><button type="button" class="linkbtn" id="wishRemove" aria-label="摘掉這張願望">摘掉這張</button></form>`);
  $('wishRespondForm').addEventListener('submit',e=>{e.preventDefault();wishAction(e.submitter||$('wishRespondForm').querySelector('[type=submit]'),'wishRespond',{id,status:$('wishRespondForm').querySelector('[name=wishStatus]:checked').value,note:$('wishNote').value},close);});
  $('wishRemove').addEventListener('click',()=>{close();wishConfirm(id,true);});
}
main.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('wishEnter' in d){S.tab='wish';render();main.focus({preventScroll:true});}
  else if('wishBack' in d){S.tab=asTeacher()?'home':'me';render();main.focus({preventScroll:true});}
  else if('wishMake' in d)wishCompose();
  else if('wishHeart' in d)wishAction(b,'wishHeart',{id:d.wishHeart});
  else if('wishRetract' in d)wishConfirm(d.wishRetract,false);
  else if('wishRespond' in d)wishRespond(d.wishRespond);
});

// Demo storage is private to this module and course. Project exactly the server's public fields.
const demoWishTrees=new Map();
let demoWishSeq=100;
function demoWishWeek(day){const first=demo.week1||monday(taipei(-66));return day<first?monday(day):'W'+(Math.round((Date.parse(monday(day))-Date.parse(first))/6048e5)+1);}
function demoWishStore(){
  if(!demoWishTrees.has(demo.course))demoWishTrees.set(demo.course,[
    {id:'a000000000000001',owner:'other',text:'我希望可以多看一些業界的真實案例',day:taipei(-2),week:demoWishWeek(taipei(-2)),hearts:8,hearted:false,status:'heard',note:'下週會帶兩個案例和大家討論。'},
    {id:'a000000000000002',owner:'other',text:'我希望期末可以辦一場作品分享會',day:taipei(-1),week:demoWishWeek(taipei(-1)),hearts:3,hearted:false,status:'fulfilled',note:'已排進最後一週，期待大家的作品！'},
    {id:'a000000000000003',owner:'self',text:'我希望有機會練習訪談，聽聽不同人的故事',day:taipei(),week:demoWishWeek(taipei()),hearts:1,hearted:false,status:'',note:''},
    {id:'a000000000000004',owner:'other',text:'我希望多一點分組討論的時間',day:taipei(),week:demoWishWeek(taipei()),hearts:0,hearted:false,status:'',note:''}
  ]);
  return demoWishTrees.get(demo.course);
}
function demoWishInfo(teacher){const live=demoWishStore().filter(w=>!w.removed&&!w.retracted);return {total:live.length,...(teacher?{open:live.filter(w=>!w.status).length}:{})};}
function demoWish(action,b={}){
  const teacher=demo.teacher&&!b.asStudent,can=!demo.teacher,all=demoWishStore();
  const err=(code,message)=>{throw Object.assign(new Error(message),{code});};
  const left=()=>Math.max(0,3-all.filter(w=>w.owner==='self'&&monday(w.day)===monday(taipei())).length);
  const text=(value,max,required)=>{const s=String(value??'').replace(/\s+/g,' ').trim();if((required&&!s)||[...s].length>max)err('invalid',required?'請寫下 1 到 80 字的願望。':'老師的話請寫在 100 字以內。');return s;};
  if(['wishRespond','wishRemove'].includes(action)&&!teacher)err('teacher_only','這個功能只有老師能用。');
  if(['wishMake','wishHeart','wishRetract'].includes(action)&&!can)err('student_only','這堂課由同學許願，老師可以回應樹上的願望。');
  if(action==='wishMake'){
    const value=text(b.text,80,true);if(!left())err('limit',`這週已經許了 3 個願望，${wishNext()}（週一）就能再許囉！`);
    all.push({id:(++demoWishSeq).toString(16).padStart(16,'0'),owner:'self',text:value,day:taipei(),week:demoWishWeek(taipei())||monday(taipei()),hearts:0,hearted:false,status:'',note:''});
  }else if(action!=='wishTree'){
    const w=all.find(w=>w.id===b.id&&!w.removed&&!w.retracted);if(!w)err('no_wish','這張願望已經不在樹上了，請重新看看。');
    if(action==='wishHeart'){if(w.owner==='self')err('own_wish','這是你自己的願望，可以把愛心留給同學喔！');w.hearted=!w.hearted;w.hearts+=w.hearted?1:-1;}
    if(action==='wishRetract'){if(w.owner!=='self')err('not_yours','只能收回自己許的願望喔。');w.retracted=true;}
    if(action==='wishRemove')w.removed=true;
    if(action==='wishRespond'){if(!['',...Object.keys(WISH_STATUS)].includes(b.status))err('invalid','請選一個回應狀態，或取消回應。');const note=text(b.note,100,false);w.status=b.status;w.note=b.status?note:'';}
  }
  return {...demoWishInfo(teacher),left:can?left():0,canWish:can,wishes:all.filter(w=>!w.removed&&!w.retracted).slice().reverse().sort((a,b)=>b.hearts-a.hearts).map(w=>({id:w.id,text:w.text,day:w.day,week:w.week,hearts:w.hearts,hearted:can&&w.hearted,mine:can&&w.owner==='self',status:w.status,note:w.note}))};
}
