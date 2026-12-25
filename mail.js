// 我的信箱 (我的): a student's own address, kept after the mailed code is typed back.
// 寄信給同學 (總覽): the teacher writes to the people picked, one letter each. Backend: src/mail.js.
// Shared LIFF helpers live in index.html. A backend without info.mail shows neither.
const M={step:'',email:'',data:null};
const mailErr=(id,field,text)=>{const el=$(id);if(!el)return;el.textContent=text;el.hidden=false;const f=$(field);if(f){f.setAttribute('aria-invalid','true');f.focus();}};

// ---------- the student's own address ----------
const mailEntry=()=>S.info.mail?fold({id:'mailFold',icon:'✉️',tone:'hand',title:'我的信箱',hint:'讀取中…',body:'<div id="mailBox"></div>'}):'';
async function mailLoad(){
  const box=$('mailBox');if(!box)return;
  const prev=M.data?JSON.stringify(M.data):'';
  if(M.data)mailPaint(M.data);else skeleton(box,[96]);
  try{
    const r=await api('mailMine');
    if($('mailBox')===box){
      M.data=r;
      if(!prev||(M.step===''&&JSON.stringify(r)!==prev)){M.step='';mailPaint(r);}
    }
  }catch(error){if($('mailBox')!==box||prev)return;foldHint('mailFold','暫時讀不到，點開再試一次');box.removeAttribute('aria-busy');box.innerHTML=`<div class="card"><p class="hint" style="margin-top:0">${esc(error.message)}</p><button type="button" class="btn" id="mailAgain" style="margin-top:12px">再試一次</button></div>`;
    $('mailAgain').addEventListener('click',mailLoad);}
}
function mailPaint(mine){
  const box=$('mailBox');if(!box)return;box.removeAttribute('aria-busy');foldHint('mailFold',mine.email||'還沒設定，填了老師才寄得到');
  if(M.step==='code'){
    box.innerHTML=`<form class="card" id="mailCodeForm" novalidate>
      <label class="f" for="mailCode" style="margin-top:0">輸入信裡的六位數驗證碼</label>
      <input class="t" id="mailCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="mailCodeHelp">
      <p class="hint" id="mailCodeHelp">已寄到 ${esc(M.email)}，15 分鐘內有效。沒看到的話，先找找垃圾信件匣。</p>
      <p class="err" id="mailCodeErr" role="alert" hidden></p>
      <button class="btn primary block" style="margin-top:12px" type="submit">完成設定</button>
      <button type="button" class="btn block" style="margin-top:8px" id="mailBack">改信箱或重寄</button></form>`;
    $('mailBack').addEventListener('click',()=>{M.step='edit';mailPaint(mine);$('mailAddress').focus();});
    $('mailCodeForm').addEventListener('submit',e=>{
      e.preventDefault();const code=$('mailCode').value.replace(/\D/g,'');
      if(code.length!==6)return mailErr('mailCodeErr','mailCode','請輸入六個數字。');
      busy(e.currentTarget.querySelector('[type=submit]'),async()=>{
        try{const r=await api('mailConfirm',{code});M.data=r;M.step='';M.email='';mailPaint(r);toast('信箱設定好了');}
        catch(error){mailErr('mailCodeErr','mailCode',error.message);}});
    });
    return;
  }
  if(mine.email&&M.step!=='edit'){
    box.innerHTML=`<div class="card"><div style="overflow-wrap:anywhere"><b>${esc(mine.email)}</b></div>
      <p class="hint">只有你和老師看得到。老師可以寄信到這裡，你也可以直接回信。沒收到信的話，找找垃圾信件匣，按「回報為非垃圾郵件」。</p>
      <label class="radio"><input type="checkbox" id="mailPoke" ${mine.poke?'checked':''}><span>老師回覆我的戳戳時，也寄到信箱</span></label>
      <div style="display:flex;gap:12px;margin-top:8px"><button type="button" class="btn grow" id="mailEdit">更換</button><button type="button" class="btn grow" id="mailRemove">移除</button></div></div>`;
    $('mailEdit').addEventListener('click',()=>{M.step='edit';M.email='';mailPaint(mine);$('mailAddress').focus();});
    $('mailPoke').addEventListener('change',async e=>{
      const t=e.currentTarget,on=t.checked;t.disabled=true;
      try{Object.assign(mine,await api('mailSave',{poke:on}));M.data={...mine};toast(on?'戳戳的回覆也會寄到信箱':'戳戳的回覆不再寄到信箱');}
      catch(error){t.checked=!on;toast(error.message,'alert');}
      finally{t.disabled=false;}
    });
    $('mailRemove').addEventListener('click',()=>{
      const close=sheet(`<h3 id="sheetTitle">移除信箱？</h3><p class="hint">移除後，老師就不能從這裡寄信給你。之後想用再設定一次就好。</p>
        <div class="row"><button type="button" class="btn" data-close>取消</button><button type="button" class="btn primary" id="mailRemoveGo">移除</button></div>`);
      $('mailRemoveGo').addEventListener('click',e=>busy(e.currentTarget,async()=>{
        try{const r=await api('mailSave',{remove:true});M.data=r;close();M.step='';M.email='';mailPaint(r);toast('已移除信箱');}catch(error){toast(error.message,'alert');}}));
    });
    return;
  }
  box.innerHTML=`<form class="card" id="mailForm" novalidate>
    <label class="f" for="mailAddress" style="margin-top:0">你的 email</label>
    <input class="t" id="mailAddress" type="email" inputmode="email" autocomplete="email" maxlength="120" placeholder="name@gmail.com" value="${esc(M.email||mine.email)}" aria-describedby="mailHelp">
    <p class="hint" id="mailHelp">請假、成績、身體狀況這類私事，不用在群組裡說。留下信箱，老師可以直接寄信給你，戳戳的回覆和交作業的確認信也會寄過去。只有你和老師看得到，設不設定都可以。</p>
    <p class="err" id="mailErr" role="alert" hidden></p>
    <button class="btn primary block" style="margin-top:12px" type="submit">寄驗證碼</button>
    ${mine.email?'<button type="button" class="btn block" style="margin-top:8px" id="mailCancel">取消</button>':''}</form>`;
  if(mine.email)$('mailCancel').addEventListener('click',()=>{M.step='';M.email='';mailPaint(mine);});
  $('mailForm').addEventListener('submit',e=>{
    e.preventDefault();const email=$('mailAddress').value.trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return mailErr('mailErr','mailAddress','請輸入完整的信箱，例如 name@gmail.com。');
    busy(e.currentTarget.querySelector('[type=submit]'),async()=>{
      try{const r=await api('mailCode',{email});M.email=r.sentTo;M.step='code';mailPaint(mine);$('mailCode')?.focus();}
      catch(error){mailErr('mailErr','mailAddress',error.message);}});
  });
}

// ---------- the teacher writes ----------
const mailTeacherEntry=()=>S.info.mail?entry({icon:'✉️',tone:'hand',title:'寄信給同學',hint:'一人一封，彼此看不到，不花 LINE 額度',attrs:'id="mailOpen"'}):'';
function mailTeacherReady(){const b=$('mailOpen');if(b)b.addEventListener('click',()=>mailDialog());}
async function mailDialog(preset=null){
  const close=sheet(`<h3 id="sheetTitle">寄信給同學</h3><div id="mailWrite"><div class="sk" style="height:160px"></div></div>
    <div class="row"><button type="button" class="btn" data-close>取消</button><button type="button" class="btn primary" id="mailGo" disabled>${ic('send')}寄出</button></div>`);
  const box=$('mailWrite'),go=$('mailGo');let data;
  try{data=await api('mailPeople');}
  catch(error){if(box.isConnected)box.innerHTML=`<p class="err" role="alert">${esc(error.message)}</p>`;return;}
  if(!box.isConnected)return;
  const has=data.people.filter(p=>p.email),none=data.people.filter(p=>!p.email);
  const without=none.length?`<p class="hint">還沒設定信箱（${none.length} 位）：${none.map(p=>esc(p.who)).join('、')}</p>`:'';
  if(!has.length){box.innerHTML=`<p class="hint">還沒有同學設定信箱。同學可以在課堂頁面的「我的」→「我的信箱」設定。</p>${without}`;return;}
  box.innerHTML=`<fieldset style="border:0;padding:0;margin:0"><legend class="f" style="margin-top:0;padding:0">寄給誰</legend>
      ${has.length>1?'<label class="radio"><input type="checkbox" id="mailAll"><span>全選</span></label>':''}
      ${has.map(p=>`<label class="radio"><input type="checkbox" name="mailTo" value="${p.person}" ${preset&&preset.person===p.person?'checked':''}><span class="grow" style="min-width:0">${esc(p.who)}<span class="meta" style="overflow-wrap:anywhere">${esc(p.email)}</span></span></label>`).join('')}</fieldset>
    ${without}
    <label class="f" for="mailSubject">主旨</label><input class="t" id="mailSubject" maxlength="80" autocomplete="off" value="${esc(preset?.subject||'')}">
    <label class="f" for="mailBody">內容</label><textarea class="t" id="mailBody" maxlength="3000" style="min-height:160px">${esc(preset?.body||'')}</textarea>
    <p class="hint">主旨前面會自動加上課名。今天還能寄 ${data.left} 封。</p>
    <p class="err" id="mailSendErr" role="alert" hidden></p>`;
  const boxes=[...box.querySelectorAll('[name=mailTo]')],all=$('mailAll'),label=go.innerHTML;
  const picked=()=>boxes.filter(b=>b.checked).map(b=>Number(b.value));
  const refresh=()=>{const n=picked().length;go.disabled=!n;go.innerHTML=label+(n?`（${n} 位）`:'');if(all)all.checked=n===boxes.length;};
  if(preset){refresh();$('mailBody')?.focus();}
  box.addEventListener('change',e=>{if(e.target===all)boxes.forEach(b=>{b.checked=all.checked;});refresh();});
  go.addEventListener('click',async()=>{
    const people=picked(),subject=$('mailSubject').value.trim(),body=$('mailBody').value.trim();
    $('mailSendErr').hidden=true;
    if(!subject)return mailErr('mailSendErr','mailSubject','請寫信件主旨。');
    if(!body)return mailErr('mailSendErr','mailBody','請寫信件內容。');
    await busy(go,async()=>{
      try{
        const r=await api('mailSend',{people,subject,body});
        if(!r.failed.length){close();toast('已寄給 '+r.sent+' 位同學');return;}
        // What was written stays, with only those who did not get it still picked.
        const left=new Set(r.failed.map(p=>p.person));boxes.forEach(b=>{b.checked=left.has(Number(b.value));});
        mailErr('mailSendErr','','已寄給 '+r.sent+' 位；這幾位沒有寄成功，可以再按一次寄出：'+r.failed.map(p=>p.who).join('、'));
      }catch(error){mailErr('mailSendErr','',error.message);}
    });
    if(go.isConnected)refresh();
  });
}

// ---------- demo ----------
function demoMail(action,b){
  const d=demo.mail||(demo.mail={email:'',poke:true,code:''});
  const bad=text=>Object.assign(new Error(text),{code:'invalid'});
  switch(action){
    case 'mailMine':return {email:d.email,poke:d.poke};
    case 'mailCode':d.wait=b.email;toast('示範模式：不會真的寄信，驗證碼是 123456');return {sentTo:b.email};
    case 'mailConfirm':if(b.code!=='123456')throw bad('驗證碼不對，請再看一次信裡的六個數字。');d.email=d.wait;return {email:d.email,poke:d.poke};
    case 'mailSave':if(b.remove)d.email='';else d.poke=b.poke;return {email:d.email,poke:d.poke};
    case 'mailPeople':return {left:100,people:DEMO_PEOPLE.map((who,i)=>({person:i+3,who,email:i%3===2?'':`student${i+1}@example.com`}))};
    case 'mailSend':return {sent:b.people.length,failed:[]};
  }
}
