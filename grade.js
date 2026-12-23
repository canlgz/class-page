// 學期成績建議 (總覽 → 名單與統計): a suggestion for the teacher, 0–100, with where each student stands in
// the class and why. Only the teacher gets it; nothing is sent to students or the group. Backend: src/grade.js.
// Shared LIFF helpers live in index.html.
const G={view:false,data:null,open:new Set(),set:false};
const gradeEntry=()=>!S.info.grade?'':entry({icon:'🎓',tone:'hand',title:'學期成績建議',hint:'綜合作業與討論，0–100 分，附評定理由；只有老師看得到',attrs:'data-grade-open'});
const gradeBand=b=>b?`<span class="tag ${/高於/.test(b)||b==='明顯高於全班'?'ok':/低於/.test(b)?'wait':''}">${esc(b)}</span>`:'';
const gradeMeter=(l)=>`<div class="grade-line"><div class="grade-k"><b>${esc(l.k)}</b><span class="hint num">佔 ${l.w}%・${l.s} 分</span></div>
  <div class="grade-meter" role="img" aria-label="${esc(l.k)} ${l.s} 分"><i style="width:${Math.max(0,Math.min(100,l.s))}%"></i></div>
  <p class="hint">${esc(l.t)}</p>${(l.notes||[]).map(n=>`<p class="hint grade-note">AI 摘要：${esc(n)}</p>`).join('')}</div>`;

function gradePaint(){
  const v=G.data,st=v.stats,max=Math.max(1,...st.bins);
  const back='<button type="button" class="btn summary-return" data-grade-back>‹ 返回總覽</button>';
  if(!st.n){main.innerHTML=back+'<h2 class="summary-list-title">學期成績建議</h2>'+empty('這學期的名單還沒有同學。同學在群組發言或填了選課確認後，這裡才算得出來。');return;}
  const s=v.settings;
  main.innerHTML=`${back}<h2 class="summary-list-title">學期成績建議</h2>
    <div class="card"><p class="hint" style="margin-top:0">${esc(v.notes[0])}</p></div>
    <h2>全班分布</h2>
    <div class="tiles four">
      <div class="tile"><div class="k">人數</div><div class="v">${st.n}</div></div>
      <div class="tile"><div class="k">平均</div><div class="v">${st.mean}</div></div>
      <div class="tile"><div class="k">中位數</div><div class="v">${st.median}</div></div>
      <div class="tile"><div class="k">標準差</div><div class="v">${st.sd}</div></div></div>
    <div class="card" style="margin-top:12px"><div class="bars grade-bars" role="img" aria-label="分數分布：${st.bins.map((n,i)=>`${i*10} 到 ${i===9?100:i*10+9} 分 ${n} 人`).join('，')}">
      ${st.bins.map((n,i)=>`<div><span class="num">${n||''}</span><i style="height:${Math.round(n/max*80)}%"></i><span class="num">${i*10}</span></div>`).join('')}</div>
      <p class="hint">每 10 分一格，數字是人數。最低 ${st.min} 分、最高 ${st.max} 分。</p></div>
    <h2>每位同學<span class="count">依建議分數排列</span></h2>
    <div class="rows">${v.people.map(p=>`<details class="fold grade-person" data-grade-person="${p.person}" ${G.open.has(p.person)?'open':''}>
      <summary><span class="grade-rank num">${p.rank}</span><span class="entry-text"><span><b>${esc(p.who)}</b> ${gradeBand(p.band)}</span><span class="hint num">${
        [p.parts.hw==null?'':'作業 '+p.parts.hw,'熱度 '+p.parts.heat,'品質 '+p.parts.quality].filter(Boolean).join('・')}</span></span>
        <span class="grade-score num">${p.score}</span>${ic('chev','i chev')}</summary>
      <div class="fold-body">${p.lines.map(gradeMeter).join('')}
        <div class="grade-next"><b>可以怎麼幫他</b><ul>${p.next.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>
        ${p.attended?`<p class="hint">點名出席 ${esc(p.attended)} 次（不計分）</p>`:''}</div></details>`).join('')}</div>
    <button type="button" class="btn block" style="margin-top:12px" id="gradeCopy">複製成績表（可貼到試算表）</button>
    <h2>怎麼算的</h2>
    <div class="rows">${fold({id:'gradeSetFold',icon:'⚖️',tone:'hand',title:'比重與分數範圍',hint:`作業 ${s.w.hw}%・熱度 ${s.w.heat}%・品質 ${s.w.quality}%，${s.range[0]}–${s.range[1]} 分`,open:G.set,
      body:`<form id="gradeForm" novalidate>
        <div class="grade-grid">${[['hw','作業'],['heat','討論熱度'],['quality','討論品質']].map(([k,t])=>`<label class="f" for="gradeW_${k}">${t} %<input class="t" id="gradeW_${k}" inputmode="numeric" maxlength="3" value="${s.w[k]}"></label>`).join('')}</div>
        <p class="hint">三個加起來要剛好 100。熱度看發言與分享的量、有幾週參與；品質看發言的作用、互相回應和推薦。</p>
        <div class="grade-grid"><label class="f" for="gradeLow">最低分<input class="t" id="gradeLow" inputmode="numeric" maxlength="3" value="${s.range[0]}"></label>
          <label class="f" for="gradeHigh">最高分<input class="t" id="gradeHigh" inputmode="numeric" maxlength="3" value="${s.range[1]}"></label>
          <label class="f" for="gradeLate">遲交算 %<input class="t" id="gradeLate" inputmode="numeric" maxlength="3" value="${s.late}"></label></div>
        <p class="hint">分數範圍：例如您習慣給 60 到 100 分，就填 60 和 100，表現會換算到這個區間。</p>
        ${v.homework.length?`<label class="f">每份作業的比重</label>${v.homework.map(h=>`<label class="grade-hw" for="gradeHw_${esc(h.id)}"><span class="grow">${esc(h.title)}<span class="meta num">截止 ${esc(h.day.slice(5))}${h.team?'・分組':''}</span></span>
          <input class="t" id="gradeHw_${esc(h.id)}" data-grade-hw="${esc(h.id)}" inputmode="decimal" maxlength="4" value="${h.weight}"></label>`).join('')}
          <p class="hint">預設每份都是 1。期末報告比較重就填 2 或 3；填 0 是不列入。</p>`:''}
        <p class="err" id="gradeErr" role="alert" hidden></p>
        <button class="btn primary block" style="margin-top:12px" type="submit">儲存並重新計算</button></form>`})}</div>
    <ul class="grade-notes">${v.notes.slice(1).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`;
  $('gradeCopy').addEventListener('click',async()=>{
    const text=['排名\t暱稱\t建議分數\t作業\t討論熱度\t討論品質\t在全班的位置'].concat(v.people.map(p=>[p.rank,p.who,p.score,p.parts.hw==null?'':p.parts.hw,p.parts.heat,p.parts.quality,p.band].join('\t'))).join('\n');
    try{await navigator.clipboard.writeText(text);toast('已複製，貼到試算表就是一張表');}catch(error){toast('這個瀏覽器不讓複製，請用電腦開啟再試','alert');}
  });
  $('gradeSetFold').addEventListener('toggle',e=>{G.set=e.currentTarget.open;});
  main.querySelectorAll('[data-grade-person]').forEach(d=>d.addEventListener('toggle',()=>{const id=Number(d.dataset.gradePerson);if(d.open)G.open.add(id);else G.open.delete(id);}));
  $('gradeForm').addEventListener('submit',e=>{
    e.preventDefault();const err=$('gradeErr');err.hidden=true;
    const n=id=>{const t=$(id).value.trim();return /^\d+$/.test(t)?Number(t):NaN;};
    const w={hw:n('gradeW_hw'),heat:n('gradeW_heat'),quality:n('gradeW_quality')},low=n('gradeLow'),high=n('gradeHigh'),late=n('gradeLate'),hw={};
    const fail=t=>{err.textContent=t;err.hidden=false;};
    if(!(w.hw+w.heat+w.quality===100))return fail('三個比重要是整數，加起來剛好 100（現在是 '+((w.hw+w.heat+w.quality)||'？')+'）。');
    if(!(low>=0&&high<=100&&low<high))return fail('分數範圍請填 0 到 100，最低分要比最高分小。');
    if(!(late>=0&&late<=100))return fail('遲交的折算請填 0 到 100。');
    for(const box of main.querySelectorAll('[data-grade-hw]')){const x=Number(box.value.trim());if(box.value.trim()===''||!(x>=0&&x<=10))return fail('每份作業的比重請填 0 到 10。');hw[box.dataset.gradeHw]=x;}
    busy(e.currentTarget.querySelector('[type=submit]'),async()=>{
      try{await api('gradeSave',{w,low,high,late,hw});G.data=await api('grade');if(G.view&&S.tab==='home'){gradePaint();toast('已重新計算');}}
      catch(error){fail(error.message);}});
  });
}
async function gradeScreen(){
  const mine=seq;
  if(G.data)gradePaint();else skeleton(main,[44,76,150,56,56,56]);
  try{
    const v=await api('grade');if(mine!==seq)return;
    const changed=!G.data||JSON.stringify(v)!==JSON.stringify(G.data);G.data=v;main.removeAttribute('aria-busy');
    if(changed&&!main.querySelector('#gradeForm :focus'))gradePaint();
  }catch(error){
    if(mine!==seq||G.data)return;main.removeAttribute('aria-busy');
    main.innerHTML='<button type="button" class="btn summary-return" data-grade-back>‹ 返回總覽</button>'+empty(esc(error.message),'<button type="button" class="btn" data-grade-open style="margin-top:12px">再試一次</button>');
  }
}
main.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if('gradeOpen' in t.dataset){G.view=true;render();main.focus({preventScroll:true});window.scrollTo(0,0);}
  else if('gradeBack' in t.dataset){G.view=false;render();main.focus({preventScroll:true});}
});
// Before the page's own handler paints the tab that was asked for.
$('tabs').addEventListener('click',()=>{G.view=false;},true);

// ---------- demo ----------
function demoGrade(action,b){
  const d=demo.grade||(demo.grade={w:{hw:50,heat:20,quality:30},late:80,range:[0,100]});
  if(action==='gradeSave'){Object.assign(d,{w:b.w,late:b.late,range:[b.low,b.high]});return {saved:true};}
  const raw=[[96,88,90],[100,62,71],[80,74,52],[100,35,30],[60,48,44],[40,12,8]],roles=[['提問','回答','整理歸納'],['回答','補充例子'],['提問','提出看法'],['提問'],['提出看法'],[]];
  const people=DEMO_PEOPLE.map((who,i)=>{
    const [hw,heat,quality]=raw[i],score=Math.round(d.range[0]+(hw*d.w.hw+heat*d.w.heat+quality*d.w.quality)/100*(d.range[1]-d.range[0])/100);
    return {person:i+3,who,score,parts:{hw,heat,quality},attended:(10-i)+'/10',
      lines:[{k:'作業',w:d.w.hw,s:hw,t:`已截止 5 份：準時 ${Math.round(hw/20)-(i===2?1:0)}、遲交 ${i===2?1:0}、未交 ${5-Math.round(hw/20)}。`},
        {k:'討論熱度',w:d.w.heat,s:heat,t:`發言 ${Math.round(heat/2)} 則、分享檔案 ${i%3} 個，12 個有討論的週次裡 ${Math.round(heat/9)} 週有發言；全班中位數 27 則。`},
        {k:'討論品質',w:d.w.quality,s:quality,t:`${roles[i].length?'AI 摘要記到的發言作用：'+roles[i].join('、'):'AI 摘要裡沒有記到他的發言作用'}；回應過 ${5-i} 人、被 ${Math.max(0,4-i)} 人回應；老師推薦 ${Math.max(0,2-i)} 次、${Math.max(0,3-i)} 位同學推薦。`,
          notes:i?[]:['用自己實習的例子回應同學對平台演算法的疑問。']}],
      next:[i===0?'各方面都穩定，可以請他帶討論或協助回應同學的提問。':i<3?'發言集中在少數幾週，可以鼓勵他平常也參與。':'還有作業沒交，可以先了解原因，再決定要不要讓他補交。']};
  }).sort((a,c)=>c.score-a.score);
  const scores=people.map(p=>p.score),n=scores.length,mean=scores.reduce((a,c)=>a+c,0)/n,sd=Math.sqrt(scores.reduce((a,c)=>a+(c-mean)**2,0)/n),bins=Array(10).fill(0);
  scores.forEach(x=>bins[Math.min(9,Math.floor(x/10))]++);
  people.forEach(p=>{const z=(p.score-mean)/sd;p.rank=1+scores.filter(x=>x>p.score).length;p.band=z>=1?'明顯高於全班':z>=.3?'高於平均':z>=-.3?'接近平均':z>=-1?'低於平均':'明顯低於全班';});
  const sorted=[...scores].sort((a,c)=>a-c);
  return {settings:{w:d.w,late:d.late,range:d.range},weights:d.w,homework:['讀書心得','個案分析','期中提案','田野筆記','期末報告'].map((title,i)=>({id:'demo'+i,title,day:['2026-09-22','2026-10-13','2026-11-10','2026-12-01','2026-12-22'][i],team:i===2,weight:i===4?2:1})),
    stats:{n,mean:Math.round(mean*10)/10,median:(sorted[2]+sorted[3])/2,sd:Math.round(sd*10)/10,min:sorted[0],max:sorted[n-1],bins},people,
    notes:['這是給老師參考的建議，同學看不到，也不會出現在群組。最後的成績請老師自己決定。','成果檔案的內容機器人沒有讀：作業只看有沒有交、準不準時（遲交算 '+d.late+'%），品質請老師看過後自行調整。','點名出席只列出來給老師對照，不算進分數。']};
}
