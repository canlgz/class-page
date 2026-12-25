// ⚡ 課堂快問＋匿名座位理解熱圖＋全螢幕投影 (backend: src/pulse.js)
// Concurrency safety: students NEVER auto-poll (only load on open & submit once).
// Only the teacher's live screen / projection refreshes every 8 seconds.
const PL={data:null,poll:null,timer:null,stageClose:null,kind:'meter',showMap:false};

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

// Teacher-only anonymized classroom heatmap (NO student names, pure color + badge).
function pulseHeatmap(p){
  const hm=p.heatmap;if(!hm||!hm.layout||!hm.layout.rows?.length)return '';
  const rows=hm.layout.rows,cols=rows[0].length,labels=hm.layout.labels||{};
  const cells=[];
  rows.forEach((rowStr,r)=>{
    [...rowStr].forEach((ch,c)=>{
      const seat=`${r+1}-${c+1}`,v=hm.seats[seat];
      if(ch==='1'){
        if(!v){cells.push('<div class="pl-seat pl-idle"></div>');}
        else if(p.kind==='word'){cells.push('<div class="pl-seat" style="background:#0f3d6e;color:#fff" title="已回覆">✓</div>');}
        else{
          const color=p.kind==='meter'?PULSE_TONE[v.c]:PULSE_TONE[(v.c+3)%PULSE_TONE.length];
          const badge=p.kind==='meter'?['懂','糊','卡'][v.c]||'':String.fromCharCode(65+v.c);
          cells.push(`<div class="pl-seat" style="background:${color};color:#fff" title="${esc(p.options[v.c]||'')}">${esc(badge)}</div>`);
        }
      }else if(ch==='P'||ch==='T'){
        cells.push(`<div class="pl-seat pl-pod">${esc((labels[`${r+1}-${c+1}`]||(ch==='P'?'講台':'老師')).slice(0,2))}</div>`);
      }else{
        cells.push('<div class="pl-seat pl-empty"></div>');
      }
    });
  });
  return `<div class="pl-map-wrap">
    <div class="pl-grid" style="grid-template-columns:repeat(${cols},minmax(0,1fr))" role="img" aria-label="匿名座位理解熱圖：${esc(hm.layout.name)}">${cells.join('')}</div>
    <p class="hint" style="margin:6px 0 0;text-align:center">${esc(hm.layout.name)}・匿名熱圖（不顯示姓名，只顯示各區作答分佈）</p></div>`;
}

function pulseWatch(){
  clearInterval(PL.poll);clearInterval(PL.timer);PL.poll=PL.timer=null;
  const cur=PL.data&&PL.data.current;
  if(!cur||!cur.open)return;
  if(cur.endsIn>0){
    PL.timer=setInterval(()=>{
      cur.endsIn=Math.max(0,cur.endsIn-1);
      const el=$('pulseLeft');if(el)el.textContent=mmss(cur.endsIn);
      if(cur.endsIn===0&&asTeacher())pulseRefresh();
    },1000);
  }
  // Only the teacher polls; students never auto-poll to stay well within GAS concurrency limits.
  if(asTeacher()){
    PL.poll=setInterval(pulseRefresh,8000);
  }
}

async function pulseRefresh(){
  if(S.tab!=='pulse'&&!PL.stageClose)return;
  try{
    const next=await api('pulseView');
    if(S.tab!=='pulse'&&!PL.stageClose)return;
    PL.data=next;
    S.info.pulse=next.current&&next.current.open?{id:next.current.id,kind:next.current.kind,title:next.current.title,open:true}:null;
    pulseNoticePaint();
    if(S.tab==='pulse'&&!document.querySelector('.scrim')&&document.activeElement?.tagName!=='INPUT'&&document.activeElement?.tagName!=='TEXTAREA')pulsePaint();
    if(PL.stagePaint)PL.stagePaint();
    if(!next.current?.open){clearInterval(PL.poll);PL.poll=null;}
  }catch(error){/* retry on next tick */}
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
      <p class="hint" style="margin-top:0">🔒 全程匿名，同學看不到你選什麼；時間內可以更改答案。</p>
      ${form}${results}
    </section>`;
}

function pulseTeacherHtml(data){
  const cur=data.current,hist=data.history||[];
  const back='<button type="button" class="btn" data-pulse-back>← 返回點名</button>';
  let liveHtml='';
  if(cur){
    liveHtml=`<section class="card">
      <div class="rowline">
        ${cur.open?`<span class="tag ok">⚡ 進行中</span>${cur.endsIn?`<span class="num">剩 <b id="pulseLeft">${mmss(cur.endsIn)}</b></span>`:''}<span class="grow"></span><button type="button" class="btn" data-pulse-stop>結束快問</button>`
          :`<span class="tag no">已結束</span><span class="meta num">${cur.at.day.slice(5)} ${cur.at.time}</span><span class="grow"></span>`}
      </div>
      <h2 style="margin:10px 0 4px">${esc(cur.title)}</h2>
      <p class="hint" style="margin-top:0">已有 <b class="num">${cur.total}</b> 位同學匿名回覆</p>
      <div style="margin-top:12px">${pulseBars(cur)}</div>
      <div class="rowline" style="margin-top:14px">
        <button type="button" class="btn primary" data-pulse-stage>📽️ 投影給全班看</button>
        ${cur.heatmap?`<button type="button" class="btn" data-pulse-map aria-pressed="${PL.showMap}">${PL.showMap?'收起座位熱圖':'🗺️ 看匿名座位熱圖'}</button>`:''}
        <button type="button" class="btn" data-pulse-reload>更新</button>
      </div>
      ${PL.showMap&&cur.heatmap?pulseHeatmap(cur):''}
    </section>`;
  }

  const starter=`<h2>${cur&&cur.open?'發起新的一題（會結束目前這題）':'發起課堂快問'}</h2>
    <form class="card" id="pulseStartForm" novalidate>
      <div class="chips" role="radiogroup" aria-label="快問類型" style="margin-top:0">
        ${[['meter','🟢 聽懂了嗎？'],['choice','☑️ 快選投票'],['word','💬 匿名一句話']].map(([k,l])=>
          `<button type="button" class="chip" role="radio" data-pulse-kind="${k}" aria-checked="${PL.kind===k}" aria-pressed="${PL.kind===k}">${l}</button>`).join('')}
      </div>
      <label class="f" for="pulseTitle">題目</label>
      <input class="t" id="pulseTitle" maxlength="80" value="${esc(PL.kind==='meter'?'剛剛講的內容，大家目前感覺如何？':PL.kind==='word'?'用一句話寫下你現在的想法或疑問':'這題你選哪一個？')}">
      ${PL.kind==='choice'?`<label class="f" for="pulseOpts">選項（一行一個，2 到 6 個）</label>
        <textarea class="t" id="pulseOpts" style="min-height:108px">A\nB\nC\nD</textarea>`:''}
      <label class="f" for="pulseMinutes">作答時間</label>
      <select class="t" id="pulseMinutes">
        <option value="0" selected>手動結束（不限時）</option>
        <option value="1">1 分鐘</option><option value="2">2 分鐘</option>
        <option value="3">3 分鐘</option><option value="5">5 分鐘</option><option value="10">10 分鐘</option>
      </select>
      <p class="hint">${data.hasTodaySeats?'✅ 今天有實體座位點名紀錄：作答後可看匿名座位理解熱圖。':'同學回答完全匿名，不會在 LINE 群組發送訊息。'}</p>
      <p class="err" id="pulseStartErr" role="alert" hidden></p>
      <button type="submit" class="btn primary block" style="margin-top:12px">⚡ 立刻開始</button>
    </form>`;

  const histHtml=hist.length?`<h2>先前的快問紀錄</h2><div class="rows">${hist.map(p=>fold({
    id:'plHist-'+p.id,icon:p.kind==='meter'?'🟢':p.kind==='word'?'💬':'☑️',tone:'me',
    title:esc(p.title),hint:`${p.at.day.slice(5)} ${p.at.time}・${p.total} 人回覆`,
    body:pulseBars(p)+(p.heatmap?pulseHeatmap(p):'')
  })).join('')}</div>`:'';

  return `${subhead(back,'課堂快問')}${liveHtml}${starter}${histHtml}`;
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
      try{PL.data=await api('pulseStop');S.info.pulse=null;pulseNoticePaint();paint();pulsePaint();toast('快問已結束');}
      catch(error){toast(error.message,'alert');}
    });
  });
  PL.stageClose=close;PL.stagePaint=paint;paint();
  if(!PL.poll&&PL.data.current.open)PL.poll=setInterval(pulseRefresh,8000);
}

VIEW.pulse=async function(){
  const mine=++seq,prev=PL.data?JSON.stringify(PL.data):'';
  if(PL.data){pulsePaint();pulseWatch();}else skeleton(main,[120,160]);
  try{
    const r=await api('pulseView');if(mine!==seq||S.tab!=='pulse')return;
    PL.data=r;S.info.pulse=r.current&&r.current.open?{id:r.current.id,kind:r.current.kind,title:r.current.title,open:true}:null;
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
  if('pulseKind' in d){PL.kind=d.pulseKind;pulsePaint();return;}
  if('pulseMap' in d){PL.showMap=!PL.showMap;pulsePaint();return;}
  if('pulseStage' in d){pulseStage();return;}
  if('pulseStop' in d){
    busy(b,async()=>{try{PL.data=await api('pulseStop');S.info.pulse=null;pulseNoticePaint();pulsePaint();pulseWatch();toast('課堂快問已結束');}
      catch(error){toast(error.message,'alert');}});return;
  }
  if('pulsePick' in d){
    const cur=PL.data&&PL.data.current;if(!cur)return;
    busy(b,async()=>{try{
      const r=await api('pulseVote',{id:cur.id,choice:Number(d.pulsePick)});
      PL.data={...(PL.data||{}),current:r.current};pulsePaint();toast('已匿名送出');
    }catch(error){toast(error.message,'alert');}});
  }
});
main.addEventListener('submit',e=>{
  const form=e.target;if(S.tab!=='pulse')return;
  if(form.id==='pulseWordForm'){
    e.preventDefault();const cur=PL.data&&PL.data.current,text=$('pulseWordInput').value.trim(),err=$('pulseWordErr');
    err.hidden=true;
    if(!text){err.textContent='請先寫一句話再送出。';err.hidden=false;$('pulseWordInput').focus();return;}
    busy(form.querySelector('[type=submit]'),async()=>{try{
      const r=await api('pulseVote',{id:cur.id,text});
      PL.data={...(PL.data||{}),current:r.current};pulsePaint();toast('已匿名送出');
    }catch(error){err.textContent=error.message;err.hidden=false;}});
  }else if(form.id==='pulseStartForm'){
    e.preventDefault();const err=$('pulseStartErr');err.hidden=true;
    const title=$('pulseTitle').value.trim(),minutes=+$('pulseMinutes').value;
    const options=PL.kind==='choice'?$('pulseOpts').value.split('\n').map(s=>s.trim()).filter(Boolean):[];
    if(PL.kind==='choice'&&options.length<2){err.textContent='請至少輸入 2 個選項（一行一個）。';err.hidden=false;return;}
    busy(form.querySelector('[type=submit]'),async()=>{try{
      PL.data=await api('pulseStart',{kind:PL.kind,title,options,minutes});
      S.info.pulse={id:PL.data.current.id,kind:PL.data.current.kind,title:PL.data.current.title,open:true};
      pulseNoticePaint();pulsePaint();pulseWatch();window.scrollTo(0,0);toast('課堂快問已開始');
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
      heatmap:{layout:{name:'R205 教室',rows:['0P00','1101','1101','1101'],labels:{'1-2':'講台'}},
        seats:{'2-1':{c:0},'2-2':{c:0},'2-4':{c:0},'3-1':{c:1},'3-2':{c:0},'3-4':{c:1},'4-1':{c:2},'4-2':{c:2}}}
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
    if(t&&p.heatmap)out.heatmap=p.heatmap;
    return out;};
  if(action==='pulseView')return {current:view(),...(t?{hasTodaySeats:true,history:[]}:{})};
  if(action==='pulseStop'){p.open=false;return {current:view(),hasTodaySeats:true,history:[]};}
  if(action==='pulseStart'){
    Object.assign(p,{id:'p'+Date.now(),kind:b.kind,title:b.title||'課堂快問',
      options:b.kind==='meter'?['🟢 懂了','🟡 有點模糊','🔴 卡住了']:b.kind==='choice'?b.options:[],
      open:true,endsIn:(b.minutes||0)*60,at:{day:today,time:'10:45'},counts:(b.kind==='choice'?b.options:[0,0,0]).map(()=>0),words:[],mine:null});
    return {current:view(),hasTodaySeats:true,history:[]};
  }
  if(action==='pulseVote'){
    if(!p.open)throw Object.assign(new Error('這題課堂快問已經結束了。'),{code:'closed'});
    if(p.kind==='word'){p.mine={text:b.text};if(!p.words.includes(b.text))p.words.unshift(b.text);}
    else{if(p.mine)p.counts[p.mine.choice]=Math.max(0,p.counts[p.mine.choice]-1);p.mine={choice:b.choice};p.counts[b.choice]=(p.counts[b.choice]||0)+1;}
    return {current:view()};
  }
}
