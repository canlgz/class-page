// Anonymous wish tree sub-screen. Shared LIFF helpers live in index.html; no LINE sends here.
const WISH_STATUS={heard:'👂 聽到了',fulfilled:'🍎 願望實現',later:'🌙 這學期還沒辦法'};
const W={state:null,pending:false,view:'tree',unanswered:false,dialog:null,dismissed:false,visit:null};
const WISH_ICON={heard:'🍏',fulfilled:'🍎',later:'🌙'};
const wishTier=w=>w.hearts>=5?3:w.hearts>=2?2:1;
const wishDeveloping=()=>!!S.info.wish?.dev&&!asTeacher();
const wishSeenKey=()=>`backupBot.wish.seen.${DEMO?'demo.'+demo.course:auth.course}`;
function wishSeen(){try{const n=Number(localStorage.getItem(wishSeenKey()));return Number.isFinite(n)&&n>=0?Math.min(n,Date.now()):0;}catch(error){return 0;}}
function wishLeave(){if(S.tab!=='wish'){W.visit=null;if(W.view==='pick')W.view='tree';if(typeof seedStageClose==='function')seedStageClose();}}
const wishUnseen=()=>!asTeacher()&&!wishDeveloping()?Math.max(0,Number(S.info.wish?.unseen)||0):0;
const wishDot=()=>wishUnseen()?'<span class="wish-dot" role="img" aria-label="有新願望"></span>':'';
function wishNotice(){
  const box=$('wishNotice'),n=wishUnseen();box.hidden=!n||W.dismissed||S.tab==='wish';
  box.innerHTML=box.hidden?'':`<button type="button" class="wish-notice-open" data-wish-enter>🌳 許願樹有 ${n>9?'9+':n} 個新願望，去看看 ›</button><button type="button" class="wish-notice-close" data-wish-dismiss aria-label="先收起新願望提醒">×</button>`;
}
function wishMarkSeen(){
  if(asTeacher())return;
  try{localStorage.setItem(wishSeenKey(),String(Date.now()));}catch(error){}
  S.info.wish.unseen=0;wishNotice();tabs();
}
function wishEntry(teacher=false){
  // A backend from before the wish tree sends no info.wish: no entry, rather than a button that fails.
  if(!S.info.wish)return '';
  const n=S.info.wish,dev=wishDeveloping();
  return entry({icon:'🌳',tone:'wish',title:'許願樹',tag:dev?'<span class="tag wish-dev-tag">開發中</span>':'',dot:wishDot(),due:teacher&&!dev&&!!n.open,
    hint:dev?'還在準備中，敬請期待':teacher?(n.open?`有 ${n.open} 個願望還沒回應`:'聽聽同學對這堂課的期待'):wishUnseen()?`有 ${wishUnseen()>9?'9+':wishUnseen()} 個新願望`:S.info.vent?.open?'🥧 期末出氣包開張了':'說說你對這堂課的期待',
    attrs:'data-wish-enter '+(dev?'disabled aria-disabled="true"':'')});
}
VIEW.wish=async function(){
  const mine=++seq;
  if(wishDeveloping()){
    wishCloseDialog();W.state=null;main.removeAttribute('aria-busy');
    main.innerHTML=`<section class="card wish-dev" aria-labelledby="wishDevTitle"><div class="wish-apple" aria-hidden="true">🌱</div><h2 id="wishDevTitle">許願樹開發中</h2><p>老師還在準備這個功能，開放後就能來許願囉！</p>${wishBack()}</section>`;
    return;
  }
  const hasCache=!!W.state;
  if(hasCache){main.removeAttribute('aria-busy');wishPaint();}else skeleton(main,[64,360]);
  const key=wishSeenKey()+'.'+asTeacher();
  if(!W.visit||W.visit.key!==key)W.visit={key,seen:wishSeen()};
  try{const state=await api('wishTree',{wishSeen:W.visit.seen});if(mine!==seq||S.tab!=='wish')return;wishTake(state,false);wishMarkSeen();
    if(S.at==='seed'){S.at='';if(W.view==='tree')$('seedTitle')?.scrollIntoView({block:'start'});}}
  catch(error){if(mine!==seq||S.tab!=='wish')return;main.removeAttribute('aria-busy');if(!hasCache)main.innerHTML=wishBack()+problem(error,'view');}
};
function wishBack(){return `<button type="button" class="btn" data-wish-back aria-label="返回${asTeacher()?'總覽':'我的'}">← 返回${asTeacher()?'總覽':'我的'}</button>`;}
const wishDay=d=>`${+d.slice(5,7)}/${+d.slice(8,10)}`;
function wishNext(){return wishDay(new Date(Date.parse(monday(taipei()))+7*864e5).toISOString().slice(0,10));}
// The teacher (unlimited) reads the line a student starts the week with: no word about the test identity.
function wishQuota(st){const left=st.unlimited?3:st.left;return left>=3?'這週你有 3 個願望可以許。說出來，老師才聽得到 🌱':left?`這週還能許 ${left} 個願望，想到就掛上來吧！`:`這週的 3 個願望都掛上了，${wishNext()}（週一）可以再許。收回或摘掉不會退回額度。`;}
function wishTake(state,preserveFresh=true){
  if(preserveFresh&&W.state){const fresh=new Set(W.state.wishes.filter(w=>w.fresh).map(w=>w.id));state.wishes=state.wishes.map(w=>({...w,...(fresh.has(w.id)?{fresh:true}:{})}));}
  if(state.vent)S.info.vent=state.vent;else delete S.info.vent;
  W.state=state;S.info.wish={...(S.info.wish?.dev?{dev:true}:{}),total:state.total,...('open' in state?{open:state.open}:{})};
  if(S.tab==='wish'){main.removeAttribute('aria-busy');wishPaint();wishSyncDialog();}
}
function wishHeartControl(w){
  return W.state.canWish&&(!w.mine||W.state.selfHeart)?`<button type="button" class="btn wish-heart${w.hearted?' on':''}" data-wish-heart="${esc(w.id)}" aria-pressed="${w.hearted}" aria-label="${w.hearted?'取消我也許這個願':'我也許這個願'}，${w.hearts} 顆愛心">❤️ ${w.hearts}<span class="sr"> 我也許這個願</span></button>`:`<span aria-label="${w.hearts} 顆愛心">❤️ ${w.hearts}</span>`;
}
function wishCard(w,detail=false){
  const tier=wishTier(w),t=asTeacher();
  return `${detail?'':'<div class="wish-branch">'}<article class="wish-card tier-${tier}${w.status==='fulfilled'?' fruit':''}">
    <div class="wish-meta">${w.status==='fulfilled'?'<span class="wish-apple" aria-hidden="true">🍎</span>':'<span aria-hidden="true">🍃</span>'}<span>${esc(w.week)} · ${esc(wishDay(w.day))}</span>${w.mine?'<span class="tag">我的</span>':''}${w.fresh&&!t?'<span class="tag wish-new" aria-label="新願望">新</span>':''}</div>
    ${t?`<button type="button" class="wish-open" data-wish-respond="${esc(w.id)}" aria-label="回應願望：${esc(w.text)}">${esc(w.text)}</button>`:`<p class="wish-text">${esc(w.text)}</p>`}
    ${w.status?`<div class="wish-response"><strong>${esc(WISH_STATUS[w.status]||'')}</strong>${w.note?`<p>${esc(w.note)}</p>`:''}</div>`:''}
    <div class="wish-actions">${wishHeartControl(w)}
    ${w.mine?`<button type="button" class="linkbtn" data-wish-retract="${esc(w.id)}" aria-label="收回我的願望">收回</button>`:''}${typeof seedShareControl==='function'?seedShareControl(w):''}${t?`<button type="button" class="linkbtn" data-wish-respond="${esc(w.id)}" aria-label="${w.status?'修改回應':'回應這個願望'}">${w.status?'修改回應':'回應'}</button>`:''}</div>
  </article>${detail?'':'</div>'}`;
}
// Small offsets stay inside each grid cell and depend only on the public wish id.
function wishFruit(w){
  let hash=0;for(const ch of String(w.id))hash=(Math.imul(hash,31)+ch.charCodeAt(0))>>>0;
  const fresh=w.fresh&&!asTeacher(),label=`${fresh?'新願望，':''}${(WISH_STATUS[w.status]||'還沒回應').replace(/^\S+ /,'')}：${w.text}，${w.hearts} 顆愛心${w.mine?'（我的）':''}`;
  return `<button type="button" class="wish-fruit tier-${wishTier(w)}${w.mine?' is-mine':''}" data-wish-fruit="${esc(w.id)}" style="--dx:${hash%7-3}px;--dy:${(hash>>>8)%7-3}px" aria-label="${esc(label)}"><span class="wish-fruit-icon" aria-hidden="true">${WISH_ICON[w.status]||'🌸'}</span>${fresh?'<span class="wish-new-dot" aria-hidden="true">新</span>':''}${w.hearts>=1?`<span class="wish-badge${w.hearted?' on':''}" aria-hidden="true">❤ ${esc(w.hearts)}</span>`:''}</button>`;
}
function wishLegacySection(items,teacher){
  return items?.length?`<section aria-labelledby="wishLegacyTitle"><h3 id="wishLegacyTitle">🌰 學長姐留下的話</h3>
    <div class="wish-list">${items.map(item=>`<article class="wish-card"><p class="wish-text">${esc(item.text)}</p>
      ${item.status||item.note?`<div class="wish-response"><strong>${esc(WISH_STATUS[item.status]||'')}</strong>
        ${item.note?`<p>${esc(item.note)}</p>`:''}</div>`:''}
      ${teacher?`<button type="button" class="linkbtn" data-wish-legacy="${esc(item.id)}" aria-label="拿掉：${esc(item.text)}">拿掉</button>`:''}</article>`).join('')}</div></section>`:'';
}
function wishPaint(){
  const st=W.state,t=asTeacher(),list=W.view==='list';
  // 留給學弟妹 (seed.js): the teacher's 挑選 takes the whole screen; the seeds lie under the tree.
  const seeds=typeof seedSection==='function'&&!!st.seeds;
  // 期末出氣包 (vent.js) lies under the seeds.
  const ventNow=typeof ventSection==='function'&&!!S.info.vent;
  if(W.view==='pick'&&t&&seeds){main.innerHTML=seedPickView();return;}
  const wishes=list&&t&&W.unanswered?st.wishes.filter(w=>!w.status):st.wishes;
  main.innerHTML=wishBack()+`<section class="wish-screen" aria-labelledby="wishTitle">
    ${t&&S.info.wish?.dev?'<p class="hint wish-dev-notice" role="status">🚧 測試中：這門課的同學目前看到的是「開發中」，還不能許願。</p>':''}
    ${t?`<p class="hint wish-count" aria-live="polite">${st.total} 個願望，${st.open} 個還沒回應</p>`:''}
    <div class="wish-heading"><div><h2 id="wishTitle">🌳 許願樹</h2><p class="hint">對這堂課，你有什麼期待？</p></div>${st.canWish?'<button type="button" class="btn primary" data-wish-make aria-label="我要許願">✏️ 我要許願</button>':''}</div>
    ${st.canWish?`<p class="hint" aria-live="polite">${esc(wishQuota(st))}</p>`:''}
    ${st.canWish&&(seeds||ventNow)?`<div class="chips">${seeds?seedButton():''}${ventNow?ventButton():''}</div>`:''}
    <p class="hint">點一顆看看同學許了什麼願。愛心越多，果實越大。</p>
    <div class="chips" role="group" aria-label="許願樹檢視">${['tree','list'].map(v=>`<button type="button" class="chip" data-wish-view="${v}" aria-pressed="${W.view===v}">${v==='tree'?'🌳 樹':'📋 清單'}</button>`).join('')}</div>
    ${list&&t?`<button type="button" class="chip" data-wish-filter aria-pressed="${W.unanswered}">只看還沒回應的</button>`:''}
    ${list?`<div class="wish-list">${wishes.length?wishes.map(w=>wishCard(w)).join(''):st.wishes.length?'<p class="empty">每個願望都回應過了。</p>':wishInvite()}</div>`:`<div class="wish-tree${st.wishes.length?'':' is-empty'}${st.wishes.length&&st.wishes.length<=4?' is-small':''}" aria-label="匿名願望樹"><div class="wish-crown">${st.wishes.length?st.wishes.map(wishFruit).join(''):wishInvite()}</div><div class="wish-roots" aria-hidden="true">一起期待，一起長大</div></div><p class="hint wish-legend">🌸 新願望　🍏 聽到了　🍎 實現了　🌙 還沒辦法</p>`}${seeds?seedSection():''}${ventNow?ventSection():''}${wishLegacySection(st.legacy,t)}</section>`;
}
function wishInvite(){return '<p class="wish-invite">樹枝準備好了，<br>把你對這堂課的第一個期待掛上來吧。</p>';}
function wishCloseDialog(){
  if(W.dialog&&$(W.dialog.marker))W.dialog.close();
  W.dialog=null;
}
function wishSyncDialog(){
  const d=W.dialog;if(!d)return;
  // sheet() also closes through Escape, the backdrop, and its close button.
  if(!$(d.marker)){W.dialog=null;return;}
  const w=W.state.wishes.find(w=>w.id===d.id);
  if(!w){d.close();W.dialog=null;toast('這個願望已經不在樹上了，可能已被收回或摘掉。');return;}
  const target=$(d.marker==='wishDetail'?'wishDetail':'wishDialogHearts');
  const focused=document.activeElement,heart=focused&&focused.matches('[data-wish-heart]');
  target.innerHTML=d.marker==='wishDetail'?wishCard(w,true):wishHeartControl(w);
  if(heart){const button=target.querySelector('[data-wish-heart]');if(button)button.focus();}
}
function wishOpen(id){
  if(asTeacher()){wishRespond(id);return;}
  const w=W.state.wishes.find(w=>w.id===id);if(!w)return;
  wishCloseDialog();
  const close=sheet(`<h3 id="sheetTitle">${w.mine?'我的願望':'同學的願望'}</h3><div id="wishDetail">${wishCard(w,true)}</div><div class="row"><button type="button" class="btn" data-close>關閉</button></div>`);
  W.dialog={id,close,marker:'wishDetail'};
  $('wishDetail').addEventListener('click',wishClick);
}
function wishError(error){const el=$('wishErr');if(el){el.textContent=error.message;el.hidden=false;}else toast(error.message,'alert');}
async function wishAction(button,action,body,close){
  if(W.pending)return;
  W.pending=true;const info=S.info,preview=S.preview,mine=seq,tab=S.tab;
  try{await busy(button,async()=>{try{const st=await api(action,body);if(mine!==seq||S.tab!==tab||S.info!==info||S.preview!==preview)return;if(close)close();wishTake(st);}
    catch(error){if(mine===seq&&S.tab===tab&&S.info===info&&S.preview===preview)wishError(error);}});}finally{W.pending=false;}
}
function wishCompose(){
  if(!W.state.unlimited&&!W.state.left){toast(wishQuota(W.state),'alert');return;}
  wishCloseDialog();
  const close=sheet(`<h3 id="sheetTitle">✏️ 我要許願</h3><form id="wishMakeForm"><label class="f" for="wishText">對這堂課的期待（最多 80 字）</label><textarea class="t" id="wishText" placeholder="我希望……" maxlength="80" required aria-describedby="wishPrivate"></textarea><p class="hint" id="wishPrivate">🔒 樹上不會顯示是誰許的願</p><p class="err" id="wishErr" role="alert" hidden></p><div class="row"><button type="button" class="btn" data-close aria-label="取消許願">取消</button><button type="submit" class="btn primary" aria-label="把願望掛上樹">掛上樹</button></div></form>`);
  $('wishText').focus();
  $('wishMakeForm').addEventListener('submit',e=>{e.preventDefault();wishAction(e.submitter||$('wishMakeForm').querySelector('[type=submit]'),'wishMake',{text:$('wishText').value},close);});
}
function wishConfirm(id,remove){
  wishCloseDialog();
  const verb=remove?'摘掉':'收回';
  const close=sheet(`<h3 id="sheetTitle">${verb}這張願望？</h3><p>這張卡片會離開樹，這週已用的許願額度不會退回。</p><p class="err" id="wishErr" role="alert" hidden></p><div class="row"><button type="button" class="btn" data-close aria-label="保留願望">保留</button><button type="button" class="btn primary" id="wishConfirm" aria-label="確認${verb}願望">確認${verb}</button></div>`);
  $('wishConfirm').addEventListener('click',e=>wishAction(e.currentTarget,remove?'wishRemove':'wishRetract',{id},close));
}
function wishRespond(id){
  const w=W.state.wishes.find(w=>w.id===id);if(!w)return;
  wishCloseDialog();
  const noneLabel=w.status?'取消回應':'先不回應';
  const close=sheet(`<h3 id="sheetTitle">回應願望${w.mine?' <span class="tag">我的</span>':''}</h3><p class="wish-dialog-text">${esc(w.text)}</p><div class="wish-actions" id="wishDialogHearts">${wishHeartControl(w)}</div><form id="wishRespondForm"><fieldset class="wish-options"><legend>老師的回應</legend>${Object.entries(WISH_STATUS).map(([key,label])=>`<label class="radio"><input type="radio" name="wishStatus" value="${key}" ${w.status===key?'checked':''}>${label}</label>`).join('')}<label class="radio"><input type="radio" name="wishStatus" value="" ${!w.status?'checked':''}>${noneLabel}</label></fieldset><label class="f" for="wishNote">給同學的一句話（可不填，最多 100 字）</label><textarea class="t" id="wishNote" maxlength="100" aria-describedby="wishNoteHint">${esc(w.note)}</textarea><p class="hint" id="wishNoteHint" aria-live="polite"></p><p class="err" id="wishErr" role="alert" hidden></p><div class="row"><button type="button" class="btn" data-close aria-label="關閉回應面板">關閉</button><button type="submit" class="btn primary" aria-label="儲存老師的回應">儲存回應</button></div><div class="row"><button type="button" class="linkbtn" id="wishRemove" aria-label="摘掉這張願望">摘掉這張</button>${w.mine?'<button type="button" class="linkbtn" id="wishRetract" aria-label="收回我的願望">收回</button>':''}</div></form>`);
  W.dialog={id,close,marker:'wishRespondForm'};
  $('wishDialogHearts').addEventListener('click',wishClick);
  if(w.mine)$('wishRetract').addEventListener('click',()=>wishConfirm(id,false));
  const form=$('wishRespondForm'),note=$('wishNote'),hint=$('wishNoteHint');
  let autoHeard=false,manualNone=false;
  const status=()=>form.querySelector('[name=wishStatus]:checked').value;
  const explain=()=>{
    const discards=!status()&&!!note.value.trim();
    hint.className=discards?'err':'hint';
    hint.textContent=discards?`選「${noneLabel}」不會留下這句話。`:autoHeard&&note.value.trim()?'有寫一句話，就會以「👂 聽到了」回應；也可以改選其他狀態。':'';
  };
  // Even clicking the already selected fourth option is an explicit choice to leave no response.
  form.querySelector('[name=wishStatus][value=""]').addEventListener('click',()=>{manualNone=true;explain();});
  form.addEventListener('change',e=>{if(e.target.name==='wishStatus'){if(!e.target.value)manualNone=true;explain();}});
  note.addEventListener('input',()=>{
    if(!autoHeard&&!manualNone&&!status()&&note.value.trim()){
      form.querySelector('[name=wishStatus][value="heard"]').checked=true;autoHeard=true;
    }
    explain();
  });
  explain();
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const chosen=status()||(!manualNone&&note.value.trim()?'heard':'');
    wishAction(e.submitter||form.querySelector('[type=submit]'),'wishRespond',{id,status:chosen,note:note.value},close);
  });
  $('wishRemove').addEventListener('click',()=>{close();wishConfirm(id,true);});
}
function wishClick(e){
  const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
  if(wishDeveloping()&&!('wishBack' in d))return;
  if('wishDismiss' in d){W.dismissed=true;wishNotice();}
  else if('wishEnter' in d){S.tab='wish';render();main.focus({preventScroll:true});}
  else if('wishBack' in d){S.tab=asTeacher()?'home':'me';render();main.focus({preventScroll:true});}
  else if('wishView' in d){W.view=d.wishView;wishPaint();main.querySelector(`[data-wish-view="${W.view}"]`).focus();}
  else if('wishFilter' in d){W.unanswered=!W.unanswered;wishPaint();main.querySelector('[data-wish-filter]').focus();}
  else if('wishFruit' in d)wishOpen(d.wishFruit);
  else if('wishMake' in d)wishCompose();
  else if('wishHeart' in d)wishAction(b,'wishHeart',{id:d.wishHeart});
  else if('wishRetract' in d)wishConfirm(d.wishRetract,false);
  else if('wishLegacy' in d)wishAction(b,'wishLegacyRemove',{id:d.wishLegacy});
  else if('wishRespond' in d)wishRespond(d.wishRespond);
  else if(typeof seedClick==='function')seedClick(b);
}
main.addEventListener('click',wishClick);
$('wishNotice').addEventListener('click',wishClick);

// Demo storage is private to this module and course. Project exactly the server's public fields.
const demoWishTrees=new Map();
let demoWishSeq=100;
function demoWishWeek(day){const first=demo.week1||monday(taipei(-66));return semesterWeek(first,day,demoWeeks())||monday(day);}
function demoWishStore(){
  if(!demoWishTrees.has(demo.course))demoWishTrees.set(demo.course,[
    {id:'a000000000000001',owner:'other',text:'我希望可以多看一些業界的真實案例',day:taipei(-2),week:demoWishWeek(taipei(-2)),hearts:8,hearted:false,status:'heard',note:'下週會帶兩個案例和大家討論。'},
    {id:'a000000000000002',owner:'other',text:'我希望期末可以辦一場作品分享會',day:taipei(-1),week:demoWishWeek(taipei(-1)),hearts:3,hearted:false,status:'fulfilled',note:'已排進最後一週，期待大家的作品！'},
    {id:'a000000000000003',owner:'self',text:'我希望有機會練習訪談，聽聽不同人的故事',day:taipei(),week:demoWishWeek(taipei()),hearts:1,hearted:false,status:'',note:''},
    {id:'a000000000000004',owner:'other',text:'我希望多一點分組討論的時間',day:taipei(),week:demoWishWeek(taipei()),hearts:0,hearted:false,status:'',note:''},
    ...[
      ['我希望可以在課堂上練習做簡報',6,'heard','下一次分組會留時間練習。'],
      ['我希望能參觀同學的作品',5,'fulfilled','作品牆已經開放囉！'],
      ['我希望這學期有校外參訪',4,'later','這學期時間不夠，先記下這個期待。'],
      ['我希望每週有一題小挑戰',2,'',''],
      ['我希望老師推薦幾本入門的書',2,'heard','下週會帶一份書單來。'],
      ['我希望能和不同組的同學合作',1,'',''],
      ['我希望期末作業可以做成短片',0,'fulfilled','可以用短片呈現你的想法。'],
      ['我希望課後有更多練習題',0,'later','先把課堂上的練習做熟，有問題隨時問。']
    ].map(([text,hearts,status,note],i)=>({id:'a'+String(i+5).padStart(15,'0'),owner:'other',text,day:taipei(-i),week:demoWishWeek(taipei(-i)),hearts,hearted:false,status,note}))
  ]);
  const tree=demoWishTrees.get(demo.course);
  if(tree.some(w=>w.ms===undefined)){const base=Date.now()-60000;tree.forEach((w,i)=>{w.ms=i<2||i===3?base:0;});}
  return tree;
}
function demoWishInfo(teacher,seen=0){
  const dev=QUERY.has('wishdev');if(dev&&!teacher)return {dev:true};
  const live=demoWishStore().filter(w=>!w.removed&&!w.retracted);
  return {total:live.length,...(!teacher?{unseen:live.filter(w=>w.owner!=='self'&&w.ms>seen).length}:{}),...(teacher?{open:live.filter(w=>!w.status).length}:{}),...(dev?{dev:true}:{})};
}
function demoWish(action,b={}){
  const teacher=demo.teacher&&!b.asStudent,can=true,selfHeart=QUERY.has('selfheart'),unlimited=demo.teacher||QUERY.has('unlimited');
  const err=(code,message)=>{throw Object.assign(new Error(message),{code});};
  if(QUERY.has('wishdev')&&!teacher)err('wish_dev','許願樹還在開發中，敬請期待！');
  const all=demoWishStore();
  const left=()=>unlimited?3:Math.max(0,3-all.filter(w=>w.owner==='self'&&monday(w.day)===monday(taipei())).length);
  const text=(value,max,required)=>{const s=String(value??'').replace(/\s+/g,' ').trim();if((required&&!s)||[...s].length>max)err('invalid',required?'請寫下 1 到 80 字的願望。':'老師的話請寫在 100 字以內。');return s;};
  if(['wishRespond','wishRemove','wishLegacyRemove'].includes(action)&&!teacher)err('teacher_only','這個功能只有老師能用。');
  if(['wishMake','wishHeart','wishRetract'].includes(action)&&!can)err('student_only','這堂課由同學許願，老師可以回應樹上的願望。');
  if(action==='wishLegacyRemove'){
    if(typeof demoLegacyRemove==='function')demoLegacyRemove(b.id);
  }else if(action==='wishMake'){
    const value=text(b.text,80,true);if(!unlimited&&!left())err('limit',`這週已經許了 3 個願望，${wishNext()}（週一）就能再許囉！`);
    all.push({id:(++demoWishSeq).toString(16).padStart(16,'0'),owner:'self',ms:Date.now(),text:value,day:taipei(),week:demoWishWeek(taipei())||monday(taipei()),hearts:0,hearted:false,status:'',note:''});
  }else if(action!=='wishTree'&&!(typeof demoSeed==='function'&&demoSeed(action,b,all,teacher,unlimited))){
    const w=all.find(w=>w.id===b.id&&!w.removed&&!w.retracted);if(!w)err('no_wish','這張願望已經不在樹上了，請重新看看。');
    if(action==='wishHeart'){if(w.owner==='self'&&!selfHeart)err('own_wish','這是你自己的願望，可以把愛心留給同學喔！');w.hearted=!w.hearted;w.hearts+=w.hearted?1:-1;}
    if(action==='wishRetract'){if(w.owner!=='self')err('not_yours','只能收回自己許的願望喔。');w.retracted=true;}
    if(action==='wishRemove')w.removed=true;
    if(action==='wishRespond'){if(!['',...Object.keys(WISH_STATUS)].includes(b.status))err('invalid','請選一個回應狀態，或取消回應。');const note=text(b.note,100,false);w.status=b.status;w.note=b.status?note:'';}
  }
  return {...demoWishInfo(teacher),...(typeof demoLegacy==='function'&&demoLegacy().length?{legacy:demoLegacy()}:{}),...(typeof demoSeedState==='function'?{seeds:demoSeedState(all,teacher,unlimited)}:{}),...(typeof demoVentInfo==='function'&&demoVentInfo()?{vent:demoVentInfo()}:{}),...(selfHeart?{selfHeart:true}:{}),...(unlimited?{unlimited:true}:{}),left:can?left():0,canWish:can,wishes:all.filter(w=>!w.removed&&!w.retracted).slice().reverse().sort((a,b)=>b.hearts-a.hearts).map(w=>({id:w.id,text:w.text,day:w.day,week:w.week,hearts:w.hearts,hearted:can&&w.hearted,mine:can&&w.owner==='self',status:w.status,note:w.note,...(Object.hasOwn(b,'wishSeen')?{fresh:w.owner!=='self'&&w.ms>b.wishSeen}:{})}))};
}
