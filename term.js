// 開新學期 is only shown when the server enables it for this class.
let termWorking=false;
function termPaint(box,v,expanded=false){
  if(!v.allowed){box.hidden=true;box.innerHTML='';return;}
  box.hidden=false;
  box.innerHTML=`<h2>🎓 開新學期</h2><div class="card">
    <p class="hint">${v.pending?'上次沒有做完。可以接著完成。':'把上一屆的資料先收好，再開始新的學期。'}</p>
    <button type="button" class="btn primary" data-term="${v.pending?'resume':'start'}">${v.pending?'繼續完成':'開新學期…'}</button>
    <p class="err" id="termError" role="alert" hidden></p>
    ${v.old.length?`<details${expanded?' open':''}><summary>舊生（${v.old.length} 位）</summary>
      <ul class="list">${v.old.map(p=>`<li class="rowline"><div class="grow"><b>${esc(p.who)}</b><div class="hint">${esc(p.term)}</div></div>
        <button type="button" class="btn${p.back?' primary':''}" role="switch" aria-checked="${p.back}" aria-label="${esc(p.who)}，這學期也在" data-term="back" data-n="${p.n}" ${v.pending?'disabled':''}>${p.back?'✓ 這學期也在':'加回這學期'}</button></li>`).join('')}</ul></details>`:''}
    ${v.terms.length?`<h3>過去學期</h3><ul class="list">${v.terms.map((t,i)=>`<li class="rowline"><div class="grow"><b>${esc(t.label)}</b><div class="hint">${t.people} 人、${t.messages} 則訊息</div></div>
      <button type="button" class="btn" data-term="open" data-i="${i}">打開封存檔</button></li>`).reverse().join('')}</ul>`:''}</div>`;
  box.onclick=e=>{
    const button=e.target.closest('button[data-term]');
    if(!button||button.disabled||termWorking)return;
    const {term,n,i}=button.dataset;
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
        const {url}=await api('termOpen',{i:+i});
        if(DEMO)toast('示範模式：正式版會打開私人封存檔');
        else if(window.liff&&liff.isInClient())liff.openWindow({url,external:true});
        else location.href=url;
      }catch(error){toast(error.message,'alert');}
    });
  };
}
async function loadTermStatus(box,expanded=false,focus){
  if(!box)return;
  try{
    const v=await api('termStatus');
    if($('termSettings')!==box)return;
    termPaint(box,v,expanded);
    if(focus!==undefined)box.querySelector(`[data-n="${focus}"]`)?.focus();
    return v;
  }catch(error){
    if($('termSettings')!==box)return;
    box.hidden=error.code==='bad_request';
    box.innerHTML=box.hidden?'':'<h2>🎓 開新學期</h2>'+problem(error,'view');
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
      <ul>
        <li>訊息、名冊、點名、作業、願望、種子和摘要會封存，只有老師看得到。</li>
        <li>上傳的檔案會留在雲端硬碟。上課時間和功能開關會保留，會議連結要重新產生。</li>
        <li>留在群組的舊生會離開這學期的名單，也打不開課堂頁。</li>
        <li>群組不會收到訊息。</li>
      </ul>
      <p class="err" id="termDialogError" role="alert" tabindex="-1" hidden></p>
      <div class="row"><button type="button" class="btn" data-close>取消</button><button type="submit" id="termSubmit" class="btn primary">封存並開始</button></div>
    </form>`,()=>!termWorking);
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
const demoTerms=new Map();
const demoTermState=()=>demoTerms.get(demo.course);
function demoTermRoster(){
  const state=demoTermState();
  return DEMO_PEOPLE.map((who,i)=>({person:i+3,who})).filter(p=>!state||state.old.some(o=>o.who===p.who&&o.back));
}
function demoTerm(action,b){
  const fail=(code,message)=>{throw Object.assign(new Error(message),{code});};
  if(!demo.teacher||b.asStudent)fail('teacher_only','這個功能只有老師能用。');
  if(demo.course!=='a'){
    if(action==='termStatus')return {allowed:false};
    fail('bad_request','這堂課還沒開放這個功能。');
  }
  const state=demoTermState(), old=state?.old||[], terms=state?.terms||[], rows=state?[]:FAKE;
  const roster=demoTermRoster(), from=rows.at(-1)?.day||'',to=rows[0]?.day||'';
  if(action==='termStatus')return {allowed:true,course:demo.name,people:roster.length,messages:rows.length,
    hw:typeof demoHwData==='function'?demoHwData().length:0,from,to,monday:state?.pending||monday(taipei()),pending:!!state?.pending,terms,old};
  if(action==='termOpen'){
    if(!terms[b.i])fail('invalid','找不到這個學期的封存檔。');
    return {url:''};
  }
  if(action==='termBack'){
    if(!old[b.n]||typeof b.on!=='boolean')fail('invalid','找不到這位舊生。');
    old.filter(p=>p.who===old[b.n].who).forEach(p=>{p.back=b.on;});
    if(!b.on&&typeof DR!=='undefined')DR.pins=DR.pins.filter(p=>p.who!==old[b.n].who);
    return {back:b.on};
  }
  const day=b.monday;
  if(b.confirm!==true||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<taipei(-60)||day>taipei(200)||
      !Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day)fail('invalid','請選擇新學期第一週的日期。');
  if(!rows.length&&!roster.length)fail('invalid','這堂課還沒有資料，不需要開新學期。');
  const label=`${demo.name}（${from||taipei()}～${to||taipei()}）`;
  terms.push({label,people:roster.length,messages:rows.length,at:new Date().toISOString()});
  for(const {who} of roster){
    const previous=old.find(p=>p.who===who);
    if(previous)Object.assign(previous,{term:label,back:false});
    else old.push({n:old.length,who,term:label,back:false});
  }
  demo.week1=monday(day);
  demoTerms.set(demo.course,{terms,old});
  demoMeeting().meet='';
  if(demo.lucky)demo.lucky={...demo.lucky,counted:0,winner:'',winners:[]};
  if(typeof DR!=='undefined'){DR.session=null;DR.pins=[];}
  if(typeof demoHwData==='function')demoHwData().length=0;
  if(typeof demoWishTrees!=='undefined')demoWishTrees.set(demo.course,[]);
  if(typeof demoSeedStore!=='undefined'){demoSeedStore.set(demo.course,[]);demoSeedShut.add(demo.course);}
  return {monday:demo.week1};
}
