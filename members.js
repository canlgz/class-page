// 同學資料與成員確認. Students: a short form the first time they open the page, and one question after 加退選
// (the strip above every tab, 我的). Teacher: who answered what, who left (總覽). Backend: src/members.js.
// Nothing is posted in the group. Shared LIFF helpers live in index.html. A backend without info.member
// shows none of it. Buttons carry data-mb / data-who: index.html's own handler acts on data-person.
const MB_LABEL={i:'已選上',w:'等加簽',a:'旁聽／助教',o:'沒選上'};
const MB={data:null,saving:false,asked:new Set()}; // `saving`: one answer at a time
const mbCourse=()=>DEMO?demo.course:auth.course;
const mbErr=(text,field)=>{const el=$('mbErr');if(!el)return;el.textContent=text;el.hidden=false;const f=field&&$(field);if(f){f.setAttribute('aria-invalid','true');f.focus();}};

// ---------- the student ----------
// 稍後再填 keeps the form from opening by itself again that day; the strip stays.
const mbLaterKey=()=>'classPage.memberLater.'+mbCourse();
function mbLater(){try{return localStorage.getItem(mbLaterKey())===today;}catch(error){return false;}}
function memberNotice(){
  const box=$('memberNotice'),m=S.info.member;if(!box)return;
  box.hidden=!m||asTeacher()||!m.need;
  if(box.hidden){box.innerHTML='';return;}
  box.innerHTML=m.need==='setup'?`<h2 id="memberNoticeTitle">👋 先認識一下你</h2><p>填學號和姓名，老師才知道你是誰。一分鐘就好。</p><div class="rowline"><button type="button" class="btn primary" data-mb="form">開始填寫</button></div>`
    :m.need==='confirm'?`<h2 id="memberNoticeTitle">✋ 加退選結束了，你有選上這門課嗎？</h2><div class="rowline"><button type="button" class="btn primary" data-mb="answer" data-s="i">有選上</button><button type="button" class="btn" data-mb="answer" data-s="a">旁聽／助教</button><button type="button" class="btn" data-mb="answer" data-s="o">沒選上</button></div>`
    :`<h2 id="memberNoticeTitle">🌿 這學期你沒有選上這門課</h2><p>謝謝你來過。現在可以退出這個 LINE 群組了。</p><button type="button" class="linkbtn" style="padding-left:0;min-height:44px" data-mb="form">我其實有選上，改一下</button>`;
  box.onclick=e=>{
    const b=e.target.closest('button[data-mb]');if(!b||b.disabled||MB.saving)return;
    if(b.dataset.mb==='form')return memberForm();
    MB.saving=true;const others=[...box.querySelectorAll?.('button')||[]].filter(x=>x!==b);others.forEach(x=>{x.disabled=true;});
    busy(b,async()=>{
      try{const r=await api('memberSave',{s:b.dataset.s});MB.saving=false;mbSaved(r);toast('已回覆：'+MB_LABEL[b.dataset.s]);main.focus({preventScroll:true});}
      catch(error){toast(error.message,'alert');}
      finally{MB.saving=false;others.forEach(x=>{x.disabled=false;});}
    });
  };
  // Opens by itself once per visit, never in the teacher's preview.
  if(m.need==='setup'&&!S.preview&&!MB.asked.has(mbCourse())&&!mbLater()){MB.asked.add(mbCourse());setTimeout(memberForm,0);}
}
function mbSaved(r){
  S.info.member={need:r.need,s:r.s,asking:r.asking};
  const renamed=r.nickname!==S.info.nickname;S.info.nickname=r.nickname;
  if(renamed&&typeof dropLogCache==='function')dropLogCache();
  header();
  if(renamed&&S.tab==='log')return render();
  if(S.tab!=='me')return;
  // Only the lines that changed: a 戳戳 or an address being typed on this screen must stay.
  const b=$('memberOpen');if(b){b.outerHTML=memberEntry();memberReady();}
  foldHint('nickFold',r.nickname);if(renamed&&$('nick'))$('nick').value=r.nickname;
}
const memberEntry=()=>S.info.member?entry({icon:'🪪',tone:'me',title:'學號、姓名、選課狀態',hint:S.info.member.s?'目前：'+MB_LABEL[S.info.member.s]:'還沒填寫',due:!S.info.member.s,attrs:'id="memberOpen"'}):'';
function memberReady(){const b=$('memberOpen');if(b)b.addEventListener('click',memberForm);}

async function memberForm(){
  let saving=false;
  const close=sheet(`<h3 id="sheetTitle">我的資料</h3><div id="mbBody" aria-live="polite">讀取中…</div>
    <p class="err" id="mbErr" role="alert" hidden></p><div class="row" id="mbWait"><button type="button" class="btn" data-close>關閉</button></div>`,()=>!saving);
  const body=$('mbBody');let v;
  try{v=await api('memberMine');}catch(error){if(body.isConnected){body.textContent='';mbErr(error.message);}return;}
  if(!body.isConnected)return;
  $('mbWait').remove();
  // While a confirmation is running 等加簽 is over.
  const options=v.asking?['i','a','o']:v.s==='o'?['i','w','a','o']:['i','w','a'];
  const first=!v.s;
  body.removeAttribute('aria-live');
  body.innerHTML=`<form id="mbForm" novalidate>
    <p class="hint" style="margin-top:0">學號和姓名只有你和老師看得到，同學只會看到暱稱。修老師的其他課也不用重填。</p>
    <label class="f" for="mbSid">學號</label>
    <input class="t" id="mbSid" maxlength="20" autocomplete="off" autocapitalize="characters" value="${esc(v.sid)}" aria-describedby="mbSidHelp">
    <p class="hint" id="mbSidHelp">旁聽沒有學號的話可以空著。</p>
    <label class="f" for="mbName">姓名</label>
    <input class="t" id="mbName" maxlength="30" autocomplete="name" value="${esc(v.name)}">
    <label class="f" for="mbNick">大家怎麼叫你（暱稱）</label>
    <input class="t" id="mbNick" maxlength="20" autocomplete="nickname" value="${esc(/^[（(]未/.test(v.nickname||'')?'':v.nickname||'')}">
    <fieldset style="border:0;margin:12px 0 0;padding:0"><legend class="f" style="font-size:14px;font-weight:600">這門課你是</legend>
      ${options.map(s=>`<label class="radio"><input type="radio" name="mbS" value="${s}" ${v.s===s?'checked':''}><span>${s==='w'?'等加簽，還不確定':MB_LABEL[s]}</span></label>`).join('')}</fieldset>
    ${v.mail||!S.info.mail?'':`<label class="f" for="mbMail">信箱（建議填）</label>
    <input class="t" id="mbMail" type="email" inputmode="email" autocomplete="email" maxlength="120" placeholder="name@gmail.com" aria-describedby="mbMailHelp">
    <p class="hint" id="mbMailHelp">老師的回覆和作業提醒會寄到這裡。填了會先寄驗證碼給你確認。</p>`}
    <div class="row"><button type="button" class="btn" ${first?'id="mbLater"':''} data-close>${first?'稍後再填':'取消'}</button><button type="submit" class="btn primary">完成</button></div></form>`;
  if(first)$('mbLater').addEventListener('click',()=>{try{localStorage.setItem(mbLaterKey(),today);}catch(error){}});
  $('mbSid').focus();
  $('mbForm').addEventListener('submit',e=>{
    e.preventDefault();$('mbErr').hidden=true;
    const form=e.currentTarget;form.querySelectorAll('[aria-invalid]').forEach(f=>f.removeAttribute('aria-invalid'));
    const s=form.querySelector('[name=mbS]:checked')?.value,sid=$('mbSid').value.replace(/\s/g,''),name=$('mbName').value.trim(),nickname=$('mbNick').value.trim(),email=$('mbMail')?.value.trim()||'';
    if((sid||s==='i'||s==='w')&&!/^[A-Za-z0-9-]{4,20}$/.test(sid))return mbErr('請填寫學號，只能用英文字母和數字。','mbSid');
    if(name.length<2)return mbErr('請填寫姓名（至少兩個字）。','mbName');
    if(nickname.length<2)return mbErr('暱稱至少要兩個字。','mbNick');
    if(!s)return mbErr('請選擇你在這門課的狀態。');
    if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return mbErr('請輸入完整的信箱，例如 name@gmail.com，或先空著。','mbMail');
    busy(form.querySelector('[type=submit]'),async()=>{
      saving=true;
      try{mbSaved(await api('memberSave',{s,sid,name,nickname}));}
      catch(error){mbErr(error.message);return;}
      finally{saving=false;}
      if(!email){close();toast('資料存好了');return;}
      // The data is stored either way; a problem with the address is settled in 我的信箱.
      try{mbMailCode(close,(await api('mailCode',{email})).sentTo);}
      catch(error){close();toast('資料存好了，但驗證信沒有寄出：'+error.message,'alert');}
    });
  });
}
function mbMailCode(close,email){
  $('mbErr').hidden=true;
  $('mbBody').innerHTML=`<form id="mbCodeForm" novalidate><p style="margin-top:0">資料存好了 ✅ 最後一步：確認信箱。</p>
    <label class="f" for="mbCode">輸入信裡的六位數驗證碼</label>
    <input class="t" id="mbCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="mbCodeHelp">
    <p class="hint" id="mbCodeHelp">已寄到 ${esc(email)}，15 分鐘內有效。沒看到的話，先找找垃圾信件匣。</p>
    <div class="row"><button type="button" class="btn" data-close>先不用信箱</button><button type="submit" class="btn primary">確認</button></div></form>`;
  $('mbCode').focus();
  $('mbCodeForm').addEventListener('submit',e=>{
    e.preventDefault();const code=$('mbCode').value.replace(/\D/g,'');
    if(code.length!==6)return mbErr('請輸入六個數字。','mbCode');
    busy(e.currentTarget.querySelector('[type=submit]'),async()=>{
      try{await api('mailConfirm',{code});close();toast('都設定好了');if(S.tab==='me'&&typeof mailLoad==='function')mailLoad();}
      catch(error){mbErr(error.message,'mbCode');}
    });
  });
}

// ---------- the teacher ----------
// How LINE's number of people comes together, so a difference can be read off instead of guessed at.
// An older backend sends no count: then only the last line is known.
function mbSum(v){
  if(v.count==null)return v.unlisted?`<p class="hint">群組裡另外有 ${v.unlisted} 位不在這份名單，可能是還沒說過話的人，或上一屆的同學。LINE 不會告訴機器人他們是誰；對照群組的成員名單，LINE 名稱沒出現在這裡的就是他們。</p>`:'';
  const here=v.people.filter(p=>!p.left).length;
  const parts=[v.teacher&&['你',v.teacher],['名單上',here],v.others.length&&['這學期還沒出現',v.others.length],v.unlisted&&['還不知道是誰',v.unlisted]].filter(Boolean);
  return `<div class="mb-sum" id="mbSum"><b>LINE 群組 <span class="num">${v.count}</span> 人</b>（不含機器人）<br>＝ ${parts.map(([l,n])=>`${l} <b class="num">${n}</b>`).join(' ＋ ')}${v.over?` － 待確認 <b class="num">${v.over}</b>`:''}</div>
    ${v.over?`<p class="hint">名單比群組多 ${v.over} 位：LINE 剛剛沒有回答他們還在不在，晚一點再打開就會核對好。</p>`:''}
    ${v.unlisted?`<p class="hint">「還不知道是誰」是沒說過話、也沒填過資料的人，LINE 不會告訴機器人他們是誰。對照群組的成員名單，LINE 名稱沒出現在這裡的就是他們；請他們打開課堂頁填資料，就會列進來。</p>`:''}`;
}
const memberTeacherEntry=()=>S.info.member?fold({id:'memberFold',icon:'👥',tone:'me',title:'成員確認',hint:'讀取中…',body:'<div id="memberBox"></div>'}):'';
// The closed line says what is left to settle; reading it wrong would hide work, so a failure says so.
function memberHint(v){
  const n=Object.fromEntries(mbGroups(v).map(g=>[g[0],g[3].length])),left=[n.o&&`${n.o} 位沒選上還在群組`,n['']&&`${n['']} 位${v.asking?'還沒回答':'還沒填'}`,n.w&&`${n.w} 位等加簽`].filter(Boolean);
  foldHint('memberFold',left.join('、')||'都確認好了',!!left.length);homeDue();
}
// True when the check against LINE changed who is in the group: the other lists on the page are then old.
async function memberTeacherLoad(req){
  const box=$('memberBox');if(!box)return;
  const prev=MB.data?JSON.stringify(MB.data):'';
  if(MB.data)mbPaint();else skeleton(box,[120]);
  try{
    const v=await (req||api('members')),moved=!!v.moved;delete v.moved;
    if($('memberBox')===box){
      const open=new Set([...(box.querySelectorAll?.('details[open]')||[])].map(d=>d.dataset.group));
      MB.data=v;if(!prev||JSON.stringify(v)!==prev)mbPaint(open);
    }
    return moved;
  }catch(error){if($('memberBox')!==box||prev)return;foldHint('memberFold','暫時讀不到，點開再試一次');box.removeAttribute('aria-busy');box.innerHTML=`<div class="card"><p class="hint" style="margin-top:0">${esc(error.message)}</p><button type="button" class="btn" id="mbAgain" style="margin-top:12px">再試一次</button></div>`;
    $('mbAgain').addEventListener('click',()=>memberTeacherLoad());}
}
// One group per person, in the order the teacher has to act on them.
function mbGroups(v){
  const here=v.people.filter(p=>!p.left),done=s=>here.filter(p=>p.answered&&p.s===s);
  return [['o','❌','沒選上，還在群組',done('o'),'照 LINE 名稱在群組的成員名單找到他們再移除，移除後會自動列到「已退群」。'],
    ['','❓',v.asking?'還沒回答':'還沒填',here.filter(p=>!p.answered),'可以對照學校的選課名單，直接在這裡幫他們標。'],
    ['w','⏳','等加簽',done('w'),''],['i','✅','已選上',done('i'),''],['a','👂','旁聽／助教',done('a'),''],
    ['left','🚪','已退群',v.people.filter(p=>p.left).sort((a,b)=>b.leftDay.localeCompare(a.leftDay)),'LINE 名稱是退群前最後記到的。沒寫的是來不及記；他沒改過暱稱的話，暱稱就是當時的 LINE 名稱。']];
}
function mbRow(p){
  const real=[p.sid,p.name].filter(Boolean).join(' '),was=!p.answered&&p.s?`之前填：${MB_LABEL[p.s]}`:'';
  const meta=[real,was,p.byTeacher&&p.answered?'你標的':'',p.left?(p.leftDay?dayLabel(p.leftDay)+' 退群':'退群日期沒有記到'):''].filter(Boolean).map(esc).join('・');
  // The LINE name (and picture) is how this person shows in the group's member list; the nickname is not there.
  const line=p.line?`<div class="mb-line">LINE${p.line===p.who?' 名稱相同':`：<b>${esc(p.line)}</b>`}</div>`:'';
  return `<li class="rowline mb-row">${p.pic?`<img class="mb-pic" src="${esc(p.pic)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">`:''}<div class="grow"><b>${esc(p.who)}</b>${line}${meta?`<div class="hint" style="margin:0">${meta}</div>`:''}</div>
    ${p.left?'':`<select class="t" data-who="${p.person}" aria-label="${esc(p.who)}的選課狀態"><option value="">還沒回答</option>${Object.entries(MB_LABEL).map(([s,l])=>`<option value="${s}" ${p.answered&&p.s===s?'selected':''}>${l}</option>`).join('')}</select>`}</li>`;
}
function mbPaint(open=new Set()){
  const box=$('memberBox'),v=MB.data;if(!box||!v)return;box.removeAttribute('aria-busy');
  const groups=mbGroups(v).filter(g=>g[3].length);memberHint(v);
  box.innerHTML=`<div class="card">
    <p class="hint" style="margin-top:0">${v.asking?`確認中（${dayLabel(v.asking)} 開始）。同學打開課堂頁就會被問有沒有選上。`:'加退選結束後按「開始確認」，同學打開課堂頁就會被問有沒有選上。群組不會收到訊息。'}</p>
    ${mbSum(v)}
    ${groups.map(([id,icon,label,people,hint])=>`<details data-group="${id}" ${open.has(id)?'open':''}><summary style="min-height:44px;display:flex;align-items:center;gap:8px;cursor:pointer"><span aria-hidden="true">${icon}</span><span class="grow">${label}</span><b class="num">${people.length}</b><span aria-hidden="true">›</span></summary>
      ${hint?`<p class="hint">${hint}</p>`:''}<ul class="list" style="margin-bottom:12px">${people.map(mbRow).join('')}</ul></details>`).join('')||'<p>名單上還沒有同學。</p>'}
    ${v.others?.length?`<details data-group="others" ${open.has('others')?'open':''}><summary style="min-height:44px;display:flex;align-items:center;gap:8px;cursor:pointer"><span aria-hidden="true">💤</span><span class="grow">這學期還沒出現</span><b class="num">${v.others.length}</b><span aria-hidden="true">›</span></summary>
      <p class="hint">還在群組，以前說過話，這學期還沒有，所以不列入作業、抽籤和點名。說話或填了資料就會自動列進來。</p><ul class="list" style="margin-bottom:12px">${v.others.map(p=>`<li><div class="grow"><b>${esc(p.who)}</b>${p.line&&p.line!==p.who?`<div class="mb-line">LINE：<b>${esc(p.line)}</b></div>`:''}</div></li>`).join('')}</ul></details>`:''}
    <div class="rowline" style="margin:12px 0 8px"><button type="button" class="btn" data-mb="copy">複製公告文字</button><button type="button" class="btn${v.asking?'':' primary'}" data-mb="ask">${v.asking?'結束確認':'開始確認'}</button></div>
    <p class="hint">沒選上和已退群的人，不會再列入作業未交、提醒、抽籤和點名。之前的紀錄都還在。</p></div>`;
  const opened=()=>new Set([...box.querySelectorAll('details[open]')].map(d=>d.dataset.group));
  box.onclick=e=>{
    const b=e.target.closest('button[data-mb]');if(!b||b.disabled)return;
    if(b.dataset.mb==='copy')return mbCopy();
    if(!v.asking)return mbAskDialog();
    busy(b,async()=>{try{MB.data=await api('membersAsk',{on:false});S.info.member.asking=false;mbPaint(opened());toast('已結束確認');}catch(error){toast(error.message,'alert');}});
  };
  box.onchange=async e=>{
    const t=e.target.closest('select[data-who]');if(!t)return;
    const keep=opened();t.disabled=true;
    try{MB.data=await api('memberMark',{person:+t.dataset.who,s:t.value});if($('memberBox')===box)mbPaint(keep);toast('已更新');}
    catch(error){toast(error.message,'alert');if($('memberBox')===box)mbPaint(keep);}
  };
}
function mbAskDialog(){
  const close=sheet(`<h3 id="sheetTitle">開始確認成員？</h3><p>每位同學下次打開課堂頁，會看到一題「你有選上這門課嗎？」，之前填過的人也要再回答一次。</p>
    <p class="hint">群組不會收到訊息。你已經標好的人不會再被問。</p>
    <div class="row"><button type="button" class="btn" data-close>取消</button><button type="button" class="btn primary" id="mbAskGo">開始確認</button></div>`);
  $('mbAskGo').addEventListener('click',e=>busy(e.currentTarget,async()=>{
    try{MB.data=await api('membersAsk',{on:true});S.info.member.asking=true;close();mbPaint(new Set(['o','']));toast('開始確認了');}
    catch(error){toast(error.message,'alert');}
  }));
}
function mbCopy(){
  const url=CFG.liffId?`https://liff.line.me/${CFG.liffId}?c=${auth.course||'demo'}&tab=me`:location.href;
  const text=MB.data.asking?`📌 加退選結束了，請大家點進來回答一題：這門課你有選上嗎？\n${url}`:`📌 新同學請先點這裡，一分鐘完成個人設定（學號、姓名、暱稱）：\n${url}`;
  const close=sheet(`<h3 id="sheetTitle">公告文字</h3><p class="hint">貼到群組後長按那則訊息，選「公告」，之後加入的同學也看得到。</p>
    <textarea class="t" id="mbText" rows="5" readonly>${esc(text)}</textarea>
    <div class="row"><button type="button" class="btn" data-close>關閉</button><button type="button" class="btn primary" id="mbCopyGo">複製</button></div>`);
  $('mbCopyGo').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(text);}catch(error){$('mbText').focus();$('mbText').select();toast('沒辦法自動複製，請長按文字複製','alert');return;}
    close();toast('已複製，可以貼到群組');
  });
}

// ---------- demo ----------
// ?demo&newbie: a student who has not filled in the form. ?demo&confirm: the question after 加退選.
const DMB={asking:QUERY.has('confirm')?today:'',mine:QUERY.has('newbie')?{}:{sid:'113002101',name:'陳語彤',s:'i',old:QUERY.has('confirm')},
  marks:{4:['o',1],5:['i',1],6:['w',1],7:['a',1]},left:[{person:90,who:'小華',line:'Hua 🌊',sid:'113002188',name:'周建華',s:'o',answered:true,byTeacher:false,left:true,leftDay:taipei(-3)},{person:91,who:'阿明',line:'',sid:'',name:'',s:'',answered:false,byTeacher:false,left:true,leftDay:''}]};
const DMB_LINE={4:'Bob.L',5:'晴天☀️',6:'張'}; // the rest use their LINE name as nickname
function demoMemberInfo(teacher){
  if(teacher)return {asking:!!DMB.asking};
  const m=DMB.mine;return {need:!m.s?'setup':m.s==='o'?'out':DMB.asking&&m.old?'confirm':'',s:m.s||'',asking:!!DMB.asking};
}
function demoMember(action,b){
  const fail=(code,message)=>{throw Object.assign(new Error(message),{code});},m=DMB.mine;
  if(action==='memberMine')return {...demoMemberInfo(false),sid:m.sid||'',name:m.name||'',nickname:demo.nick,mail:false};
  if(action==='memberSave'){
    if(!MB_LABEL[b.s])fail('invalid','請選擇選課狀態。');
    if(b.nickname)demo.nick=b.nickname;
    DMB.mine={sid:b.sid??m.sid,name:b.name??m.name,s:b.s};return {...demoMemberInfo(false),nickname:demo.nick};
  }
  if(action==='membersAsk'){DMB.asking=b.on?today:'';if(b.on){DMB.mine.old=true;Object.values(DMB.marks).forEach(x=>{if(x[0]!=='o'&&x[1]!==2)x[1]=0;});}}
  if(action==='memberMark'){if(b.s)DMB.marks[b.person]=[b.s,2];else delete DMB.marks[b.person];}
  const roster=typeof demoTermRoster==='function'?demoTermRoster():DEMO_PEOPLE.map((who,i)=>({person:i+3,who}));
  const here=roster.length;
  return {asking:DMB.asking,count:here+4,teacher:1,unlisted:2,over:0,others:[{who:'阿凱',line:'Kai'}],people:roster.map(({person,who})=>{
    const [s,k]=DMB.marks[person]||['',0];return {person,who,line:DMB_LINE[person]??who,pic:'',sid:s?'1130021'+String(person).padStart(2,'0'):'',name:s?who:'',s,answered:!!s&&(!!k||!DMB.asking),byTeacher:k===2,left:false,leftDay:''};
  }).concat(DMB.left)};
}
