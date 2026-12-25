// ✨ 我的這學期: personal semester learning recap card + client-side PNG card export.
// Backend: src/recap.js. Opened by the teacher in 設定 → 跟同學互動; strictly private, no scores or ranks.
const RC={data:null,status:null};

function recapEntry(){
  if(!S.info.recap?.open)return '';
  return entry({icon:'✨',tone:'me',title:'我的這學期',hint:'專屬足跡卡、座位熱圖與紀念圖',attrs:'data-recap-enter'});
}
function recapEnter(){S.tab='recap';render();main.focus({preventScroll:true});}

// Draw the personal seat heatmap using the classroom layout from rollcall.js.
function recapSeatGrid(grid){
  if(!grid||!grid.rows?.length)return '';
  const max=Math.max(1,grid.max||1),cols=grid.rows[0].length;
  const labels=grid.labels||{};
  const cells=[];
  grid.rows.forEach((rowStr,r)=>{
    [...rowStr].forEach((ch,c)=>{
      const key=`${r+1}-${c+1}`,n=grid.counts?.[key]||0;
      if(ch==='1'){
        const lv=n?Math.min(4,Math.ceil(n/max*4)):0;
        cells.push(`<div class="rc-seat lv${lv}" title="第 ${r+1} 排第 ${c+1} 位：${n} 次">${n||''}</div>`);
      }else if(ch==='P'||ch==='T'){
        cells.push(`<div class="rc-seat rc-podium">${esc((labels[`${r}-${c}`]||(ch==='P'?'講台':'老師')).slice(0,2))}</div>`);
      }else if(ch==='L'){
        cells.push(`<div class="rc-seat rc-label">${esc((labels[`${r}-${c}`]||'').slice(0,2))}</div>`);
      }else{
        cells.push('<div class="rc-seat rc-empty"></div>');
      }
    });
  });
  return `<div class="rc-grid-wrap"><div class="rc-grid" style="grid-template-columns:repeat(${cols},minmax(0,1fr))" role="img" aria-label="個人座位熱圖：${esc(grid.name)}">${cells.join('')}</div>
    <p class="hint" style="margin:6px 0 0;text-align:center">${esc(grid.name)}・顏色越深代表越常坐這裡</p></div>`;
}

function recapPaint(){
  const v=RC.data,t=asTeacher();
  const back=`<button type="button" class="btn" data-recap-back>← 返回${t?'設定':'我的'}</button>`;
  if(!v)return;
  const closedBanner=!v.open?`<div class="card" style="background:var(--warn-soft);border-color:transparent;margin-bottom:12px"><p style="margin:0;font-size:14px;color:var(--warn)"><b>老師預覽模式</b>：目前尚未對同學開放，打開開關後同學就會在「我的」和群組選單看到自己的這學期。</p></div>`:'';
  const emptyAll=!v.talk.messages&&!v.talk.files&&!v.seats.attended&&!v.hw.done;

  main.innerHTML=`${subhead(back,'我的這學期')}${closedBanner}
    <section class="rc-hero">
      <div class="rc-eyebrow">✨ 學期學習足跡</div>
      <h2 class="rc-title">${esc(v.course)}</h2>
      <p class="rc-sub">${esc(v.nickname)} 的專屬紀錄${v.talk.activeWeeks?`・參與了 ${v.talk.activeWeeks} 個討論週次`:''}</p>
      <div class="rc-kpis">
        <div><b class="num">${v.talk.messages}</b><span>則發言</span></div>
        <div><b class="num">${v.talk.files}</b><span>次分享檔案</span></div>
        <div><b class="num">${v.praise.teacher+v.praise.peers}</b><span>次被推薦</span></div>
        <div><b class="num">${v.seats.attended}</b><span>次點名簽到</span></div>
      </div>
    </section>
    ${emptyAll?`<div class="card" style="margin-top:12px">${empty('你在這門課的紀錄還不多，繼續在群組討論或點名後再來看看吧！')}</div>`:`
    ${v.badges.length?`<h2>專屬亮點</h2><div class="rc-badges">${v.badges.map(b=>`<div class="card rc-badge"><span class="rc-badge-ic">${b.icon}</span><div><b>${esc(b.title)}</b><div class="hint">${esc(b.note)}</div></div></div>`).join('')}</div>`:''}

    ${v.seats.attended?`<h2>我的教室座位</h2><section class="card">
      <p style="margin:0">這學期簽到 <b class="num">${v.seats.attended}</b>${v.seats.sessions?` / ${v.seats.sessions}`:''} 次${v.seats.favorite?`，最常坐 <b>${esc(v.seats.favorite.label)}</b>（${v.seats.favorite.count} 次）`:''}。</p>
      ${recapSeatGrid(v.seats.grid)}
    </section>`:''}

    ${v.roles.length||v.praise.top?`<h2>討論裡的角色與金句</h2><section class="card">
      ${v.roles.length?`<div class="summary-chips" style="margin-bottom:10px">${v.roles.map(r=>`<span class="tag summary-role">${esc(r.label)} × ${r.count}</span>`).join('')}</div>`:''}
      ${v.roleNotes.map(n=>`<p class="hint" style="margin:4px 0">• ${esc(n)}</p>`).join('')}
      ${v.praise.top?`<div class="rc-quote"><div class="hint">🌟 最受歡迎的一句話（${v.praise.top.week?esc(v.praise.top.week)+'・':''}${dayLabel(v.praise.top.day)}）</div>
        <p style="margin:4px 0 0">「${esc(v.praise.top.text)}」</p></div>`:''}
    </section>`:''}

    <h2>交流與日常</h2><section class="card">
      <ul class="rc-facts">
        ${v.talk.busiestWeek?`<li><span>最投入的一週</span><b>${esc(v.talk.busiestWeek.w)}（${v.talk.busiestWeek.count} 則）</b></li>`:''}
        ${v.social.repliedTo||v.social.repliedBy?`<li><span>課堂交流</span><b>回應過 ${v.social.repliedTo} 位、被 ${v.social.repliedBy} 位回應</b></li>`:''}
        ${v.social.buddies.length?`<li><span>最常切磋的夥伴</span><b>${v.social.buddies.map(b=>esc(b.who)).join('、')}</b></li>`:''}
        ${v.hw.total?`<li><span>作業完成度</span><b>已交 ${v.hw.done} / ${v.hw.total} 份${v.hw.onTime===v.hw.total&&v.hw.total?'（全部準時 ✨）':''}</b></li>`:''}
        ${v.mood?`<li><span>最常用貼圖情緒</span><b>${esc(v.mood.mood)}（${v.mood.count} 次）</b></li>`:''}
        ${v.lucky.wins?`<li><span>🍀 幸運號碼</span><b>中獎 ${v.lucky.wins} 次</b></li>`:''}
      </ul>
    </section>

    <div style="margin-top:16px">
      <button type="button" class="btn primary block" id="recapSaveCard">📸 生成紀念圖卡</button>
      <p class="hint" style="text-align:center">完全在你的手機上繪製，不會上傳或分享給任何人。</p>
    </div>`}
    <p class="hint" style="margin-top:12px">這份足跡卡只有你自己看得到，沒有排名、也不含任何分數。</p>`;

  const btn=$('recapSaveCard');
  if(btn)btn.addEventListener('click',()=>recapExportCard(v));
}

// Client-side Canvas PNG generator (900x1200 commemorative card).
function recapWrapText(ctx,text,maxW,maxLines){
  const lines=[];let cur='';
  for(const ch of Array.from(String(text||''))){
    if(ch==='\n'){lines.push(cur);cur='';continue;}
    if(ctx.measureText(cur+ch).width>maxW){
      lines.push(cur);cur=ch;
      if(lines.length>=maxLines-1)break;
    }else cur+=ch;
  }
  if(cur)lines.push(cur);
  if(lines.length>maxLines){lines.length=maxLines;}
  return lines;
}
function recapRoundRect(ctx,x,y,w,h,r){
  ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function recapExportCard(v){
  try{
    const W=900,H=1200,cv=document.createElement('canvas');cv.width=W;cv.height=H;
    const ctx=cv.getContext('2d');
    const font='-apple-system,BlinkMacSystemFont,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';
    // Warm sunset gradient matching the student menu identity.
    const g=ctx.createLinearGradient(0,0,W,H);
    g.addColorStop(0,'#c2410c');g.addColorStop(0.55,'#cf3a60');g.addColorStop(1,'#4c3ca8');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    // Decorative soft circles.
    ctx.fillStyle='rgba(255,255,255,0.08)';
    ctx.beginPath();ctx.arc(W-90,120,210,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(110,H-130,240,0,Math.PI*2);ctx.fill();

    // Inner glass card.
    recapRoundRect(ctx,48,54,W-96,H-108,32);ctx.fillStyle='rgba(255,255,255,0.95)';ctx.fill();

    ctx.fillStyle='#cf3a60';ctx.font=`700 24px ${font}`;ctx.fillText('✨ 我的這學期・學習足跡卡',92,126);
    ctx.fillStyle='#1f2328';ctx.font=`800 44px ${font}`;
    const titleLines=recapWrapText(ctx,v.course,W-184,2);
    titleLines.forEach((line,i)=>ctx.fillText(line,92,186+i*54));
    let y=186+titleLines.length*54+10;
    ctx.fillStyle='#59636e';ctx.font=`600 28px ${font}`;
    ctx.fillText(`${v.nickname}${v.talk.activeWeeks?`・共參與 ${v.talk.activeWeeks} 週`:''}`,92,y);
    y+=44;

    // 4 KPI boxes.
    const kpis=[[v.talk.messages,'則發言'],[v.talk.files,'次分享檔案'],[v.praise.teacher+v.praise.peers,'次被推薦'],[v.seats.attended,'次簽到']];
    const bw=(W-184-36)/4;
    kpis.forEach(([num,lbl],i)=>{
      const bx=92+i*(bw+12);
      recapRoundRect(ctx,bx,y,bw,126,18);ctx.fillStyle='#f6f8fa';ctx.fill();
      ctx.fillStyle='#0f3d6e';ctx.font=`800 42px ${font}`;ctx.textAlign='center';ctx.fillText(String(num),bx+bw/2,y+64);
      ctx.fillStyle='#59636e';ctx.font=`600 20px ${font}`;ctx.fillText(lbl,bx+bw/2,y+102);
    });
    ctx.textAlign='left';y+=162;

    // Badges row.
    if(v.badges.length){
      ctx.fillStyle='#1f2328';ctx.font=`700 26px ${font}`;ctx.fillText('專屬亮點',92,y);y+=20;
      const cols=2,cw=(W-184-16)/cols;
      v.badges.slice(0,4).forEach((b,i)=>{
        const cx=92+(i%2)*(cw+16),cy=y+Math.floor(i/2)*96;
        recapRoundRect(ctx,cx,cy,cw,82,16);ctx.fillStyle='#fff4ee';ctx.fill();
        ctx.fillStyle='#1f2328';ctx.font=`700 24px ${font}`;ctx.fillText(`${b.icon} ${b.title}`,cx+20,cy+38);
        ctx.fillStyle='#59636e';ctx.font=`400 18px ${font}`;ctx.fillText(b.note.slice(0,20),cx+20,cy+66);
      });
      y+=Math.ceil(Math.min(4,v.badges.length)/2)*96+26;
    }

    // Favorite quote.
    if(v.praise.top){
      recapRoundRect(ctx,92,y,W-184,166,20);ctx.fillStyle='#eef1fb';ctx.fill();
      ctx.fillStyle='#4c3ca8';ctx.font=`700 22px ${font}`;ctx.fillText('🌟 這學期最受歡迎的一句話',120,y+40);
      ctx.fillStyle='#1f2328';ctx.font=`600 24px ${font}`;
      recapWrapText(ctx,'「'+v.praise.top.text+'」',W-240,3).forEach((line,i)=>ctx.fillText(line,120,y+80+i*34));
      y+=194;
    }

    // Bottom facts.
    const facts=[];
    if(v.seats.favorite)facts.push(`📍 最常坐的位置：${v.seats.favorite.label}（${v.seats.favorite.count} 次）`);
    if(v.roles.length)facts.push(`💡 課堂角色：${v.roles.slice(0,3).map(r=>r.label).join('、')}`);
    if(v.social.buddies.length)facts.push(`🤝 最常切磋夥伴：${v.social.buddies.map(b=>b.who).join('、')}`);
    if(v.hw.total)facts.push(`📤 作業進度：完成 ${v.hw.done} / ${v.hw.total} 份`);
    if(v.mood)facts.push(`😊 最常用貼圖情緒：${v.mood.mood}`);
    if(v.lucky.wins)facts.push(`🍀 幸運號碼中獎 ${v.lucky.wins} 次`);
    ctx.fillStyle='#1f2328';ctx.font=`600 23px ${font}`;
    facts.slice(0,5).forEach((line,i)=>{if(y+i*40<H-110)ctx.fillText(line,92,y+i*40);});

    // Footer watermark.
    ctx.fillStyle='#8c959f';ctx.font=`500 20px ${font}`;ctx.textAlign='center';
    ctx.fillText('LearningBot・我的這學期足跡卡',W/2,H-78);

    const url=cv.toDataURL('image/png');
    sheet(`<h3 id="sheetTitle">你的這學期紀念圖卡</h3>
      <img src="${url}" alt="我的這學期紀念圖卡" style="width:100%;border-radius:12px;border:1px solid var(--line);display:block">
      <p class="hint">在手機上長按圖片即可儲存到相簿，或按下方按鈕下載。</p>
      <div class="row"><button type="button" class="btn" data-close>關閉</button>
        <a class="btn primary" href="${url}" download="${esc(v.course)}-${esc(v.nickname)}-我的這學期.png" style="text-decoration:none">下載圖片</a></div>`);
  }catch(error){toast('繪製圖卡失敗，請直接截圖保存','alert');}
}

VIEW.recap=async function(){
  const mine=++seq,prev=RC.data?JSON.stringify(RC.data):'';
  if(RC.data)recapPaint();else skeleton(main,[150,96,120]);
  try{
    const r=await api('recapMine');if(mine!==seq||S.tab!=='recap')return;
    RC.data=r;main.removeAttribute('aria-busy');
    if(!prev||JSON.stringify(r)!==prev)recapPaint();
  }catch(error){
    if(mine!==seq)return;main.removeAttribute('aria-busy');
    if(!prev)main.innerHTML=`<button type="button" class="btn" data-recap-back style="margin-bottom:12px">← 返回</button>`+problem(error,'view');
  }
};

// ---------- teacher settings switch (設定 → 跟同學互動) ----------
function recapSwitchPaint(box,st){
  if(!box)return;RC.status=st;
  box.innerHTML=`<h3>✨ 我的這學期（期末限定）</h3><div class="card">
    <div style="display:flex;align-items:center;gap:12px">
      <div class="grow"><b>${st.on?'已開放同學查看':'目前關閉'}</b>
        <p class="hint" style="margin:4px 0 0">開放後，群組選單的「🎓 期末限定」和課堂頁「我的」會出現「✨ 我的這學期」，每位同學只看得到自己的座位熱圖、討論角色與足跡卡（不含分數或排名）。</p></div>
      <button type="button" class="btn ${st.on?'':'primary'}" data-recap-switch="${st.on?'off':'on'}">${st.on?'關閉':'開放'}</button></div>
    <button type="button" class="linkbtn" data-recap-enter style="padding-left:0;margin-top:8px">預覽我的足跡卡 ›</button></div>`;
}
async function loadRecapSwitch(box){
  if(!box)return;
  if(RC.status)recapSwitchPaint(box,RC.status);else box.innerHTML='<h3>✨ 我的這學期</h3><div class="sk" style="height:80px"></div>';
  try{const st=await api('recapStatus');if(box.isConnected)recapSwitchPaint(box,st);}
  catch(error){if(box.isConnected)box.innerHTML='';}
}

main.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if('recapEnter' in b.dataset)return recapEnter();
  if('recapBack' in b.dataset){S.tab=asTeacher()?'set':'me';render();main.focus({preventScroll:true});return;}
  if('recapSwitch' in b.dataset){
    const on=b.dataset.recapSwitch==='on';
    busy(b,async()=>{
      try{
        const st=await api('recapSwitch',{on});
        S.info.recap=st.on?{open:true}:null;
        recapSwitchPaint($('recapSettings'),st);
        toast(st.on?'已開放「我的這學期」給同學':'已關閉「我的這學期」');
      }catch(error){toast(error.message,'alert');}
    });
  }
});

// ---------- demo ----------
const demoRecapOn=new Map([['a',true]]);
function demoRecapInfo(){return demoRecapOn.get(demo.course)?{open:true}:null;}
function demoRecap(action,b){
  const open=!!demoRecapOn.get(demo.course);
  if(action==='recapStatus')return {on:open};
  if(action==='recapSwitch'){demoRecapOn.set(demo.course,!!b.on);return {on:!!b.on};}
  if(action==='recapMine'){
    if(!open&&(!demo.teacher||b.asStudent))throw Object.assign(new Error('老師還沒開放「我的這學期」回顧。'),{code:'recap_off'});
    return {
      open,course:demo.name,nickname:demo.nick,week1:demo.week1||monday(taipei(-66)),semesterWeeks:demoWeeks(),
      talk:{messages:34,files:5,activeWeeks:11,totalWeeks:13,busiestWeek:{w:'W8',count:9},firstDay:taipei(-64)},
      roles:[{role:'example',label:'補充例子',count:4},{role:'ask',label:'提問',count:3},{role:'organize',label:'整理歸納',count:2}],
      roleNotes:['在「付費牆要擋多少」舉計量式付費牆的例子支持觀點。','整理了小組報告的訪談分工。'],
      praise:{teacher:2,peers:5,givers:3,top:{text:'我覺得讀者願意付錢買的往往不是「文章篇數」，而是「不被廣告打擾的閱讀體驗」加上穩定的編輯視角。',day:taipei(-2),week:week(taipei(-2)),star:3,starT:1}},
      social:{repliedTo:4,repliedBy:5,buddies:[{who:'林柏宇',count:6},{who:'王子晴',count:4},{who:'張家豪',count:2}]},
      seats:{attended:12,sessions:13,favorite:{raw:'2-2',label:'第 2 排第 2 位',count:7},
        grid:{name:'R205 教室',rows:['0P00','1101','1101','1101'],labels:{'0-1':'講台'},counts:{'2-2':7,'3-2':3,'2-1':2},max:7}},
      hw:{total:3,done:3,onTime:3},
      lucky:{wins:1},
      mood:{mood:'感謝',count:6},
      badges:[
        {icon:'📍',title:'固定席常客',note:'第 2 排第 2 位 坐了 7 次'},
        {icon:'📤',title:'準時交作業達人',note:'3 份作業全數準時'},
        {icon:'🌟',title:'老師認證好觀點',note:'獲得老師推薦 2 次'},
        {icon:'🍀',title:'課堂幸運兒',note:'抽中幸運號碼 1 次'}
      ]
    };
  }
}
