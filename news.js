// Weekly reading. Keep edits by course and candidate, independent of the polling cycle.
var NEWS_TYPES={paper:['📖','期刊論文'],event:['🎤','研討會'],report:['📊','報告'],industry:['🏭','產業'],news:['📰','新聞']};
var newsVisit,newsEdits=new Map(),newsDemo=new Map();
function newsEntry(){
  var info=S.info.news;
  if(!info||(!asTeacher()&&!info.n))return '';
  var hint=asTeacher()&&info.ready?'有 '+info.ready+' 則等你挑':asTeacher()&&info.pending?'有一期還沒發布':
    info.n?'這學期分享了 '+info.n+' 則':'挑幾則國際新知分享給同學';
  return `<button type="button" class="card wish-entry" data-news="enter"><span class="wish-entry-icon">🌏</span><span class="grow"><strong>每週新知</strong><span class="hint">${esc(hint)}</span></span>›</button>`;
}
async function newsRefreshInfo(){
  var info=S.info,preview=S.preview;
  try{
    var next=await api('init');
    if(S.info!==info||S.preview!==preview)return;
    info.news=next.news;
    if(S.tab==='me'||S.tab==='home')render();
  }catch(error){/* Optional entry refresh. */}
}
function newsLeave(){
  if(newsVisit){clearTimeout(newsVisit.timer);newsVisit=null;}
}
function newsCurrent(v){return newsVisit===v&&v.seq===seq&&S.tab==='news'&&v.info===S.info&&v.teacher===asTeacher();}
function newsButton(action,label,id='',primary=false,disabled=false){
  return `<button type="button" class="btn${primary?' primary':''}" data-news="${esc(action)}" data-id="${esc(id)}" ${disabled?'disabled':''}>${esc(label)}</button>`;
}
VIEW.news=async function(){
  var key=(DEMO?'demo.'+demo.course:auth.course),teacher=asTeacher();
  if(!newsEdits.has(key))newsEdits.set(key,{edits:new Map(),ids:[]});
  var v=newsVisit={seq:++seq,teacher,info:S.info,draft:newsEdits.get(key),revision:0};
  var back=newsButton('back',teacher?'← 返回總覽':'← 返回我的');
  skeleton(main,[70,260]);
  try{
    var [list,manage]=await Promise.all([api('newsList'),teacher?api('newsManage'):null]);
    if(!newsCurrent(v))return;
    main.removeAttribute('aria-busy');
    main.innerHTML=`<div class="news"><div class="news-row">${back}<strong>🌏 每週新知</strong></div>
      ${DEMO?'<p class="hint">示範資料，連結不會開啟外部網站。</p>':''}
      ${teacher?'<div id="newsSettings"></div><div id="newsStatus" aria-live="polite"></div><div id="newsPending"></div><div id="newsItems"></div><div id="newsAdd"></div><div id="newsBar" class="actionbar" hidden></div>':''}
      <h2 class="news-heading">這學期發布的新知</h2><div id="newsList"></div></div>`;
    newsListPaint(v,list);
    if(teacher){
      newsTake(v,manage);
      newsSettings(v,false);
      $('newsAdd').innerHTML=newsButton('add','＋ 自己貼一個網址');
    }
  }catch(error){
    if(!newsCurrent(v))return;
    main.removeAttribute('aria-busy');main.innerHTML=back+problem(error,'view');
  }
};
function newsLink(url,label){
  return /^https?:\/\/[^\s]+$/i.test(url||'')?`<a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer" ${DEMO?'data-news="example"':''}>${esc(label)} ↗</a>`:'';
}
function newsDate(value){
  var year=taipei().slice(0,4);
  return String(value||'').replace(/(\d{4})-(\d{2})-(\d{2})/g,(_,y,m,d)=>(y===year?'':y+'/')+Number(m)+'/'+Number(d));
}
function newsEditionTitle(e){
  var weekday='日一二三四五六'[new Date(e.day+'T00:00:00Z').getUTCDay()];
  return newsDate(e.day)+'（'+weekday+'）・'+e.items.length+' 則';
}
function newsCard(x,mode){
  var kind=Object.hasOwn(NEWS_TYPES,x.kind)?x.kind:'news',type=NEWS_TYPES[kind],review=mode==='review';
  var index=review?newsVisit.draft.ids.indexOf(x.id):-1;
  var image=/^https?:\/\//i.test(x.image||'')||(DEMO&&/^data:image\/svg\+xml,/.test(x.image));
  var cover=`<div class="news-cover news-${kind}"><span aria-hidden="true">${type[0]}</span>${review?'':`<strong>${esc(x.source)}</strong>`}
    ${image?`<img loading="lazy" referrerpolicy="no-referrer" alt="" src="${esc(x.image)}">`:''}</div>`;
  var heading=`<div><span class="tag">${type[1]}</span><h3>${esc(x.title)}</h3>
    ${review&&x.original?`<div class="hint news-original" lang="en">${esc(x.original)}</div>`:''}
    <div class="hint">${esc([x.source,newsDate(x.day)].filter(Boolean).join(' ・ '))}</div></div>`;
  var event=kind==='event'?['when','where','deadline'].map((k,i)=>x.event?.[k]?`<div>${['📅 時間','📍 地點','✍️ 徵稿截止'][i]}　${esc(k==='where'?x.event[k]:newsDate(x.event[k]))}</div>`:'').join(''):'';
  return `<article class="card news-card" data-article="${esc(x.id)}">
    ${review?'':cover}<div class="news-copy">
    ${review?newsPick(x,index)+`<div class="news-brief">${cover}${heading}</div>`:heading}
    <p>${x.by!=='teacher'||x.ai?'<strong class="news-ai">AI 整理</strong> ':''}${esc(x.summary)}</p>${event}
    ${x.note?`<div class="news-note"><strong>💬 老師的話</strong><div>${esc(x.note)}</div></div>`:''}
    ${review&&x.why?`<div class="news-why"><strong>和這門課的關係</strong><div>${esc(x.why)}</div></div>`:''}
    ${review&&x.blocked?'<p class="news-note">這個網站擋機器人，發布前請先點開看一下</p>':''}
    <div class="news-row">${newsLink(x.url,'看原文')}${newsLink(x.pdf,'看 PDF')}
      ${review&&index<0?newsButton('hide','略過',x.id):mode==='remove'?newsButton('remove','移除',x.id):''}</div>
    ${review?newsEditor(x):''}</div></article>`;
}
document.addEventListener('error',function(e){if(e.target.matches?.('.news-cover img'))e.target.remove();},true);
function newsListPaint(v,list,more=false){
  var html=list.editions.map(e=>`<section><h2>${esc(newsEditionTitle(e))}</h2>${e.items.map(x=>newsCard(x,v.teacher?'remove':'read')).join('')}</section>`).join('');
  if(list.next!=null)html+=newsButton('more','看更早的',list.next);
  if(!more)$('newsList').innerHTML=html||'<p class="hint">這學期還沒有發布新知。</p>';
  else{$('newsList').lastElementChild.remove();$('newsList').insertAdjacentHTML('beforeend',html);}
}
function newsSettings(v,edit){
  var set=v.data.set,days='一二三四五六日';
  $('newsSettings').innerHTML=`<section class="card">${set.on&&!edit?
    `<strong>${esc(set.topic)}・每週${days[set.day-1]}找</strong><div class="news-row">${newsButton('edit','改設定')}${newsButton('search','現在就找','',true,!!v.data.job)}</div>`:
    `<strong>想帶同學看哪些國際新知？</strong><p>每週自動找一次，每次大約花 0.3 美元的 OpenAI 費用。找到後會私訊你，等你挑好才發到群組。</p>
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
  var options=reply?'到群組打 //新知 就會貼出來，不花額度。':'';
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
  if(!edit){edit={id:x.id,title:x.title,summary:x.summary,note:'',image:!!x.image};edits.set(x.id,edit);}
  if(!ids.includes(x.id))return '';
  return `<div class="news-editor"><label class="f">老師的話<textarea class="t" data-field="note" maxlength="200" placeholder="例如，下週想跟大家聊聊，這個做法能用在你們的專題嗎？">${esc(edit.note)}</textarea></label>
    ${x.why?newsButton('why','用「和這門課的關係」當開頭',x.id):''}
    <label class="f">標題<input class="t" data-field="title" maxlength="60" value="${esc(edit.title)}"></label>
    <label class="f">摘要<textarea class="t" data-field="summary" maxlength="200">${esc(edit.summary)}</textarea></label>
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
function newsPreview(v){
  var edits=v.draft.ids.map(id=>({...v.draft.edits.get(id)}));
  if(edits.some(x=>!x.title.trim()||!x.summary.trim()))return toast('請填好標題和摘要。','alert');
  var preview=edits.map(edit=>{
    var x=v.data.items.find(item=>item.id===edit.id);
    return newsCard({...x,...edit,image:edit.image?x.image:''},'preview');
  }).join('');
  v.close=sheet(`<div class="news"><h3 id="sheetTitle">預覽每週新知</h3><button class="btn" data-close>回去修改</button>
    ${preview}<p class="hint">直接推播到群組的話，${esc(newsQuota(v.data))}額度依群組人數估算。</p><div class="news-row">${newsButton('publish','發到群組','push',true)}
    ${newsButton('publish','不花額度：我到群組打 //新知','reply')}</div></div>`,()=>!v.saving);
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
    var [data,list,info]=await Promise.all([api('newsManage'),refresh?api('newsList'):null,refresh?api('init'):null]);
    if(!newsCurrent(v))return;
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
        case 'remove':newsConfirm(v,'從課堂頁移除這則新知？','移除後，同學在課堂頁就看不到這則新知。群組裡的訊息收不回來。','從課堂頁移除','newsRemove',{id});break;
        case 'why':
          var edit=v.draft.edits.get(id),why=v.data.items.find(x=>x.id===id).why;
          var note=(why+'\n'+edit.note).trim();
          if(Array.from(note).length>200)return toast('加上這段會超過 200 字，請先縮短老師的話。','alert');
          edit.note=note;
          btn.closest('.news-editor').querySelector('textarea').value=edit.note;break;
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
function demoNewsState(){
  var key=demo.course+(typeof demoTermState==='function'&&demoTermState()?.cutover?'.next':'');
  if(!newsDemo.has(key)){
    var off=QUERY.has('newsoff'),empty=off||key.endsWith('.next');
    newsDemo.set(key,{set:{on:!off,topic:off?'':'數位媒體與新聞編輯',keys:off?[]:['digital journalism','media literacy'],day:1},
      items:empty?[]:demoNewsBatch(1),seen:[],round:1,people:32,quota:{left:865},pending:null,job:null,state:null,
      editions:empty?[]:[{id:'demo',day:taipei(-4),items:[{...demoNewsBatch(0)[0],note:'下次上課，請帶來一個你覺得標題和內文有落差的例子。'}]}]});
  }
  return newsDemo.get(key);
}
function demoNewsBatch(n){
  return [
    ['paper','讀者怎麼判斷新聞可信度？','How readers evaluate news','媒體研究季刊','研究團隊請讀者比較不同標題和消息來源。讀者會先看標題，再找文中引述的資料。試著把標題換掉，看看自己是否會做出不同判斷。','可以用來討論標題怎麼影響我們對報導的信任。'],
    ['event','數位敘事工作坊開放徵稿','Digital Storytelling Workshop','國際敘事學會','今年的工作坊邀請學生用一段聲音和一張照片，說出社區裡的故事。主辦單位會安排分組試聽，讓創作者了解聽眾怎麼解讀作品。','期末專題可以試試看用聲音說故事。'],
    ['report','地方新聞如何接觸年輕讀者','Local News and Young Readers','公共媒體研究所','這份報告比較地方媒體經營短影音和電子報的經驗。短片容易吸引第一次接觸議題的人，電子報則方便讀者追蹤後續發展。','想一想，同一則消息換個平台，開頭要怎麼改？']
  ].map(([kind,title,original,source,summary,why],i)=>({kind,title:'示範｜'+title,original,source,summary,why,by:'ai',
    id:'d'+n+i,day:taipei(-5-i),url:'https://example.org/story/'+n+i,pdf:i?'':'https://example.com/paper.pdf',blocked:i===2,
    image:i?'':'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><rect width="400" height="260" fill="#164e59"/><circle cx="285" cy="92" r="77" fill="#ffd590"/><path fill="#5cbcb0" d="M0 220L125 70L310 260H0Z"/><path fill="#297987" d="M65 260L245 142L400 224V260Z"/></svg>'),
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
    d.editions.unshift({id:e.id,day:taipei(),ms:Date.now(),items:e.items});d.pending=null;
    return {message:'已示範發布，沒有真的送出。'};
  }
  switch(action){
    case 'newsManage':
      if(d.job&&Date.now()-d.job.ms>5000){d.job=null;d.items=demoNewsBatch(++d.round).concat(d.items).slice(0,40);}
      return JSON.parse(JSON.stringify(d));
    case 'newsSet':
      if(b.on&&(b.topic.length<2||b.keys.length>8||b.keys.some(k=>k.length<2||k.length>60)))throw new Error('主題至少 2 字，關鍵字最多 8 組，每組 2 到 60 字。');
      if(b.on)d.set={...b,keys:b.keys.length?b.keys:['news media','digital storytelling','media studies','media literacy']};
      else{d.set.on=false;d.job=null;}
      break;
    case 'newsSearch':d.job={phase:'searching',ms:Date.now()};return {job:d.job};
    case 'newsHide':d.items=d.items.filter(x=>x.id!==b.id);break;
    case 'newsAdd':
      if(!/^https?:\/\/[^/\s]+/i.test(b.url))throw new Error('請貼上完整的網址。');
      if(d.seen.includes(b.url))throw new Error('這個網址已經加入過了。');
      if(!!b.title!==!!b.summary)throw new Error('請一起填寫標題和摘要。');
      var id='t'+Date.now();d.seen.push(b.url);
      d.items.unshift({id,kind:b.kind,by:'teacher',ai:!b.title,title:b.title||'示範｜從讀者角度看新聞',summary:b.summary||'示範摘要，沒有實際讀取網頁。',source:'示範網站',url:'https://example.org/'+id,day:taipei()});
      return {id};
    case 'newsPublish':
      if(e)throw new Error('請先處理還沒發布的那一期。');
      e=d.pending={id:String(Date.now()),how:b.how,state:'staged',original:d.items.filter(x=>b.items.some(y=>y.id===x.id)),items:b.items.map(edit=>{
        var x=d.items.find(item=>item.id===edit.id);return {...x,...edit,image:edit.image?x.image:''};
      })};
      d.items=d.items.filter(x=>!e.original.includes(x));
      if(b.how==='push')return publish();
      return {message:'示範已存好，可以接著模擬在群組打 //新知。'};
    case 'newsPending':
      if(b.do==='drop'){d.items=e.original.concat(d.items);d.pending=null;}
      else if(b.do!=='reply')return publish();
      break;
    case 'newsRemove':
      d.editions.forEach(issue=>issue.items=issue.items.filter(x=>x.id!==b.id));d.editions=d.editions.filter(issue=>issue.items.length);break;
  }
  return {};
}
