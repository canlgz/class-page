// ⚡ 課堂快問＋教室區域分布＋全螢幕投影 (backend: src/pulse.js)
// Concurrency safety: students NEVER auto-poll (only load on open & submit once).
// Only the teacher's live screen / projection refreshes every 8 seconds.
// `ver` goes up with every start, stop and answer: a refresh asked for before one of those is out of
// date when it comes back, and is dropped. `form` keeps the next question while the screen refreshes.
const PL={data:null,poll:null,timer:null,stageClose:null,kind:'meter',showMap:false,ver:0,asking:false,form:null};
const PULSE_TITLE={meter:'剛剛講的內容，大家目前感覺如何？',word:'用一句話寫下你現在的想法或疑問',choice:'這題你選哪一個？'};
const pulseForm=()=>PL.form||(PL.form={title:PULSE_TITLE[PL.kind],opts:'A\nB\nC\nD',minutes:'0'});

function pulseLeave(){
  clearInterval(PL.poll);clearInterval(PL.timer);PL.poll=PL.timer=null;
  if(PL.stageClose)PL.stageClose();
}
function pulseEnter(){S.tab='pulse';render();main.focus({preventScroll:true});}

// Top banner across every tab when a Pulse is currently open (students & teacher).
function pulseNoticePaint(){
  const box=$('pulseNotice');if(!box)return;
  const p=S.info&&S.info.pulse;
  box.hidden=!p||!p.open||S.tab==='pulse';
  box.innerHTML=box.hidden?'':`<button type="button" class="pulse-notice-open" data-pulse-enter>⚡ 課堂快問進行中：${esc(p.title)}　去作答 ›</button>`;
}

const pulseTeacherEntry=()=>entry({icon:'⚡',tone:'poke',title:'課堂快問',
  hint:S.info.pulse?.open?`進行中：${S.info.pulse.title}`:'10 秒理解度、快選投票、匿名一句話',
  due:!!S.info.pulse?.open,attrs:'data-pulse-enter'});

const PULSE_TONE=['#1a7f37','#d48806','#cf222e','#0f3d6e','#6f42c1','#0b7285'];
const PULSE_ZONE_TONE=PULSE_TONE.map(c=>c==='#d48806'?'#8f5b00':c); // white text on it has to be readable

function pulseBars(p){
  if(p.kind==='word'){
    const words=p.words||[];
    return words.length?`<ul class="pulse-words">${words.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`
      :'<p class="hint">還沒有人送出回覆。</p>';
  }
  const counts=p.counts||[],total=Math.max(1,counts.reduce((a,b)=>a+b,0));
  return `<div class="pulse-bars">${(p.options||[]).map((opt,i)=>{
    const n=counts[i]||0,pct=Math.round(n/total*100);
    const color=p.kind==='meter'?PULSE_TONE[i]:PULSE_TONE[(i+3)%PULSE_TONE.length];
    return `<div class="pulse-bar-row">
      <div class="pulse-bar-head"><b>${esc(opt)}</b><span class="num">${n} 人（${counts.reduce((a,b)=>a+b,0)?pct:0}%）</span></div>
      <div class="pulse-track"><i style="width:${counts.reduce((a,b)=>a+b,0)?pct:0}%;background:${color}"></i></div>
    </div>`;
  }).join('')}</div>`;
}

// Nine areas of the room, podium on top (backend botPulseZones_): the option more than half of an area
// chose, no numbers and no names. An area where few answered says so instead of giving someone away.
function pulseZones(p){
  if(!Array.isArray(p.zones))return '';
  const row=['前','中','後'],col=['左','中','右'];
  const cells=p.zones.map((z,i)=>{
    const where=row[Math.floor(i/3)]+col[i%3],name=where==='中中'?'正中':where;
    const opt=z==null||z<0?'':String(p.options[z]||''),text=z==null?'人數太少':z<0?'意見分散':'多半 '+opt;
    const color=opt?PULSE_ZONE_TONE[p.kind==='meter'?z:(z+3)%PULSE_ZONE_TONE.length]:'';
    return `<div class="pl-zone${opt?'':' pl-quiet'}"${color?` style="background:${color}"`:''}><b>${name}</b><span>${esc(text)}</span></div>`;
  }).join('');
  return `<div class="pl-map-wrap"><div class="pl-podium">講台</div><div class="pl-zones">${cells}</div>
    <p class="hint" style="margin:6px 0 0;text-align:center">左右是面向講台的方向。只標出每一區多半的人選什麼，不顯示人數和姓名。</p></div>`;
}

const pulseOpenInfo=cur=>cur&&cur.open?{id:cur.id,kind:cur.kind,title:cur.title,open:true}:null;
// What the server answered to an action of ours: anything still on its way is older than this.
function pulseTake(data){PL.ver++;PL.data=data;S.info.pulse=pulseOpenInfo(data.current);pulseNoticePaint();}

function pulseWatch(){
  clearInterval(PL.poll);clearInterval(PL.timer);PL.poll=PL.timer=null;
  const cur=PL.data&&PL.data.current;
  if(!cur||!cur.open)return;
  if(cur.endsIn>0){
    PL.timer=setInterval(()=>{
      cur.endsIn=Math.max(0,cur.endsIn-1);
      const el=$('pulseLeft');if(el)el.textContent=mmss(cur.endsIn);
      if(cur.endsIn)return;
      clearInterval(PL.timer);PL.timer=null;
      if(asTeacher()){pulseRefresh();return;} // once; the 8-second refresh goes on until it has ended there too
      // A student's page closes the question by itself: a whole class asking at the same second would queue.
      cur.open=false;S.info.pulse=null;pulseNoticePaint();if(S.tab==='pulse')pulsePaint();
    },1000);
  }
  // Only the teacher polls; students never auto-poll to stay well within GAS concurrency limits.
  if(asTeacher())PL.poll=setInterval(pulseRefresh,8000);
}

async function pulseRefresh(){
  if((S.tab!=='pulse'&&!PL.stageClose)||PL.asking)return;
  const ver=PL.ver;PL.asking=true;
  try{
    const next=await api('pulseView',asTeacher()&&PL.data?.current?.open?{quick:true}:{});
    if(ver!==PL.ver||(S.tab!=='pulse'&&!PL.stageClose))return;
    const was=PL.data&&PL.data.current,now=next.current,same=!!was&&!!now&&was.id===now.id&&was.open===now.open;
    PL.data={...(PL.data||{}),...next};S.info.pulse=pulseOpenInfo(now);pulseNoticePaint();
    if(S.tab==='pulse'&&!document.querySelector('.scrim')){
      // Same question: only its own card changes, so the next question being written and opened records stay.
      const live=$('pulseLive'),typing=document.activeElement?.closest?.('#pulseStartForm,#pulseWordForm');
      if(live&&(same||typing))live.innerHTML=pulseLiveHtml(now);
      else if(!typing)pulsePaint();
    }
    if(PL.stagePaint)PL.stagePaint();
    pulseWatch();
  }catch(error){/* retry on next tick */}
  finally{PL.asking=false;}
}

function pulseStudentHtml(cur){
  const back='<button type="button" class="btn" data-pulse-back>← 返回點名</button>';
  if(!cur)return `${subhead(back,'課堂快問')}${empty('老師目前沒有發起課堂快問。','<button type="button" class="btn" data-pulse-reload>重新整理</button>')}`;
  const status=cur.open
    ?`<span class="tag ok">⚡ 作答中</span>${cur.endsIn?`<span class="num">剩 <b id="pulseLeft">${mmss(cur.endsIn)}</b></span>`:'<span class="hint" style="margin:0">進行中</span>'}`
    :`<span class="tag no">已結束</span><span class="meta num">${cur.at.day.slice(5)} ${cur.at.time}</span>`;
  let form='';
  if(cur.open){
    if(cur.kind==='word'){
      form=`<form id="pulseWordForm" style="margin-top:12px" novalidate>
        <label class="f" for="pulseWordInput" style="margin-top:0">${cur.mine?'修改你剛剛送出的話':'寫一句話（匿名，最多 60 字）'}</label>
        <textarea class="t" id="pulseWordInput" maxlength="60" style="min-height:80px" placeholder="寫下想法或疑問…">${esc(cur.mine?.text||'')}</textarea>
        <p class="err" id="pulseWordErr" role="alert" hidden></p>
        <button type="submit" class="btn primary block" style="margin-top:10px">${cur.mine?'更新回覆':'匿名送出'}</button></form>`;
    }else{
      form=`<div class="pulse-choices" style="margin-top:12px">${cur.options.map((opt,i)=>{
        const picked=cur.mine&&cur.mine.choice===i;
        return `<button type="button" class="pulse-choice${picked?' picked':''}" data-pulse-pick="${i}" aria-pressed="${picked}">${esc(opt)}${picked?' <span class="tag ok">已選</span>':''}</button>`;
      }).join('')}</div>`;
    }
  }
  const results=(cur.counts||cur.words)?`<div style="margin-top:16px"><h3>目前全班結果（共 ${cur.total} 人回覆）</h3>${pulseBars(cur)}</div>`:'';
  return `${subhead(back,'課堂快問')}
    <section class="card">
      <div class="rowline">${status}<span class="grow"></span><button type="button" class="linkbtn" data-pulse-reload style="padding:0;min-height:36px">更新結果</button></div>
      <h2 style="margin:10px 0 4px">${esc(cur.title)}</h2>
      <p class="hint" style="margin-top:0">🔒 匿名：老師和同學都看不到${cur.kind==='word'?'是誰寫的':'是誰選的。老師只看得到各答案的人數，和教室哪一區多半選什麼'}。${cur.open?'結束前可以更改答案。':''}</p>
      ${form}${results}
    </section>`;
}

function pulseLiveHtml(cur){
  if(!cur)return '';
  const waiting=cur.kind!=='word'&&!cur.zones&&PL.data?.hasTodaySeats?'<p class="hint">作答的人夠多時，這裡可以看教室哪一區多半選什麼。</p>':'';
  return `<section class="card">
      <div class="rowline">
        ${cur.open?`<span class="tag ok">⚡ 進行中</span>${cur.endsIn?`<span class="num">剩 <b id="pulseLeft">${mmss(cur.endsIn)}</b></span>`:''}<span class="grow"></span><button type="button" class="btn" data-pulse-stop>結束快問</button>`
          :`<span class="tag no">已結束</span><span class="meta num">${cur.at.day.slice(5)} ${cur.at.time}</span><span class="grow"></span>`}
      </div>
      <h2 style="margin:10px 0 4px">${esc(cur.title)}</h2>
      <p class="hint" style="margin-top:0">已有 <b class="num">${cur.total}</b> 位同學匿名回覆</p>
      <div style="margin-top:12px">${pulseBars(cur)}</div>
      <div class="rowline" style="margin-top:14px">
        <button type="button" class="btn primary" data-pulse-stage>📽️ 投影給全班看</button>
        ${cur.zones?`<button type="button" class="btn" data-pulse-map aria-pressed="${PL.showMap}">${PL.showMap?'收起教室分布':'🗺️ 看教室哪一區'}</button>`:''}
        <button type="button" class="btn" data-pulse-reload>更新</button>
      </div>
      ${PL.showMap?pulseZones(cur):''}${waiting}
    </section>`;
}

function pulseTeacherHtml(data){
  const cur=data.current,hist=data.history||[];
  const back='<button type="button" class="btn" data-pulse-back>← 返回點名</button>';
  const form=pulseForm(),starter=`<h2>${cur&&cur.open?'發起新的一題（會結束目前這題）':'發起課堂快問'}</h2>
    <form class="card" id="pulseStartForm" novalidate>
      <div class="chips" role="radiogroup" aria-label="快問類型" style="margin-top:0">
        ${[['meter','🟢 聽懂了嗎？'],['choice','☑️ 快選投票'],['word','💬 匿名一句話']].map(([k,l])=>
          `<button type="button" class="chip" role="radio" data-pulse-kind="${k}" aria-checked="${PL.kind===k}" aria-pressed="${PL.kind===k}">${l}</button>`).join('')}
      </div>
      <label class="f" for="pulseTitle">題目</label>
      <input class="t" id="pulseTitle" maxlength="80" value="${esc(form.title)}">
      ${PL.kind==='choice'?`<label class="f" for="pulseOpts">選項（一行一個，2 到 6 個）</label>
        <textarea class="t" id="pulseOpts" style="min-height:108px">${esc(form.opts)}</textarea>`:''}
      <label class="f" for="pulseMinutes">作答時間</label>
      <select class="t" id="pulseMinutes">
        ${[['0','手動結束（不限時）'],['1','1 分鐘'],['2','2 分鐘'],['3','3 分鐘'],['5','5 分鐘'],['10','10 分鐘']].map(([v,l])=>
          `<option value="${v}" ${form.minutes===v?'selected':''}>${l}</option>`).join('')}
      </select>
      <p class="hint">同學回答是匿名的，也不會在 LINE 群組發送訊息。${data.hasTodaySeats&&PL.kind!=='word'?'今天有座位點名，作答的人夠多時，可以看教室哪一區多半選什麼（看不到個別座位）。':''}</p>
      <p class="err" id="pulseStartErr" role="alert" hidden></p>
      <button type="submit" class="btn primary block" style="margin-top:12px">⚡ 立刻開始</button>
    </form>`;

  const histHtml=hist.length?`<h2>先前的快問紀錄</h2><div class="rows">${hist.map(p=>fold({
    id:'plHist-'+p.id,icon:p.kind==='meter'?'🟢':p.kind==='word'?'💬':'☑️',tone:'me',
    title:esc(p.title),hint:`${p.at.day.slice(5)} ${p.at.time}・${p.total} 人回覆`,
    body:pulseBars(p)+pulseZones(p)
  })).join('')}</div>`:'';

  return `${subhead(back,'課堂快問')}<div id="pulseLive">${pulseLiveHtml(cur)}</div>${starter}${histHtml}`;
}

function pulsePaint(){
  if(S.tab!=='pulse'||!PL.data)return;
  main.removeAttribute('aria-busy');
  main.innerHTML=asTeacher()?pulseTeacherHtml(PL.data):pulseStudentHtml(PL.data.current);
}

// Full-screen projection mode (mirrors seedStage in liff/seed.js).
function pulseStage(){
  if(PL.stageClose||!PL.data?.current)return;
  const back=document.activeElement,box=document.createElement('div');
  box.className='seed-stage pulse-stage';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','課堂快問投影');
  box.innerHTML=`<div class="seed-bar"><span id="plStageCount"></span><span id="plStageNet" role="status"></span>
    <div style="display:flex;gap:8px"><button type="button" class="btn" data-ps="stop" id="plStageStop">結束作答</button><button type="button" class="btn" data-ps="close">結束投影</button></div></div>
    <div class="pulse-stage-body" id="plStageBody"></div>`;
  document.body.append(box);document.body.classList.add('staging');
  const paint=()=>{
    const cur=PL.data&&PL.data.current;if(!cur)return;
    box.querySelector('#plStageCount').textContent=`⚡ ${cur.total} 人已回覆${cur.open?'（進行中）':'（已結束）'}`;
    const stopBtn=box.querySelector('#plStageStop');if(stopBtn)stopBtn.hidden=!cur.open;
    box.querySelector('#plStageBody').innerHTML=`<h2 class="pulse-stage-title">${esc(cur.title)}</h2>
      <div class="pulse-stage-chart">${pulseBars(cur)}</div>`;
  };
  const onKey=e=>{if(e.key==='Escape')close();};
  function close(){document.removeEventListener('keydown',onKey);box.remove();document.body.classList.remove('staging');PL.stageClose=null;PL.stagePaint=null;
    if(back&&back.isConnected)back.focus();}
  document.addEventListener('keydown',onKey);
  box.addEventListener('click',e=>{
    const b=e.target.closest('[data-ps]');if(!b)return;
    if(b.dataset.ps==='close')close();
    else if(b.dataset.ps==='stop')busy(b,async()=>{
      try{pulseTake(await api('pulseStop'));paint();pulsePaint();pulseWatch();toast('快問已結束');}
      catch(error){toast(error.message,'alert');}
    });
  });
  PL.stageClose=close;PL.stagePaint=paint;paint();
  if(!PL.poll)pulseWatch();
}

VIEW.pulse=async function(){
  const mine=++seq,prev=PL.data?JSON.stringify(PL.data):'';
  if(PL.data){pulsePaint();pulseWatch();}else skeleton(main,[120,160]);
  try{
    const ver=PL.ver,r=await api('pulseView');if(mine!==seq||S.tab!=='pulse'||ver!==PL.ver)return;
    PL.data=r;S.info.pulse=pulseOpenInfo(r.current);
    pulseNoticePaint();main.removeAttribute('aria-busy');
    if(!prev||JSON.stringify(r)!==prev){pulsePaint();pulseWatch();}
  }catch(error){if(mine!==seq)return;main.removeAttribute('aria-busy');if(!prev)main.innerHTML=problem(error,'view');}
};

document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if('pulseEnter' in b.dataset)return pulseEnter();
});
main.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||S.tab!=='pulse')return;const d=b.dataset;
  if('pulseBack' in d){S.tab='roll';render();main.focus({preventScroll:true});return;}
  if('pulseReload' in d){busy(b,()=>pulseRefresh());return;}
  if('pulseKind' in d){
    // A title of the teacher's own stays; the ready-made one follows the kind.
    const f=pulseForm();if(!f.title.trim()||f.title===PULSE_TITLE[PL.kind])f.title=PULSE_TITLE[d.pulseKind];
    PL.kind=d.pulseKind;pulsePaint();return;}
  if('pulseMap' in d){PL.showMap=!PL.showMap;pulsePaint();return;}
  if('pulseStage' in d){pulseStage();return;}
  if('pulseStop' in d){
    busy(b,async()=>{try{pulseTake(await api('pulseStop'));pulsePaint();pulseWatch();toast('課堂快問已結束');}
      catch(error){toast(error.message,'alert');}});return;
  }
  if('pulsePick' in d){
    const cur=PL.data&&PL.data.current;if(!cur)return;
    busy(b,async()=>{try{
      const r=await api('pulseVote',{id:cur.id,choice:Number(d.pulsePick)});
      pulseTake({...(PL.data||{}),current:r.current});pulsePaint();pulseWatch();toast('已匿名送出');
    }catch(error){toast(error.message,'alert');}});
  }
});
main.addEventListener('input',e=>{
  if(S.tab!=='pulse')return;const f=pulseForm(),key={pulseTitle:'title',pulseOpts:'opts',pulseMinutes:'minutes'}[e.target.id];
  if(key)f[key]=e.target.value;
});
main.addEventListener('submit',e=>{
  const form=e.target;if(S.tab!=='pulse')return;
  if(form.id==='pulseWordForm'){
    e.preventDefault();const cur=PL.data&&PL.data.current,text=$('pulseWordInput').value.trim(),err=$('pulseWordErr');
    err.hidden=true;
    if(!text){err.textContent='請先寫一句話再送出。';err.hidden=false;$('pulseWordInput').focus();return;}
    busy(form.querySelector('[type=submit]'),async()=>{try{
      const r=await api('pulseVote',{id:cur.id,text});
      pulseTake({...(PL.data||{}),current:r.current});pulsePaint();pulseWatch();toast('已匿名送出');
    }catch(error){err.textContent=error.message;err.hidden=false;}});
  }else if(form.id==='pulseStartForm'){
    e.preventDefault();const err=$('pulseStartErr');err.hidden=true;
    const title=$('pulseTitle').value.trim(),minutes=+$('pulseMinutes').value;
    const options=PL.kind==='choice'?$('pulseOpts').value.split('\n').map(s=>s.trim()).filter(Boolean):[];
    if(PL.kind==='choice'&&options.length<2){err.textContent='請至少輸入 2 個選項（一行一個）。';err.hidden=false;return;}
    busy(form.querySelector('[type=submit]'),async()=>{try{
      pulseTake(await api('pulseStart',{kind:PL.kind,title,options,minutes}));PL.form=null;
      pulsePaint();pulseWatch();window.scrollTo(0,0);toast('課堂快問已開始');
    }catch(error){err.textContent=error.message;err.hidden=false;}});
  }
});

// ---------- demo ----------
function demoPulseStore(){
  if(!demo.pulse){
    demo.pulse={
      id:'p1',kind:'meter',title:'剛剛講的「付費牆轉換率」，大家目前感覺如何？',
      options:['🟢 懂了','🟡 有點模糊','🔴 卡住了'],open:true,endsIn:180,at:{day:today,time:'10:30'},
      counts:[11,4,2],mine:null,words:[],
      zones:[0,0,null,1,0,1,2,2,-1]
    };
  }
  return demo.pulse;
}
function demoPulseInfo(){const p=demoPulseStore();return p.open?{id:p.id,kind:p.kind,title:p.title,open:true}:null;}
function demoPulse(action,b){
  const p=demoPulseStore(),t=demo.teacher&&!b.asStudent;
  const view=()=>{const total=p.kind==='word'?p.words.length:p.counts.reduce((a,c)=>a+c,0);
    const out={id:p.id,kind:p.kind,title:p.title,options:p.options,open:p.open,endsIn:p.endsIn,total,at:p.at,mine:p.mine};
    if(t||!p.open||p.mine){if(p.kind==='word')out.words=p.words;else out.counts=p.counts;}
    if(t&&p.zones&&p.kind!=='word')out.zones=p.zones;
    return out;};
  if(action==='pulseView')return {current:view(),...(t?{hasTodaySeats:true,history:[]}:{})};
  if(action==='pulseStop'){p.open=false;return {current:view(),hasTodaySeats:true,history:[]};}
  if(action==='pulseStart'){
    Object.assign(p,{id:'p'+Date.now(),kind:b.kind,title:b.title||'課堂快問',
      options:b.kind==='meter'?['🟢 懂了','🟡 有點模糊','🔴 卡住了']:b.kind==='choice'?b.options:[],
      open:true,endsIn:(b.minutes||0)*60,at:{day:today,time:'10:45'},counts:(b.kind==='choice'?b.options:[0,0,0]).map(()=>0),words:[],mine:null,zones:null});
    return {current:view(),hasTodaySeats:true,history:[]};
  }
  if(action==='pulseVote'){
    if(!p.open)throw Object.assign(new Error('這題課堂快問已經結束了。'),{code:'closed'});
    if(p.kind==='word'){p.mine={text:b.text};if(!p.words.includes(b.text))p.words.unshift(b.text);}
    else{if(p.mine)p.counts[p.mine.choice]=Math.max(0,p.counts[p.mine.choice]-1);p.mine={choice:b.choice};p.counts[b.choice]=(p.counts[b.choice]||0)+1;}
    return {current:view()};
  }
}
