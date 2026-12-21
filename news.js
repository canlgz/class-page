// Weekly reading. Keep edits by course and candidate, independent of the polling cycle.
var NEWS_TYPES={video:['🎬','影片'],paper:['📖','期刊論文'],event:['🎤','研討會'],report:['📊','報告'],industry:['🏭','產業'],news:['📰','新聞']};
var newsVisit,newsEdits=new Map(),newsDemo=new Map(),newsCache=new Map();
function newsEntry(){
  var info=S.info.news;
  if(!info)return '';
  var hint=asTeacher()&&info.ready?'有 '+info.ready+' 則等你挑':asTeacher()&&info.pending?'有一期還沒發布':
    info.n?(asTeacher()?'這學期分享了 ':'這學期 ')+info.n+' 則':asTeacher()?'挑幾則國際新知分享給同學':'這學期還沒有新知';
  return entry({icon:'🌏',tone:'news',title:'每週新知',hint:esc(hint),due:asTeacher()&&!!(info.ready||info.pending),attrs:'data-news="enter"'});
}
function newsLeave(){
  if(newsVisit){clearTimeout(newsVisit.timer);newsVisit=null;}
}
function newsCurrent(v){return newsVisit===v&&v.seq===seq&&S.tab==='news'&&v.info===S.info&&v.teacher===asTeacher();}
function newsButton(action,label,id='',primary=false,disabled=false){
  return `<button type="button" class="btn${primary?' primary':''}" data-news="${esc(action)}" data-id="${esc(id)}" ${disabled?'disabled':''}>${esc(label)}</button>`;
}
VIEW.news=async function(){
  var key=(DEMO?'demo.'+demo.course:auth.course),teacher=asTeacher(),cacheKey=key+'.'+teacher;
  if(!newsEdits.has(key))newsEdits.set(key,{edits:new Map(),ids:[]});
  var v=newsVisit={seq:++seq,teacher,info:S.info,draft:newsEdits.get(key),revision:0};
  var back=newsButton('back',teacher?'← 返回總覽':'← 返回我的');
  var paintShell=(list,manage)=>{
    main.removeAttribute('aria-busy');
    main.innerHTML=`<div class="news">${subhead(back,'🌏 每週新知')}
      ${DEMO?'<p class="hint">示範資料，連結不會開啟外部網站。</p>':''}
      ${teacher?'<div id="newsSettings"></div><div id="newsStatus" aria-live="polite"></div><div id="newsPending"></div><div id="newsItems"></div><div id="newsAdd"></div><div id="newsBar" class="actionbar" hidden></div>':''}
      <h2 class="news-heading">這學期發布的新知</h2><div id="newsList"></div></div>`;
    newsListPaint(v,list);
    if(teacher){
      newsTake(v,manage);
      newsSettings(v,false);
      $('newsAdd').innerHTML=newsButton('add','＋ 自己貼一個網址');
    }
  };
  var cached=newsCache.get(cacheKey);
  if(cached&&cached.info===S.info)paintShell(cached.list,cached.manage);
  else{cached=null;skeleton(main,[70,260]);}
  try{
    var [list,manage]=await Promise.all([api('newsList'),teacher?api('newsManage'):null]);
    if(!newsCurrent(v))return;
    newsCache.set(cacheKey,{info:S.info,list,manage});
    if(!cached)paintShell(list,manage);
    else{
      if(JSON.stringify(list)!==JSON.stringify(cached.list))newsListPaint(v,list);
      if(teacher&&JSON.stringify(manage)!==JSON.stringify(cached.manage)){
        var editingSettings=!!$('newsTopic');
        newsTake(v,manage);
        if(!editingSettings)newsSettings(v,false);
      }
    }
  }catch(error){
    if(!newsCurrent(v))return;
    main.removeAttribute('aria-busy');if(!cached)main.innerHTML=back+problem(error,'view');
  }
};
function newsUrl(url){
  return /^https?:\/\/(?:[a-z0-9-]+\.)+(?!(?:localhost|local|internal|lan|home|invalid)\b)[a-z][a-z0-9-]*(?::\d{1,5})?(?:[/?#]|$)/i.test(url)&&!/[\\\s<>"]/.test(url);
}
function newsAnchor(url,content,cls){
  return newsUrl(url)?`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" ${DEMO?'data-news="example"':''}>${content}</a>`:'';
}
function newsLink(url,label){return newsAnchor(url,esc(label)+' ↗','btn');}
function newsDate(value){
  return String(value||'').replace(/(\d{4})[-/年](\d{1,2})(?:[-/月](\d{1,2})日?)?/g,(_,y,m,d)=>y+'/'+m.padStart(2,'0')+(d?'/'+d.padStart(2,'0'):''));
}
function newsIssue(e,teacher=false){
  var course=(e.course||S.info?.course||'').replace(/[UCR][\da-f]{32}/ig,'').trim()||'本課程';
  var day=e.day||(e.ms?new Date(e.ms+8*3600e3).toISOString().slice(0,10):taipei());
  var start=monday(day),range=e.week?newsDate(start).slice(5)+'–'+newsDate(summaryDay(start,6)).slice(5):newsDate(day);
  return `<section class="card news-card news-issue"><header class="news-head">
    <div>🌏 每週新知${e.week?`<b>W${esc(e.week)}</b>`:''}</div><h2>${esc(course)}</h2>
    <span>🗓 ${esc(range)}</span> <span>📚 ${e.items.length} 則</span></header>
    ${e.items.map((x,i)=>newsCard(x,teacher?'remove':'read',i===0)).join('')}
    ${e.items.some(x=>x.by!=='teacher'||x.ai)?'<footer class="hint">摘要由 AI 整理，請以原文為準</footer>':''}</section>`;
}
function newsDateHint(x,edit){
  if(edit?.day!==undefined)return edit.day?'':'還沒有完整日期，可以補上';
  return [x.dayBy==='ai'?'日期是 AI 讀到的，請點開確認':'',x.day?.length===10?'':'還沒有完整日期，可以補上'].filter(Boolean).join('。');
}
function newsCard(x,mode,lead=false){
  var kind=Object.hasOwn(NEWS_TYPES,x.kind)?x.kind:'news',type=NEWS_TYPES[kind],review=mode==='review';
  var index=review?newsVisit.draft.ids.indexOf(x.id):-1;
  var image=newsUrl(x.image)||(DEMO&&/^data:image\/svg\+xml,/.test(x.image));
  var label=kind==='video'?'看影片':kind==='event'?'看活動':'看原文';
  var art=`<span aria-hidden="true">${type[0]}</span>${image?`<img loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="${esc(x.image)}">`:''}
    <span class="sr">${label}，${esc(x.title)}</span>`;
  var cls='news-cover news-'+kind,cover=newsAnchor(x.url,art,cls)||`<div class="${cls}">${art}</div>`;
  var date=/^\d{4}-\d{2}(?:-\d{2})?$/.test(x.day)?newsDate(x.day)+(x.dayBy==='online'?' 上線':''):kind==='event'?'':'日期未標示';
  var heading=`<div><div class="news-meta"><span class="tag news-${kind}">${type[1]}</span>${esc(date)}</div><h3>${esc(x.title)}</h3>
    ${review&&x.original?`<div class="hint news-original">${esc(x.original)}</div>`:''}
    <div class="hint">${esc(x.source)}</div></div>`;
  var event=kind==='event'?['when','where','deadline'].map((k,i)=>x.event?.[k]?`<div>${['📅 時間','📍 地點','✍️ 徵稿截止'][i]}　${esc(k==='where'?x.event[k]:newsDate(x.event[k]))}</div>`:'').join(''):'';
  return `<article class="${review?'card news-card':lead?'news-lead':'news-story'}" data-article="${esc(x.id)}">
    ${lead?cover:''}<div class="news-copy">${review?newsPick(x,index):''}
    ${lead?heading:`<div class="news-brief">${cover}${heading}</div>`}
    ${review?`<div class="news-date-hint">${newsDateHint(x,newsVisit.draft.edits.get(x.id))}</div>`:''}
    <p>${esc(x.summary)}</p>
    ${x.why?`<div class="news-why"><strong>🎯 和這門課的關係</strong>${esc(x.why)}</div>`:''}${event}
    ${x.note?`<div class="news-note"><strong>💬 老師的話</strong><div>${esc(x.note)}</div></div>`:''}
    ${review&&x.blocked?'<p class="news-note">讀不到完整內容，發布前請先點開看一下。</p>':''}
    <div class="news-row">${newsLink(x.url,label)}${newsLink(x.pdf,'看 PDF')}
      ${review&&index<0?newsButton('hide','略過',x.id):mode==='remove'?newsButton('remove','移除',x.id):''}</div>
    ${review?newsEditor(x):''}</div></article>`;
}

document.addEventListener('error',function(e){if(e.target.matches?.('.news-cover img'))e.target.remove();},true);
function newsListPaint(v,list,more=false){
  var html=list.editions.map(e=>newsIssue(e,v.teacher)).join('');
  if(list.next!=null)html+=newsButton('more','看更早的',list.next);
  if(!more)$('newsList').innerHTML=html||'<p class="hint">這學期還沒有發布新知。</p>';
  else{$('newsList').lastElementChild.remove();$('newsList').insertAdjacentHTML('beforeend',html);}
}
function newsSettings(v,edit){
  var set=v.data.set,days='一二三四五六日';
  $('newsSettings').innerHTML=`<section class="card">${set.on&&!edit?
    `<strong>${esc(set.topic)}・每週${days[set.day-1]}找</strong><div class="news-row">${newsButton('edit','改設定')}${newsButton('search','現在就找','',true,!!v.data.job)}</div>`:
    `<strong>想帶同學看哪些國際新知？</strong><p>每週會依課堂主題找一次文章、影片、報導、研討會和論文，優先挑適合課堂討論或專題的內容。每次大約花 0.3 美元的 OpenAI 費用。找到後會私訊你，等你挑好才發到群組。</p>
    <label class="f">主題（2 到 200 字）<textarea class="t" id="newsTopic" maxlength="200" placeholder="例如，生成式 AI 如何改變新聞採訪">${esc(set.topic)}</textarea></label>
    <label class="f">英文關鍵字（最多 8 組，一行一組）<textarea class="t" id="newsKeys" placeholder="留空就會自動幫你想">${esc(set.keys.join('\n'))}</textarea></label>
    <label class="f">每週幾找<select class="t" id="newsDay">${Array.from(days,(day,i)=>`<option value="${i+1}" ${set.day===i+1?'selected':''}>星期${day}</option>`).join('')}</select></label>
    <div class="news-row">${newsButton('save',set.on?'儲存':'開啟每週新知','',true)}${set.on?newsButton('cancelEdit','取消')+newsButton('off','關閉搜尋'):''}</div>`}</section>`;
}
function newsQuota(data){
  var cost=data.people==null?'目前讀不到群組人數':'會用掉約 '+Number(data.people)+' 則額度';
  var left=data.quota?'這個月還剩 '+Number(data.quota.left)+' 則':'讀不到這個月剩下的額度';
  return cost+'（'+left+'）。';
}
function newsPending(data){
  var e=data.pending;
  if(!e)return '';
  var unknown=e.state==='sending',expired=e.first&&Date.now()-e.first>=86400000;
  var reply=e.how==='reply'&&!unknown,attempted=unknown||e.count>0||!!e.first;
  var message=e.message||(unknown?'正在送出，請先看群組有沒有收到。':'');
  var options=reply?'到群組打 //新知 就會貼出來，不花額度。私訊打 //新知 只會預覽。':'';
  if(expired)options+='第一次推播已經超過 24 小時，請先看過群組再選。';
  else options+=(reply?'改成現在直接推播的話，':'直接推播到群組的話，')+newsQuota(data);
  var sent=attempted?'已送到，標為已發布':DEMO?'示範：當作已在群組打 //新知':'';
  return `<section class="card"><h2>還沒發布的這一期</h2>
    ${e.items.map(x=>`<div>・${esc(x.title)}</div>`).join('')}
    ${message?`<p>${esc(message)}</p>`:''}<p>${esc(options)}</p>
    <div class="news-row">${expired?'':newsButton('pending',e.first?'再送一次':'發到群組','push',true)}
    ${reply?'':newsButton('pending','改成到群組打 //新知','reply')}
    ${sent?newsButton('pending',sent,'sent'):''}${newsButton('pending','刪掉這期，放回清單','drop')}</div></section>`;
}
function newsTake(v,data){
  var before=v.data;
  v.data=data;
  v.info.news={...v.info.news,on:data.set.on,ready:data.items.length,pending:!!data.pending};
  $('newsStatus').textContent=data.job?'正在找這週的新知，大約要一兩分鐘，可以先離開':data.state?.message||'';
  var search=$('newsSettings').querySelector('[data-news="search"]');
  if(search)search.disabled=!!data.job;
  $('newsPending').innerHTML=newsPending(data);
  v.draft.ids=v.draft.ids.filter(id=>data.items.some(x=>x.id===id));
  if(!before||before.items.map(x=>x.id).join()!==data.items.map(x=>x.id).join())newsItems(v,true);
  newsBar(v);
  newsPoll(v);
}
function newsPoll(v){
  clearTimeout(v.timer);
  if(!v.data.job)return;
  v.timer=setTimeout(async function(){
    if(!newsCurrent(v))return;
    var revision=v.revision;
    try{
      var data=await api('newsManage');
      if(newsCurrent(v)&&revision===v.revision)newsTake(v,data);
    }catch(error){
      if(newsCurrent(v)&&revision===v.revision){$('newsStatus').textContent=error.message;newsPoll(v);}
    }
  },8000);
}

function newsPick(x,index){
  return `<div class="news-row news-pick">
    <label class="news-check"><input type="checkbox" data-news-pick ${index>=0?'checked':''}>${index<0?'選這則':'第 '+(index+1)+' 則'}</label>
    ${index<0?'':newsButton('up','上移',x.id,false,index===0)+newsButton('down','下移',x.id,false,index===newsVisit.draft.ids.length-1)}</div>`;
}
function newsEditor(x){
  var {edits,ids}=newsVisit.draft,edit=edits.get(x.id);
  if(!edit){edit={id:x.id,title:x.title,summary:x.summary,why:x.why||'',note:'',image:!!x.image};edits.set(x.id,edit);}
  if(!ids.includes(x.id))return '';
  return `<div class="news-editor"><label class="f">老師的話<textarea class="t" data-field="note" maxlength="200" placeholder="例如，下週想跟大家聊聊，這個做法能用在你們的專題嗎？">${esc(edit.note)}</textarea></label>
    <label class="f">標題<input class="t" data-field="title" maxlength="60" value="${esc(edit.title)}"></label>
    <label class="f">摘要<textarea class="t" data-field="summary" maxlength="200">${esc(edit.summary)}</textarea></label>
    <label class="f">和這門課的關係（最多 100 字）<textarea class="t" data-field="why" maxlength="100">${esc(edit.why)}</textarea></label>
    <label class="f">發布日期（可留空）<input class="t" data-field="day" type="date" ${x.kind==='event'?'':`max="${taipei()}"`}
      value="${esc(edit.day??(x.day?.length===10?x.day:''))}"></label>
    ${x.dayBy==='ai'&&x.day?.length===10&&edit.day===undefined?newsButton('confirmDay','已確認日期',x.id):''}
    ${x.image?`<label class="news-check"><input type="checkbox" data-field="image" ${edit.image?'checked':''}>放上圖片</label>`:''}</div>`;
}
function newsItems(v,preserve=false){
  var box=$('newsItems'),ids=v.draft.ids,items=v.data.items;
  var ordered=ids.map(id=>items.find(x=>x.id===id)).concat(items.filter(x=>!ids.includes(x.id)));
  if(!preserve||!box.firstChild)box.innerHTML='<h2 class="news-heading">挑選新知（最多 5 則）</h2>';
  // Insert new results around existing editors so polling never interrupts typing.
  var nodes=new Map([...box.querySelectorAll('[data-article]')].map(n=>[n.dataset.article,n]));
  ordered.forEach((x,index)=>{
    var node=nodes.get(x.id);
    if(!node){
      var temp=document.createElement('div');temp.innerHTML=newsCard(x,'review');node=temp.firstElementChild;
    }
    var at=box.children[index+1];
    if(node!==at)box.insertBefore(node,at||null);
    nodes.delete(x.id);
  });
  nodes.forEach(node=>node.remove());
  newsBar(v);
}
function newsBar(v){
  var n=v.draft.ids.length,bar=$('newsBar');
  bar.hidden=!v.data.set.on||!n;
  bar.innerHTML=bar.hidden?'':v.data.pending?'<span>先處理上面還沒發布的那一期</span>':
    `<span>已選 ${n} 則</span>${newsButton('preview','預覽並發布','',true)}`;
}
main.addEventListener('input',function(e){
  var key=e.target.dataset.field;
  if(!key||!e.target.closest('.news-editor'))return;
  var edit=newsVisit.draft.edits.get(e.target.closest('[data-article]').dataset.article);
  edit[key]=key==='image'?e.target.checked:e.target.value;
  if(key==='day'){
    var row=e.target.closest('[data-article]');
    row.querySelector('.news-date-hint').textContent=newsDateHint({},edit);
    row.querySelector('[data-news="confirmDay"]')?.remove();
  }
});
main.addEventListener('change',function(e){
  if(!e.target.hasAttribute('data-news-pick'))return;
  var v=newsVisit,id=e.target.closest('[data-article]').dataset.article,ids=v.draft.ids;
  if(e.target.checked&&ids.length===5){e.target.checked=false;return toast('一次最多挑 5 則。','alert');}
  if(e.target.checked)ids.push(id);else ids.splice(ids.indexOf(id),1);
  newsItems(v);
  if(e.target.checked)newsFocus(id);
});
function newsFocus(id){
  var node=[...$('newsItems').querySelectorAll('[data-article]')].find(n=>n.dataset.article===id);
  if(node)(node.querySelector('.news-editor')||node).scrollIntoView({block:'center'});
}
function newsEdited(x,edit){
  return {...x,...edit,dayBy:edit.day===undefined?x.dayBy:'',image:edit.image?x.image:''};
}
function newsPreview(v){
  var edits=v.draft.ids.map(id=>({...v.draft.edits.get(id)}));
  if(edits.some(x=>!x.title.trim()||!x.summary.trim()))return toast('請填好標題和摘要。','alert');
  var items=edits.map(edit=>{
    var x=v.data.items.find(item=>item.id===edit.id);
    return newsEdited(x,edit);
  });
  if(items.some(x=>x.kind!=='event'&&x.day>taipei()))return toast('研討會以外的新知不能填未來的日期。','alert');
  var preview=newsIssue({day:taipei(),...v.data.current,items});
  v.close=sheet(`<div class="news"><h3 id="sheetTitle">預覽每週新知</h3><button class="btn" data-close>回去修改</button>
    ${preview}<p class="hint">直接推播到群組的話，${esc(newsQuota(v.data))}額度依群組人數估算。</p><div class="news-row">${newsButton('publish','發到群組','push',true)}
    ${newsButton('publish','不花額度：我到群組打 //新知','reply')}</div><p class="hint">發布後也會記進歷程</p></div>`,()=>!v.saving);
  v.preview=edits;
}
function newsAddDialog(v){
  v.close=sheet(`<div class="news"><h3 id="sheetTitle">自己貼一個網址</h3>
    <label class="f">公開的原文網址<input type="url" class="t" id="newsUrl" maxlength="1000" placeholder="https://example.org/"></label>
    <label class="f">類別<select class="t" id="newsKind">${Object.keys(NEWS_TYPES).map(k=>`<option value="${k}" ${k==='news'?'selected':''}>${NEWS_TYPES[k][1]}</option>`).join('')}</select></label>
    <p class="hint">標題和摘要留空，會請 AI 幫忙整理。讀不到網頁時，請自己填寫。</p>
    <label class="f">標題<input id="newsTitle" maxlength="60" class="t"></label>
    <label class="f">摘要<textarea id="newsSummary" maxlength="200" class="t"></textarea></label>
    <div class="news-row"><button class="btn" data-close>取消</button>${newsButton('submitAdd','加入清單','',true)}</div></div>`,()=>!v.saving);
}
function newsConfirm(v,title,detail,label,action,body){
  var close=sheet(`<div class="news"><h3 id="sheetTitle">${esc(title)}</h3><p>${esc(detail)}</p>
    <p class="err" id="newsConfirmError" role="alert" hidden></p>
    <div class="news-row"><button type="button" class="btn" data-close id="newsCancel">取消</button>
    <button type="button" class="btn primary" id="newsConfirm">${esc(label)}</button></div></div>`,()=>!v.saving);
  var cancel=$('newsCancel'),errorBox=$('newsConfirmError');
  $('newsConfirm').addEventListener('click',function(){
    if(!newsCurrent(v)||v.saving)return;
    busy(this,async function(){
      cancel.disabled=true;errorBox.hidden=true;
      try{await newsSave(v,action,body);close();}
      catch(error){cancel.disabled=false;errorBox.textContent=error.message;errorBox.hidden=false;}
    });
  });
}
function newsPendingAction(v,action){
  var e=v.data.pending,body={id:e.id,do:action};
  if(action==='sent'){
    if(DEMO&&!e.count)return newsSave(v,'newsPending',body);
    return newsConfirm(v,'群組已經收到了嗎？','確認後會把這一期放上課堂頁，不會再送一次。','標為已發布','newsPending',body);
  }
  var check=e.state==='sending'&&(action!=='push'||e.how==='reply');
  if(check||action==='drop'){
    var title={drop:'刪掉這一期？',reply:'改成到群組打 //新知？',push:'改成直接推播？'}[action];
    var detail=check?'請先到群組確認這一期還沒送到，避免重複發布。':'';
    if(action==='drop')detail+='文章會放回清單，老師的話不會保留。';
    if(action==='push')detail+='直接推播到群組的話，'+newsQuota(v.data);
    body.checked=check;
    return newsConfirm(v,title,detail,check?'看過了，還沒送到':'刪掉這期','newsPending',body);
  }
  return newsSave(v,'newsPending',body);
}
async function newsSave(v,action,body){
  if(v.saving)return;
  v.saving=true;v.revision++;clearTimeout(v.timer);
  try{
    var result=await api(action,body);
    if(!newsCurrent(v))return;
    if(action==='newsPublish'||action==='newsAdd'){v.close();v.close=null;}
    if(result.message)toast(result.message);
    if(action==='newsSearch'&&result.job){newsTake(v,{...v.data,...result});return;}
    var refresh=['newsPublish','newsPending','newsRemove'].includes(action);
    if(refresh&&typeof dropLogCache==='function')dropLogCache();
    var [data,list,info]=await Promise.all([api('newsManage'),refresh?api('newsList'):null,refresh?api('init'):null]);
    if(!newsCurrent(v))return;
    var cacheKey=(DEMO?'demo.'+demo.course:auth.course)+'.'+v.teacher;
    if(list)newsCache.set(cacheKey,{info:v.info,list,manage:data});
    else if(newsCache.has(cacheKey))newsCache.get(cacheKey).manage=data;
    if(info)v.info.news=info.news;
    if(list)newsListPaint(v,list);
    newsTake(v,data);
    if(action==='newsSet')newsSettings(v,false);
    if(action==='newsAdd')newsFocus(result.id);
    if(data.pending&&['newsPublish','newsPending'].includes(action))$('newsPending').scrollIntoView({block:'center'});
  }finally{
    v.saving=false;
    if(newsCurrent(v))newsPoll(v);
  }
}
document.addEventListener('click',function(e){
  var btn=e.target.closest('[data-news]');
  if(!btn)return;
  e.preventDefault();
  var action=btn.dataset.news,id=btn.dataset.id,v=newsVisit;
  if(action==='example')return toast('示範連結，不會開啟網站。');
  if(action==='enter'||action==='back'){
    S.tab=action==='enter'?'news':asTeacher()?'home':'me';render();main.focus({preventScroll:true});return;
  }
  if(!v||!newsCurrent(v)||v.saving)return;
  var ids=v.draft.ids;
  function save(name,body){return newsSave(v,name,body);}
  busy(btn,async function(){
    try{
      if(action==='more'){
        var list=await api('newsList',{offset:Number(id)});
        if(newsCurrent(v)&&btn.isConnected)newsListPaint(v,list,true);
        return;
      }
      if(!v.teacher)return;
      switch(action){
        case 'edit':case 'cancelEdit':newsSettings(v,action==='edit');break;
        case 'save':await save('newsSet',{on:true,topic:$('newsTopic').value.trim(),day:Number($('newsDay').value),
          keys:$('newsKeys').value.split(/[\n,，]/).map(k=>k.trim()).filter(Boolean)});break;
        case 'off':newsConfirm(v,'關閉每週搜尋？','正在找的新知也會停下來，已發布的內容仍然看得到。','關閉搜尋','newsSet',{on:false});break;
        case 'search':newsConfirm(v,'現在就找新知？','這次大約花 0.3 美元的 OpenAI 費用，這週不會再自動找。','現在就找','newsSearch',{});break;
        case 'hide':await save('newsHide',{id});break;
        case 'remove':newsConfirm(v,'從課堂頁移除這則新知？','移除後，這則新知就不會出現在新知清單裡。群組裡的訊息收不回來。歷程裡的紀錄也會保留。','從課堂頁移除','newsRemove',{id});break;
        case 'confirmDay':
          var field=btn.closest('.news-editor').querySelector('[data-field="day"]');
          field.dispatchEvent(new Event('input',{bubbles:true}));break;
        case 'up':case 'down':
          var index=ids.indexOf(id);
          ids.splice(index,1);ids.splice(index+(action==='up'?-1:1),0,id);newsItems(v);newsFocus(id);break;
        case 'add':newsAddDialog(v);break;
        case 'submitAdd':await save('newsAdd',{url:$('newsUrl').value.trim(),kind:$('newsKind').value,title:$('newsTitle').value.trim(),summary:$('newsSummary').value.trim()});break;
        case 'preview':newsPreview(v);break;
        case 'publish':await save('newsPublish',{how:id,items:v.preview});break;
        case 'pending':await newsPendingAction(v,id);break;
      }
    }catch(error){if(newsCurrent(v))toast(error.message,'alert');}
  });
});

// Offline examples. No fetches, including for cover art.
function demoNewsDate(day=taipei()){
  var n=1+(Date.parse(monday(day))-Date.parse(demo.week1||monday(taipei(-66))))/6048e5;
  return {day,week:n>0&&n<=DEFAULT_SEMESTER_WEEKS?n:0};
}
function demoNewsState(){
  var key=demo.course+(typeof demoTermState==='function'&&demoTermState()?.cutover?'.next':'');
  if(!newsDemo.has(key)){
    var off=QUERY.has('newsoff'),empty=off||key.endsWith('.next');
    var [paper,event,report,video]=demoNewsBatch(0);
    newsDemo.set(key,{set:{on:!off,topic:off?'':'數位媒體與新聞編輯',keys:off?[]:['digital journalism','media literacy'],day:1},
      items:empty?[]:demoNewsBatch(1),seen:[],round:1,people:32,quota:{left:865},pending:null,job:null,state:null,
      editions:empty?[]:[{id:'demo',...demoNewsDate(taipei(-2)),items:[video,{...paper,note:'下次上課，請帶來一個你覺得標題和內文有落差的例子。'},event]},
        {id:'older',...demoNewsDate(taipei(-9)),items:[{...report,day:taipei(-12)}]}]});
  }
  return newsDemo.get(key);
}
function demoNewsBatch(n){
  return [
    ['paper','讀者怎麼判斷新聞可信度？','How readers evaluate news','媒體研究季刊','研究團隊請讀者比較不同標題和消息來源。讀者會先看標題，再找文中引述的資料。試著把標題換掉，看看自己是否會做出不同判斷。','可以用來討論標題怎麼影響我們對報導的信任。'],
    ['event','數位敘事工作坊開放徵稿','Digital Storytelling Workshop','國際敘事學會','今年的工作坊邀請學生用一段聲音和一張照片，說出社區裡的故事。主辦單位會安排分組試聽，讓創作者了解聽眾怎麼解讀作品。','期末專題可以試試看用聲音說故事。'],
    ['report','地方新聞如何接觸年輕讀者','Local News and Young Readers','公共媒體研究所','這份報告比較地方媒體經營短影音和電子報的經驗。短片容易吸引第一次接觸議題的人，電子報則方便讀者追蹤後續發展。','想一想，同一則消息換個平台，開頭要怎麼改？'],
    ['video','剪掉十秒，訪談的意思就變了嗎？','Editing an Interview','YouTube・公共媒體實驗室','講座介紹兩個版本的街訪。受訪者說的是同一段話，剪接師卻選了不同的開頭。試著找出哪些停頓和提問會影響你對回答的理解。','拿專題訪談剪出兩種開場，請同學比較哪一版更貼近原意。']
  ].map(([kind,title,original,source,summary,why],i)=>({kind,title:'示範｜'+title,original,source,summary,why,by:'ai',
    id:'d'+n+i,day:taipei(-5-i),dayBy:i===3?'ai':i===0?'online':'',url:'https://example.org/story/'+n+i,pdf:i?'':'https://example.com/paper.pdf',blocked:i===2,
    image:i===1||i===2?'':'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><rect width="400" height="260" fill="#164e59"/><circle cx="285" cy="92" r="77" fill="#ffd590"/><path fill="#5cbcb0" d="M0 220L125 70L310 260H0Z"/><path fill="#297987" d="M65 260L245 142L400 224V260Z"/></svg>'),
    event:i===1?{when:taipei(65),where:'日本京都',deadline:taipei(24)}:{}}));
}
function demoNewsInfo(teacher){
  var d=demoNewsState();
  return {n:d.editions.reduce((n,e)=>n+e.items.length,0),ms:d.editions[0]?.ms||0,...(teacher?{on:d.set.on,ready:d.items.length,pending:!!d.pending}:{})};
}
function demoNews(action,b){
  var d=demoNewsState(),e=d.pending;
  if(action==='newsList')return {editions:d.editions.slice(b.offset||0,(b.offset||0)+10),next:(b.offset||0)+10<d.editions.length?(b.offset||0)+10:null};
  if(!demo.teacher||b.asStudent)throw new Error('只有老師能用。');
  function publish(){
    d.editions.unshift({id:e.id,course:e.course,...demoNewsDate(),ms:Date.now(),items:e.items});d.pending=null;
    return {message:'已示範發布，沒有真的送出。'};
  }
  switch(action){
    case 'newsManage':
      if(d.job&&Date.now()-d.job.ms>5000){d.job=null;d.items=demoNewsBatch(++d.round).concat(d.items).slice(0,40);}
      return JSON.parse(JSON.stringify({...d,current:demoNewsDate()}));
    case 'newsSet':
      if(b.on&&(b.topic.length<2||b.keys.length>8||b.keys.some(k=>k.length<2||k.length>60)))throw new Error('主題至少 2 字，關鍵字最多 8 組，每組 2 到 60 字。');
      if(b.on)d.set={...b,keys:b.keys.length?b.keys:['news media','digital storytelling','media studies','media literacy']};
      else{d.set.on=false;d.job=null;}
      break;
    case 'newsSearch':d.job={phase:'searching',ms:Date.now()};return {job:d.job};
    case 'newsHide':d.items=d.items.filter(x=>x.id!==b.id);break;
    case 'newsAdd':
      if(!newsUrl(b.url))throw new Error('請貼上完整的網址。');
      if(d.seen.includes(b.url))throw new Error('這個網址已經加入過了。');
      if(!!b.title!==!!b.summary)throw new Error('請一起填寫標題和摘要。');
      var id='t'+Date.now();d.seen.push(b.url);
      d.items.unshift({id,kind:b.kind,by:'teacher',ai:!b.title,title:b.title||'示範｜從讀者角度看新聞',summary:b.summary||'示範摘要，沒有實際讀取網頁。',source:'示範網站',url:'https://example.org/'+id,day:taipei()});
      return {id};
    case 'newsPublish':
      if(e)throw new Error('請先處理還沒發布的那一期。');
      e=d.pending={id:String(Date.now()),course:S.info.course,how:b.how,state:'staged',original:d.items.filter(x=>b.items.some(y=>y.id===x.id)),items:b.items.map(edit=>{
        var x=d.items.find(item=>item.id===edit.id);return newsEdited(x,edit);
      })};
      d.items=d.items.filter(x=>!e.original.includes(x));
      if(b.how==='push')return publish();
      return {message:'示範已存好，可以接著模擬在群組打 //新知。私訊打 //新知 只會預覽。'};
    case 'newsPending':
      if(b.do==='drop'){d.items=e.original.concat(d.items);d.pending=null;}
      else if(b.do!=='reply')return publish();
      break;
    case 'newsRemove':
      d.editions.forEach(issue=>issue.items=issue.items.filter(x=>x.id!==b.id));d.editions=d.editions.filter(issue=>issue.items.length);break;
  }
  return {};
}
