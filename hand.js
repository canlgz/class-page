// 作業: the teacher's 繳交 tab, and the student's hand-in screen (S.tab 'hand', reached from 我的, the
// strip at the top of every tab, or ?tab=hand). Backend: src/homework.js. Nothing is posted in the group.
// Shared LIFF helpers live in index.html. A backend without info.hw keeps the old 繳交 view.
// Buttons here carry data-hw, data-id, data-file, data-who: index.html's own click handler acts on names
// such as data-person, data-more or data-get, so those must not be used.
const H={list:null,open:'',mb:20,max:10};
const hwDue=x=>`${todoDay(x.due.day)}${x.due.time}`;
const hwSize=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const hwAt=x=>x?`${+x.day.slice(5,7)}/${+x.day.slice(8)} ${x.time}`:'';
const hwGet=id=>H.list.find(h=>h.id===id);
function hwPut(h){const i=H.list.findIndex(x=>x.id===h.id);if(i<0)H.list.unshift(h);else H.list[i]=h;H.list.sort((a,b)=>(b.due.day+b.due.time).localeCompare(a.due.day+a.due.time));}
// Drive opens outside LINE's own browser, where the teacher is signed in to Google.
function hwGo(url){if(DEMO)toast('示範模式：正式版會在雲端硬碟打開');else if(window.liff&&liff.isInClient())liff.openWindow({url,external:true});else location.href=url;}

// ---------- the ways in ----------
// What is still to hand in shows in 下次要做的事 above every tab (index.html todoItems()).
const hwNotice=()=>todos();
function hwEnter(){S.tab='hand';render();main.focus({preventScroll:true});}
const hwEntry=()=>{if(!S.info.hw)return '';const n=(S.info.hw.todo||[]).length;
  return entry({icon:'📤',tone:'hand',title:'作業',hint:n?`還有 ${n} 份沒交`:'看自己交了什麼',due:!!n,attrs:'data-hw-enter'});};
// 總覽: how the nearest homework is going. It waits for the teacher once its time is past and someone is missing
// (two weeks, like the student's own list); then a reminder can be sent from the 繳交 tab.
const hwTeacherEntry=()=>S.info.hw?entry({icon:'📤',tone:'hand',title:'作業繳交',hint:S.info.hw.open?`${S.info.hw.open} 份收件中`:'出作業、看誰交了',attrs:'id="hwHome" data-goto="hand"'}):'';
const hwTotal=h=>h.count||{done:h.done.length,all:h.done.length+h.missing.length};
const hwProgress=h=>{const n=hwTotal(h);return `已交 ${n.done}／${n.all}`;};
function hwTeacherApply(hw){
  const row=$('hwHome'),hint=row?.querySelector?.('.hint');if(!hint)return;
  const open=hw.filter(h=>h.takes),late=open.filter(h=>h.over&&h.missing.length&&(Date.parse(today)-Date.parse(h.due.day))/864e5<=14),next=open.filter(h=>!h.over).at(-1);
  if(late.length)hint.textContent=late.length>1?`${late.length} 份截止了還沒收齊`:`「${late[0].title}」截止了，還有 ${late[0].missing.length} 人沒交`;
  else if(next)hint.textContent=`「${next.title}」${hwProgress(next)}，${todoDay(next.due.day)}截止`;
  row.classList.toggle('is-due',!!late.length);homeDue();
}
async function hwTeacherLoad(req){
  const row=$('hwHome'),hint=row?.querySelector?.('.hint');if(!hint||!S.info.hw?.open)return;
  if(H.list)hwTeacherApply(H.list);
  try{
    const r=await (req||api('hwList'));if($('hwHome')!==row)return;
    H.list=r.hw;H.mb=r.mb||H.mb;H.max=r.max||H.max;
    hwTeacherApply(r.hw);
  }catch(error){if($('hwHome')===row&&!H.list)hint.textContent='暫時讀不到誰交了，點進去再試';}
}
// After handing in or taking back, the strip follows without asking the server again.
function hwCount(){S.info.hw={todo:H.list.filter(h=>h.takes&&!h.done&&(!h.over||(Date.parse(today)-Date.parse(h.due.day))/864e5<=14)).map(h=>({id:h.id,title:h.title,due:h.due,over:h.over})).reverse()};hwNotice();}

const handBefore=VIEW.hand;
VIEW.hand=async function(){
  if(!S.info.hw)return handBefore();
  const mine=++seq,t=asTeacher(),prev=H.list?JSON.stringify(H.list):'';
  if(H.list)hwPaint();else skeleton(main,[48,96,96]);
  try{
    const r=await api('hwList');if(mine!==seq||S.tab!=='hand')return;
    H.list=r.hw;H.mb=r.mb||H.mb;H.max=r.max||H.max;if(!t)hwCount();
    if(!prev||JSON.stringify(r.hw)!==prev)hwPaint();
  }catch(error){if(mine!==seq)return;main.removeAttribute('aria-busy');if(!prev)main.innerHTML=problem(error,'view');}
};
function hwPaint(){if(S.tab!=='hand')return;main.removeAttribute('aria-busy');if(!asTeacher())return hwStudent();H.open&&hwGet(H.open)?hwDetail(hwGet(H.open)):hwTeacher();}

// ---------- the teacher ----------
function hwTeacher(){
  H.open='';
  main.innerHTML=`<button type="button" class="btn primary block" data-hw="new">${ic('plus')}出作業</button>
    ${H.list.length?`<ul class="list" style="margin-top:16px">${H.list.map(h=>`<li><button type="button" class="rowbtn" data-hw="open" data-id="${h.id}">
      <div class="grow"><div style="overflow-wrap:anywhere"><b>${esc(h.title)}</b></div><div class="meta"><span class="num">${esc(hwDue(h))} 截止${h.over?'（已過）':''}</span></div></div>
      <span class="tag ${!h.missing.length?'ok':h.over?'no':'wait'} num">${hwProgress(h)}</span></button></li>`).join('')}</ul>`
      :empty('還沒有作業。出一份作業，同學就能在課堂頁面上傳。')}
    <p class="hint">同學上傳的檔案只有你看得到，會放進這門課雲端資料夾裡的「作業」，不會出現在群組。</p>`;
}
function hwHanded(h,p){
  const files=p.files.map(f=>`<div class="filebox">${ic('file')}<span>${esc(f.name)}<span class="meta num">${hwSize(f.size)}・${hwAt(f)}</span></span><button type="button" class="btn" data-hw="file" data-id="${h.id}" data-file="${f.id}" aria-label="打開 ${esc(p.who)} 的 ${esc(f.name)}">打開</button></div>`).join('');
  const group=p.mates?.length?`<small>（代表）</small><div class="meta">同組：${p.mates.map(m=>esc(m.who)).join('、')}</div>`:'';
  const only=p.mark&&!p.files.length&&!p.link;
  const label=[p.score==null?'':`品質 <b class="num">${p.score}</b> 分`,p.note?'已寫回饋':''].filter(Boolean).join('・');
  const canShowcase=p.person!=null&&(p.files.length||p.link);
  const scBtn=!canShowcase?'':p.shareOk
    ?`<button type="button" class="linkbtn hw-sc-btn" data-hw="showcase" data-id="${h.id}" data-who="${p.person}">${p.showcase?`🌟 已選為觀摩（${p.showcase.anon?'匿名':'具名'}）・修改`:'🌟 選為全班觀摩'}</button>`
    :`<span class="meta" style="display:block;margin-top:2px">未勾選開放觀摩</span>`;
  return `<li><div class="grow"><b>${esc(p.who)}</b>${group}${only?'<div class="meta">你標為已交</div>':''}${files}${p.link?`<div class="text" style="font-size:14px;margin-top:4px">${linkify(p.link)}</div>`:''}
      ${p.note?`<div class="hw-note-preview">💬 ${esc(p.note)}</div>`:''}
      ${p.person!=null&&'score' in p?`<button type="button" class="linkbtn hw-score" data-hw="score" data-id="${h.id}" data-who="${p.person}">${label?label+'・修改':'打分數／寫回饋'}</button>`:''}${scBtn}</div>
    ${only?`<button type="button" class="linkbtn" data-hw="unmark" data-id="${h.id}" data-who="${p.person}">取消</button>`:`<span class="tag ${p.late?'no':'ok'}">${p.late?'遲交':ic('ok')+'已交'}</span>`}</li>`;
}
function hwShowcaseDialog(h,p){
  const cur=p.showcase,anon=!cur||cur.anon!==false;
  const close=sheet(`<h3 id="sheetTitle">🌟 佳作觀摩：${esc(p.who)}</h3><form id="hwScForm" novalidate>
    <p class="hint" style="margin-top:0">同學已同意分享這份作品給全班觀摩。系統會另外複製一份觀摩檔，原本私密的作業資料夾權限不會改變。同學之後換檔案或改連結，這份觀摩會自動下架，要再選一次。</p>
    <fieldset style="border:0;padding:0;margin:8px 0"><legend class="f" style="margin-top:0;padding:0">顯示方式</legend>
      <label class="radio"><input type="radio" name="scAnon" value="1" ${anon?'checked':''}><span>匿名展示（顯示為「佳作 #1」，檔名自動去掉姓名）</span></label>
      <label class="radio"><input type="radio" name="scAnon" value="0" ${!anon?'checked':''}><span>具名表揚（顯示同學暱稱）</span></label></fieldset>
    <label class="f" for="hwScNote">老師推薦短評（選填，最多 150 字）</label>
    <textarea class="t" id="hwScNote" maxlength="150" style="min-height:84px" placeholder="寫一句這份作品值得參考的亮點…">${esc(cur?.note||'')}</textarea>
    <p class="err" id="hwScErr" role="alert" hidden></p>
    <div class="row">${cur?'<button type="button" class="btn" id="hwScOff" style="color:var(--danger)">取消觀摩</button>':''}
      <button type="button" class="btn" data-close>取消</button>
      <button type="submit" class="btn primary">${cur?'儲存變更':'公開觀摩'}</button></div></form>`);
  if(cur)$('hwScOff').addEventListener('click',e=>busy(e.currentTarget,async()=>{
    try{hwPut(await api('hwShowcase',{id:h.id,person:p.person,on:false}));close();hwPaint();toast('已下架這份佳作觀摩');}
    catch(error){const el=$('hwScErr');el.textContent=error.message;el.hidden=false;}
  }));
  $('hwScForm').addEventListener('submit',e=>{
    e.preventDefault();const err=$('hwScErr');err.hidden=true;
    const isAnon=$('hwScForm').querySelector('input[name=scAnon]:checked').value==='1';
    const note=$('hwScNote').value.trim();
    busy(e.currentTarget.querySelector('[type=submit]'),async()=>{
      try{hwPut(await api('hwShowcase',{id:h.id,person:p.person,on:true,anon:isAnon,note}));close();hwPaint();toast('已放上全班佳作觀摩');}
      catch(error){if(err.isConnected){err.textContent=error.message;err.hidden=false;}}
    });
  });
}
// The teacher's 品質分數 (private to teacher) + 給同學的一句話 (shown privately to the student/team).
function hwScore(h,p){
  const close=sheet(`<h3 id="sheetTitle">${esc(p.who)} 的評分與回饋</h3><form id="hwScoreForm" novalidate>
    <label class="f" for="hwScoreBox" style="margin-top:0">品質分數（0 到 100 分，選填）</label><input class="t" id="hwScoreBox" inputmode="numeric" maxlength="3" autocomplete="off" value="${p.score==null?'':p.score}">
    <p class="hint">只有老師看得到，同學不會看到。會算進「學期成績建議」的作業分數${p.late?'（這份遲交，會再打折）':''}${p.mates?.length?'；同組的同學跟代表同分':''}。留空白是還沒評。</p>
    <label class="f" for="hwNoteBox">給同學的一句話（選填，最多 300 字）</label>
    <textarea class="t" id="hwNoteBox" maxlength="300" style="min-height:96px" placeholder="寫一句鼓勵或修改建議，只有這位同學（或同組組員）看得到">${esc(p.note||'')}</textarea>
    ${p.mail?`<label class="radio"><input type="checkbox" id="hwNoteMail" checked><span>同時寄信通知同學（不花 LINE 額度，不含分數）</span></label>`:'<p class="hint">這位同學尚未設定信箱，回饋會直接顯示在他的作業頁面。</p>'}
    <p class="err" id="hwScoreErr" role="alert" hidden></p>
    <div class="row"><button type="button" class="btn" data-close>取消</button><button type="submit" class="btn primary">儲存</button></div></form>`);
  $('hwScoreBox').focus();
  $('hwScoreForm').addEventListener('submit',e=>{
    e.preventDefault();const err=$('hwScoreErr'),text=$('hwScoreBox').value.trim(),note=$('hwNoteBox').value.trim();err.hidden=true;
    if(text!==''&&!(/^\d+$/.test(text)&&Number(text)<=100)){err.textContent='品質分數請填 0 到 100 的整數，或留空白。';err.hidden=false;return;}
    if([...note].length>300){err.textContent='給同學的一句話最多 300 個字。';err.hidden=false;return;}
    const notify=!!(note&&$('hwNoteMail')?.checked);
    busy(e.currentTarget.querySelector('[type=submit]'),async()=>{
      try{
        const res=await api('hwFeedback',{id:h.id,person:p.person,score:text===''?null:Number(text),note,notify});
        hwPut(res.hw||res);if(typeof G==='object')G.data=null;close();hwPaint();
        const sent=res.mail?.sent?`，並已寄信通知 ${res.mail.sent} 位同學`:'';
        toast((note?'已儲存評分與回饋':text===''?'已更新':'已記下 '+Number(text)+' 分')+sent);
      }
      catch(error){if(err.isConnected){err.textContent=error.message;err.hidden=false;}}});
  });
}
function hwDetail(h){
  main.innerHTML=`${subhead('<button type="button" class="btn" data-hw="back">← 所有作業</button>',esc(h.title))}
    <div class="card"><div class="num"><b>${esc(hwDue(h))} 截止</b></div><p class="hint">${h.late?'截止後可以補交，會標示遲交。':'截止後不能再交。'}${h.team?'可以分組交，同組一人上傳就好。':''}</p>
      ${h.text?`<div class="text" style="margin-top:8px">${linkify(h.text)}</div>`:''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">
        <button type="button" class="btn" data-hw="folder" data-id="${h.id}">${ic('folder')}開資料夾</button><button type="button" class="btn" data-hw="copy" data-id="${h.id}">複製公告</button>
        <button type="button" class="btn" data-hw="edit" data-id="${h.id}">${ic('edit')}修改</button><button type="button" class="btn" data-hw="remove" data-id="${h.id}">刪除</button></div></div>
    <h2>還沒交（${h.missing.length}）</h2>
    ${h.missing.length?`${h.takes?`<button type="button" class="btn primary block" style="margin-bottom:12px" data-hw="remind" data-id="${h.id}">${ic('send')}提醒還沒交的同學</button>`:''}
      <ul class="list">${h.missing.map(p=>`<li><div class="grow"><b>${esc(p.who)}</b>${p.reminded?`<div class="meta num">${hwAt(p.reminded)} 提醒過</div>`:''}</div><button type="button" class="linkbtn" data-hw="mark" data-id="${h.id}" data-who="${p.person}" aria-label="把 ${esc(p.who)} 標為已交">標為已交</button></li>`).join('')}</ul>
      <p class="hint">交紙本，或由組員代傳的同學，可以標為已交。名單是這學期在群組發言過的人。</p>`:empty(h.done.length?'全部都交了 🎉':'名單上還沒有學生。')}
    <h2>已交（${hwTotal(h).done}）</h2>${h.done.length?`<ul class="list">${h.done.map(p=>hwHanded(h,p)).join('')}</ul>`:empty('還沒有人交。')}`;
}
function hwForm(h){
  const close=sheet(`<h3 id="sheetTitle">${h?'修改作業':'出作業'}</h3><form id="hwForm" novalidate>
    <label class="f" for="hwTitle">主題</label><input class="t" id="hwTitle" maxlength="60" autocomplete="off" value="${esc(h?h.title:'')}">
    <label class="f" for="hwText">說明（要交什麼、格式、評分重點）</label><textarea class="t" id="hwText" maxlength="2000" style="min-height:120px">${esc(h?h.text:'')}</textarea>
    <div class="schedule-times"><div><label class="f" for="hwDay">截止日期</label><input class="t" type="date" id="hwDay" value="${h?h.due.day:taipei(7)}"></div>
      <div><label class="f" for="hwTime">時間</label><input class="t" type="time" id="hwTime" value="${h?h.due.time:'23:59'}"></div></div>
    <label class="radio"><input type="checkbox" id="hwLate" ${!h||h.late?'checked':''}><span>截止後還可以補交（會標示遲交）</span></label>
    <label class="radio"><input type="checkbox" id="hwTeam" ${h?.team?'checked':''}><span>可以分組交（同組一人代表上傳就好）</span></label>
    <p class="err" id="hwErr" role="alert" hidden></p>
    <div class="row"><button type="button" class="btn" data-close>取消</button><button type="submit" class="btn primary">${h?'儲存':'公布作業'}</button></div></form>`);
  $('hwForm').addEventListener('submit',e=>{
    e.preventDefault();const err=$('hwErr'),say=(text,field)=>{err.textContent=text;err.hidden=false;if(field)$(field).focus();};err.hidden=true;
    const body={title:$('hwTitle').value.trim(),text:$('hwText').value.trim(),day:$('hwDay').value,time:$('hwTime').value,late:$('hwLate').checked,team:$('hwTeam').checked,...(h?{id:h.id}:{})};
    if(body.title.length<2)return say('請寫作業主題（至少兩個字）。','hwTitle');
    if(!body.day||!body.time)return say('請選擇截止的日期和時間。',body.day?'hwTime':'hwDay');
    busy(e.currentTarget.querySelector('[type=submit]'),async()=>{
      try{const r=await api('hwSave',body);hwPut(r);H.open=r.id;close();hwPaint();window.scrollTo(0,0);toast(h?'已儲存':'已公布，同學打開課堂頁面就看得到');}
      catch(error){if(err.isConnected)say(error.message);}});
  });
}
function hwRemind(h){
  const line=h.missing.filter(p=>!p.mail).length;
  const close=sheet(`<h3 id="sheetTitle">提醒還沒交的同學</h3><p class="hint">一人一則，私下提醒，群組裡看不到。有設定信箱的寄信，其他人傳 LINE 私訊${line?'（一人用掉一則訊息額度）':''}。</p>
    <div id="hwPeople">${h.missing.map(p=>`<label class="radio"><input type="checkbox" value="${p.person}" checked><span class="grow">${esc(p.who)}<span class="meta num">${p.mail?'寄信':'LINE 私訊'}${p.reminded?`・${hwAt(p.reminded)} 提醒過`:''}</span></span></label>`).join('')}</div>
    <p class="err" id="hwRemindErr" role="alert" hidden></p>
    <div class="row"><button type="button" class="btn" data-close>取消</button><button type="button" class="btn primary" id="hwRemindGo">送出提醒</button></div>`);
  const picked=()=>[...$('hwPeople').querySelectorAll('input')].filter(i=>i.checked).map(i=>Number(i.value));
  $('hwPeople').addEventListener('change',()=>{$('hwRemindGo').disabled=!picked().length;});
  $('hwRemindGo').addEventListener('click',e=>busy(e.currentTarget,async()=>{
    const err=$('hwRemindErr');err.hidden=true;
    try{
      const r=await api('hwRemind',{id:h.id,people:picked()});close();
      toast(`已提醒 ${r.mailed+r.lined} 位同學`);
      if(r.unreached.length)sheet(`<h3 id="sheetTitle">有 ${r.unreached.length} 位沒有提醒到</h3><p>${r.unreached.map(esc).join('、')}</p>
        <p class="hint">他們可能還沒有填信箱，所以通知不到。可以請他們在課堂頁「我的」填上信箱。</p><div class="row"><button type="button" class="btn" data-close>知道了</button></div>`);
      if(S.tab==='hand')VIEW.hand();
    }catch(error){if(err.isConnected){err.textContent=error.message;err.hidden=false;}}
  }));
}
function hwRemove(h){
  const close=sheet(`<h3 id="sheetTitle">刪除「${esc(h.title)}」？</h3><p class="hint">這份作業會從頁面消失，同學不能再交。已經交的檔案會留在雲端資料夾裡。</p>
    <div class="row"><button type="button" class="btn" data-close>取消</button><button type="button" class="btn primary" id="hwRemoveGo">刪除</button></div>`);
  $('hwRemoveGo').addEventListener('click',e=>busy(e.currentTarget,async()=>{
    try{await api('hwRemove',{id:h.id});H.list=H.list.filter(x=>x!==h);H.open='';close();hwPaint();toast('已刪除，檔案還在雲端資料夾');}catch(error){toast(error.message,'alert');}}));
}

// ---------- the student ----------
function hwStudent(){
  main.innerHTML=`${subhead('<button type="button" class="btn" data-hw="me">← 返回我的</button>','作業')}
    ${H.list.length?H.list.map(hwCard).join(''):empty('目前沒有作業。')}
    <p class="hint">你交的檔案只有老師看得到，不會出現在群組裡。</p>`;
}
function hwFiles(h,files,canDrop){
  return files.map(f=>`<div class="filebox">${ic('file')}<span>${esc(f.name)}<span class="meta num">${hwSize(f.size)}・${hwAt(f)} 上傳</span></span>${canDrop?`<button type="button" class="linkbtn" data-hw="drop" data-id="${h.id}" data-file="${f.id}" aria-label="移除 ${esc(f.name)}">移除</button>`:''}</div>`).join('');
}
function hwFeedbackBox(note,noteAt){
  if(!note)return '';
  return `<div class="hw-feedback"><div class="hw-feedback-head"><b>💬 老師的回饋</b>${noteAt?`<span class="meta num">${hwAt(noteAt)}</span>`:''}</div><div class="text" style="margin-top:4px;font-size:15px">${esc(note)}</div></div>`;
}
function hwShowcaseWall(h){
  if(!h.showcase?.length)return '';
  return `<div class="hw-showcase"><div class="hw-sc-title"><b>🌟 佳作觀摩</b><span class="meta num">${h.showcase.length} 份</span></div>
    ${h.showcase.map(sc=>`<div class="hw-sc-item">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b>${esc(sc.label)}</b>${sc.mine?'<span class="tag ok">你的作品</span>':''}</div>
      ${sc.note?`<p class="hint" style="margin:4px 0 0;color:var(--ink)">老師推薦：${esc(sc.note)}</p>`:''}
      ${sc.files.map(f=>`<div class="filebox" style="margin-top:6px">${ic('file')}<span>${esc(f.name)}<span class="meta num">${hwSize(f.size)}</span></span>
        <button type="button" class="btn" data-hw="scfile" data-id="${h.id}" data-sc="${esc(sc.id)}" data-file="${esc(f.id)}">查看</button></div>`).join('')}
      ${sc.link?`<div class="text" style="font-size:14px;margin-top:6px">${linkify(sc.link)}</div>`:''}
    </div>`).join('')}</div>`;
}
function hwCard(h){
  const late=h.by?h.by.late:h.late;
  const state=h.done?(late?'<span class="tag no">遲交</span>':`<span class="tag ok">${ic('ok')}已交</span>`):`<span class="tag ${h.over?'no':'wait'}">${h.over&&!h.by?(h.takes?'已截止，可補交':'未交'):'還沒交'}</span>`;
  const header=`<section class="card" data-hw-card="${h.id}" style="margin-bottom:12px"><div style="display:flex;gap:12px;align-items:flex-start"><b class="grow" style="overflow-wrap:anywhere">${esc(h.title)}</b>${state}</div>
    <p class="hint num">${esc(hwDue(h))} 截止</p>${h.text?`<div class="text" style="margin-top:8px">${linkify(h.text)}</div>`:''}
    ${h.mark&&!h.files.length&&!h.link?'<p class="hint">老師已經幫你標為已交。</p>':''}
    `;
  if(h.by)return `${header}<p>${esc(h.by.who)} 把你列為同組，由他代表上傳。</p>
    ${h.by.done?hwFiles(h,h.by.files,false):''}${h.by.link?'<p class="hint">另外交了一個連結</p>':''}
    ${hwFeedbackBox(h.by.note,h.by.noteAt)}
    ${h.takes?`<button type="button" class="linkbtn" data-hw="leave" data-id="${h.id}">退出這一組</button>`:'<p class="hint">已經截止，不能再更改。</p>'}
    ${hwShowcaseWall(h)}</section>`;
  const team=h.team?`<div style="display:flex;align-items:center;gap:8px;margin-top:8px"><span class="grow" style="overflow-wrap:anywhere">成員：${h.mates.length?'我、'+h.mates.map(p=>esc(p.who)).join('、'):'只有我'}</span>
    ${h.takes?`<button type="button" class="linkbtn" data-hw="team" data-id="${h.id}">設定成員</button>`:''}</div>
    <p class="hint">分組作業同組一人上傳就好，上傳的人在這裡把組員選進來。</p>`:'';
  const consent=(h.files.length||h.link)?`<label class="radio hw-consent"><input type="checkbox" data-hw-consent="${h.id}" ${h.shareOk?'checked':''}>
    <span>若被老師選為佳作，我同意分享這份作品給全班觀摩${h.team?'（請先確認組員都同意）':''}。<small class="meta" style="display:block">隨時可取消，取消後觀摩檔會立刻下架。換掉或移除檔案、改連結，原本的觀摩也會下架，要由老師重新選。請先確認檔案內不含私人個資。</small></span></label>`:'';
  return `${header}${team}${hwFiles(h,h.files,h.takes)}
    ${h.link?`<div class="filebox"><span>${linkify(h.link)}</span>${h.takes?`<button type="button" class="linkbtn" data-hw="unlink" data-id="${h.id}" aria-label="移除連結">移除</button>`:''}</div>`:''}
    ${consent}${hwFeedbackBox(h.note,h.noteAt)}
    ${h.takes?`<input type="file" multiple class="sr" tabindex="-1" aria-hidden="true" id="hwFile-${h.id}" data-hw-file="${h.id}">
      <div style="display:flex;gap:8px;margin-top:12px"><button type="button" class="btn${h.done?'':' primary'} grow" data-hw="pick" data-id="${h.id}" style="flex:1">${ic('plus')}${h.files.length?'再加檔案':'選檔案上傳'}</button><button type="button" class="btn" data-hw="link" data-id="${h.id}">貼連結</button></div>
      <p class="hint" role="status" id="hwStatus-${h.id}">每個檔案 ${H.mb} MB 以內。同名的檔案會換成新的。</p>`:'<p class="hint">已經截止，不能再更改。</p>'}
    ${hwShowcaseWall(h)}</section>`;
}
async function hwTeam(h){
  let people,suggestedGroup;
  try{({people,suggestedGroup}=await api('hwPeople',{id:h.id}));}
  catch(error){toast(error.message,'alert');return;}
  if(S.tab!=='hand'||hwGet(h.id)!==h)return;
  const close=sheet(`<h3 id="sheetTitle">設定成員</h3>${people.length?`<p class="hint">選同組的同學，最多 9 位。</p>
    ${suggestedGroup&&suggestedGroup.people?.length?`<button type="button" class="btn block" id="hwTeamFill" style="margin-bottom:10px">👥 一鍵帶入「${esc(suggestedGroup.name)}」的組員</button>`:''}
    <div id="hwMates">${people.map(p=>{
      const reason={own:'已經自己交了',other:'已經在別組'}[p.state];
      return `<label class="radio"><input type="checkbox" value="${p.person}" ${p.state==='mine'?'checked':reason?'disabled':''}><span class="grow">${esc(p.who)}${reason?`<span class="meta">${reason}</span>`:''}</span></label>`;
    }).join('')}</div>`:empty('名單上還沒有其他同學。')}
    <p class="err" id="hwTeamErr" role="alert" hidden></p>
    <div class="row"><button type="button" class="btn" data-close>${people.length?'取消':'知道了'}</button>${people.length?'<button type="button" class="btn primary" id="hwTeamGo">儲存</button>':''}</div>`);
  if(!people.length)return;
  if($('hwTeamFill'))$('hwTeamFill').addEventListener('click',()=>{
    const want=new Set(suggestedGroup.people);let added=0,skipped=0;
    for(const box of $('hwMates').querySelectorAll('input')){
      const pid=Number(box.value);
      if(!want.has(pid))continue;
      if(box.disabled){skipped++;continue;}
      box.checked=true;added++;
    }
    toast(skipped?`已勾選 ${added} 位，另有 ${skipped} 位已自交或在別組`:`已帶入「${suggestedGroup.name}」的 ${added} 位組員`);
  });
  $('hwTeamGo').addEventListener('click',e=>busy(e.currentTarget,async()=>{
    const err=$('hwTeamErr'),picked=[...$('hwMates').querySelectorAll('input:checked')].map(i=>Number(i.value));err.hidden=true;
    try{
      const r=await api('hwTeam',{id:h.id,people:picked});hwPut(r);close();hwCount();hwPaint();
      toast('成員已更新'+(r.files.length||r.link?await hwReceipt(h.id):''));
    }catch(error){if(err.isConnected){err.textContent=error.message;err.hidden=false;}}
  }));
}
function hwLeave(h){
  const close=sheet(`<h3 id="sheetTitle">退出這一組？</h3><p class="hint">退出後這份作業會變回你自己交。</p>
    <div class="row"><button type="button" class="btn" data-close>取消</button><button type="button" class="btn primary" id="hwLeaveGo">退出這一組</button></div>`);
  $('hwLeaveGo').addEventListener('click',e=>busy(e.currentTarget,async()=>{
    try{hwPut(await api('hwLeave',{id:h.id}));close();hwCount();hwPaint();toast('已退出這一組');}
    catch(error){toast(error.message,'alert');}
  }));
}
const hwRead=file=>new Promise((ok,fail)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=()=>fail(new Error('讀不到「'+file.name+'」，請重新選一次。'));r.readAsDataURL(file);});
async function hwUpload(id,files){
  const card=main.querySelector(`[data-hw-card="${id}"]`),status=text=>{const el=$('hwStatus-'+id);if(el)el.textContent=text;};
  const buttons=card?[...main.querySelectorAll('button')]:[];buttons.forEach(b=>{b.disabled=true;});
  let sent=0;const failed=[];
  for(const [i,file] of files.entries()){
    status(`正在上傳第 ${i+1}／${files.length} 個：${file.name}，請先不要離開這一頁…`);
    try{
      if(!file.size)throw new Error('「'+file.name+'」是空的檔案。');
      if(file.size>H.mb*1048576)throw new Error(`「${file.name}」超過 ${H.mb} MB，請先放到雲端硬碟，再貼分享連結。`);
      hwPut(await api('hwUpload',{id,name:file.name,type:file.type,data:await hwRead(file)}));sent++;
    }catch(error){failed.push(error.message.includes(file.name)?error.message:'「'+file.name+'」'+error.message);}
  }
  if(asTeacher())return;
  hwCount();
  if(S.tab==='hand')hwPaint();
  const mailed=sent?await hwReceipt(id):'';
  if(sent&&!failed.length)toast(`已交 ${sent} 個檔案${mailed}`);
  if(failed.length)sheet(`<h3 id="sheetTitle">有 ${failed.length} 個檔案沒有上傳成功</h3>${sent?`<p class="hint">另外 ${sent} 個已經交了${mailed}。</p>`:''}<ul>${failed.map(t=>`<li style="overflow-wrap:anywhere">${esc(t)}</li>`).join('')}</ul><div class="row"><button type="button" class="btn" data-close>知道了</button></div>`);
}
// One letter for the whole batch, listing what the server has. The work is in either way.
async function hwReceipt(id){
  try{const r=await api('hwReceipt',{id});return {sent:'，確認信寄到你的信箱了（沒看到就找找垃圾信件匣）',none:'。在「我的信箱」設定信箱，下次會收到確認信',failed:'，但確認信沒有寄出去'}[r.mail]||'';}
  catch(error){return '';}
}
function hwLink(h){
  const close=sheet(`<h3 id="sheetTitle">貼作業連結</h3><form id="hwLinkForm" novalidate><label class="f" for="hwUrl">網址</label>
    <input class="t" id="hwUrl" type="url" inputmode="url" maxlength="500" placeholder="https://" value="${esc(h.link)}" aria-describedby="hwUrlHelp">
    <p class="hint" id="hwUrlHelp">雲端硬碟的檔案，記得把共用設定改成老師打得開。</p><p class="err" id="hwUrlErr" role="alert" hidden></p>
    <div class="row"><button type="button" class="btn" data-close>取消</button><button type="submit" class="btn primary">交出連結</button></div></form>`);
  $('hwLinkForm').addEventListener('submit',e=>{
    e.preventDefault();const url=$('hwUrl').value.trim(),err=$('hwUrlErr');
    if(!/^https?:\/\/\S+\.\S+$/i.test(url)){err.textContent='請貼上完整的網址，開頭是 https://。';err.hidden=false;$('hwUrl').focus();return;}
    busy(e.currentTarget.querySelector('[type=submit]'),async()=>{
      try{hwPut(await api('hwLink',{id:h.id,url}));close();hwCount();hwPaint();toast('已交出連結'+await hwReceipt(h.id));}
      catch(error){if(err.isConnected){err.textContent=error.message;err.hidden=false;}}});
  });
}
function hwTake(h,file){
  const close=sheet(`<h3 id="sheetTitle">移除${file?'「'+esc(file.name)+'」':'連結'}？</h3><p class="hint">移除後老師就看不到了。${h.files.length+(h.link?1:0)===1?(h.mates?.length?'這份作業會變回還沒交，同組的同學也是。':'這份作業會變回還沒交。'):''}</p>
    <div class="row"><button type="button" class="btn" data-close>取消</button><button type="button" class="btn primary" id="hwTakeGo">移除</button></div>`);
  $('hwTakeGo').addEventListener('click',e=>busy(e.currentTarget,async()=>{
    try{hwPut(await (file?api('hwDrop',{id:h.id,file:file.id}):api('hwLink',{id:h.id,url:''})));close();hwCount();hwPaint();toast('已移除');}catch(error){toast(error.message,'alert');}}));
}

// ---------- events ----------
main.addEventListener('change',async e=>{
  if(e.target.dataset&&e.target.dataset.hwConsent){
    const box=e.target,id=box.dataset.hwConsent,on=box.checked;box.disabled=true;
    try{hwPut(await api('hwConsent',{id,on}));hwPaint();toast(on?'已勾選同意觀摩（之後隨時可以取消）':'已取消觀摩同意');}
    catch(error){box.checked=!on;toast(error.message,'alert');}
    finally{box.disabled=false;}
    return;
  }
  const id=e.target.dataset&&e.target.dataset.hwFile;if(!id)return;
  const files=[...e.target.files];e.target.value='';if(files.length)hwUpload(id,files);
});
main.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if('hwEnter' in t.dataset)return hwEnter();
  const what=t.dataset.hw;if(!what)return;
  if(what==='me'){S.tab='me';render();return;}
  if(what==='new')return hwForm(null);
  if(what==='back'){H.open='';hwPaint();window.scrollTo(0,0);return;}
  const h=hwGet(t.dataset.id);if(!h)return;
  if(what==='open'){H.open=h.id;hwPaint();window.scrollTo(0,0);main.focus({preventScroll:true});}
  else if(what==='edit')hwForm(h);
  else if(what==='remove')hwRemove(h);
  else if(what==='remind')hwRemind(h);
  else if(what==='score'){const p=h.done.find(x=>x.person===+t.dataset.who);if(p)hwScore(h,p);}
  else if(what==='showcase'){const p=h.done.find(x=>x.person===+t.dataset.who);if(p)hwShowcaseDialog(h,p);}
  else if(what==='scfile')busy(t,async()=>{try{hwGo((await api('hwShowcaseOpen',{id:h.id,item:t.dataset.sc,file:t.dataset.file})).url);}catch(error){toast(error.message,'alert');}});
  else if(what==='mark'||what==='unmark')busy(t,async()=>{try{hwPut(await api('hwMark',{id:h.id,person:+t.dataset.who,on:what==='mark'}));hwPaint();}catch(error){toast(error.message,'alert');}});
  else if(what==='folder'||what==='file')busy(t,async()=>{try{hwGo((await api('hwOpen',{id:h.id,...(what==='file'?{file:t.dataset.file}:{})})).url);}catch(error){toast(error.message,'alert');}});
  else if(what==='copy'){
    const url=CFG.liffId?`https://liff.line.me/${CFG.liffId}?c=${auth.course||'demo'}&tab=hand`:location.href;
    navigator.clipboard.writeText(`【作業】${h.title}\n截止：${hwDue(h)}\n${h.text?h.text+'\n':''}${h.team?'可以分組交，同組一人代表上傳，記得設定成員。\n':''}上傳：${url}`).then(()=>toast('已複製，可以貼到群組'),()=>toast('沒辦法自動複製，請稍後再試','alert'));
  }
  else if(what==='team')busy(t,()=>hwTeam(h));
  else if(what==='leave')hwLeave(h);
  else if(what==='pick')$('hwFile-'+h.id).click();
  else if(what==='link')hwLink(h);
  else if(what==='unlink')hwTake(h,null);
  else if(what==='drop')hwTake(h,h.files.find(f=>f.id===t.dataset.file));
});

// ---------- demo ----------
function demoHwData(){
  if(demo.hw)return demo.hw;
  const f=(id,name,size,day,late)=>({id,name,size,day:taipei(day),time:'21:10',late:!!late});
  const none={files:[],link:'',mark:false};
  return demo.hw=[
    {id:'h1',title:'期末專題企劃書',team:true,text:'說明研究問題、方法與預期成果。\nPDF，5 頁以內。',day:taipei(6),time:'23:59',late:true,
      subs:{陳語彤:{...none},林柏宇:{...none,team:[3],files:[f('f1','企劃書.pdf',1840000,0)]},王子晴:{...none,link:'https://example.com/plan'},張家豪:{...none},李宜蓁:{...none,mark:true},黃品叡:{...none}},reminded:{張家豪:{day:taipei(-1),time:'09:00'}}},
    {id:'h2',title:'訪談逐字稿',text:'',day:taipei(-3),time:'12:00',late:true,
      subs:{陳語彤:{...none,files:[f('f2','逐字稿.docx',42000,-4)],note:'時間碼標得很清楚，追問的切入點也很到位！',noteAt:{day:taipei(-1),time:'15:20'},shareOk:true,showcase:{id:'sc1',anon:true,note:'時間碼標示清楚，追問層次很值得參考！'}},林柏宇:{...none,files:[f('f3','第三組逐字稿.docx',51000,-2,true)]},王子晴:{...none,files:[f('f4','逐字稿.pdf',90000,-4)],shareOk:true},張家豪:{...none},李宜蓁:{...none,files:[f('f5','稿.pdf',90000,-5)]},黃品叡:{...none,files:[f('f6','稿.pdf',90000,-5)]}},reminded:{}}];
}
const demoHwBase=h=>{const over=h.day+h.time<new Date(Date.now()+8*3600e3).toISOString().slice(0,16).replace('T','');return {id:h.id,title:h.title,text:h.text,due:{day:h.day,time:h.time},late:h.late,over,takes:h.late||!over};};
const demoHwSub=s=>({files:s.files,link:s.link,mark:s.mark,late:s.files.some(f=>f.late)});
const demoHwDone=s=>!!(s&&(s.files.length||s.link||s.mark));
// Keep the original key when the demo student changes their nickname.
const demoHwKey=person=>person===3?'陳語彤':DEMO_PEOPLE[person-3];
const demoHwMe=h=>h.subs[demoHwKey(3)]||(h.subs[demoHwKey(3)]={files:[],link:'',mark:false});
const demoHwRoster=()=>DEMO_PEOPLE.map((who,i)=>({person:i+3,who}));
const demoHwOwn=(h,person)=>{const s=h.subs[demoHwKey(person)];return !!(s?.files.length||s?.link);};
const demoHwMates=(h,s)=>h.team?demoHwRoster().filter(p=>s?.team?.includes(p.person)&&!demoHwOwn(h,p.person)):[];
const demoHwRep=(h,person)=>h.team&&!demoHwOwn(h,person)&&demoHwRoster().find(p=>h.subs[demoHwKey(p.person)]?.team?.includes(person));
function demoHwTeacher(h){
  const done=[],missing=[];
  for(const p of demoHwRoster()){
    const s=h.subs[demoHwKey(p.person)],rep=demoHwRep(h,p.person);
    if(rep&&demoHwDone(h.subs[demoHwKey(rep.person)]))continue;
    if(demoHwDone(s))done.push({...p,score:s.score??null,note:s.note||'',noteAt:s.noteAt||null,mail:p.person%3!==2,shareOk:!!s.shareOk,showcase:s.shareOk&&s.showcase?{anon:s.showcase.anon,note:s.showcase.note}:null,...demoHwSub(s),...(h.team?{mates:demoHwMates(h,s)}:{})});
    else missing.push({...p,mail:p.person%3!==2,reminded:h.reminded[p.who]||null});
  }
  const all=DEMO_PEOPLE.length;
  return {...demoHwBase(h),team:!!h.team,done,missing,count:{done:all-missing.length,all}};
}
function demoHwShowcase(h){
  const list=[];let idx=0;
  for(const p of demoHwRoster()){
    const s=h.subs[demoHwKey(p.person)];
    if(!s||!s.shareOk||!s.showcase)continue;
    idx++;
    list.push({id:s.showcase.id,label:s.showcase.anon?`佳作 #${idx}`:p.who,anon:s.showcase.anon,note:s.showcase.note||'',
      files:s.files.map((f,i)=>({id:f.id,name:s.showcase.anon?`佳作_檔案${i+1}${f.name.slice(f.name.lastIndexOf('.'))}`:f.name,size:f.size})),
      link:s.link||'',mine:p.person===3});
  }
  return list;
}
function demoHwStudent(h){
  const s=demoHwMe(h),sc=demoHwShowcase(h),mine={...demoHwBase(h),done:demoHwDone(s),shareOk:!!s.shareOk,showcased:!!(s.shareOk&&s.showcase),...demoHwSub(s),...(s.note?{note:s.note,noteAt:s.noteAt||null}:{}),...(sc.length?{showcase:sc}:{})};
  if(!h.team)return mine;
  mine.team=true;mine.mates=demoHwMates(h,s);
  const rep=demoHwRep(h,3);
  if(rep){
    const sub=h.subs[demoHwKey(rep.person)],last=sub.files.at(-1);
    mine.by={who:rep.who,mates:demoHwMates(h,sub).filter(p=>p.person!==3).map(p=>p.who),done:demoHwDone(sub),
      files:sub.files.map(({id,...f})=>f),link:!!sub.link,late:demoHwSub(sub).late,at:last?{day:last.day,time:last.time}:null,
      ...(sub.note?{note:sub.note,noteAt:sub.noteAt||null}:{})};
    mine.done=mine.done||mine.by.done;
  }
  return mine;
}
function demoHwPeople(h){
  return demoHwRoster().slice(1).map(p=>{
    const s=h.subs[demoHwKey(p.person)],rep=demoHwRep(h,p.person);
    return {...p,state:demoHwOwn(h,p.person)?'own':rep?.person===3?'mine':rep||demoHwMates(h,s).length?'other':''};
  });
}
const demoHwInfo=teacher=>teacher?{open:1}:{todo:demoHwData().map(demoHwStudent).filter(h=>h.takes&&!h.done).map(h=>({id:h.id,title:h.title,due:h.due,over:h.over}))};
function demoHw(action,b){
  const list=demoHwData(),h=list.find(x=>x.id===b.id),teacher=demo.teacher&&!b.asStudent;
  const teamAction=['hwPeople','hwTeam','hwLeave'].includes(action);
  if(teamAction||['hwUpload','hwLink','hwDrop'].includes(action)){
    if(!demoHwBase(h).takes)throw new Error('這份作業已經截止，不能再更改了。有需要的話請戳老師。');
    if(teamAction&&!h.team)throw new Error('這份作業沒有開放分組。');
    const rep=demoHwRep(h,3);
    if(rep&&action==='hwTeam')throw new Error(`你已經在 ${rep.who} 這一組，要自己當代表請先退出。`);
    if(rep&&(action==='hwUpload'||(action==='hwLink'&&b.url)))throw Object.assign(new Error(`你已經在 ${rep.who} 這一組，由他代表上傳。要自己交請先退出這一組。`),{code:'in_team'});
  }
  switch(action){
    case 'hwPeople':{
      const out={people:demoHwPeople(h)};
      const g=demo.groups?.groups?.find(x=>x.members.some(m=>m.person===3));
      if(g)out.suggestedGroup={name:g.name,people:g.members.filter(m=>m.person!==3).map(m=>m.person)};
      return out;
    }
    case 'hwTeam':{
      const people=demoHwPeople(h);
      if(b.people.length>9)throw new Error('最多可以選 9 位組員。');
      for(const person of b.people){
        const p=people.find(x=>x.person===person);
        if(!p)throw new Error('找不到這位成員。');
        if(p.state==='own')throw new Error(`${p.who} 已經自己交了，不能加進這一組。`);
        if(p.state==='other')throw new Error(`${p.who} 已經在別組了。`);
      }
      demoHwMe(h).team=[...new Set(b.people)];return demoHwStudent(h);
    }
    case 'hwLeave':Object.values(h.subs).forEach(s=>{if(s.team)s.team=s.team.filter(p=>p!==3);});return demoHwStudent(h);
    case 'hwList':return {hw:[...list].sort((a,c)=>(c.day+c.time).localeCompare(a.day+a.time)).map(teacher?demoHwTeacher:demoHwStudent),mb:20,max:10};
    case 'hwSave':{const x=h||{id:'h'+Date.now(),subs:{},reminded:{}};Object.assign(x,{title:b.title,text:b.text,day:b.day,time:b.time,late:b.late,team:b.team===true});if(!h)list.push(x);return demoHwTeacher(x);}
    case 'hwRemove':list.splice(list.indexOf(h),1);return {removed:true};
    case 'hwMark':{const who=demoHwKey(b.person);(h.subs[who]=h.subs[who]||{files:[],link:'',mark:false}).mark=b.on;return demoHwTeacher(h);}
    case 'hwScore':h.subs[demoHwKey(b.person)].score=b.score;return demoHwTeacher(h);
    case 'hwConsent':{const s=demoHwMe(h);s.shareOk=!!b.on;if(!s.shareOk)delete s.showcase;return demoHwStudent(h);}
    case 'hwShowcase':{const s=h.subs[demoHwKey(b.person)];if(b.on){if(!s.shareOk)throw Object.assign(new Error('這位同學還沒勾選同意分享觀摩。'),{code:'no_consent'});s.showcase={id:'sc'+Date.now(),anon:b.anon!==false,note:String(b.note||'').trim()};}else delete s.showcase;return demoHwTeacher(h);}
    case 'hwShowcaseOpen':return {url:'https://drive.google.com/'};
    case 'hwFeedback':{
      const sub=h.subs[demoHwKey(b.person)];
      if('score' in b)sub.score=b.score;
      sub.note=String(b.note||'').trim();
      sub.noteAt=sub.note?{day:taipei(0),time:'10:05'}:null;
      return {hw:demoHwTeacher(h),mail:{sent:sub.note&&b.notify?1:0,none:0,failed:0}};
    }
    case 'hwOpen':return {url:'https://drive.google.com/'};
    case 'hwRemind':b.people.forEach(p=>{h.reminded[DEMO_PEOPLE[p-3]]={day:taipei(0),time:'10:05'};});return {mailed:b.people.length,lined:0,unreached:[]};
    case 'hwUpload':{const s=demoHwMe(h);s.files=s.files.filter(f=>f.name!==b.name).concat({id:'f'+Date.now()+b.name.length,name:b.name,size:Math.round(b.data.length*3/4),day:taipei(0),time:'10:05',late:demoHwBase(h).over});return demoHwStudent(h);}
    case 'hwDrop':{const s=demoHwMe(h);s.files=s.files.filter(f=>f.id!==b.file);return demoHwStudent(h);}
    case 'hwReceipt':return {mail:demo.mail&&demo.mail.email?'sent':'none'};
    case 'hwLink':demoHwMe(h).link=b.url;return demoHwStudent(h);
  }
}
