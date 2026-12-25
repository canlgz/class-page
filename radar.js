// 🧭 老師課前 1 分鐘雷達 (總覽): cross-module alerts + one-tap care email.
// Backend: src/radar.js. Teacher-only; zero AI calls, zero automatic messages.
const RD={data:null,open:null};

function radarHost(){return S.info.radar?'<div id="radarBox" style="margin-bottom:12px"></div>':'';}

function radarSummaryText(r){
  const parts=[];
  if(r.watch.length)parts.push(`${r.watch.length} 位需關注`);
  if(r.todo.pokes.count)parts.push(`${r.todo.pokes.count} 則未回戳戳`);
  if(r.todo.wishes)parts.push(`${r.todo.wishes} 個新願望`);
  if(r.todo.stuck.length)parts.push(`${r.todo.stuck.length} 個卡關點`);
  if(r.todo.memberWaiting)parts.push(`${r.todo.memberWaiting} 人未填確認`);
  return parts.length?parts.join('・'):'目前班級狀態平穩，沒有緊急紅燈';
}

function radarPaint(r){
  const box=$('radarBox');if(!box)return;
  const hasHigh=r.watch.some(w=>w.level==='high')||r.todo.pokes.count>0;
  const open=RD.open??hasHigh;
  const emptyTodo=!r.todo.pokes.count&&!r.todo.wishes&&!r.todo.stuck.length&&!r.todo.pending&&!r.todo.memberWaiting;
  const body=`${r.watch.length?`<h3 style="margin-top:0">需關注同學（${r.watch.length}）</h3>
      <ul class="list radar-list">${r.watch.map(w=>`<li>
        <div class="grow">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <b>${esc(w.who)}</b>
            <span class="tag ${w.level==='high'?'no':'wait'}">${w.level==='high'?'優先關注':'留意'}</span>
          </div>
          <div class="meta">${w.signals.map(s=>esc(s)).join('・')}</div>
        </div>
        <div class="radar-actions">
          <button type="button" class="linkbtn" data-person="${w.person}" data-name="${esc(w.who)}">紀錄</button>
          ${w.mail?`<button type="button" class="btn radar-mail" data-radar-mail="${w.person}" data-radar-who="${esc(w.who)}" data-radar-why="${esc(w.signals.join('、'))}">✉️ 關懷信</button>`:'<span class="hint" style="font-size:12px">無信箱</span>'}
        </div></li>`).join('')}</ul>
      <p class="hint">綜合近幾次點名、逾期作業與近兩週討論活躍度自動交叉比對，只給老師看。</p>`
    :'<p class="hint" style="margin-top:0">目前沒有同時出現多項掉隊訊號的同學。</p>'}
    ${!emptyTodo?`<h3 style="margin-top:16px">上課前待收尾</h3><div class="radar-todos">
      ${r.todo.pokes.count?`<div class="radar-item"><b>🤫 ${r.todo.pokes.count} 則戳戳還沒回覆</b>
        ${r.todo.pokes.items.map(p=>`<p class="hint" style="margin:4px 0 0">${esc(p.who)}（${esc(p.when)}）：「${esc(p.text)}」</p>`).join('')}
        <p class="hint" style="margin:4px 0 0">在和機器人的私訊打 <code>//戳戳</code> 可直接回覆。</p></div>`:''}
      ${r.todo.wishes?`<div class="radar-item"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <b>🌳 許願樹有 ${r.todo.wishes} 個願望還沒回應</b>
        <button type="button" class="linkbtn" data-wish-enter>去看看 ›</button></div></div>`:''}
      ${r.todo.stuck.length?`<div class="radar-item"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <b>🧩 ${esc(r.todo.stuckWeek)} 討論卡關點</b>
        ${r.todo.stuckMonday?`<button type="button" class="linkbtn" data-summary-view="${esc(r.todo.stuckMonday)}">看摘要 ›</button>`:''}</div>
        <ul class="radar-ul">${r.todo.stuck.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></div>`:''}
    </div>`:''}`;

  box.innerHTML=fold({id:'radarFold',icon:'🧭',tone:hasHigh?'ask':'news',title:'課前 1 分鐘雷達',
    hint:esc(radarSummaryText(r)),body,open});
  if(hasHigh)$('radarFold')?.classList.add('is-due');
  $('radarFold')?.addEventListener('toggle',e=>{RD.open=e.currentTarget.open;});
}

async function radarLoad(req){
  const box=$('radarBox');if(!box)return;
  if(RD.data)radarPaint(RD.data);else box.innerHTML='<div class="sk" style="height:60px"></div>';
  try{
    const r=await (req||api('radar'));if($('radarBox')!==box)return;
    const changed=!RD.data||JSON.stringify(RD.data)!==JSON.stringify(r);
    RD.data=r;if(changed)radarPaint(r);
  }catch(error){if($('radarBox')===box&&!RD.data)box.innerHTML='';}
}

main.addEventListener('click',e=>{
  const b=e.target.closest('button[data-radar-mail]');if(!b)return;
  const person=Number(b.dataset.radarMail),who=b.dataset.radarWho||'',why=b.dataset.radarWhy||'';
  if(typeof mailDialog==='function'){
    mailDialog({
      person,
      subject:'這幾週上課還好嗎？',
      body:`${who} 你好：\n\n老師留意到你最近在課堂上有些狀況（${why}），想關心一下你最近還好嗎？\n如果有任何學習上的困難、需要補交或調整進度，隨時直接回信告訴老師，我們一起想辦法。`
    });
  }
});

// ---------- demo ----------
function demoRadar(){
  return {
    watch:[
      {person:6,who:'張家豪',mail:true,level:'high',signals:['近 3 次點名未到','缺交 1 份作業（期中訪談逐字稿）','16 天沒在群組互動']},
      {person:7,who:'李宜蓁',mail:true,level:'mid',signals:['近 3 次點名缺席 2 次','15 天沒在群組互動']}
    ],
    todo:{
      pokes:{count:1,items:[{who:'陳語彤',text:'老師，下週的報告可以晚一天交嗎？',when:'12/23 21:14'}]},
      wishes:1,
      memberWaiting:0,
      stuck:['「讀者付錢買的是內容還是免於廣告」還分不清，討論時兩者常混在一起。','期中報告的格式要求還不清楚。'],
      pending:2,
      stuckWeek:week(today)||'本週',
      stuckMonday:monday(today)
    }
  };
}
