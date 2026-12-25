// 📚 課堂精華庫:名詞小辭典、精選金句、課堂分享連結牆 (backend: src/vault.js).
// Shared LIFF helpers live in index.html. Zero extra AI calls, zero LINE sends.
const VA={data:null,tab:'quotes',q:''};
const vaultEntry=(teacher=false)=>!S.info.vault?'':entry({icon:'📚',tone:'news',title:'課堂精華庫',
  hint:teacher?'名詞辭典、精選金句、全班分享連結':'複習這學期的名詞、精選金句與好文連結',attrs:'data-vault-enter'});

function vaultEnter(tab){
  if(tab)VA.tab=tab;
  S.tab='vault';render();main.focus({preventScroll:true});
}

function vaultPaint(){
  const v=VA.data,t=asTeacher();
  const back=`<button type="button" class="btn" data-vault-back>← 返回${t?'總覽':'摘要'}</button>`;
  if(!v)return;
  // Auto-select the first non-empty tab on initial entry if the current tab has nothing.
  const order=['quotes','terms','links'];
  if(!v[VA.tab]?.length){
    const first=order.find(k=>v[k]?.length);
    if(first)VA.tab=first;
  }
  const q=VA.q.trim().toLowerCase();
  const match=s=>!q||String(s||'').toLowerCase().includes(q);
  const terms=(v.terms||[]).filter(x=>match(x.term+' '+x.note+' '+x.who));
  const quotes=(v.quotes||[]).filter(x=>match(x.text+' '+x.who));
  const links=(v.links||[]).filter(x=>match(x.url+' '+x.text+' '+x.who));

  let body='';
  if(VA.tab==='quotes'){
    body=quotes.length?`<div class="vault-list">${quotes.map(x=>`<article class="card vault-card">
      <div class="vault-meta"><b>${esc(x.who)}</b><span class="meta num">${dayLabel(x.day)}${x.week?`<span class="wk">${esc(x.week)}</span>`:''} ${esc(x.time)}</span>
        <span class="vault-stars">${x.starT?`<span class="tag ok">🌟 老師推薦</span>`:''}${x.peers?`<span class="tag">👍 ${x.peers} 位同學</span>`:''}</span></div>
      <div class="text" style="margin-top:8px">${linkify(x.text)}</div>
      <div class="vault-foot"><button type="button" class="linkbtn" data-summary-log="${esc(x.day)}">看當天對話 ›</button></div>
    </article>`).join('')}</div>`
      :empty(q?'找不到符合的精選金句。':'這學期還沒有被推薦的留言。在歷程按 🌟 或在群組回覆 👍，精彩發言就會收進這裡。');
  }else if(VA.tab==='terms'){
    body=!v.notesOn&&!terms.length?empty('這門課的「歷程補充」目前是關閉的。')
      :terms.length?`<div class="vault-list">${terms.map(x=>`<article class="card vault-card${x.off?' vault-off':''}">
        <div class="vault-meta"><b>📖 ${esc(x.term)}</b><span class="meta num">${dayLabel(x.day)}${x.week?`<span class="wk">${esc(x.week)}</span>`:''}</span></div>
        <p class="vault-note">${esc(x.note)}</p>
        ${x.off?'<p class="hint">已隱藏，同學看不到</p>':''}
        <div class="vault-foot"><span class="hint">由 ${esc(x.who)} 提到</span>
          <button type="button" class="linkbtn" data-summary-log="${esc(x.day)}">看當天對話 ›</button></div>
      </article>`).join('')}</div>`
      :empty(q?'找不到符合的名詞。':'目前還沒有整理出專有名詞。平常在群組討論專有名詞，機器人會自動幫大家做小辭典。');
  }else{
    body=links.length?`<div class="vault-list">${links.map(x=>`<article class="card vault-card${x.off?' vault-off':''}">
      <div class="vault-meta"><b>${esc(x.who)}</b><span class="meta num">${dayLabel(x.day)}${x.week?`<span class="wk">${esc(x.week)}</span>`:''}</span></div>
      ${x.text?`<p class="vault-note">🔗 ${esc(x.text)}</p>`:''}
      <div class="text" style="font-size:14px;margin-top:4px;overflow-wrap:anywhere">${linkify(x.url)}</div>
      ${x.off?'<p class="hint">簡介已隱藏，同學看不到</p>':''}
      <div class="vault-foot"><button type="button" class="linkbtn" data-summary-log="${esc(x.day)}">看當天對話 ›</button></div>
    </article>`).join('')}</div>`
      :empty(q?'找不到符合的連結。':'這學期群組裡還沒有大家貼過的網頁連結。');
  }

  main.innerHTML=`${subhead(back,'課堂精華庫')}
    <p class="hint" style="margin-top:0">把這學期群組裡被推薦的好觀點、專有名詞說明和大家分享的連結收在一起，方便隨時複習。</p>
    <div class="search" style="margin-top:12px">${ic('search')}<label class="sr" for="vaultQ">搜尋精華內容</label>
      <input id="vaultQ" type="search" enterkeyhint="search" placeholder="搜尋名詞、金句、連結或同學" value="${esc(VA.q)}" autocomplete="off"></div>
    <div class="summary-tabs" role="tablist" aria-label="精華分類" style="margin-top:12px">
      <button type="button" role="tab" aria-selected="${VA.tab==='quotes'}" data-vault-tab="quotes">🌟 金句（${v.counts.quotes}）</button>
      <button type="button" role="tab" aria-selected="${VA.tab==='terms'}" data-vault-tab="terms">📖 名詞（${v.counts.terms}）</button>
      <button type="button" role="tab" aria-selected="${VA.tab==='links'}" data-vault-tab="links">🔗 連結（${v.counts.links}）</button></div>
    <div style="margin-top:12px">${body}</div>`;
}

VIEW.vault=async function(){
  const mine=++seq,prev=VA.data?JSON.stringify(VA.data):'';
  if(VA.data)vaultPaint();else skeleton(main,[48,48,96,96]);
  try{
    const r=await api('vault');if(mine!==seq||S.tab!=='vault')return;
    VA.data=r;main.removeAttribute('aria-busy');
    if(!prev||JSON.stringify(r)!==prev)vaultPaint();
  }catch(error){
    if(mine!==seq)return;main.removeAttribute('aria-busy');
    if(!prev)main.innerHTML=problem(error,'view');
  }
};

main.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if('vaultEnter' in b.dataset)return vaultEnter();
  if('vaultBack' in b.dataset){S.tab=asTeacher()?'home':'sum';render();main.focus({preventScroll:true});return;}
  if('vaultTab' in b.dataset){VA.tab=b.dataset.vaultTab;vaultPaint();return;}
});
main.addEventListener('input',e=>{
  if(e.target.id!=='vaultQ')return;
  VA.q=e.target.value;vaultPaint();
  const box=$('vaultQ');if(box){box.focus();box.setSelectionRange(box.value.length,box.value.length);}
});

// ---------- demo ----------
function demoVault(){
  return {
    notesOn:demoNotes.on,
    counts:{terms:2,quotes:2,links:2},
    terms:[
      {key:'tdemotimecode',term:'時間碼',note:'標出每句話在錄音第幾分第幾秒的記號',day:taipei(-1),week:week(taipei(-1)),row:15,who:'張家豪'},
      {key:'tdemopaywall',term:'計量式付費牆',note:'每月開放幾篇免費閱讀，超過篇數才需要付費訂閱的機制',day:taipei(-5),week:week(taipei(-5)),row:11,who:'陳語彤'}
    ],
    quotes:[
      {row:18,day:taipei(-2),time:'14:20',week:week(taipei(-2)),who:'陳語彤',text:'我覺得讀者願意付錢買的往往不是「文章篇數」，而是「不被廣告打擾的閱讀體驗」加上穩定的編輯視角。',star:3,starT:1,peers:2,mine:!asTeacher()},
      {row:14,day:taipei(-3),time:'11:30',week:week(taipei(-3)),who:'林柏宇',text:'整理了三家串流平台 2026 的分潤模式，Netflix 和 Disney+ 最大的差別在於後端授權回收。',star:2,starT:0,peers:2,mine:false}
    ],
    links:[
      {key:'ldemostream01',url:'https://example.com/streaming-revenue-share-2026',text:'新聞：串流平台怎麼跟創作者分潤',blocked:false,day:taipei(-2),week:week(taipei(-2)),row:18,who:'陳語彤'},
      {key:'ldemopaywall2',url:'https://example.com/news-subscription-benchmarks',text:'報告：全球新聞媒體訂閱轉換率比較',blocked:false,day:taipei(-5),week:week(taipei(-5)),row:12,who:'王子晴'}
    ]
  };
}
