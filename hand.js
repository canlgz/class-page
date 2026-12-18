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
async function hwTeacherLoad(){
  const row=$('hwHome'),hint=row?.querySelector?.('.hint');if(!hint||!S.info.hw?.open)return;
  try{
    const r=await api('hwList');if($('hwHome')!==row)return;
    const open=r.hw.filter(h=>h.takes),late=open.filter(h=>h.over&&h.missing.length&&(Date.parse(today)-Date.parse(h.due.day))/864e5<=14),next=open.filter(h=>!h.over).at(-1);
    if(late.length)hint.textContent=late.length>1?`${late.length} 份截止了還沒收齊`:`「${late[0].title}」截止了，還有 ${late[0].missing.length} 人沒交`;
    else if(next)hint.textContent=`「${next.title}」已交 ${next.done.length}／${next.done.length+next.missing.length}，${todoDay(next.due.day)}截止`;
    row.classList.toggle('is-due',!!late.length);homeDue();
  }catch(error){if($('hwHome')===row)hint.textContent='暫時讀不到誰交了，點進去再試';}
}
// After handing in or taking back, the strip follows without asking the server again.
function hwCount(){S.info.hw={todo:H.list.filter(h=>h.takes&&!h.done&&(!h.over||(Date.parse(today)-Date.parse(h.due.day))/864e5<=14)).map(h=>({id:h.id,title:h.title,due:h.due,over:h.over})).reverse()};hwNotice();}

const handBefore=VIEW.hand;
VIEW.hand=async function(){
  if(!S.info.hw)return handBefore();
  const mine=++seq,t=asTeacher();skeleton(main,[48,96,96]);
  try{
    const r=await api('hwList');if(mine!==seq||S.tab!=='hand')return;
    H.list=r.hw;H.mb=r.mb||H.mb;H.max=r.max||H.max;if(!t)hwCount();hwPaint();
  }catch(error){if(mine!==seq)return;main.removeAttribute('aria-busy');main.innerHTML=problem(error,'view');}
};
function hwPaint(){if(S.tab!=='hand')return;main.removeAttribute('aria-busy');if(!asTeacher())return hwStudent();H.open&&hwGet(H.open)?hwDetail(hwGet(H.open)):hwTeacher();}

// ---------- the teacher ----------
function hwTeacher(){
  H.open='';
  main.innerHTML=`<button type="button" class="btn primary block" data-hw="new">${ic('plus')}出作業</button>
    ${H.list.length?`<ul class="list" style="margin-top:16px">${H.list.map(h=>`<li><button type="button" class="rowbtn" data-hw="open" data-id="${h.id}">
      <div class="grow"><div style="overflow-wrap:anywhere"><b>${esc(h.title)}</b></div><div class="meta"><span class="num">${esc(hwDue(h))} 截止${h.over?'（已過）':''}</span></div></div>
      <span class="tag ${!h.missing.length?'ok':h.over?'no':'wait'} num">已交 ${h.done.length}／${h.done.length+h.missing.length}</span></button></li>`).join('')}</ul>`
      :empty('還沒有作業。出一份作業，同學就能在課堂頁面上傳。')}
    <p class="hint">同學上傳的檔案只有你看得到，會放進這門課雲端資料夾裡的「作業」，不會出現在群組。</p>`;
}
function hwHanded(h,p){
  const files=p.files.map(f=>`<div class="filebox">${ic('file')}<span>${esc(f.name)}<span class="meta num">${hwSize(f.size)}・${hwAt(f)}</span></span><button type="button" class="btn" data-hw="file" data-id="${h.id}" data-file="${f.id}" aria-label="打開 ${esc(p.who)} 的 ${esc(f.name)}">打開</button></div>`).join('');
  const only=p.mark&&!p.files.length&&!p.link;
  return `<li><div class="grow"><b>${esc(p.who)}</b>${only?'<div class="meta">你標為已交</div>':''}${files}${p.link?`<div class="text" style="font-size:14px;margin-top:4px">${linkify(p.link)}</div>`:''}</div>
    ${only?`<button type="button" class="linkbtn" data-hw="unmark" data-id="${h.id}" data-who="${p.person}">取消</button>`:`<span class="tag ${p.late?'no':'ok'}">${p.late?'遲交':ic('ok')+'已交'}</span>`}</li>`;
}
function hwDetail(h){
  main.innerHTML=`${subhead('<button type="button" class="btn" data-hw="back">← 所有作業</button>',esc(h.title))}
    <div class="card"><div class="num"><b>${esc(hwDue(h))} 截止</b></div><p class="hint">${h.late?'截止後可以補交，會標示遲交。':'截止後不能再交。'}</p>
      ${h.text?`<div class="text" style="margin-top:8px">${linkify(h.text)}</div>`:''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">
        <button type="button" class="btn" data-hw="folder" data-id="${h.id}">${ic('folder')}開資料夾</button><button type="button" class="btn" data-hw="copy" data-id="${h.id}">複製公告</button>
        <button type="button" class="btn" data-hw="edit" data-id="${h.id}">${ic('edit')}修改</button><button type="button" class="btn" data-hw="remove" data-id="${h.id}">刪除</button></div></div>
    <h2>還沒交（${h.missing.length}）</h2>
    ${h.missing.length?`${h.takes?`<button type="button" class="btn primary block" style="margin-bottom:12px" data-hw="remind" data-id="${h.id}">${ic('send')}提醒還沒交的同學</button>`:''}
      <ul class="list">${h.missing.map(p=>`<li><div class="grow"><b>${esc(p.who)}</b>${p.reminded?`<div class="meta num">${hwAt(p.reminded)} 提醒過</div>`:''}</div><button type="button" class="linkbtn" data-hw="mark" data-id="${h.id}" data-who="${p.person}" aria-label="把 ${esc(p.who)} 標為已交">標為已交</button></li>`).join('')}</ul>
      <p class="hint">交紙本，或由組員代傳的同學，可以標為已交。名單是這學期在群組發言過的人。</p>`:empty(h.done.length?'全部都交了 🎉':'名單上還沒有學生。')}
    <h2>已交（${h.done.length}）</h2>${h.done.length?`<ul class="list">${h.done.map(p=>hwHanded(h,p)).join('')}</ul>`:empty('還沒有人交。')}`;
}
function hwForm(h){
  const close=sheet(`<h3 id="sheetTitle">${h?'修改作業':'出作業'}</h3><form id="hwForm" novalidate>
    <label class="f" for="hwTitle">主題</label><input class="t" id="hwTitle" maxlength="60" autocomplete="off" value="${esc(h?h.title:'')}">
    <label class="f" for="hwText">說明（要交什麼、格式、評分重點）</label><textarea class="t" id="hwText" maxlength="2000" style="min-height:120px">${esc(h?h.text:'')}</textarea>
    <div class="schedule-times"><div><label class="f" for="hwDay">截止日期</label><input class="t" type="date" id="hwDay" value="${h?h.due.day:taipei(7)}"></div>
      <div><label class="f" for="hwTime">時間</label><input class="t" type="time" id="hwTime" value="${h?h.due.time:'23:59'}"></div></div>
    <label class="radio"><input type="checkbox" id="hwLate" ${!h||h.late?'checked':''}><span>截止後還可以補交（會標示遲交）</span></label>
    <p class="err" id="hwErr" role="alert" hidden></p>
    <div class="row"><button type="button" class="btn" data-close>取消</button><button type="submit" class="btn primary">${h?'儲存':'公布作業'}</button></div></form>`);
  $('hwForm').addEventListener('submit',e=>{
    e.preventDefault();const err=$('hwErr'),say=(text,field)=>{err.textContent=text;err.hidden=false;if(field)$(field).focus();};err.hidden=true;
    const body={title:$('hwTitle').value.trim(),text:$('hwText').value.trim(),day:$('hwDay').value,time:$('hwTime').value,late:$('hwLate').checked,...(h?{id:h.id}:{})};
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
function hwCard(h){
  const state=h.done?(h.late?'<span class="tag no">遲交</span>':`<span class="tag ok">${ic('ok')}已交</span>`):`<span class="tag ${h.over?'no':'wait'}">${h.over?(h.takes?'已截止，可補交':'未交'):'還沒交'}</span>`;
  return `<section class="card" data-hw-card="${h.id}" style="margin-bottom:12px"><div style="display:flex;gap:12px;align-items:flex-start"><b class="grow" style="overflow-wrap:anywhere">${esc(h.title)}</b>${state}</div>
    <p class="hint num">${esc(hwDue(h))} 截止</p>${h.text?`<div class="text" style="margin-top:8px">${linkify(h.text)}</div>`:''}
    ${h.mark&&!h.files.length&&!h.link?'<p class="hint">老師已經幫你標為已交。</p>':''}
    ${h.files.map(f=>`<div class="filebox">${ic('file')}<span>${esc(f.name)}<span class="meta num">${hwSize(f.size)}・${hwAt(f)} 上傳</span></span>${h.takes?`<button type="button" class="linkbtn" data-hw="drop" data-id="${h.id}" data-file="${f.id}" aria-label="移除 ${esc(f.name)}">移除</button>`:''}</div>`).join('')}
    ${h.link?`<div class="filebox"><span>${linkify(h.link)}</span>${h.takes?`<button type="button" class="linkbtn" data-hw="unlink" data-id="${h.id}" aria-label="移除連結">移除</button>`:''}</div>`:''}
    ${h.takes?`<input type="file" multiple class="sr" tabindex="-1" aria-hidden="true" id="hwFile-${h.id}" data-hw-file="${h.id}">
      <div style="display:flex;gap:8px;margin-top:12px"><button type="button" class="btn${h.done?'':' primary'} grow" data-hw="pick" data-id="${h.id}" style="flex:1">${ic('plus')}${h.files.length?'再加檔案':'選檔案上傳'}</button><button type="button" class="btn" data-hw="link" data-id="${h.id}">貼連結</button></div>
      <p class="hint" role="status" id="hwStatus-${h.id}">每個檔案 ${H.mb} MB 以內。同名的檔案會換成新的。</p>`:'<p class="hint">已經截止，不能再更改。</p>'}</section>`;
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
  const close=sheet(`<h3 id="sheetTitle">移除${file?'「'+esc(file.name)+'」':'連結'}？</h3><p class="hint">移除後老師就看不到了。${h.files.length+(h.link?1:0)===1?'這份作業會變回還沒交。':''}</p>
    <div class="row"><button type="button" class="btn" data-close>取消</button><button type="button" class="btn primary" id="hwTakeGo">移除</button></div>`);
  $('hwTakeGo').addEventListener('click',e=>busy(e.currentTarget,async()=>{
    try{hwPut(await (file?api('hwDrop',{id:h.id,file:file.id}):api('hwLink',{id:h.id,url:''})));close();hwCount();hwPaint();toast('已移除');}catch(error){toast(error.message,'alert');}}));
}

// ---------- events ----------
main.addEventListener('change',e=>{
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
  else if(what==='mark'||what==='unmark')busy(t,async()=>{try{hwPut(await api('hwMark',{id:h.id,person:+t.dataset.who,on:what==='mark'}));hwPaint();}catch(error){toast(error.message,'alert');}});
  else if(what==='folder'||what==='file')busy(t,async()=>{try{hwGo((await api('hwOpen',{id:h.id,...(what==='file'?{file:t.dataset.file}:{})})).url);}catch(error){toast(error.message,'alert');}});
  else if(what==='copy'){
    const url=CFG.liffId?`https://liff.line.me/${CFG.liffId}?c=${auth.course||'demo'}&tab=hand`:location.href;
    navigator.clipboard.writeText(`【作業】${h.title}\n截止：${hwDue(h)}\n${h.text?h.text+'\n':''}上傳：${url}`).then(()=>toast('已複製，可以貼到群組'),()=>toast('沒辦法自動複製，請稍後再試','alert'));
  }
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
    {id:'h1',title:'期末專題企劃書',text:'每人一份，說明研究問題、方法與預期成果。\nPDF，5 頁以內。',day:taipei(6),time:'23:59',late:true,
      subs:{陳語彤:{...none},林柏宇:{...none,files:[f('f1','企劃書.pdf',1840000,0)]},王子晴:{...none,link:'https://example.com/plan'},張家豪:{...none},李宜蓁:{...none,mark:true},黃品叡:{...none}},reminded:{張家豪:{day:taipei(-1),time:'09:00'}}},
    {id:'h2',title:'訪談逐字稿',text:'',day:taipei(-3),time:'12:00',late:true,
      subs:{陳語彤:{...none,files:[f('f2','逐字稿.docx',42000,-4)]},林柏宇:{...none,files:[f('f3','第三組逐字稿.docx',51000,-2,true)]},王子晴:{...none,files:[f('f4','逐字稿.pdf',90000,-4)]},張家豪:{...none},李宜蓁:{...none,files:[f('f5','稿.pdf',90000,-5)]},黃品叡:{...none,files:[f('f6','稿.pdf',90000,-5)]}},reminded:{}}];
}
const demoHwBase=h=>{const over=h.day+h.time<new Date(Date.now()+8*3600e3).toISOString().slice(0,16).replace('T','');return {id:h.id,title:h.title,text:h.text,due:{day:h.day,time:h.time},late:h.late,over,takes:h.late||!over};};
const demoHwSub=s=>({files:s.files,link:s.link,mark:s.mark,late:s.files.some(f=>f.late)});
const demoHwDone=s=>!!(s&&(s.files.length||s.link||s.mark));
const demoHwTeacher=h=>({...demoHwBase(h),done:DEMO_PEOPLE.map((who,i)=>({person:i+3,who})).filter(p=>demoHwDone(h.subs[p.who])).map(p=>({...p,...demoHwSub(h.subs[p.who])})),
  missing:DEMO_PEOPLE.map((who,i)=>({person:i+3,who,mail:i%3!==2,reminded:h.reminded[who]||null})).filter(p=>!demoHwDone(h.subs[p.who]))});
// Demo people are keyed by their first name in the list, so a renamed viewer keeps their work.
const demoHwMe=h=>h.subs[demo.hwMe=demo.hwMe||DEMO_PEOPLE[0]]||(h.subs[demo.hwMe]={files:[],link:'',mark:false});
const demoHwStudent=h=>({...demoHwBase(h),done:demoHwDone(demoHwMe(h)),...demoHwSub(demoHwMe(h))});
const demoHwInfo=teacher=>teacher?{open:1}:{todo:demoHwData().map(demoHwStudent).filter(h=>h.takes&&!h.done).map(h=>({id:h.id,title:h.title,due:h.due,over:h.over}))};
function demoHw(action,b){
  const list=demoHwData(),h=list.find(x=>x.id===b.id),teacher=demo.teacher&&!b.asStudent;
  switch(action){
    case 'hwList':return {hw:[...list].sort((a,c)=>(c.day+c.time).localeCompare(a.day+a.time)).map(teacher?demoHwTeacher:demoHwStudent),mb:20,max:10};
    case 'hwSave':{const x=h||{id:'h'+Date.now(),subs:{},reminded:{}};Object.assign(x,{title:b.title,text:b.text,day:b.day,time:b.time,late:b.late});if(!h)list.push(x);return demoHwTeacher(x);}
    case 'hwRemove':list.splice(list.indexOf(h),1);return {removed:true};
    case 'hwMark':{const who=DEMO_PEOPLE[b.person-3];(h.subs[who]=h.subs[who]||{files:[],link:'',mark:false}).mark=b.on;return demoHwTeacher(h);}
    case 'hwOpen':return {url:'https://drive.google.com/'};
    case 'hwRemind':b.people.forEach(p=>{h.reminded[DEMO_PEOPLE[p-3]]={day:taipei(0),time:'10:05'};});return {mailed:b.people.length,lined:0,unreached:[]};
    case 'hwUpload':{const s=demoHwMe(h);s.files=s.files.filter(f=>f.name!==b.name).concat({id:'f'+Date.now()+b.name.length,name:b.name,size:Math.round(b.data.length*3/4),day:taipei(0),time:'10:05',late:demoHwBase(h).over});return demoHwStudent(h);}
    case 'hwDrop':{const s=demoHwMe(h);s.files=s.files.filter(f=>f.id!==b.file);return demoHwStudent(h);}
    case 'hwReceipt':return {mail:demo.mail&&demo.mail.email?'sent':'none'};
    case 'hwLink':demoHwMe(h).link=b.url;return demoHwStudent(h);
  }
}
