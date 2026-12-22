// 開新學期 is only shown when the server enables it for this class.
let termWorking=false;
function termPaint(box,v,expanded=false){
  if(!v.allowed){box.hidden=true;box.innerHTML='';return;}
  box.hidden=false;
  box.innerHTML=`<h3>🎓 開新學期</h3><div class="card">
    <p class="hint">${v.pending?'上次沒有做完。可以接著完成。':'把上一屆的資料先收好，再開始新的學期。'}</p>
    ${v.setup?.available?'<button type="button" class="linkbtn" style="display:block;padding-left:0;min-height:44px" data-term="setup">這是接續以前開過的課嗎？</button>':''}
    ${v.setup?.closing?'<p class="hint">上一屆還沒收好</p><button type="button" class="btn" data-term="'+(v.setup.available?'setup':'finishClose')+'">繼續完成</button>':
      v.setup?.canClose?'<button type="button" class="btn" data-term="close">把上一屆收起來…</button>':''}
    ${v.seeds?'<button type="button" class="btn" data-term="seeds">再帶一次選好的種子</button>':''}
    <button type="button" class="btn primary" ${v.setup?.closing?'disabled':''} data-term="${v.pending?'resume':'start'}">${v.pending?'繼續完成':'開新學期…'}</button>
    <p class="err" id="termError" role="alert" hidden></p>
    ${v.old.length?`<details${expanded?' open':''}><summary>舊生（${v.old.length} 位）</summary>
      <ul class="list">${v.old.map(p=>`<li class="rowline"><div class="grow"><b>${esc(p.who)}</b><div class="hint">${esc(p.term)}</div></div>
        <button type="button" class="btn${p.back?' primary':''}" role="switch" aria-checked="${p.back}" aria-label="${esc(p.who)}，這學期也在" data-term="back" data-n="${p.n}" ${v.pending?'disabled':''}>${p.back?'✓ 這學期也在':'加回這學期'}</button></li>`).join('')}</ul></details>`:''}
    ${v.terms.length?`<h3>過去學期</h3><ul class="list">${v.terms.map((t,i)=>`<li class="rowline" style="flex-wrap:wrap"><div class="grow" style="flex-basis:100%"><b>${esc(t.label)}</b><div class="hint">${t.people} 人、${t.messages} 則訊息</div></div>
      ${t.gone?'<span class="hint">已刪除</span>':`<button type="button" class="btn" data-term="open" data-i="${i}">打開封存檔</button>
      ${t.code?`<button type="button" class="linkbtn" data-term="delete" data-i="${i}">刪除…</button>`:''}`}</li>`).reverse().join('')}</ul>`:''}</div>`;
  box.onclick=e=>{
    const button=e.target.closest('button[data-term]');
    if(!button||button.disabled||termWorking)return;
    const {term,n,i}=button.dataset;
    if(term==='setup')termSetupDialog();
    if(term==='close')termCloseDialog(box);
    if(term==='finishClose')termChange(box,button,'termClose',{confirm:true},null,'已把上一屆收起來');
    if(term==='seeds')busy(button,async()=>{
      try{const {added}=await api('termSeeds');toast(added?`帶來了 ${added} 則種子`:'沒有新挑好的種子');}
      catch(error){toast(error.message,'alert');}
    });
    if(term==='delete')termDeleteDialog(box,v.terms[+i]);
    if(term==='start')termDialog(box,v);
    if(term==='resume')termStart(box,taipei(),button,$('termError'));
    if(term==='back')busy(button,async()=>{
      const state=button.getAttribute('aria-checked')==='true';
      try{
        const r=await api('termBack',{n:+n,on:!state});
        v.old.find(p=>p.n===+n).back=r.back;
        await loadTermStatus(box,true,n);
      }catch(error){toast(error.message,'alert');}
    });
    if(term==='open')busy(button,async()=>{
      try{
        const {url}=await api('termOpen',{i:+i,code:v.terms[+i].code});
        if(DEMO)toast('示範模式：正式版會打開私人封存檔');
        else if(window.liff&&liff.isInClient())liff.openWindow({url,external:true});
        else location.href=url;
      }catch(error){toast(error.message,'alert');}
    });
  };
}
async function loadTermStatus(box,expanded=false,focus){
  if(!box)return;
  const prev=S.termStatus?JSON.stringify(S.termStatus):'';
  if(S.termStatus&&focus===undefined)termPaint(box,S.termStatus,expanded);
  try{
    const v=await api('termStatus');
    if($('termSettings')!==box)return;
    S.termStatus=v;
    if(!prev||focus!==undefined||JSON.stringify(v)!==prev)termPaint(box,v,expanded);
    if(focus!==undefined)box.querySelector(`[data-n="${focus}"]`)?.focus();
    return v;
  }catch(error){
    if($('termSettings')!==box)return;
    if(error.code==='bad_request'){S.termStatus=null;box.hidden=true;box.innerHTML='';return;}
    if(prev)return;
    box.hidden=false;
    box.innerHTML='<h3>🎓 開新學期</h3>'+problem(error,'view');
  }
}
function termDialog(box,v){
  const days=v.from?`${esc(v.from)} 到 ${esc(v.to)}`:'沒有訊息日期';
  const close=sheet(`<h3 id="sheetTitle">開新學期</h3>
    <form id="termForm">
      <p>${v.people} 人、${v.messages} 則訊息、${v.hw} 份作業<br><span class="hint">${days}</span></p>
      <label class="f" for="termMonday">新學期第一週</label>
      <input class="t" id="termMonday" type="date" min="${taipei(-60)}" max="${taipei(200)}" value="${esc(v.monday)}" required aria-describedby="termMondayHint">
      <p class="hint" id="termMondayHint">選那一週的任一天，會從星期一開始算。</p>
      <p class="hint" id="termSemesterHint">${esc(semesterDescription(v.monday,semesterLength()))}</p>
      <ul>
        <li>訊息、名冊、點名、作業、願望、種子和摘要會封存，只有老師看得到。</li>
        <li>上傳的檔案會留在雲端硬碟。上課時間和功能開關會保留，會議連結要重新產生。</li>
        <li>留在群組的舊生會離開這學期的名單，也打不開課堂頁。</li>
        <li>群組不會收到訊息。</li>
      </ul>
      <p class="err" id="termDialogError" role="alert" tabindex="-1" hidden></p>
      <div class="row"><button type="button" class="btn" data-close>取消</button><button type="submit" id="termSubmit" class="btn primary">封存並開始</button></div>
    </form>`,()=>!termWorking);
  $('termMonday').addEventListener('input',()=>{$('termSemesterHint').textContent=semesterDescription($('termMonday').value,semesterLength());});
  $('termForm').addEventListener('submit',e=>{
    e.preventDefault();
    termStart(box,$('termMonday').value,$('termSubmit'),$('termDialogError'),close);
  });
}
async function termStart(box,monday,button,errorBox,close){
  if(termWorking)return;
  termWorking=true;
  const form=close?$('termForm'):null,cancel=form?.querySelector('[data-close]');
  errorBox.hidden=true;
  if(cancel)cancel.disabled=true;
  const date=form?$('termMonday'):null;
  if(date)date.disabled=true;
  const course=DEMO?demo.course:auth.course;
  try{
    await busy(button,()=>api('termStart',{monday,confirm:true}));
    if(close)close();
    if((DEMO?demo.course:auth.course)===course){
      seq++;
      clearTimeout(deb);
      Object.keys(S).forEach(key=>delete S[key]);
      Object.assign(S,initialState());
      if(typeof W!=='undefined')Object.assign(W,{state:null,view:'tree',visit:null,dismissed:false});
      if(typeof R!=='undefined'){rollLeave();Object.assign(R,{state:null,hist:null,session:null});}
      if(typeof H!=='undefined')Object.assign(H,{list:null,open:''});
      if(typeof MB!=='undefined')MB.data=null;
      if(typeof M!=='undefined')Object.assign(M,{step:'',email:'',data:null});
      if(typeof newsCache!=='undefined')newsCache.clear();
      try{if(typeof wishSeenKey==='function')localStorage.removeItem(wishSeenKey());}catch(error){}
      await boot('set');
      main.focus({preventScroll:true});
    }
    toast('已封存，新的學期開始了');
  }catch(error){
    errorBox.textContent=error.message;errorBox.hidden=false;
    if(close)errorBox.focus();
    const status=await loadTermStatus(box);
    if(!close||status?.pending){
      if(close)close();
      const inline=$('termError');
      if(inline){inline.textContent=error.message;inline.hidden=false;}
      box.querySelector('[data-term="resume"],[data-term="start"]')?.focus();
    }
  }finally{
    termWorking=false;
    if(cancel)cancel.disabled=false;
    if(date)date.disabled=false;
  }
}

// Demo storage uses only the made-up class and keeps old-person numbers stable.
const demoTerms=new Map(),demoSetups=new Map(),demoLegacyTrees=new Map(),demoLegacyRemoved=new Map();
const demoTermAsk=()=>QUERY.has('newclass')&&demo.course==='a'&&!demoSetups.has(demo.course)&&!demoTermState();
const demoLegacy=()=>demoLegacyTrees.get(demo.course)||[];
const demoSource={code:'b',name:'上一屆的課程',last:taipei(-120),people:24,messages:86,hw:3,waiting:2,weeks:DEFAULT_SEMESTER_WEEKS};
function demoLegacyRemove(id){
  demoLegacyRemoved.set(demo.course,new Set([...(demoLegacyRemoved.get(demo.course)||[]),id]));
  demoLegacyTrees.set(demo.course,demoLegacy().filter(item=>item.id!==id));
}
function demoLegacyImport(items){
  const before=demoLegacy(),removed=demoLegacyRemoved.get(demo.course)||new Set();
  const added=items.filter(item=>!removed.has(item.id)&&!before.some(old=>old.id===item.id));
  demoLegacyTrees.set(demo.course,added.concat(before).slice(0,60));
  return {added:added.length};
}
const demoPreviousSeeds=[
  {id:'e000000000000001',text:'訪談要早點約。先找一個人練習，會比較敢開口。',kind:'seed',status:'',note:''},
  {id:'e000000000000002',text:'希望最後一週可以看看別組的作品。',kind:'wish',status:'fulfilled',note:'我們一起辦了作品分享會。'}
];
function demoCloseTerm(setup,terms){
  if(!setup.closed)terms.unshift({label:demoSource.name+'（'+demoSource.last+'）',people:demoSource.people,
    messages:demoSource.messages,at:demoSource.last,code:'past-demo'});
  setup.closed=true;
}
const demoTermState=()=>demoTerms.get(demo.course);
function demoTermRoster(){
  const state=demoTermState();
  return DEMO_PEOPLE.map((who,i)=>({person:i+3,who})).filter(p=>!state?.cutover||state.old.some(o=>o.who===p.who&&o.back));
}
function demoTerm(action,b){
  const fail=(code,message)=>{throw Object.assign(new Error(message),{code});};
  if(!demo.teacher||b.asStudent)fail('teacher_only','這個功能只有老師能用。');
  if(demo.course!=='a'){
    if(action==='termStatus')return {allowed:false};
    fail('bad_request','這堂課還沒開放這個功能。');
  }
  const state=demoTermState(),setup=demoSetups.get(demo.course),old=state?.old||[],terms=state?.terms||[],rows=state?.cutover?[]:FAKE;
  const validDay=day=>/^\d{4}-\d{2}-\d{2}$/.test(day)&&day>=taipei(-60)&&day<=taipei(200)&&
    Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
  if(action==='termSetupInfo')return {ask:demoTermAsk(),monday:monday(taipei()),courses:setup||state?[]:[{...demoSource,weeks:demoSemesterWeeks.get(demo.course)??demoSemesterWeeks.get(demoSource.code)??demoSource.weeks}],
    done:setup?{kind:setup.kind,from:setup.from?demoSource.name:'',closing:false}:null,
    ...(b.preview||b.from===demoSource.code?{preview:demoSource}:{})};
  if(action==='termSetupSave'){
    if(setup)return {monday:demo.week1};
    if(state||!validDay(b.monday)||!['new','continue'].includes(b.kind)||(b.kind==='continue'&&b.from!==demoSource.code))
      fail('invalid','請選擇課程和第一週日期。');
    const next={kind:b.kind,from:b.kind==='continue'};
    demoSetups.set(demo.course,next);
    if(next.from){demoLegacyImport(demoPreviousSeeds);if(!demoSemesterWeeks.has(demo.course))demoSemesterWeeks.set(demo.course,demoSemesterWeeks.get(demoSource.code)??demoSource.weeks);}
    if(next.from&&b.close===true)demoCloseTerm(next,terms);
    demo.week1=monday(b.monday);
    demoTerms.set(demo.course,{terms,old});
    return {monday:demo.week1};
  }
  if(action==='termClose'){
    if(b.confirm!==true||!setup?.from)fail('invalid','請先確認要收起上一屆。');
    demoCloseTerm(setup,terms);
    return {closed:true};
  }
  if(action==='termDelete'){
    const term=terms.find(t=>t.code===b.code);
    if(b.confirm!==true||!term)fail('invalid','請先確認要刪除封存。');
    term.gone=taipei();
    return {gone:term.gone};
  }
  const roster=demoTermRoster(), from=rows.at(-1)?.day||'',to=rows[0]?.day||'';
  const seedSource=state?.cutover?(!terms.find(t=>t.code===state.lastTerm)?.gone?state.lastSeeds:[]):
    setup?.from&&!terms.find(t=>t.code==='past-demo')?.gone?demoPreviousSeeds:[];
  if(action==='termSeeds')return demoLegacyImport(seedSource);
  if(action==='termStatus')return {allowed:true,course:demo.name,people:roster.length,messages:rows.length,
    hw:typeof demoHwData==='function'?demoHwData().length:0,from,to,monday:state?.pending||monday(taipei()),pending:!!state?.pending,terms,old:old.filter(p=>p.back||!terms.some(t=>t.gone&&t.label===p.term)),
    setup:{available:!state&&!setup,canClose:!!setup?.from&&!setup.closed},
    seeds:!!seedSource.length};
  if(action==='termOpen'){
    if(!terms[b.i]||terms[b.i].gone)fail('invalid','找不到這個學期的封存檔。');
    return {url:''};
  }
  if(action==='termBack'){
    if(!old[b.n]||typeof b.on!=='boolean')fail('invalid','找不到這位舊生。');
    old.filter(p=>p.who===old[b.n].who).forEach(p=>{p.back=b.on;});
    if(!b.on&&typeof DR!=='undefined')DR.pins=DR.pins.filter(p=>p.who!==old[b.n].who);
    return {back:b.on};
  }
  const day=b.monday;
  if(b.confirm!==true||!validDay(day))fail('invalid','請選擇新學期第一週的日期。');
  if(!rows.length&&!roster.length)fail('invalid','這堂課還沒有資料，不需要開新學期。');
  const label=`${demo.name}（${from||taipei()}～${to||taipei()}）`;
  terms.push({label,people:roster.length,messages:rows.length,at:new Date().toISOString(),code:'demo-'+terms.length});
  for(const {who} of roster){
    const previous=old.find(p=>p.who===who);
    if(previous)Object.assign(previous,{term:label,back:false});
    else old.push({n:old.length,who,term:label,back:false});
  }
  demo.week1=monday(day);
  const copy=(items,kind)=>items.filter(x=>x.pass==='yes'&&!x.removed&&!x.retracted)
    .map(({id,text,status='',note=''})=>({id,text,kind,status,note}));
  const lastSeeds=copy(typeof demoSeeds==='function'?demoSeeds():[],'seed').concat(
    copy(typeof demoWishStore==='function'?demoWishStore().filter(w=>w.share===true):[],'wish')).slice(0,60);
  demoLegacyTrees.set(demo.course,[]);
  demoLegacyRemoved.delete(demo.course);
  demoLegacyImport(lastSeeds);
  demoTerms.set(demo.course,{terms,old,cutover:true,lastSeeds,lastTerm:terms.at(-1).code});
  demoMeeting().meet='';
  // A new semester keeps the weekly rhythm but starts with no exceptions.
  if(demoMeeting().schedule){const {breaks,...schedule}=demoMeeting().schedule;demoMeeting().schedule=schedule;}
  if(demo.lucky)demo.lucky={...demo.lucky,counted:0,winner:'',winners:[]};
  if(typeof DR!=='undefined'){DR.session=null;DR.pins=[];}
  if(typeof demoHwData==='function')demoHwData().length=0;
  if(typeof demoWishTrees!=='undefined')demoWishTrees.set(demo.course,[]);
  if(typeof demoSeedStore!=='undefined'){demoSeedStore.set(demo.course,[]);demoSeedShut.add(demo.course);}
  return {monday:demo.week1};
}

const termDismissed=new Set();
const termCloseWords='會封存並清空舊課程，舊群組不再當課程。成績都處理完再勾，之後也可以到設定裡收。';
function termWelcome(){
  const box=$('termWelcome'),course=DEMO?demo.course:auth.course;
  box.hidden=!asTeacher()||!S.info.termSetup||termDismissed.has(course);
  if(box.hidden)return;
  box.innerHTML=`<h2 id="termWelcomeTitle">👋 這是新的課堂群組</h2><div class="rowline">
    <button type="button" class="btn primary" data-setup="start">開始設定</button>
    <button type="button" class="linkbtn" data-setup="later">晚點再說</button></div>`;
  box.onclick=e=>{
    const action=e.target.closest('[data-setup]')?.dataset.setup;
    if(action==='start')termSetupDialog();
    if(action==='later'){termDismissed.add(course);box.hidden=true;main.focus({preventScroll:true});}
  };
}
function termWaiting(n){return n?`還有 ${n} 則種子沒挑選，收起來之前先到許願樹挑。`:'';}
function termChange(box,button,action,body,close,message,refresh=false){
  if(termWorking)return;
  termWorking=true;
  return busy(button,async()=>{
    try{
      await api(action,body);
      if(close)close();
      if(refresh)await boot(S.tab);
      else{
        await loadTermStatus(box);
        box.querySelector('[data-term="close"],[data-term="start"]')?.focus();
      }
      toast(message);
    }catch(error){
      if(box)await loadTermStatus(box);
      const target=$('termChangeError')||$('termError');
      if(target){target.textContent=error.message;target.hidden=false;target.focus();}
      else toast(error.message,'alert');
    }finally{termWorking=false;}
  });
}
async function termSetupDialog(){
  const box=$('termSettings');
  const close=sheet(`<h3 id="sheetTitle">設定這堂課</h3>
    <div id="termSetupBody" aria-live="polite">讀取中… <button type="button" class="btn" data-close>取消</button></div>
    <p class="err" id="termChangeError" role="alert" tabindex="-1" hidden></p>`,()=>!termWorking);
  const content=$('termSetupBody');
  try{
    const v=await api('termSetupInfo');if(!content.isConnected)return;
    if(v.done){
      close();
      if(box)await loadTermStatus(box);
      else await boot('set');
      return;
    }
    content.innerHTML=`<form id="termSetupForm">
      ${v.resume?`<p>繼續設定${v.resume.from?'「'+esc(v.resume.from)+'」的接續課程':'這堂課'}。</p>`:`
      <fieldset style="border:0;margin:0;padding:0"><legend class="f">這是什麼課程？</legend>
        <label class="radio"><input type="radio" name="termKind" value="new" checked>全新的課程</label>
        <label class="radio"><input type="radio" name="termKind" value="continue" ${v.courses.length?'':'disabled'}>接續以前開過的課</label>
      </fieldset>
      <div id="termSource" hidden>
        <label class="f" for="termFrom">上一屆的課程</label>
        <select class="t" id="termFrom" disabled><option value="">請選課程</option>
          ${v.courses.map(c=>`<option value="${esc(c.code)}">${esc(c.name)}${c.last?'（'+esc(c.last)+'）':''}</option>`).join('')}
        </select>
        <label class="radio"><input type="checkbox" id="termAlsoClose" aria-describedby="termCloseHint">順便把上一屆收起來</label>
        <p class="hint" id="termCloseHint">${termCloseWords}</p><p class="hint" id="termWaiting" aria-live="polite"></p>
      </div>
      <label class="f" for="termSetupMonday">第一週日期</label>
      <input class="t" type="date" id="termSetupMonday" min="${taipei(-60)}" max="${taipei(200)}" value="${esc(v.monday)}" required>
      <p class="hint">選那一週的任一天，會從星期一開始算。</p><p class="hint" id="termSetupSemesterHint">${esc(semesterDescription(v.monday,semesterLength()))}</p>`}
      <div class="row"><button type="button" class="btn" data-close>取消</button>
        <button type="submit" class="btn primary" id="termChangeSubmit">${v.resume?'繼續完成':'儲存設定'}</button></div></form>`;
    const form=$('termSetupForm'),from=v.resume?null:$('termFrom');
    if(from){
      const kind=()=>form.querySelector('[name=termKind]:checked').value;
      const paintTermSemester=()=>{
        const source=kind()==='continue'?v.courses.find(c=>c.code===from.value):null;
        $('termSetupSemesterHint').textContent=semesterDescription($('termSetupMonday').value,source?.weeks??semesterLength());
      };
      form.addEventListener('input',paintTermSemester);
      form.addEventListener('change',()=>{
        paintTermSemester();
        $('termSource').hidden=kind()!=='continue';
        from.disabled=kind()!=='continue';from.required=!from.disabled;
      });
      from.addEventListener('change',async()=>{
        const code=from.value,waiting=$('termWaiting');
        waiting.textContent='';
        if(!code)return;
        try{
          const {preview}=await api('termSetupInfo',{from:code});
          if(from.value===code)waiting.textContent=termWaiting(preview?.waiting);
        }catch(error){if(from.value===code)waiting.textContent=error.message;}
      });
    }
    form.addEventListener('submit',e=>{
      e.preventDefault();
      const body=v.resume?{resume:true}:{kind:form.querySelector('[name=termKind]:checked').value,
        monday:$('termSetupMonday').value,from:from.value,close:$('termAlsoClose').checked};
      termChange(box,$('termChangeSubmit'),'termSetupSave',body,close,'已儲存課程設定',true);
    });
    form.querySelector('input,button')?.focus();
  }catch(error){
    if(content.isConnected){
      const target=$('termChangeError');
      target.textContent=error.message;target.hidden=false;target.focus();
    }
  }
}
async function termCloseDialog(box){
  const close=sheet(`<h3 id="sheetTitle">把上一屆收起來？</h3><p id="termClosePreview" aria-live="polite">讀取中…</p>
    <p class="hint">${termCloseWords}</p><p class="hint" id="termCloseWaiting"></p>
    <p class="err" id="termChangeError" role="alert" tabindex="-1" hidden></p>
    <div class="row"><button type="button" class="btn" data-close>取消</button>
      <button type="button" class="btn primary" id="termChangeSubmit" disabled>確定收起</button></div>`,()=>!termWorking);
  const details=$('termClosePreview'),button=$('termChangeSubmit');
  try{
    const {preview:v}=await api('termSetupInfo',{preview:true});
    if(!details.isConnected)return;
    details.textContent=`${v.name}・${v.people} 人、${v.messages} 則訊息、${v.hw} 份作業`;
    $('termCloseWaiting').textContent=v.waiting?termWaiting(v.waiting):'0 則種子還沒挑選。';
    button.disabled=false;
    button.onclick=()=>termChange(box,button,'termClose',{confirm:true},close,'已把上一屆收起來');
  }catch(error){details.textContent=error.message;}
}
function termDeleteDialog(box,term){
  const close=sheet(`<h3 id="sheetTitle">刪除學期封存？</h3><p>${esc(term.label)}</p>
    <p>封存試算表、上傳檔、作業、私人資料夾與許願樹會移到 Google 雲端硬碟的垃圾桶，30 天內還能救回來。</p>
    <p class="err" id="termChangeError" role="alert" tabindex="-1" hidden></p>
    <div class="row"><button type="button" class="btn" data-close>取消</button>
      <button type="button" class="btn primary" id="termChangeSubmit">確定刪除</button></div>`,()=>!termWorking);
  const button=$('termChangeSubmit');
  button.onclick=()=>termChange(box,button,'termDelete',{code:term.code,confirm:true},close,'已移到雲端硬碟的垃圾桶');
}
