// 👥 點名接現場分組 ＋ 本課常用分組 (backend: src/grouping.js)
// Connects rollcall (who is present + where they sit) → classroom grouping + projection →
// one-tap team auto-fill inside 分組作業 (liff/hand.js).
const GR={data:null,draft:null,strategy:'near',mode:'size',value:3,includeAbsent:false,stageClose:null};

function groupLeave(){if(GR.stageClose)GR.stageClose();}
function groupEnter(){S.tab='group';render();main.focus({preventScroll:true});}

const groupTeacherEntry=()=>!S.info.groups?'':entry({icon:'👥',tone:'hand',title:'現場分組',
  hint:'依座位鄰近或隨機打散，可投影並存成常用分組',attrs:'data-group-enter'});

function groupCardsHtml(groups,editable){
  return `<div class="gr-grid">${groups.map((g,gi)=>`<section class="card gr-card">
    <div class="gr-head"><b>${esc(g.name)}</b><span class="meta num">${g.members.length} 人</span></div>
    <ul class="gr-members">${g.members.map(m=>`<li>
      <span class="grow">${esc(m.who)}${m.seat?` <small class="meta num">${esc(m.seat)}</small>`:''}</span>
      ${editable?`<button type="button" class="linkbtn" data-gr-move="${gi}:${m.person}" style="min-height:32px;padding:0 4px;font-size:13px">換組</button>`:''}
    </li>`).join('')}</ul></section>`).join('')}</div>`;
}

function groupMoveDialog(fromIdx,person){
  const groups=GR.draft.groups,g=groups[fromIdx],m=g.members.find(x=>x.person===person);
  if(!m)return;
  const close=sheet(`<h3 id="sheetTitle">把「${esc(m.who)}」移到哪一組？</h3>
    <div class="rows">${groups.map((tg,ti)=>`<button type="button" class="entry" data-gr-to="${ti}" ${ti===fromIdx?'disabled':''}>
      <span class="entry-text"><b>${esc(tg.name)}</b><span class="hint">目前 ${tg.members.length} 人${ti===fromIdx?'（現在這組）':''}</span></span></button>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button type="button" class="btn" data-close>取消</button></div>`);
  // On this dialog's own list: it goes away with the dialog, however that is closed.
  $('overlay').querySelector('.rows').addEventListener('click',e=>{
    const b=e.target.closest('[data-gr-to]');if(!b||b.disabled)return;
    const toIdx=Number(b.dataset.grTo);
    g.members=g.members.filter(x=>x.person!==person);
    groups[toIdx].members.push(m);
    close();groupPaint();toast(`已把 ${m.who} 移到 ${groups[toIdx].name}`);
  });
}

function groupStage(groups){
  if(GR.stageClose||!groups?.length)return;
  const back=document.activeElement,box=document.createElement('div');
  box.className='seed-stage gr-stage';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','分組結果投影');
  box.innerHTML=`<div class="seed-bar"><span>👥 共 ${groups.length} 組</span><button type="button" class="btn" data-gs="close">結束投影</button></div>
    <div class="gr-stage-grid">${groups.map(g=>`<div class="gr-stage-card"><h3>${esc(g.name)}</h3>
      <ul>${g.members.map(m=>`<li><b>${esc(m.who)}</b>${m.seat?` <span>${esc(m.seat)}</span>`:''}</li>`).join('')}</ul></div>`).join('')}</div>`;
  document.body.append(box);document.body.classList.add('staging');
  const onKey=e=>{if(e.key==='Escape')close();};
  function close(){document.removeEventListener('keydown',onKey);box.remove();document.body.classList.remove('staging');GR.stageClose=null;
    if(back&&back.isConnected)back.focus();}
  document.addEventListener('keydown',onKey);
  box.addEventListener('click',e=>{if(e.target.closest('[data-gs="close"]'))close();});
  GR.stageClose=close;box.querySelector('[data-gs="close"]').focus();
}

function groupPaint(){
  if(S.tab!=='group'||!GR.data)return;
  main.removeAttribute('aria-busy');
  const d=GR.data,t=asTeacher();
  const back=`<button type="button" class="btn" data-gr-back>← 返回${t?'點名':'我的'}</button>`;
  if(!t){
    const mine=d.mine;
    main.innerHTML=`${subhead(back,'課堂分組')}
      ${mine?`<section class="card"><div class="tag ok">你的組別</div><h2 style="margin:8px 0 4px">${esc(mine.name)}</h2>
        <p style="margin:0">成員：${mine.members.map(m=>esc(m.who)).join('、')}</p>
        <p class="hint">分組作業設定成員時，可以直接一鍵帶入這一組的同學。</p></section>`
        :empty(d.saved?'你目前不在老師儲存的分組名單裡。':'老師目前還沒有儲存課堂分組。')}
      ${d.saved?`<h2>全班分組</h2>${groupCardsHtml(d.saved.groups,false)}`:''}`;
    return;
  }

  const activeGroups=GR.draft?GR.draft.groups:d.saved?.groups||null;
  // Seats come from today's roll call; without one there is nothing to go by.
  const near=GR.strategy==='near'&&!!d.pinnedCount;
  const strategyNote=!d.pinnedCount?'今天還沒有人簽到，沒有座位可以參考，先用隨機分組。想照座位分，請先點名。':near
    ?(d.online?'線上點名依簽到順序分組。':'依教室座位座標自動把鄰近的同學分在一起，不用大搬風。')
    :'隨機打散，並自動避開上一次已儲存分組裡同組過的同學。';

  main.innerHTML=`${subhead(back,'點名接現場分組')}
    <form class="card" id="grForm" novalidate>
      <div class="meta" style="margin-bottom:8px">${d.pinnedCount?`本次點名已簽到 <b>${d.pinnedCount}</b> 人（全班名單 ${d.rosterCount} 人）`:`今天還沒有人簽到，會用全班名單 ${d.rosterCount} 人來分`}</div>
      <div class="chips" role="radiogroup" aria-label="分組方式" style="margin-top:0">
        <button type="button" class="chip" role="radio" data-gr-strategy="near" aria-checked="${near}" aria-pressed="${near}" ${d.pinnedCount?'':'disabled'}>🪑 依座位鄰近</button>
        <button type="button" class="chip" role="radio" data-gr-strategy="random" aria-checked="${!near}" aria-pressed="${!near}">🎲 隨機打散（避重複）</button>
      </div>
      <p class="hint" style="margin-top:6px">${strategyNote}</p>
      <div class="schedule-times" style="margin-top:10px">
        <div><label class="f" for="grMode" style="margin-top:0">分法</label>
          <select class="t" id="grMode"><option value="size" ${GR.mode==='size'?'selected':''}>每組約幾人</option><option value="groups" ${GR.mode==='groups'?'selected':''}>總共分幾組</option></select></div>
        <div><label class="f" for="grVal" style="margin-top:0">${GR.mode==='groups'?'組數':'每組人數'}</label>
          <input class="t num" id="grVal" type="number" min="2" max="20" value="${GR.value}"></div>
      </div>
      ${d.pinnedCount&&d.rosterCount>d.pinnedCount?`<label class="radio"><input type="checkbox" id="grAll" ${GR.includeAbsent?'checked':''}><span>也把還沒簽到的 ${d.rosterCount-d.pinnedCount} 位同學排進去</span></label>`:''}
      <button type="submit" class="btn primary block" style="margin-top:12px">✨ 產生分組</button>
    </form>
    ${GR.draft?`<h2>剛產生的分組（可手動調組）</h2>
      <div class="rowline" style="margin-bottom:10px">
        <button type="button" class="btn primary" data-gr-save>💾 存為本課常用分組</button>
        <button type="button" class="btn" data-gr-stage="draft">📽️ 投影分組</button>
      </div>
      <p class="hint" style="margin-top:0">存成常用分組後，同學在「分組作業」設定成員時可一鍵帶入這份分組。</p>
      ${groupCardsHtml(GR.draft.groups,true)}`:''}
    ${d.saved?`<h2>已儲存的常用分組<span class="count">${d.saved.at?`${d.saved.at.day.slice(5)} 儲存`:''}</span></h2>
      <div class="rowline" style="margin-bottom:10px">
        <button type="button" class="btn" data-gr-stage="saved">📽️ 投影常用分組</button>
        <button type="button" class="btn" data-gr-clear style="color:var(--danger)">清除常用分組</button>
      </div>
      ${groupCardsHtml(d.saved.groups,false)}`:(!GR.draft?`<p class="hint" style="margin-top:12px">按上方「產生分組」即可依今天點名現場分組，也能大螢幕投影。</p>`:'')}`;
}

VIEW.group=async function(){
  const mine=++seq,prev=GR.data?JSON.stringify(GR.data):'';
  if(GR.data)groupPaint();else skeleton(main,[140,120]);
  try{
    const r=await api('groupView');if(mine!==seq||S.tab!=='group')return;
    GR.data=r;main.removeAttribute('aria-busy');
    if(!prev||JSON.stringify(r)!==prev)groupPaint();
  }catch(error){if(mine!==seq)return;main.removeAttribute('aria-busy');if(!prev)main.innerHTML=problem(error,'view');}
};

main.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('groupEnter' in d)return groupEnter();
  if(S.tab!=='group')return;
  if('grBack' in d){S.tab=asTeacher()?'roll':'me';render();main.focus({preventScroll:true});return;}
  if('grStrategy' in d){GR.strategy=d.grStrategy;groupPaint();return;}
  if('grMove' in d){const [gi,pid]=d.grMove.split(':').map(Number);groupMoveDialog(gi,pid);return;}
  if('grStage' in d){const g=d.grStage==='draft'?GR.draft?.groups:GR.data?.saved?.groups;if(g)groupStage(g);return;}
  if('grSave' in d&&GR.draft){
    busy(b,async()=>{try{
      GR.data=await api('groupSave',{strategy:GR.draft.strategy,groups:GR.draft.groups});
      GR.draft=null;groupPaint();toast('已存為本課常用分組，分組作業可直接帶入');
    }catch(error){toast(error.message,'alert');}});return;
  }
  if('grClear' in d){
    busy(b,async()=>{try{GR.data=await api('groupClear');groupPaint();toast('已清除常用分組');}catch(error){toast(error.message,'alert');}});
  }
});
main.addEventListener('change',e=>{
  if(S.tab!=='group')return;
  if(e.target.id==='grMode'){GR.mode=e.target.value;groupPaint();}
  else if(e.target.id==='grVal'){GR.value=Math.max(2,Math.min(20,+e.target.value||3));}
  else if(e.target.id==='grAll'){GR.includeAbsent=e.target.checked;}
});
main.addEventListener('submit',e=>{
  if(e.target.id!=='grForm')return;e.preventDefault();
  GR.mode=$('grMode').value;GR.value=Math.max(2,Math.min(20,+$('grVal').value||3));
  GR.includeAbsent=!!$('grAll')?.checked;
  busy(e.target.querySelector('[type=submit]'),async()=>{
    try{GR.draft=await api('groupMake',{strategy:GR.data?.pinnedCount?GR.strategy:'random',mode:GR.mode,value:GR.value,includeAbsent:GR.includeAbsent});groupPaint();}
    catch(error){toast(error.message,'alert');}
  });
});

// ---------- demo ----------
function demoGroup(action,b){
  const t=demo.teacher&&!b.asStudent;
  if(!demo.groups){
    demo.groups={at:{day:today,time:'10:15'},strategy:'near',groups:[
      {name:'第 1 組',members:[{person:3,who:'陳語彤',seat:'2-1'},{person:4,who:'林柏宇',seat:'2-2'},{person:5,who:'王子晴',seat:'2-4'}]},
      {name:'第 2 組',members:[{person:6,who:'張家豪',seat:'3-1'},{person:7,who:'李宜蓁',seat:'3-2'},{person:8,who:'黃品叡',seat:'3-4'}]}
    ]};
  }
  if(action==='groupView'){
    if(!t)return {saved:demo.groups,mine:demo.groups?.groups[0]||null};
    return {saved:demo.groups,pinnedCount:5,rosterCount:6,online:false,hasSession:true};
  }
  if(action==='groupMake'){
    const people=DEMO_PEOPLE.map((who,i)=>({person:i+3,who,seat:`${Math.floor(i/3)+2}-${(i%3)+1}`}));
    const list=b.strategy==='random'?people.slice().sort(()=>Math.random()-0.5):people;
    const per=b.mode==='groups'?Math.ceil(list.length/Math.max(1,b.value||2)):Math.max(2,b.value||3);
    const groups=[];for(let i=0;i<list.length;i+=per)groups.push({name:`第 ${groups.length+1} 組`,members:list.slice(i,i+per)});
    return {strategy:b.strategy,groups};
  }
  if(action==='groupSave'){demo.groups={at:{day:today,time:'10:50'},strategy:b.strategy,groups:b.groups};return demoGroup('groupView',{});}
  if(action==='groupClear'){demo.groups=null;return demoGroup('groupView',{});}
}
