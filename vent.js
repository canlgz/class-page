// 🥧 期末出氣包: throw silly things at a cartoon teacher until they give up, then hang the
// result on the class's 戰果牆. Beside 留給學弟妹 on the wish tree screen; the teacher opens and closes
// it in 設定. The server is src/vent.js: it keeps no name, id or time with a picture.
// The game never waits for the network: only 掛上戰果牆 and the wall itself talk to the bot.
// A picture is data, not an image: {n, books, words:[word], marks:[[kind,x,y,turn,back,word?]], notes:[text]},
// drawn by ventPicture() in the game and on the wall alike. Coordinates are the drawing's own (300 × 330);
// back = on the blackboard. A mark ['pose',1|2,0,0,0] draws the teacher in profile or from behind; a page from
// before that knows no such thing and leaves it out.
// 📖 知識 is a book with a word of this semester on it, and it hurts twice as much. words are only those the
// student chose or wrote, never one the page picked, so 全班最常丟的知識 on the wall means something.
const VENT_W=300,VENT_H=330,VENT_KEEP=18,VENT_NOTES=3,VENT_NOTE=24,VENT_WORD=12,VENT_WORDS=10,VENT_PAGE=12;
// Hits that bring the next stage of the teacher's face, and the 怨氣 that is left by then.
const VENT_STAGES=[0,4,10,18,30,45,65];
const ventLevel=n=>VENT_STAGES.reduce((level,at,i)=>n>=at?i:level,0);
const ventForce=w=>w.n+(w.books||0);
// Enough knowledge and the teacher weeps for joy.
const ventMoved=w=>(w.books||0)>=3;
const ventLeft=n=>Math.max(0,100-Math.round(n/VENT_STAGES.at(-1)*100));
const ventEmoji=(e,size=42)=>`<text text-anchor="middle" dy=".35em" font-size="${size}">${e}</text>`;
const VENT_SLIPPER='<g transform="scale(.82)"><path d="M-13-30C-4-38 12-36 15-22 17-10 11-2 12 10 13 24 8 34-2 34-13 34-16 24-15 10-14-4-20-18-13-30Z" fill="#fff" stroke="#9fb4cf" stroke-width="2"/><path d="M-17-10C-8-24 8-24 17-10L15 2C6-8-6-8-15 2Z" fill="#2f6fd0"/></g>';
const VENT_PAPER='<rect x="-19" y="-24" width="38" height="48" rx="2" fill="#fffef8" stroke="#c9c4b4" stroke-width="1.5"/><path d="M-13 6H13M-13 12H13M-13 18H5" stroke="#b9c2cc" stroke-width="2"/><text text-anchor="middle" y="0" font-size="20" font-weight="800" fill="#d3222a">59</text>';
const VENT_BALL='<path d="M-15-4L-8-15 5-16 15-7 14 7 4 16-9 14-16 5Z" fill="#fff9d6" stroke="#cdbf86" stroke-width="1.5"/><path d="M-8-15L-2-3 15-7M-2-3L-16 5M-2-3L4 16" fill="none" stroke="#cdbf86" stroke-width="1.5"/>';
const VENT_COVERS=['#8d3f3a','#33587f','#5b4a86','#2b664c','#8a5414'];
// Latin letters are about half as wide as a Chinese character. Two lines when one would be tiny.
const ventWide=text=>[...text].reduce((sum,c)=>sum+(c<'\u0250'?.56:1),0);
function ventBook(word){
  const text=String(word||'').trim(),all=[...text];let lines=[text];
  if(ventWide(text)>4.6){
    const middle=all.length/2,gaps=all.map((c,i)=>c===' '?i:-1).filter(i=>i>0),at=gaps.length?gaps.sort((a,b)=>Math.abs(a-middle)-Math.abs(b-middle))[0]:Math.ceil(middle);
    lines=[all.slice(0,at).join(''),all.slice(at).join('').trim()];
  }
  const size=Math.min(lines.length>1?13:16,50/Math.max(1,...lines.map(ventWide))),cover=VENT_COVERS[all.reduce((sum,c)=>sum+c.codePointAt(0),0)%VENT_COVERS.length];
  return `<rect x="-31" y="-18" width="66" height="42" rx="2" fill="#f4ead6" stroke="#cdbf9f"/><rect x="-35" y="-22" width="66" height="42" rx="3" fill="${cover}"/><path d="M-28-22V20" stroke="#ffffff" stroke-opacity=".35" stroke-width="2"/>
    <g fill="#fff" text-anchor="middle" font-weight="700" font-size="${size.toFixed(1)}">${lines.map((line,i)=>`<text x="2" y="${lines.length>1?-5+i*15:-1}" dy=".36em">${esc(line)}</text>`).join('')}</g>`;
}
// art: in the tray and in the air. mark: what stays on the teacher. sound, says: when it lands.
const VENT_THINGS={
  pie:{name:'奶油派',art:ventEmoji('🥧'),sound:'splat',says:['啪嘰！','噗～'],
    mark:'<path d="M-25 2C-27-14-10-25 2-23 17-25 27-10 24 4 27 9 22 15 19 14 18 26 11 25 10 17 4 24-2 22-4 19-6 33-14 30-14 17-22 16-27 9-25 2Z" fill="#fffaf0" stroke="#e6d6b8" stroke-width="1.5"/><path d="M-14-9C-8-16 4-17 10-11M-10 4C-2-2 8-1 14 5" fill="none" stroke="#eadcc2" stroke-width="3" stroke-linecap="round"/><circle cx="1" cy="-5" r="5" fill="#d8323c"/><path d="M-20-8L-28-13-22-17ZM18 9L28 10 23 16Z" fill="#d99a4e"/>'},
  duck:{name:'小鴨',art:ventEmoji('🐥'),mark:ventEmoji('🐥',38),sound:'squeak',says:['呱！','啾～']},
  octopus:{name:'章魚',art:ventEmoji('🐙'),mark:ventEmoji('🐙',42),sound:'squeak',says:['啵！','吸住了']},
  spider:{name:'蜘蛛',art:ventEmoji('🕷️'),mark:ventEmoji('🕷️',36),sound:'spook',says:['沙沙沙','啊！'],cry:'拿走！快拿走！'},
  ghost:{name:'幽靈',art:ventEmoji('👻'),mark:ventEmoji('👻',38),sound:'spook',says:['呼～～','嗚～～']},
  roach:{name:'蟑螂',art:ventEmoji('🪳'),mark:ventEmoji('🪳',34),sound:'spook',says:['窸窣！','會飛的！'],cry:'蟑螂！！啊——！'},
  egg:{name:'雞蛋',art:ventEmoji('🥚'),sound:'splat',says:['啪！','喀啦！'],
    mark:'<path d="M-23 0C-24-12-12-22-2-18 8-26 24-14 21-2 29 6 20 18 11 15 9 26 3 25 2 17-6 24-20 18-18 9-25 8-26 4-23 0Z" fill="#fff" stroke="#dfe3e6" stroke-width="1.5"/><circle cx="1" cy="-1" r="9" fill="#ffc021"/><circle cx="-2" cy="-4" r="2.6" fill="#ffe49a"/><path d="M-20-16L-14-23-11-15ZM17 15L26 18 19 23Z" fill="#f3dcc0"/>'},
  tomato:{name:'番茄',art:ventEmoji('🍅'),sound:'splat',says:['噗嘰！','啪！'],
    mark:'<path d="M-22-3C-28-14-12-18-9-17-7-28 5-24 5-17 15-25 25-16 18-7 30-3 27 9 17 8 20 20 9 24 6 16 5 31-4 30-4 17-13 24-23 15-16 7-29 9-30-1-22-3Z" fill="#dc3a2c"/><path d="M-10-6C-4-12 6-11 10-4 6 6-6 8-10-6Z" fill="#ef6a52"/><g fill="#ffd9a0"><circle cx="-4" cy="-3" r="1.8"/><circle cx="3" cy="-6" r="1.8"/><circle cx="4" cy="1" r="1.8"/></g>'},
  slipper:{name:'藍白拖',art:VENT_SLIPPER,mark:VENT_SLIPPER,sound:'bonk',says:['啪！！','咚！']},
  exam:{name:'考卷',art:VENT_PAPER,mark:VENT_PAPER,sound:'bonk',says:['59 分！','不及格！'],cry:'這張…是我出的'},
  poop:{name:'便便',art:ventEmoji('💩'),mark:ventEmoji('💩',38),sound:'splat',says:['噗！','好臭！'],cry:'這什麼味道…'},
  book:{name:'知識',art:ventEmoji('📖'),mark:ventBook,sound:'know',says:['會心一擊！','知識就是力量！']}
};
// What 隨便丟 takes from: knowledge only when somebody asks for it, or venting turns into revision.
const VENT_KINDS=Object.keys(VENT_THINGS).filter(k=>k!=='book');
const VENT_TOUCHED=['你們居然記得！','這個我教過！','有在聽課嘛…','好感動…再來','我沒有白教…','這題會考！喔不，考完了'];
// On the books when the teacher has listed no words.
const VENT_ANY_BOOK=['課本','講義','筆記','參考書'];
const VENT_CRIES=['噢！','會痛欸！','誰丟的？！','好準…','我記住…算了','等一下等一下','有話好說！'];
const VENT_MISSES=['沒中～','差一點！','嘿嘿'];
const VENT_SNEAKED=['誰？！站起來！','後腦勺沒長眼睛欸！','背後偷襲，算什麼好漢！','我寫個板書也不行？'],VENT_SIDED=['側臉也不放過？！','我最好看的角度欸！','哪邊飛來的？！'];
const VENT_STAGE_CRIES=['大家好，今天也很帥','欸？！來真的？','我的髮型！抓了一個早上','我的西裝！我的眼鏡！','停！我不點名了！','同學…我改報告改到三點…','我投降！大家辛苦了 🏳️'];
// What the teacher says when nobody has thrown anything for a while: less and less sure of it.
const VENT_TALK=[
  ['這題很簡單，我就不講了','我再講五分鐘就下課','報告而已，一個晚上就夠了','這個期末會考喔','沒有問題嗎？那加一份作業','我以前當學生的時候啊…'],
  ['誰丟的？我有看到喔','同學，我們理性討論','這個會列入平時成績喔'],
  ['再丟我就…就點名！','安靜！我還沒講完！','好，全班多一份報告！'],
  ['作業…不然少一題？','報告五頁就好，不用十頁','眼鏡很貴欸…','其實遲到十分鐘不算遲到'],
  ['早八是學校排的，不是我！','我也是被評鑑的人啊…','好啦好啦，開書考','分組？可以自己一組啦'],
  ['甘特圖…我自己也沒照做','其實我也想放假…','寒假作業？沒有這種東西','全部都過！全部都過！'],
  ['原來這就是教學相長…長了好多包','下學期…還會選我的課嗎？','我的期末，也結束了…']];
const VENT_TALK_SIDE=['剛剛講到哪…','嗯？好像有人在動','講義第 87 頁，翻一下'],VENT_TALK_REAR=['我寫一下，這個很重要','抄下來，會考','後面的看得到嗎？'];

// pose: the side shown now. hold: the side the student asked for, or null while the teacher turns at will.
// turnAt, talkAt, hurtAt: when that next happens. flip: when the last turn began.
const ventRand=(low,high)=>low+Math.random()*(high-low);
const ventFresh=()=>({n:0,books:0,words:[],marks:[],notes:[],combo:0,last:0,say:VENT_STAGE_CRIES[0],pose:0,hold:null,flip:0,turnAt:Date.now()+ventRand(6000,9000),talkAt:Date.now()+3200,hurtAt:0});
// word: the book chosen from the shelf ('' = any). own: words written on this phone. typed: the teacher's list being edited.
const V={view:'',pick:'any',word:'',own:[],typed:null,game:ventFresh(),wall:null,shown:VENT_PAGE,sound:null,audio:null,pending:false,kick:0,side:1,frame:0,tilt:[0,0,0]};
const ventInfo=()=>S.info.vent||null;
const ventOpen=()=>!!ventInfo()?.open;
// Which pictures this phone hung: {id:key}. Lost with the browser's storage; then only the teacher can take one down.
const ventMineKey=()=>`backupBot.vent.mine.${DEMO?'demo.'+demo.course:auth.course}`;
function ventMine(){try{const v=JSON.parse(localStorage.getItem(ventMineKey())||'{}');return v&&typeof v==='object'?v:{};}catch(error){return {};}}
function ventMineSet(id,key){try{const v=ventMine();if(key)v[id]=key;else delete v[id];localStorage.setItem(ventMineKey(),JSON.stringify(v));}catch(error){}}
const ventCalm=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const ventOne=list=>list[Math.floor(Math.random()*list.length)];

// ---------- the drawing ----------
// Three sides of the same teacher, seven stages each: from too handsome not to be hit, to a white flag.
// pose 0 faces the class, 1 is in profile (looking right), 2 writes on the blackboard with the back turned.
const VENT_POSES=['正面','側面','背面'];
const VENT_INK='#3b2f2f',VENT_HAIR='#2f2724',VENT_SKIN=['#f7cfa9','#f7cfa9','#f6c6a2','#f3bd9b','#f3b697','#f2ad92','#d99c88'];
// How far the teacher leans and sinks once worn out: [degrees, units].
const VENT_SLUMP=[[0,0],[0,0],[-2,1],[3,3],[-3,7],[6,11],[7,18]];
const ventStar=(x,y,r,fill='#fff')=>`<path d="M${x} ${y-r}Q${x+r*.16} ${y-r*.16} ${x+r} ${y}Q${x+r*.16} ${y+r*.16} ${x} ${y+r}Q${x-r*.16} ${y+r*.16} ${x-r} ${y}Q${x-r*.16} ${y-r*.16} ${x} ${y-r}Z" fill="${fill}"/>`;
const ventPlaster=(x,y,turn)=>`<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-15" y="-6" width="30" height="12" rx="6" fill="#f0c08a" stroke="#d39a5e" stroke-width="1.2"/><rect x="-5.5" y="-5" width="11" height="10" fill="#fbe3c4"/></g>`;
const ventBruise=(x,y,rx,ry)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#8a63a8" opacity=".55"/><ellipse cx="${x}" cy="${y+3}" rx="${rx*.7}" ry="${ry*.62}" fill="#5c4690" opacity=".5"/>`;
const ventSpiral=x=>`<circle cx="${x}" cy="137" r="15" fill="#fff" opacity=".9"/><path d="M${x} 134a3 3 0 0 1 5 3 7 7 0 0 1-12 1 10 10 0 0 1 17-10 13 13 0 0 1 0 17" fill="none" stroke="${VENT_INK}" stroke-width="2.6" stroke-linecap="round"/>`;
const ventTear=(x,y,size=1)=>`<path d="M${x} ${y}q${-7*size} ${11*size} 0 ${14*size} ${7*size}${-3*size} 0${-14*size}Z" fill="#79c5f2" stroke="#4d9fd0"/>`;

// ---- the blackboard: the homework melts as the teacher does ----
const VENT_HOMEWORK=[['+3'],['+3'],['+3','+2'],['+3','+2','+1'],['+2','+1','+0'],['+1','+0','免交'],[]],VENT_CHALK=['必考！','必考！','會考？','不考了','放過我','救命','SOS'];
function ventBoard(level,pose){
  const list=VENT_HOMEWORK[level],line=(x,y,size,text,turn=0)=>`<text x="${x}" y="${y}" font-size="${size}"${turn?` transform="rotate(${turn} ${x} ${y})"`:''}>${text}</text>`;
  return `<rect width="300" height="330" fill="#7a5638"/><rect x="8" y="8" width="284" height="262" rx="4" fill="${level>=5?'#264a3c':'#2c5a47'}"/><path d="M8 40h284M8 150h284" stroke="#326350" stroke-width="10" opacity=".5"/>
  ${level?'':`<g fill="#ffe9a3" opacity=".2">${Array.from({length:14},(_,i)=>`<path d="M150 135L${(150+250*Math.cos(i*Math.PI/7)).toFixed()} ${(135+250*Math.sin(i*Math.PI/7)).toFixed()} ${(150+250*Math.cos(i*Math.PI/7+.2)).toFixed()} ${(135+250*Math.sin(i*Math.PI/7+.2)).toFixed()}Z"/>`).join('')}</g><g class="vent-twinkle">${ventStar(54,92,11)}${ventStar(250,196,15)}${ventStar(38,214,8)}</g><g class="vent-twinkle late">${ventStar(247,112,10)}${ventStar(62,176,8)}${ventStar(272,146,7)}</g>`}
  ${level>=5?`<path d="${Array.from({length:13},(_,i)=>`M${20+i*21.5} 8v${[34,58,42,70,50,62][i%6]}`).join('')}" stroke="#101c2c" stroke-width="3" opacity=".45"/>`:''}
  <g fill="#e6f3ea" opacity=".85" font-weight="700">${line(18,36,17,'期末',-3)}${line(18,57,17,'快樂',-3)}
  ${level>=6?`${line(15,112,17,'全班')}${line(15,146,32,'A+',-6)}<g font-size="11">${['＊腦震盪','發言，','不算數'].map((t,i)=>line(13,172+i*14,11.5,t)).join('')}</g>`:`${line(15,112,16,'作業')}${list.map((t,i)=>line(18,136+i*24,t.length>2?17:19,t,-3)+(i<list.length-1?`<path d="M14 ${130+i*24}l34-3" stroke="#e6f3ea" stroke-width="2.6"/>`:'')).join('')}`}
  ${pose===2?`${line(235,96,VENT_CHALK[level].length>2?16:18,VENT_CHALK[level],-4)}<path d="M235 104l${level>=6?38:48}-4" stroke="#e6f3ea" stroke-width="2.4"/>`:''}</g>
  <rect y="270" width="300" height="60" fill="#8d6846"/><rect y="270" width="300" height="7" fill="#a37b56"/>`;
}

// ---- clothes ----
// The plaid of the shirt, cut to the shoulders by arithmetic: a clip or a pattern needs an id, and the wall draws many.
const VENT_PLAID=(()=>{
  const side=t=>44+4*t+70*t*t,top=x=>{x=Math.min(x,300-x);if(x>=118)return 254;const t=(Math.sqrt(16+280*Math.max(0,x-44))-4)/140;return 356-184*t+82*t*t;},left=y=>side((184-Math.sqrt(184*184-328*(356-Math.max(254,y))))/164);
  const down=[],over=[];for(let x=56;x<=244;x+=17)down.push(`M${x} ${(top(x)+1.5).toFixed(1)}V340`);for(let y=264;y<340;y+=17){const x=left(y)+1.5;over.push(`M${x.toFixed(1)} ${y}H${(300-x).toFixed(1)}`);}
  return `<g fill="none" stroke="#7fa0c8"><path d="${down.join('')}${over.join('')}" stroke-width="5" opacity=".2"/><path d="${down.join('')}${over.join('')}" stroke-width="1.2" opacity=".5"/></g>`;
})();
const VENT_SHIRT=`<path d="M44 356q2-92 74-102h64q72 10 74 102Z" fill="#2c3d58"/>${VENT_PLAID}`;
const VENT_SUIT='fill="#f5f0e4" stroke="#cbc0aa" stroke-width="1.6" stroke-linejoin="round"';
// The white suit takes the first stains, then it is gone.
const ventStains=level=>level<1?'':`<g fill="#8a6a3c" opacity="${level>1?.55:.3}"><path d="M64 300q10-14 22-4 10 12-4 18-16 4-18-14Z"/>${level>1?'<path d="M224 288q12-6 16 6 0 14-12 12-14-4-4-18ZM92 268q8-8 14 0 2 10-8 10-10-2-6-10Z"/>':''}</g>`;
// Torn and burnt.
const ventTorn=level=>level<5?'':`<path d="M66 312l14-20 5 13 13-15 2 17 14-4-10 16 4 15H70Z" fill="${VENT_SKIN[level]}" stroke="#1d2838" stroke-width="1.6" stroke-linejoin="round"/><path d="M206 276l12 8-3 12 13 2-9 13" fill="none" stroke="#111a28" stroke-width="2.4" stroke-linejoin="round"/>${level>=6?'<path d="M44 356q2-92 74-102h64q72 10 74 102Z" fill="#17120f" opacity=".38"/>':''}`;
// Teacher of the year, later corrected by hand.
const ventSash=(level,turn=29)=>`<g transform="translate(150 ${level>=5?298:292}) rotate(${turn+[0,-3,3,1,-2,4,6][level]})"><rect x="-80" y="-13" width="240" height="26" fill="${level>=5?'#8f2a2c':'#c8272d'}"/><path d="M-80-9.6H160M-80 9.6H160" stroke="#f3cf6b" stroke-width="1.8"${level>=4?' stroke-dasharray="26 7"':''}/><text x="1" text-anchor="middle" y="6" font-size="17" font-weight="800" fill="#fff3c4">年度優良教師</text>${level>=3?'<g transform="translate(36 0) rotate(-7)"><rect x="-21" y="-14" width="42" height="28" fill="#fffbe0" stroke="#d6cfa0"/><path d="M-21-14l9-4M21-14l-8-4" stroke="#ffffffb0" stroke-width="6"/><text text-anchor="middle" y="7" font-size="19" font-weight="900" fill="#1d1a18">沙包</text></g>':''}</g>`;
const ventNeck=level=>`<path d="M128 206h44v46l-22 32-22-32Z" fill="${level>=6?'#c98a76':'#e2b189'}"/><path d="M128 228q22 20 44 0v8q-22 20-44 0Z" fill="#b47c57" opacity=".5"/>`;
// A neck brace, for the last two stages.
const ventBrace=level=>level<5?'':'<path d="M112 228q38 14 76 0l4 27q-42 16-84 0Z" fill="#f7f3ea" stroke="#c9c1b0" stroke-width="1.6"/><path d="M110 242q40 15 80 0" fill="none" stroke="#d8d1c2" stroke-width="2"/><rect x="164" y="236" width="18" height="12" rx="2" fill="#b9c6d3" transform="rotate(-6 173 242)"/>';

// ---- the top of the head, which looks much the same from every side ----
const VENT_AFRO=Array.from({length:13},(_,i)=>{const a=Math.PI*(1.06-i*.0935);return `<circle cx="${(150+66*Math.cos(a)).toFixed(1)}" cy="${(98-64*Math.sin(a)).toFixed(1)}" r="${[27,23,29,24][i%4]}"/>`;}).join('');
function ventCrown(level){
  const spikes=['','','M88 66L70 34 104 44 100 10 130 32 142 2 156 30 184 8 182 36 214 24 206 62Z','M86 70L56 50 92 46 72 18 112 34 110 4 136 28 152 0 162 30 196 10 188 38 230 34 210 68Z','M86 70L52 58 90 48 66 26 108 36 104 8 134 30 146 6 160 30 184 12 186 40 232 42 210 70Z','M86 72L46 66 84 52 54 34 100 38 92 8 126 30 136 4 152 28 172 4 182 36 224 22 208 50 240 58 212 74Z',''][level];
  let out=spikes?`<path d="${spikes}" fill="${VENT_HAIR}" stroke="${VENT_HAIR}" stroke-width="2" stroke-linejoin="round"/>`:'';
  if(level>=6)out+=`<g fill="#231c1a">${VENT_AFRO}<path d="M92 104q58-34 116 0l-8-52h-100Z"/></g><g fill="none" stroke="#5b4a43" stroke-width="2.6" stroke-linecap="round"><path d="M86 74q8-9 15-1M112 50q8-9 15-1M168 44q8-9 15-1M196 72q8-9 15-1M140 72q8-9 15-1"/></g><g fill="#ff8a3c"><circle cx="104" cy="60" r="2.4"/><circle cx="186" cy="58" r="2.4"/><circle cx="214" cy="92" r="2"/></g>`;
  if(level>=4&&level<6)out+=[[196,56,25,20,14],...(level>=5?[[106,56,22,18,-16],[152,40,24,20,0]]:[])].map(([x,y,rx,ry,turn])=>`<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M${-rx} ${ry}C${-rx*1.1} ${-ry*1.3} ${rx*1.1} ${-ry*1.3} ${rx} ${ry}Z" fill="#ef8f86" stroke="#cf655f" stroke-width="2"/><path d="M${-rx*.55} ${-ry*.1}q${rx*.15} ${-ry*.45} ${rx*.5} ${-ry*.5}" fill="none" stroke="#fcd9d3" stroke-width="3.4" stroke-linecap="round"/>${ventPlaster(rx*.2,ry*.1,42)}${ventPlaster(rx*.2,ry*.1,-42)}</g>`).join('');
  if(level===4||level===5)out+=`<path d="M75 96C104 76 196 76 225 96l1 17C192 95 108 95 74 113Z" fill="#fbf8f1" stroke="#cfc7b6" stroke-width="1.6"/><path d="M84 92l12 14M112 84l10 14M146 81l5 15M180 84l-3 15M206 91l-8 13" stroke="#ddd5c5" stroke-width="1.8"/><circle cx="118" cy="92" r="6.5" fill="#d8413c" opacity=".75"/>`;
  return out;
}
// Smoke, stars and the hen that moved in.
const ventAbove=level=>level<6?'':`<g fill="#d7dbe0" opacity=".55"><circle cx="86" cy="26" r="10"/><circle cx="74" cy="8" r="13"/><circle cx="218" cy="22" r="9"/><circle cx="231" cy="4" r="12"/></g><g transform="translate(150 24)"><path d="M-30-3Q0 24 30-3l-7 17Q0 24-23 14Z" fill="#a9763f" stroke="#7a5228" stroke-width="2" stroke-linejoin="round"/><path d="M-26 5l14 8M-10 4l16 9M8 4l13 6" stroke="#7a5228" stroke-width="2"/>${`<text text-anchor="middle" y="2" font-size="25">🐤</text>`}</g><g class="vent-dizzy">${[[66,62],[236,56]].map(([x,y])=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="20">⭐</text>`).join('')}</g>`;

// ---- from the front ----
function ventFront(level){
  const L=level,skin=VENT_SKIN[L];
  const suit=L<3?`<path d="M36 356Q36 262 122 246L150 316V356Z" ${VENT_SUIT}/><path d="M264 356Q264 262 178 246L150 316V356Z" ${VENT_SUIT}/><path d="M122 246L99 262 112 284 103 291 150 336 131 268Z" ${VENT_SUIT}/><path d="M178 246L201 262 188 284 197 291 150 336 169 268Z" ${VENT_SUIT}/>${ventStains(L)}`:'';
  const rose=L<3?`<g transform="translate(${L>1?214:210} ${L>1?290:279}) rotate(${L*40})"><path d="M2 6q8 10 3 20" fill="none" stroke="#3f7a45" stroke-width="3"/><path d="M4 14q10-6 13 2-8 6-13-2Z" fill="#4f9457"/><circle r="9.5" fill="#d3222a"/><path d="M-5-2q5-7 10 0t-6 5q-5-4 1-6" fill="none" stroke="#8f1219" stroke-width="2" stroke-linecap="round"/></g>`:'';
  const hair=L<1?`<path d="M74 148C60 96 66 50 100 30 134 8 198 8 219 44c18 30 19 68 7 104l-9-4c2-24-2-42-11-55-9-8-20-8-31-13-17-8-37-2-53-4-14 1-22 10-27 22-6 14-9 28-9 46Z" fill="${VENT_HAIR}"/><path d="M92 74C104 42 152 22 200 42M110 62C134 42 172 38 204 60" fill="none" stroke="#6d5b51" stroke-width="3" stroke-linecap="round"/><path d="M106 50Q126 32 154 28" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/><path d="M168 28l10 2" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>`
    :`<path d="M75 146C65 96 74 58 104 40 136 20 190 22 212 54c17 26 20 60 13 92l-9-4c1-22-1-38-9-51-7-9-17-9-28-15-18-9-38-3-56-4-15 0-24 9-29 21-6 14-10 30-10 49Z" fill="${VENT_HAIR}"/>${L<6?'<path d="M104 68c20-22 56-28 88-10M122 70c20-14 50-16 78 6M88 92c0-14 4-26 12-34" fill="none" stroke="#5d4d45" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>':''}${L===1?`<path d="M112 38q-6-14-20-17M126 32q-4-15-16-23M140 28q3-14-3-23M156 27q5-9 5-18M196 40q9-9 20-9" fill="none" stroke="${VENT_HAIR}" stroke-width="3" stroke-linecap="round"/>`:''}`;
  // The cheeks swell past the outline of the face.
  const swell=(L>=4?`<ellipse cx="205" cy="172" rx="${L>4?33:26}" ry="${L>4?33:26}" fill="${skin}"/>`:'')+(L>=5?`<ellipse cx="96" cy="176" rx="29" ry="28" fill="${skin}"/>`:'');
  return `${VENT_SHIRT}${ventTorn(L)}${ventNeck(L)}${suit}<path d="M126 240l-18 12 14 34 28 4Z" fill="#364a69" stroke="#1d2838" stroke-width="1.6" stroke-linejoin="round"/><path d="M174 240l${L>=3?'24 4-6 32-42 14':'18 12-14 34-28 4'}Z" fill="#364a69" stroke="#1d2838" stroke-width="1.6" stroke-linejoin="round"/>${L>=3?'<path d="M150 290V340" stroke="#1d2838" stroke-width="2"/>':''}${ventSash(L)}${rose}${ventBrace(L)}
  <ellipse cx="77" cy="148" rx="11" ry="18" fill="${L>=2?'#e98f78':'#e9b88f'}"/><ellipse cx="223" cy="148" rx="11" ry="18" fill="${L>=2?'#e98f78':'#e9b88f'}"/>${swell}
  <path d="M79 122C78 72 106 48 150 48s72 24 71 74c2 38-3 64-20 83-14 15-31 22-51 22s-37-7-51-22c-17-19-22-45-20-83Z" fill="${skin}"/>${L>=6?'<g fill="#3a2c28" opacity=".35"><path d="M92 176q16-10 24 4 2 14-14 14-14-4-10-18ZM182 108q18-6 24 8-6 12-18 6-10-4-6-14ZM168 206q14-6 18 4-8 8-16 4Z"/></g>':''}${hair}${ventCrown(L)}`;
}
function ventFrontFace(level,moved,hurt){
  const L=level,ink=VENT_INK,line=(d,width=4.5,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eye=(x,look=0)=>{const wide=L===1||L===2,ry=wide?(L===1?11.5:9.5):L?6.4:7.6;return `<ellipse cx="${x}" cy="136" rx="${L===1?11:9.8}" ry="${ry}" fill="#fff"/><circle cx="${x+look}" cy="136.5" r="${L===1?3.6:wide?4.4:L?5.2:6.2}" fill="#2a2120"/><circle cx="${x+look+1.7}" cy="134.6" r="${L?1.4:2}" fill="#fff"/>${line(`M${x-10.5} ${wide?131:134}Q${x} ${L===1?120.5:wide?122.5:126.5} ${x+10.5} ${wide?131:134}`,2.8)}`;};
  const shut=(x,flip)=>line(`M${x-9*flip} 128L${x+7*flip} 136 ${x-9*flip} 144`,4.4);
  let out='';
  if(L>=1)out+=`<ellipse cx="103" cy="166" rx="${L>=4?18:14}" ry="${L>=4?14:9}" fill="#ee6a62" opacity="${L>=4?.6:.45}"/>`;
  if(L>=3)out+=ventBruise(121,136,22,20);
  if(L>=4)out+='<ellipse cx="205" cy="172" rx="20" ry="17" fill="#ee6a62" opacity=".6"/><path d="M194 160q12-6 24 4" fill="none" stroke="#c94a47" stroke-width="2.2" stroke-linecap="round"/>';
  if(L>=5)out+=ventBruise(180,136,21,19);
  const brows=[['M103 117q12-12 32-5','M198 107q-15-13-32-1'],['M106 106q14-12 28-3','M194 106q-14-12-28-3'],['M105 109l30 10','M195 109l-30 10'],['M106 121q13-9 28 2','M166 110q14-9 28 2'],['M106 122l28-10','M194 122l-28-10'],['M104 123l29-11','M196 123l-29-11'],['M104 118l29-10','M196 118l-29-10']][L];
  out+=line(brows[0],L?6:7,'#4a3a33')+line(brows[1],L?6:7,'#4a3a33');
  if(hurt&&L<6)out+=shut(121,1)+shut(179,-1);
  else out+=L>=6?ventSpiral(121)+ventSpiral(179):L>=5?shut(121,1)+shut(179,-1):L>=3?line('M111 139q10-8 21 0')+eye(179,L>=4?0:-2):eye(121,L===1?3:0)+eye(179,L===1?-3:0);
  if(L>=4)out+=ventTear(108,150)+(L>=5?ventTear(193,152,1.2)+ventTear(98,170,.8):'');
  // Glasses: shining, crooked, cracked, hanging off one ear.
  const frame=[0,3,6,10,-13,-21,25][L],drop=[0,0,2,4,8,14,20][L];
  out+=`<g transform="translate(0 ${drop}) rotate(${frame} 150 136)" fill="#ffffff" fill-opacity=".2" stroke="#7f8b96" stroke-width="2.6" stroke-linejoin="round"><path d="M95 122h48q0 18-4 26-3 6-10 6h-18q-9 0-12-7-4-9-4-25Z"/><path d="M205 122h-48q0 18 4 26 3 6 10 6h18q9 0 12-7 4-9 4-25Z"/><path d="M143 128q7-5 14 0" fill="none"/><path d="M80 130l15-7M95 122h48M157 122h48l15 8" fill="none" stroke="#55606b" stroke-width="3.6" stroke-linecap="round"/>${L?'':'<path d="M100 149l12-24h8l-13 27ZM162 149l12-24h8l-13 27Z" fill="#fff" fill-opacity=".75" stroke="none"/>'}${L>=3?'<path d="M166 121l11 13-6 5 10 13M177 134l14-6" fill="none" stroke="#fff" stroke-width="2.2"/>':''}${L>=5?'<path d="M105 124l14 12-5 6 12 9M119 136l14-9" fill="none" stroke="#fff" stroke-width="2.2"/>':''}</g>`;
  if(!L)out+=`<g class="vent-twinkle">${ventStar(205,121,13)}</g>`;
  if(moved)out+='<g fill="#8fd0f7" stroke="#5aa9d6" stroke-width="1"><path d="M112 149q-6 22-3 44 4 5 8 0 3-22 1-44Z"/><path d="M188 149q6 22 3 44-4 5-8 0-3-22-1-44Z"/></g>';
  if(L>=3)out+=`<ellipse cx="150" cy="163" rx="${L>=5?16:13}" ry="${L>=5?13:11}" fill="#e8534a" opacity=".85"/><ellipse cx="145" cy="158" rx="4" ry="2.6" fill="#fff" opacity=".6"/>`;
  out+=line('M145 147q-3 10-7 15-3 7 5 8 7 4 14 0 8-1 5-8',3.2,L>=3?'#a94a40':'#c48a60')+`<path d="M127 184q4-8 14-8 9-3 18 0 10 0 14 8-11-5-23-4-12-1-23 4Z" fill="#6f5a50" opacity="${L?.32:.18}"/>`;
  if(L>=4)out+='<path d="M154 169l4 17 6-2 3 5 2-19Z" fill="#fff" stroke="#ccd3da" stroke-width="1.3"/><path d="M154 169l13 1-2 5-10 0Z" fill="#e4504d"/>';
  const mouth=hurt&&L<6?'<ellipse cx="150" cy="189" rx="17" ry="15" fill="#7c2f2d"/><path d="M137 181q13-8 26 0l-2 5h-22Z" fill="#fff"/><path d="M140 199q10-9 20 0-10 7-20 0Z" fill="#f08a8c"/>':[
    `<path d="M123 177q28 7 56-5-3 29-28 29-23 0-28-24Z" fill="#7c2f2d"/><path d="M125 178.500q27 6 53-4.500-1 7-3 11-23 8-46 4-3-4-4-10.500Z" fill="#fff"/>${line('M120 175q1 4 5 4M182 169q0 5-4 6',2.6,'#b9774f')}<g class="vent-twinkle late">${ventStar(171,178,11,'#fff9d0')}</g>`,
    '<ellipse cx="150" cy="188" rx="10" ry="13" fill="#7c2f2d"/><ellipse cx="150" cy="196" rx="6" ry="4" fill="#f08a8c"/>',
    `<path d="M124 193q2-15 26-15t26 15q-26 7-52 0Z" fill="#fff" stroke="#8d3f3a" stroke-width="3" stroke-linejoin="round"/>${line('M127 188q23-5 46 0M137 180v14M150 178v17M163 180v14',2,'#8d3f3a')}`,
    line('M124 189q8-11 17 0t17 0 17-2',5,'#8d3f3a')+line('M170 193q2 8-1 12',2.6,'#d8413c'),
    '<path d="M124 180h52q-3 23-26 23t-26-23Z" fill="#7c2f2d"/><path d="M128 181h44v7h-44Z" fill="#fff"/><path d="M139 180.500h11v8h-11ZM162 180.500h7v8h-7Z" fill="#7c2f2d"/>',
    '<path d="M118 193q4-16 19-13 13-6 26 0 15-3 19 13-10 18-32 18t-32-18Z" fill="#e2605c" stroke="#b63f3f" stroke-width="2"/><path d="M127 194q23-9 46 0-23 8-46 0Z" fill="#7c2f2d"/><path d="M147 190.500h9v6h-9Z" fill="#fff"/><path d="M128 187q5-4 10-3M160 184q6 0 9 3" fill="none" stroke="#ffb6ae" stroke-width="3" stroke-linecap="round"/>',
    '<path d="M122 180h56q-4 23-28 23t-28-23Z" fill="#7c2f2d"/><path d="M129 181h9v7h-9ZM163 181h8v6h-8Z" fill="#fff"/><path d="M146 190h19v19q-9 10-19 0Z" fill="#f08a8c" stroke="#d2656a" stroke-width="1.5"/><path d="M155.500 192v14" stroke="#d2656a" stroke-width="1.6"/>'][L];
  out+=`<g transform="translate(0 5)">${mouth}</g>`;
  if(L===1)out+=ventTear(212,96,1.3);
  if(L===2)out+=`<g fill="none" stroke="#d3222a" stroke-width="4.500" stroke-linecap="round" transform="translate(203 92)"><path d="M-3-11q0 8-8 8M4-11q0 8 8 8M-3 11q0-8-8-8M4 11q0-8 8-8"/></g><g fill="#fff" opacity=".8"><circle cx="58" cy="136" r="7"/><circle cx="46" cy="128" r="9"/><circle cx="242" cy="136" r="7"/><circle cx="254" cy="128" r="9"/></g>`;
  if(L>=3)out+=ventPlaster(208,196,-28);
  if(L>=4)out+=ventPlaster(97,196,24);
  if(L>=5)out+=ventPlaster(150,112,8);
  return out+ventAbove(L);
}

// ---- in profile, looking right ----
function ventSide(level){
  const L=level,skin=VENT_SKIN[L],suit=L<3,cloth=suit?VENT_SUIT:'fill="#2c3d58" stroke="#1d2838" stroke-width="1.6" stroke-linejoin="round"';
  const sleeve=(d,out,fill)=>`<path d="${d}" fill="none" stroke="${out}" stroke-width="35" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>`;
  const plaid=suit?'':'<g fill="none" stroke="#7fa0c8"><path d="M112 262V340M129 256V340M146 254V340M163 254V340M180 262V340M197 284V340M100 276H192M95 293H200M92 310H205" stroke-width="1.2" opacity=".5"/><path d="M112 262V340M146 254V340M180 262V340M95 293H200" stroke-width="5" opacity=".2"/></g>';
  const arm=suit?`${sleeve('M136 288Q134 322 168 320L196 312','#cbc0aa','#f5f0e4')}<g transform="translate(222 292) rotate(-14)"><path d="M-20-18h40v36h-40Z" fill="#fffef6" stroke="#c9c1aa" stroke-width="1.6"/><path d="M-20-18v36" stroke="#8d3f3a" stroke-width="5"/><text x="2" y="6" text-anchor="middle" font-size="15" font-weight="800" fill="#8d3f3a">講義</text></g><circle cx="207" cy="309" r="11" fill="${skin}"/>${L?`<g fill="#8a6a3c" opacity="${L>1?.55:.3}"><path d="M126 296q8-12 20-4 8 10-4 16-14 2-16-12Z"/>${L>1?'<path d="M106 320q8-8 14 0 2 10-8 10-10-2-6-10ZM168 314q8-6 12 2-2 8-10 6-6-2-2-8Z"/>':''}</g>`:''}`
    :sleeve('M138 288Q130 316 136 344','#1d2838','#354967');
  const lump=L>=4?`<ellipse cx="184" cy="180" rx="${L>4?27:21}" ry="${L>4?26:21}" fill="${skin}"/>`:'';
  return `<path d="M88 356C84 300 96 260 126 248H174C200 262 212 300 212 356Z" ${cloth}/>${plaid}${L>=5?`<path d="M100 318l12-20 6 12 12-13 4 17 12-2-8 16 4 14h-40Z" fill="${skin}" stroke="#1d2838" stroke-width="1.6"/>`:''}
  <path d="M102 198h66l8 56q-32 14-62 0Z" fill="${L>=6?'#c98a76':'#e2b189'}"/><path d="M110 246q34 20 68 0l4 14q-38 20-76 0Z" fill="#364a69" stroke="#1d2838" stroke-width="1.6"/><path d="M112 252Q166 282 204 340" fill="none" stroke="#c8272d" stroke-width="24"/><path d="M106 262Q156 290 192 346M120 243Q176 274 215 334" fill="none" stroke="#f3cf6b" stroke-width="1.8"/>${arm}${ventBrace(L)}
  <path d="M110 206C86 194 77 168 78 140 78 84 108 50 152 50c40 0 60 22 62 54 1 9 0 15-2 21l15 28q5 11-7 14l-4 2q-2 5 1 8 6 4 1 8 4 4 0 8-2 4-1 11-2 21-26 22c-20 1-40-8-52-18Z" fill="${skin}"/>${lump}${L>=6?'<g fill="#3a2c28" opacity=".35"><path d="M150 186q16-10 24 4 2 14-14 14-14-4-10-18ZM176 108q18-6 24 8-6 12-18 6-10-4-6-14Z"/></g>':''}
  <path d="M214 96C208 78 196 70 181 73c-15 3-24 12-29 28-4 13-7 27-9 40l-8-4c-9-7-20-2-21 13 0 12 4 21 10 26l-12 31-14 1C77 188 67 160 70 126 74 70 110 34 156 34c42 0 64 24 58 62Z" fill="${VENT_HAIR}"/>${L<1?`<path d="M150 34C186 8 226 24 226 58c0 16-6 26-12 38-4-14-14-24-33-23Z" fill="${VENT_HAIR}"/><path d="M96 72C118 40 168 30 208 46" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/><path d="M88 100C98 74 122 58 150 54" fill="none" stroke="#6d5b51" stroke-width="3" stroke-linecap="round"/>`:L<6?'<path d="M88 104C98 74 126 58 158 56M86 130C90 108 100 92 116 82" fill="none" stroke="#5d4d45" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>':''}
  <ellipse cx="129" cy="154" rx="12" ry="18" fill="${L>=2?'#e98f78':'#e9b88f'}"/><path d="M124 146q10-4 10 7t-8 9" fill="none" stroke="#c48a60" stroke-width="2.6" stroke-linecap="round"/>${ventCrown(L)}`;
}
function ventSideFace(level,moved,hurt){
  const L=level,ink=VENT_INK,line=(d,width=4.5,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  let out='';
  if(L>=1)out+=`<ellipse cx="178" cy="172" rx="${L>=4?19:14}" ry="${L>=4?15:9}" fill="#ee6a62" opacity="${L>=4?.6:.45}"/>`;
  if(L>=3)out+=ventBruise(194,138,17,18)+'<circle cx="222" cy="159" r="10" fill="#e8534a" opacity=".9"/><circle cx="219" cy="155" r="2.6" fill="#fff" opacity=".7"/>';
  out+=line(['M180 111q13-11 29-3','M180 106q13-12 28-3','M178 107l29 11','M180 113q14-9 28 2','M180 120l27-10','M178 121l28-11','M178 117l28-10'][L],L?6:7,'#4a3a33');
  if(hurt&&L<6||L===5)out+=line('M187 130l15 7-15 8',4.4);
  else if(L>=6)out+=`<g transform="translate(16 0)">${ventSpiral(178)}</g>`;
  else out+=L>=3?line('M186 140q8-7 16 0'):`<ellipse cx="197" cy="137" rx="7" ry="${L===1?11:7.500}" fill="#fff"/><circle cx="199.500" cy="137.500" r="${L===1?3.4:4.6}" fill="#2a2120"/><circle cx="200.500" cy="135.500" r="1.5" fill="#fff"/>${line(`M188 ${L===1?128:133}Q198 ${L===1?122:126} 206 ${L===1?129:133}`,2.8)}`;
  if(L>=4)out+=ventTear(190,150,1.1)+(L>=5?ventTear(180,164,.9):'');
  const frame=[0,3,8,14,24,34,48][L];
  out+=`<g transform="rotate(${frame} 132 138)"><path d="M130 138L190 128" fill="none" stroke="#55606b" stroke-width="3.6" stroke-linecap="round"/><path d="M190 121h20q3 16-2 27-4 6-10 6-8-1-10-15Z" fill="#fff" fill-opacity=".25" stroke="#7f8b96" stroke-width="2.6" stroke-linejoin="round"/>${L?'':'<path d="M193 147l8-23h6l-9 27Z" fill="#fff" opacity=".8"/>'}${L>=3?'<path d="M194 122l8 12-5 5 7 12" fill="none" stroke="#fff" stroke-width="2.2"/>':''}</g>`;
  if(!L)out+=`<g class="vent-twinkle">${ventStar(212,121,12)}</g>`;
  if(moved)out+='<path d="M188 150q-7 24-4 48 5 5 9 0 3-24 2-48Z" fill="#8fd0f7" stroke="#5aa9d6"/>';
  out+=`<path d="M176 206q10-14 38-16l-2 14q-6 18-26 18-8-6-10-16ZM196 175q10-5 20-3l1 5q-11-2-21 2Z" fill="#6f5a50" opacity="${L?.22:.12}"/>`+line('M214 164q-6-2-6-7',2.8,L>=3?'#a94a40':'#c48a60');
  out+=hurt&&L<6?'<path d="M217 178q-24-2-24 11t23 13q4-10 1-24Z" fill="#7c2f2d"/><path d="M216 178.500q-14-1-20 4l19 3Z" fill="#fff"/>':[
    '<path d="M218 176q-14 6-28 1 2 17 26 17 4-8 2-18Z" fill="#7c2f2d"/><path d="M217 177q-13 5-25 1 1 6 4 9 11 3 21 1Z" fill="#fff"/>'+line('M186 173q0 5 5 5',2.6,'#b9774f'),
    '<path d="M218 178q-13 0-12 9t11 8q3-8 1-17Z" fill="#7c2f2d"/>',
    line('M217 188q-14-10-27 2',4.6,'#8d3f3a')+line('M212 183v7M204 182v7',2,'#8d3f3a'),
    line('M217 185q-7-8-13 0t-14 1',4.8,'#8d3f3a'),
    '<path d="M218 177l-29 3q4 20 26 19 5-10 3-22Z" fill="#7c2f2d"/><path d="M217 178l-25 3 2 6 22-2Z" fill="#fff"/><path d="M205 179l7-1v8l-7 .5Z" fill="#7c2f2d"/>',
    '<path d="M216 172q18-2 17 9-1 5-9 6 9 1 8 9-3 9-22 6-14-4-20-15 8-12 26-15Z" fill="#e2605c" stroke="#b63f3f" stroke-width="2"/>'+line('M196 187q15 2 28 0',3.4,'#7c2f2d'),
    '<path d="M218 177l-29 2q3 21 26 21 5-10 3-23Z" fill="#7c2f2d"/><path d="M204 190q20-4 27 6 4 13-7 14-6-8-20-8Z" fill="#f08a8c" stroke="#d2656a" stroke-width="1.5"/>'][L];
  if(L===1)out+=ventTear(168,104,1.3);
  if(L===2)out+='<g fill="none" stroke="#d3222a" stroke-width="4.500" stroke-linecap="round" transform="translate(166 106)"><path d="M-3-11q0 8-8 8M4-11q0 8 8 8M-3 11q0-8-8-8M4 11q0-8 8-8"/></g><g fill="#fff" opacity=".8"><circle cx="244" cy="146" r="7"/><circle cx="257" cy="139" r="9"/></g>';
  if(L>=3)out+=ventPlaster(160,196,-28);
  if(L>=5)out+=ventPlaster(178,206,20);
  return out+ventAbove(L);
}

// ---- from behind, writing on the blackboard ----
function ventRear(level){
  const L=level,suit=L<3;
  const strand=L<6?`<path d="M104 84q-10 40 8 96M126 66q-8 60 4 134M150 60v142M174 66q8 60-4 134M196 84q10 40-8 96" fill="none" stroke="#5d4d45" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>`:'';
  return `${suit?`<path d="M36 356Q36 262 122 246H178Q264 262 264 356Z" ${VENT_SUIT}/>${ventStains(L)}<path d="M150 262V340" stroke="#cbc0aa" stroke-width="1.8"/>`:`${VENT_SHIRT}${ventTorn(L)}`}
  <g transform="translate(150 292) rotate(-29)"><rect x="-160" y="-13" width="240" height="26" fill="${L>=5?'#8f2a2c':'#c8272d'}"/><path d="M-160-9.6H80M-160 9.6H80" stroke="#f3cf6b" stroke-width="1.8"/></g>
  <path d="M126 190h48v56q-24 12-48 0Z" fill="${L>=6?'#c98a76':'#e2b189'}"/><path d="M114 242q36 16 72 0l5 13q-41 18-82 0Z" ${suit?VENT_SUIT:'fill="#364a69" stroke="#1d2838" stroke-width="1.6"'}/>${ventBrace(L)}
  <ellipse cx="77" cy="148" rx="11" ry="18" fill="${L>=2?'#e98f78':'#e9b88f'}"/><ellipse cx="223" cy="148" rx="11" ry="18" fill="${L>=2?'#e98f78':'#e9b88f'}"/>
  <path d="M80 130h140c0 36-6 58-19 74-14 12-88 12-102 0-13-16-19-38-19-74Z" fill="${VENT_SKIN[L]}"/><path d="M77 128C73 70 106 ${L?40:28} 150 ${L?40:28}s77 ${L?30:42} 73 ${L?88:100}c0 16-2 28-6 38l-9 3c-3 20-10 34-20 42q-38 13-76 0c-10-8-17-22-20-42l-9-3c-4-10-6-22-6-38Z" fill="${VENT_HAIR}"/>${strand}${L?'':'<path d="M94 82Q112 46 154 42" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".5"/>'}${L===1?`<path d="M124 44q-4-15-16-21M142 40q3-14-3-23M160 41q5-11 5-20" fill="none" stroke="${VENT_HAIR}" stroke-width="3" stroke-linecap="round"/>`:''}
  <path d="M70 142l12-4M230 142l-12-4" stroke="#55606b" stroke-width="3.6" stroke-linecap="round"/>${ventCrown(L)}`;
}
// Over whatever has landed there: the raised arm, and what somebody has stuck on the back.
function ventRearFront(level){
  const L=level,suit=L<3,arm='M232 298Q268 284 268 236L262 190',sign=L>=5?'謝謝惠顧':'請砸我';
  return `<path d="${arm}" fill="none" stroke="${suit?'#cbc0aa':'#1d2838'}" stroke-width="35" stroke-linecap="round" stroke-linejoin="round"/><path d="${arm}" fill="none" stroke="${suit?'#f5f0e4':'#354967'}" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M250 124l3 34" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M247 176q-7-20 3-27 10-6 20 1 9 8 4 26Z" fill="${VENT_SKIN[L]}" stroke="#c48a60" stroke-width="1.6"/><path d="M252 158h18M253 166h18" stroke="#c48a60" stroke-width="1.6"/>
  <g transform="translate(146 284) rotate(${L>=5?7:-7})"><rect x="-37" y="-18" width="74" height="38" fill="#fff6b0" stroke="#d9c96a"/><rect x="-13" y="-24" width="26" height="10" fill="#ffffffc0"/><text text-anchor="middle" y="9" font-size="${sign.length>3?17:21}" font-weight="900" fill="#b3202a">${sign}</text></g>
  ${L>=3&&L<6?ventPlaster(112,150,30)+(L>=5?ventPlaster(176,172,-40):''):''}${ventAbove(L)}`;
}
const ventBody=(level,pose=0)=>[ventFront,ventSide,ventRear][pose](level);
const ventFace=(level,pose,moved,hurt)=>pose===2?ventRearFront(level):(pose?ventSideFace:ventFrontFace)(level,moved,hurt);
const ventMarks=(marks,back,fresh=false)=>marks.filter(m=>!!m[4]===back&&Object.hasOwn(VENT_THINGS,m[0])).map((m,i,all)=>`<g transform="translate(${+m[1]||0} ${+m[2]||0}) rotate(${+m[3]||0})"><g${fresh&&i===all.length-1?' class="vent-land"':''}>${m[0]==='book'?ventBook(m[5]):VENT_THINGS[m[0]].mark}</g></g>`).join('');
// Eight characters a line, three lines: a note the phone can read without opening it.
function ventNoteLines(text){const all=[...text],out=[];while(all.length)out.push(all.splice(0,8).join(''));return out.slice(0,3);}
const ventStickers=notes=>notes.slice(0,VENT_NOTES).map((text,i)=>`<g transform="translate(${52+i*98} 295) rotate(${[-4,3,-2][i]})"><rect x="-48" y="-28" width="96" height="58" rx="2" fill="${['#fff2a8','#ffd9e2','#d3f0ff'][i]}" stroke="#00000022"/><rect x="-14" y="-33" width="28" height="9" fill="#ffffffb0"/>${(lines=>lines.map((line,k)=>`<text text-anchor="middle" x="0" y="${5-(lines.length-1)*7.5+k*15}" font-size="11.5" font-weight="600" fill="#3a3226">${esc(line)}</text>`).join(''))(ventNoteLines(text))}</g>`).join('');
const VENT_FLAG='<g transform="translate(278 232) rotate(9)"><path d="M0 84V0" stroke="#c9a06a" stroke-width="6" stroke-linecap="round"/><path d="M2 0q18-10 34 0t30 0v36q-14 9-30 0T2 36Z" transform="translate(-68 0)" fill="#fff" stroke="#cfd6dc" stroke-width="1.5"/><text x="-34" y="25" text-anchor="middle" font-size="17" font-weight="800" fill="#d3222a">投降</text></g>';
// Where things are on a head and shoulders that turn: kept as an angle around the body, {k,at,y,turn,word}, so
// a pie in the face sits on the nose in profile and is out of sight from behind. On the board: {k,x,y,turn,board}.
const ventRound=(y,pose)=>y>236?(pose===1?66:104):84*Math.sqrt(Math.max(.2,1-((y-136)/108)**2));
const ventAngle=(x,y,pose)=>Math.asin(Math.max(-1,Math.min(1,(x-150)/ventRound(y,pose))))-pose*Math.PI/2;
function ventFrame(marks,pose){
  const seen=marks.map(m=>{
    if(m.board)return [m.k,m.x,m.y,m.turn,1,...(m.word===undefined?[]:[m.word])];
    const at=m.at+pose*Math.PI/2;
    // Things are thick: a little past the edge they still show.
    return Math.cos(at)>-.3?[m.k,Math.round(150+ventRound(m.y,pose)*Math.sin(at)),m.y,m.turn,0,...(m.word===undefined?[]:[m.word])]:null;
  }).filter(Boolean);
  return pose?[...seen.slice(1-VENT_KEEP),['pose',pose,0,0,0]]:seen;
}
// A game as the wall keeps it.
const ventWork=(g,pose=g.pose)=>({n:g.n,books:g.books,words:g.words,marks:ventFrame(g.marks,pose),notes:g.notes});
const ventPose=work=>{const m=work.marks.find(m=>m[0]==='pose');return m&&(m[1]===1||m[1]===2)?m[1]:0;};
const ventPlace=([dx,turn,sink])=>`translate(${dx.toFixed(2)} ${sink.toFixed(2)}) rotate(${turn.toFixed(2)} 150 330)`;
function ventPicture(work,label){
  const level=ventLevel(ventForce(work)),pose=ventPose(work),[lean,sink]=VENT_SLUMP[level];
  return `<svg class="vent-pic" viewBox="0 0 ${VENT_W} ${VENT_H}" role="img" aria-label="${esc(label||ventLabel(work))}"><g data-v="board">${ventBoard(level,pose)}</g><g data-v="back">${ventMarks(work.marks,true)}</g>
    <g data-v="teacher" transform="${ventPlace([0,lean,sink])}"><g data-v="body">${ventBody(level,pose)}</g><g data-v="marks">${ventMarks(work.marks,false)}</g><g data-v="face">${ventFace(level,pose,ventMoved(work))}</g></g><g data-v="flag">${level>=6?VENT_FLAG:''}</g><g data-v="notes">${ventStickers(work.notes)}</g></svg>`;
}
const VENT_STATES=['帥氣登場','有點錯愕','髮型毀了','鼻青臉腫','滿頭包','快不行了','徹底投降'];
const ventLabel=work=>`卡通老師${['','側面，','背對大家，'][ventPose(work)]}被砸中 ${work.n} 下，${VENT_STATES[ventLevel(ventForce(work))]}${ventMoved(work)?'，感動得哭了':''}${work.words?.length?`，被丟了知識：${work.words.join('、')}`:''}${work.notes.length?`，身上貼著：${work.notes.join('；')}`:''}`;

// ---------- screens ----------
VIEW.vent=async function(){
  const info=ventInfo();
  if(!info){main.innerHTML=ventBack()+empty('老師還沒開放期末出氣包。');return;}
  if(!V.view)V.view=info.open?'play':'wall';
  if(V.view==='play'&&!info.open)V.view='wall';
  if(V.view==='play')ventPlay();else await ventWall();
};
function ventLeave(){if(S.tab!=='vent'){V.view='';V.shown=VENT_PAGE;}if(V.frame&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(V.frame);V.frame=0;}
const ventBack=()=>'<button type="button" class="btn" data-vent-back aria-label="返回許願樹">← 返回</button>';
function ventHead(){
  const info=ventInfo();
  return `<div class="vent-top">${ventBack()}${info.open?`<div class="chips" role="group" aria-label="期末出氣包">${[['play','🥧 開砸'],['wall',`🖼️ 戰果牆${info.n?` ${info.n}`:''}`]].map(([id,label])=>`<button type="button" class="chip" data-vent-view="${id}" aria-pressed="${V.view===id}">${label}</button>`).join('')}</div>`:''}</div>`;
}
function ventSoundOn(){if(V.sound===null)try{V.sound=localStorage.getItem('backupBot.vent.sound')!=='0';}catch(error){V.sound=true;}return V.sound;}
const ventSoundIcon=()=>ventSoundOn()?'🔊<span>音效</span>':'🔇<span>靜音</span>';
function ventPlay(){
  const g=V.game;
  const thing=(id,name,art)=>`<button type="button" class="vent-thing${id==='book'?' vent-know':''}" data-vent-pick="${id}" aria-pressed="${V.pick===id}">${art}<span>${name}</span></button>`;
  main.innerHTML=`${ventHead()}<section class="vent" aria-labelledby="ventTitle"><h2 class="sr" id="ventTitle">期末出氣包</h2>
    <div class="vent-scene" id="ventScene" role="button" tabindex="0" aria-label="老師在這裡，點一下就丟過去">${ventPicture(ventWork(g))}
      <p class="vent-say" id="ventSay">${esc(g.say)}</p><span class="vent-combo" id="ventCombo" aria-hidden="true"></span><div class="vent-air" id="ventAir" aria-hidden="true"></div></div>
    <div class="vent-meter"><span id="ventLeft" role="status"></span><i aria-hidden="true"><b id="ventBar"></b></i><button type="button" class="vent-round" data-vent-turn></button><button type="button" class="vent-round" data-vent-sound aria-pressed="${ventSoundOn()}" aria-label="音效">${ventSoundIcon()}</button></div>
    <div class="vent-tray" role="group" aria-label="選一樣來丟">${thing('any','隨便丟',`<svg viewBox="-26 -26 52 52" aria-hidden="true">${ventEmoji('🎲',38)}</svg>`)}${[...VENT_KINDS,'book'].map(k=>thing(k,VENT_THINGS[k].name,`<svg viewBox="-30 -30 60 60" aria-hidden="true">${VENT_THINGS[k].art}</svg>`)).join('')}</div>
    <div class="vent-shelf" id="ventShelf" role="group" aria-label="選一本知識來丟" hidden></div>
    <form class="vent-form" id="ventForm"><input class="t" id="ventText" autocomplete="off" enterkeyhint="send"><button type="submit" class="btn">丟出去</button></form>
    <div class="vent-end"><button type="button" class="btn" data-vent-again>換個新老師</button><button type="button" class="btn primary grow" data-vent-hang>🖼️ 掛上戰果牆</button></div>
    <p class="hint">🔒 全程匿名，連老師也查不到是誰。紙條最多 ${VENT_NOTE} 字、留最新 ${VENT_NOTES} 張；知識不計分，也沒有對錯。請對著老師發洩就好，不要寫同學的名字。老師在這裡說的話都不算數，作業還是要交。</p></section>`;
  $('ventForm').addEventListener('submit',e=>{e.preventDefault();ventNote();});
  ventShelf();ventMeter();ventTurnButton();ventSway();
}
const ventTerms=()=>ventInfo()?.terms||[];
// 知識 picked: the books to choose from, and the line below writes a new one instead of a note.
function ventShelf(){
  const box=$('ventShelf'),text=$('ventText'),know=V.pick==='book',words=[...V.own,...ventTerms().filter(t=>!V.own.includes(t))];
  if(V.word&&!words.includes(V.word))V.word='';
  box.hidden=!know;
  box.innerHTML=know&&words.length?[['','隨便一本'],...words.map(w=>[w,w])].map(([w,name])=>`<button type="button" class="chip" data-vent-word="${esc(w)}" aria-pressed="${V.word===w}">${esc(name)}</button>`).join(''):'';
  text.placeholder=know?'自己寫一個學到的東西':'寫一句怨氣，貼到老師身上';text.maxLength=know?VENT_WORD:VENT_NOTE;
  text.setAttribute('aria-label',know?'自己寫一個學到的東西，丟給老師':'寫一句怨氣，貼在老師身上');
}
function ventMeter(){
  const g=V.game,left=ventLeft(ventForce(g)),hang=main.querySelector?.('[data-vent-hang]');
  $('ventLeft').textContent=!g.n?'怨氣 100%，點老師就會丟過去':left?`怨氣剩 ${left}%・砸中 ${g.n} 下${g.books?`・會心一擊 ${g.books}`:''}`:`怨氣清空！砸中 ${g.n} 下`;
  if($('ventBar').style)$('ventBar').style.width=left+'%';
  if(hang)hang.disabled=!g.n;
}
const ventPart=name=>$('ventScene')?.querySelector?.(`[data-v="${name}"]`);
const ventPut=(name,html)=>{const el=ventPart(name);if(el)el.innerHTML=html;};
// The teacher sways, more and more slumped; every hit adds a push that dies away. Stops by itself once the scene is gone.
const VENT_FLIP=240;
function ventSway(){
  if(V.frame||typeof requestAnimationFrame!=='function')return;
  const calm=ventCalm();
  const step=t=>{
    const body=S.tab==='vent'&&V.view==='play'&&ventPart('teacher');
    if(!body){V.frame=0;return;}
    V.kick*=.88;if(Math.abs(V.kick)<.01)V.kick=0;
    const g=V.game,level=ventLevel(ventForce(g)),tired=1-level*.08,[lean,sink]=VENT_SLUMP[level],turned=(Date.now()-g.flip)/VENT_FLIP;
    V.tilt=calm?[0,lean,sink]:[Math.sin(t/620)*15*tired+V.kick*13,Math.sin(t/620+.6)*2.4+V.kick*6+lean,sink];
    // A turn: as thin as a card in the middle of it. The other side is drawn from the start.
    body.setAttribute('transform',ventPlace(V.tilt)+(calm||turned>=1?'':` translate(150 0) scale(${Math.max(.08,Math.sin(turned*Math.PI/2)).toFixed(3)} 1) translate(-150 0)`));
    ventIdle(Date.now(),calm);
    V.frame=requestAnimationFrame(step);
  };
  V.frame=requestAnimationFrame(step);
}
// Between throws: the face recovers, the teacher turns to the board and back, and goes on talking.
function ventIdle(now,calm){
  const g=V.game,level=ventLevel(ventForce(g));
  if(g.hurtAt&&now>g.hurtAt){g.hurtAt=0;ventPut('face',ventFace(level,g.pose,ventMoved(g)));}
  if(g.hold===null&&!calm&&now>g.turnAt&&(g.pose||level<VENT_STAGES.length-1)){ventTurn(g.pose?0:ventOne([1,1,2,2,2]));g.turnAt=now+(g.pose?ventRand(2800,3800):ventRand(5000,8500));}
  if(now>g.talkAt){
    const lines=level<5&&g.pose?(g.pose===2?VENT_TALK_REAR:VENT_TALK_SIDE):VENT_TALK[level];
    g.say=ventOne(lines.filter(x=>x!==g.say));g.talkAt=now+4200;$('ventSay').textContent=g.say;
  }
}
function ventTurn(pose){
  const g=V.game;if(g.pose===pose)return;
  g.pose=pose;g.flip=Date.now();g.hurtAt=0;if(pose)g.talkAt=Math.min(g.talkAt,Date.now()+500);
  const level=ventLevel(ventForce(g)),marks=ventFrame(g.marks,pose);
  ventPut('board',ventBoard(level,pose));ventPut('body',ventBody(level,pose));ventPut('marks',ventMarks(marks,false));ventPut('face',ventFace(level,pose,ventMoved(g)));
}
function ventTurnButton(){
  const b=main.querySelector?.('[data-vent-turn]'),hold=V.game.hold;if(!b)return;
  b.innerHTML=`${['🔄','👉','✍️'][hold||0]}<span>${['轉身','側面','背面'][hold||0]}</span>`;b.setAttribute('aria-label',`請老師轉身。現在${hold===null?'自己轉來轉去':'停在'+VENT_POSES[hold]}`);
}
// From the drawing's own place to the teacher's, who has moved meanwhile.
function ventOnTeacher(x,y){
  const [dx,turn,sink]=V.tilt,a=-turn*Math.PI/180,px=x-dx-150,py=y-sink-330;
  return [px*Math.cos(a)-py*Math.sin(a)+150,px*Math.sin(a)+py*Math.cos(a)+330];
}
const ventInside=(x,y)=>((x-150)/86)**2+((y-132)/104)**2<=1||(y>236&&Math.abs(x-150)<100);

// ---------- throwing ----------
// chosen: the word came from the student, not from the page. Only such words are counted.
function ventThrow(x,y,kind=V.pick,note='',word=V.word){
  if(kind==='any')kind=ventOne(VENT_KINDS);
  const chosen=!!word;
  if(kind==='book')word=word||ventOne(ventTerms().length?ventTerms():VENT_ANY_BOOK);
  ventSound('throw');
  const air=$('ventAir'),land=()=>ventLand(x,y,kind,note,word,chosen);
  if(ventCalm()||!air?.animate||!document.createElement)return land();
  const thing=document.createElement('span');thing.className='vent-fly';
  thing.innerHTML=`<svg viewBox="-30 -30 60 60">${note?VENT_BALL:kind==='book'?`<g transform="scale(.8)">${ventBook(word)}</g>`:VENT_THINGS[kind].art}</svg>`;
  air.append(thing);
  const w=air.clientWidth,h=air.clientHeight,ex=x/VENT_W*w,ey=y/VENT_H*h,sx=w*(V.side>0?.78:.22),spin=V.side*ventRand(260,620);
  V.side*=-1;
  const at=(px,py,size,turn)=>`translate(${px}px,${py}px) scale(${size}) rotate(${turn}deg)`;
  const flight=thing.animate([{transform:at(sx,h*1.05,2,0)},{transform:at((sx+ex)/2,Math.min(ey,h*.45)-h*.08,1.5,spin*.6),offset:.55},{transform:at(ex,ey,.85,spin)}],{duration:250,easing:'ease-out'});
  // The end of the flight, also when the tab was left meanwhile.
  flight.onfinish=()=>{thing.remove();land();};
}
function ventLand(x,y,kind,note,word,chosen){
  if(S.tab!=='vent'||V.view!=='play'||!$('ventScene'))return;
  const g=V.game,[tx,ty]=ventOnTeacher(x,y),hit=!!note||ventInside(tx,ty),turn=Math.round(ventRand(-38,38)),thing=VENT_THINGS[kind];
  const before=ventLevel(ventForce(g)),dry=!ventMoved(g),now=Date.now(),know=kind==='book'&&!note;
  if(note){g.notes.push(note);if(g.notes.length>VENT_NOTES)g.notes.shift();}
  else{
    // A title should stay readable: a book lands straighter than the rest.
    g.marks.push({k:kind,y:Math.round(hit?ty:y),turn:know?Math.round(turn/2):turn,...(hit?{at:ventAngle(tx,ty,g.pose)}:{x:Math.round(x),board:1}),...(know?{word}:{})});
    if(g.marks.length>VENT_KEEP)g.marks.shift();
  }
  if(hit){g.n=Math.min(9999,g.n+1);g.combo=now-g.last<1100?g.combo+1:1;g.last=now;V.kick=Math.max(-1.6,Math.min(1.6,V.kick+(tx<150?1:-1)));}
  else g.combo=0;
  if(hit&&know){g.books=Math.min(g.n,g.books+1);if(chosen)g.words=[...g.words.filter(w=>w!==word),word].slice(-VENT_WORDS);}
  const level=ventLevel(ventForce(g)),up=level>before;
  const sneak=hit&&g.pose===2;
  g.say=up?VENT_STAGE_CRIES[level]:sneak?ventOne(VENT_SNEAKED):hit&&know?ventOne(VENT_TOUCHED):!hit?ventOne(VENT_MISSES):thing?.cry&&Math.random()<.6?thing.cry:g.pose&&g.n%2?ventOne(VENT_SIDED):g.n%5===0?ventOne(VENT_CRIES):g.say;
  g.talkAt=now+3000;
  if(hit&&!ventCalm()){g.hurtAt=now+(up?420:260);
    // Hit from behind, the teacher spins round to see who it was. Not when asked to stay that way.
    if(sneak&&g.hold===null)g.turnAt=now+450;}
  ventPaint(note?'notes':hit?'marks':'back',up,dry&&ventMoved(g));
  if(hit)ventBurst(x,y);
  ventWord(x,y,note?'啪！貼上去了':sneak?'偷襲成功！':hit?ventOne(thing.says):'咻～');
  ventSound(hit?(note?'bonk':thing.sound):'miss');
  if(hit)try{navigator.vibrate?.(up?[30,40,60]:18);}catch(error){}
  if(up&&level===VENT_STAGES.length-1)ventSound('win');
}
function ventPaint(part,up,weeps){
  const g=V.game,level=ventLevel(ventForce(g)),marks=ventFrame(g.marks,g.pose);
  if(part==='notes')ventPut('notes',ventStickers(g.notes));
  // The oldest mark makes room whichever side it is on, so both are drawn again.
  else{ventPut('marks',ventMarks(marks,false,part==='marks'));ventPut('back',ventMarks(marks,true,part==='back'));}
  if(up||weeps||g.hurtAt)ventPut('face',ventFace(level,g.pose,ventMoved(g),!!g.hurtAt));
  if(up){ventPut('board',ventBoard(level,g.pose));ventPut('body',ventBody(level,g.pose));ventPut('flag',level>=6?VENT_FLAG:'');}
  $('ventSay').textContent=g.say;$('ventCombo').textContent=g.combo>=3?`連擊 ×${g.combo}`:'';
  ventMeter();
  if(part!=='back'&&!ventCalm())$('ventScene').querySelector?.('.vent-pic')?.animate?.([{transform:'none'},{transform:'translate(-5px,3px) rotate(-1deg)'},{transform:'translate(4px,-2px) rotate(.8deg)'},{transform:'none'}],{duration:up?320:150});
}
const VENT_BURST=`<svg viewBox="-50 -50 100 100"><path d="${Array.from({length:22},(_,i)=>{const r=i%2?24:i%4?48:39,a=i*Math.PI/11;return `${i?'L':'M'}${(r*Math.cos(a)).toFixed(1)} ${(r*Math.sin(a)).toFixed(1)}`;}).join('')}Z" fill="#ffe14d" stroke="#e0432f" stroke-width="5" stroke-linejoin="round"/></svg>`;
function ventBurst(x,y){
  const air=$('ventAir');if(ventCalm()||!air?.append||!document.createElement)return;
  const old=air.querySelectorAll?.('.vent-burst')||[];if(old.length>1)old[0].remove();
  const burst=document.createElement('span');burst.className='vent-burst';burst.innerHTML=VENT_BURST;
  if(burst.style){burst.style.left=x/VENT_W*100+'%';burst.style.top=y/VENT_H*100+'%';}
  air.append(burst);setTimeout(()=>burst.remove?.(),190);
}
function ventWord(x,y,text){
  const air=$('ventAir');if(!air?.append||!document.createElement)return;
  // Two at a time: more hide the teacher while tapping fast.
  const old=air.querySelectorAll?.('.vent-word')||[];if(old.length>1)old[0].remove();
  const word=document.createElement('b');word.className='vent-word';word.textContent=text;
  if(word.style){word.style.left=Math.min(82,Math.max(18,x/VENT_W*100))+'%';word.style.top=Math.max(16,y/VENT_H*100-9)+'%';}
  air.append(word);setTimeout(()=>word.remove?.(),650);
}
function ventNote(){
  const know=V.pick==='book',most=know?VENT_WORD:VENT_NOTE,box=$('ventText'),text=box.value.replace(/\s+/g,' ').trim();
  if(!text){toast(know?'先寫一個學到的東西，沒有對錯':'先寫一句再丟，寫什麼都可以','alert');box.focus();return;}
  // Typed for the other kind, which is longer.
  if([...text].length>most){toast(`最多 ${most} 個字，再短一點`,'alert');box.focus();return;}
  // The keyboard covers the teacher: put it away, then throw.
  box.value='';box.blur?.();
  // One's own word stays on the shelf, chosen, to be thrown again with a tap.
  if(know){if(!ventTerms().includes(text))V.own=[text,...V.own.filter(w=>w!==text)].slice(0,VENT_WORDS);V.word=text;ventShelf();$('ventShelf').scrollLeft=0;}
  setTimeout(()=>{$('ventScene')?.scrollIntoView?.({block:'nearest'});ventThrow(ventRand(120,180),ventRand(110,190),know?'book':'',know?'':text,know?text:'');},180);
}
// All sounds are made here: nothing to download, and silent when the phone is. An iPhone lets a page make
// sound only from a finished tap, so every click on this screen wakes it (ventClick), not the throw itself.
function ventWake(){
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio||!ventSoundOn())return null;
  try{if(!V.audio)V.audio=new Audio();if(V.audio.state!=='running')V.audio.resume()?.catch?.(()=>{});}catch(error){V.sound=false;return null;}
  return V.audio;
}
function ventSound(kind){
  const a=ventWake();if(!a||a.state!=='running')return;
  try{
    const t=a.currentTime,out=(level,long)=>{const g=a.createGain();g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.001,t+long);g.connect(a.destination);return g;};
    const tone=(type,from,to,long,level,after=0)=>{const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(from,t+after);o.frequency.exponentialRampToValueAtTime(to,t+after+long);
      g.gain.setValueAtTime(.0001,t);g.gain.setValueAtTime(level,t+after);g.gain.exponentialRampToValueAtTime(.001,t+after+long);o.connect(g);g.connect(a.destination);o.start(t+after);o.stop(t+after+long);};
    const noise=(from,to,long,level)=>{const size=Math.floor(a.sampleRate*long),b=a.createBuffer(1,size,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<size;i++)d[i]=Math.random()*2-1;
      const s=a.createBufferSource(),f=a.createBiquadFilter();s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+long);s.connect(f);f.connect(out(level,long));s.start(t);};
    if(kind==='throw')noise(700,2200,.12,.06);
    else if(kind==='splat'){noise(1800,180,.2,.5);tone('sine',260,60,.14,.3);}
    else if(kind==='bonk'){tone('triangle',330,70,.16,.5);noise(3000,500,.05,.25);}
    else if(kind==='know'){tone('triangle',240,70,.16,.45);tone('sine',988,988,.16,.14,.05);tone('sine',1319,1319,.3,.14,.13);}
    else if(kind==='squeak'){tone('square',620,1250,.09,.08);tone('square',1150,520,.1,.08,.09);}
    else if(kind==='spook'){tone('sawtooth',180,90,.26,.12);tone('sine',900,300,.28,.1);}
    else if(kind==='miss')tone('sine',500,240,.18,.08);
    else if(kind==='win')[523,659,784,1047].forEach((f,i)=>tone('triangle',f,f,.22,.2,i*.11));
  }catch(error){V.sound=false;}
}

// ---------- 戰果牆 ----------
function ventTake(state){
  const {saved,...wall}=state;V.wall=wall;
  if(saved)ventMineSet(saved.id,saved.key);
  S.info.vent=wall.open||wall.works.length?{open:wall.open,n:wall.works.length,hits:wall.hits,terms:wall.terms||[]}:null;
}
async function ventWall(){
  const mine=++seq,had=!!V.wall;
  if(had)ventWallPaint();else skeleton(main,[44,200,200]);
  try{const state=await api('ventWall');if(mine!==seq||S.tab!=='vent')return;main.removeAttribute('aria-busy');ventTake(state);ventWallPaint();}
  catch(error){if(mine!==seq||S.tab!=='vent')return;main.removeAttribute('aria-busy');if(!had)main.innerHTML=ventBack()+problem(error,'view');}
}
// Pictures, not throws: one person tapping a hundred times still counts once. [[word, pictures]], most first.
function ventTally(works){
  const count=new Map(),same=w=>w.normalize('NFKC').toLowerCase();
  for(const w of works)for(const word of new Map((w.words||[]).map(x=>[same(x),x])).values()){const at=count.get(same(word));if(at)at[1]++;else count.set(same(word),[word,1]);}
  return [...count.values()].sort((a,b)=>b[1]-a[1]);
}
function ventTallyBox(works,terms){
  const all=ventTally(works);if(!all.length)return '';
  const top=all.slice(0,5),thrown=new Set(all.map(([w])=>w.normalize('NFKC').toLowerCase())),left=terms.filter(t=>!thrown.has(t.normalize('NFKC').toLowerCase()));
  return `<section class="card vent-tally" aria-labelledby="ventTallyTitle"><h3 id="ventTallyTitle">📖 全班最常丟的知識</h3><ol>${top.map(([w,n])=>`<li><span>${esc(w)}</span><i aria-hidden="true"><b style="width:${Math.round(n/top[0][1]*100)}%"></b></i><span class="num">${n} 幅</span></li>`).join('')}</ol>
    ${all.length>5?`<p class="hint">還有：${all.slice(5,25).map(([w])=>esc(w)).join('、')}${all.length>25?'…':''}</p>`:''}
    ${asTeacher()?`<p class="hint">${left.length?`還沒有人丟：${left.map(esc).join('、')}。`:''}只算同學自己挑或自己寫的。有人是真的記得，有人只是最恨它，參考就好。</p>`:''}</section>`;
}
function ventWallPaint(){
  if(!ventInfo()){main.innerHTML=ventBack()+empty('牆上還沒有戰果，老師也收攤了。');return;}
  const {works,hits,open,terms=[]}=V.wall,mine=ventMine();
  main.innerHTML=`${ventHead()}<section aria-labelledby="ventTitle"><h2 id="ventTitle">🖼️ 戰果牆</h2>
    <p class="hint">${works.length?`全班一共砸中老師 ${hits.toLocaleString()} 下，留下 ${works.length} 幅戰果。點一幅來看。`:'牆上還是空的，第一幅等你來掛。'}${open?'':'老師已經收攤，不能再掛新的。'}</p>${ventTallyBox(works,terms)}
    <div class="vent-wall">${works.slice(0,V.shown).map(w=>`<button type="button" class="vent-card" data-vent-see="${esc(w.id)}">${ventPicture(w)}<span class="vent-cap"><b>第 ${w.no} 幅</b><span class="num">${w.n} 下</span>${mine[w.id]?'<span class="tag">我的</span>':''}</span>${w.notes.length?`<span class="vent-quote">「${esc(w.notes.at(-1))}」</span>`:''}</button>`).join('')}</div>
    ${works.length>V.shown?`<button type="button" class="btn block" data-vent-more>再看 ${Math.min(VENT_PAGE,works.length-V.shown)} 幅</button>`:''}
    ${works.length&&asTeacher()?'<p class="hint">有寫到同學名字或不適合的，點開後可以拿下。</p>':''}</section>`;
}
function ventSee(id){
  const works=V.wall.works,at=works.findIndex(w=>w.id===id),w=works[at];if(!w)return;
  const own=!!ventMine()[w.id];
  const close=sheet(`<h3 id="sheetTitle">第 ${w.no} 幅・砸中 ${w.n} 下</h3><div class="vent-big">${ventPicture(w)}</div>
    ${w.words?.length?`<p>📖 丟了 ${w.words.map(esc).join('、')}</p>`:''}
    ${w.notes.length?`<ul class="vent-notes">${w.notes.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}<p class="err" id="ventErr" role="alert" hidden></p>
    ${own||asTeacher()?`<button type="button" class="linkbtn" id="ventOff">${own?'收回我這一幅':'從牆上拿下'}</button>`:''}
    <div class="row"><button type="button" class="btn" id="ventPrev" ${at?'':'disabled'}>‹ 上一幅</button><button type="button" class="btn" data-close>關閉</button><button type="button" class="btn" id="ventNext" ${at<works.length-1?'':'disabled'}>下一幅 ›</button></div>`);
  $('ventPrev').addEventListener('click',()=>{close();ventSee(works[at-1].id);});
  $('ventNext').addEventListener('click',()=>{close();ventSee(works[at+1].id);});
  if(own||asTeacher())$('ventOff').addEventListener('click',()=>{close();ventOff(w,own);});
}
function ventOff(w,own){
  const close=sheet(`<h3 id="sheetTitle">${own?'收回這一幅？':'從牆上拿下？'}</h3><p>第 ${w.no} 幅會從全班的牆上消失，紙條和知識也一起刪掉，不能復原。</p><p class="err" id="ventErr" role="alert" hidden></p>
    <div class="row"><button type="button" class="btn" data-close>先不要</button><button type="button" class="btn primary" id="ventYes">${own?'確認收回':'確認拿下'}</button></div>`);
  $('ventYes').addEventListener('click',e=>ventSend(e.currentTarget,own?'ventUndo':'ventRemove',own?{id:w.id,key:ventMine()[w.id]}:{id:w.id},()=>{ventMineSet(w.id,'');close();toast(own?'已收回，沒有人會再看到':'已從牆上拿下');}));
}
function ventHangSheet(){
  const g=V.game;if(!g.n)return;
  // The game goes on behind the sheet: what is shown here is what is hung.
  let work;const paint=pose=>{work=ventWork(g,pose);$('ventShot').innerHTML=ventPicture(work);for(const b of $('ventSides').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.side===pose));};
  const close=sheet(`<h3 id="sheetTitle">掛上戰果牆？</h3><div class="vent-big" id="ventShot"></div>
    <div class="chips vent-sides" id="ventSides" role="group" aria-label="要掛哪一面">${VENT_POSES.map((name,pose)=>`<button type="button" class="chip" data-side="${pose}">${name}</button>`).join('')}</div>
    <p>全班都看得到這幅畫${g.notes.length?'、紙條':''}${g.words.length?`和你丟的知識（${g.words.map(esc).join('、')}）`:''}，但不會顯示是誰，老師也查不到。之後用這支手機可以收回。</p><p class="err" id="ventErr" role="alert" hidden></p>
    <div class="row"><button type="button" class="btn" data-close>再砸一下</button><button type="button" class="btn primary" id="ventYes">匿名掛上去</button></div>`);
  paint(g.hold||0);
  $('ventSides').addEventListener('click',e=>{const b=e.target.closest('[data-side]');if(b)paint(+b.dataset.side);});
  $('ventYes').addEventListener('click',e=>ventSend(e.currentTarget,'ventHang',{n:work.n,books:work.books,words:work.words,marks:work.marks,notes:work.notes},()=>{
    close();V.game=ventFresh();V.view='wall';V.shown=VENT_PAGE;toast('掛上去了！氣消了沒？');}));
}
async function ventSend(button,action,body,done){
  if(V.pending)return;
  V.pending=true;const info=S.info,preview=S.preview,here=()=>S.info===info&&S.preview===preview&&S.tab==='vent';
  try{await busy(button,async()=>{
    try{const state=await api(action,body);
      if(!here()){if(S.info===info&&state.saved)ventMineSet(state.saved.id,state.saved.key);return;}
      ventTake(state);done();ventWallPaint();window.scrollTo(0,0);}
    catch(error){if(!here())return;const el=$('ventErr');if(el){el.textContent=error.message;el.hidden=false;}else toast(error.message,'alert');}
  });}finally{V.pending=false;}
}

// ---------- on the wish tree screen, beside 留給學弟妹 ----------
const ventButton=()=>ventOpen()?'<button type="button" class="btn" data-vent-enter="play">🥧 期末出氣包</button>':'';
function ventSection(){
  const v=ventInfo();if(!v)return '';
  return `<section class="seeds" aria-labelledby="ventSecTitle"><h2 id="ventSecTitle">🥧 期末出氣包</h2>
    <p class="hint">${v.open?'被作業壓榨一學期了？來，老師站好了，想丟什麼就丟什麼。全程匿名。':'老師已經收攤，戰果還留在牆上。'}${v.n?`全班已經砸中 ${v.hits.toLocaleString()} 下，牆上有 ${v.n} 幅戰果。`:''}</p>
    <div class="chips">${v.open?'<button type="button" class="btn primary" data-vent-enter="play">去砸老師</button>':''}${v.n?'<button type="button" class="btn" data-vent-enter="wall">看戰果牆</button>':''}</div></section>`;
}
// The class's switch in 設定.
function ventSwitchPaint(v){
  const box=$('ventSettings');if(!box)return;S.ventStatus=v;
  box.innerHTML=`<h3>🥧 期末出氣包</h3><div class="card">
    <div class="rowline"><span class="tag ${v.on?'ok':''}">${v.on?'開放中':'關閉'}</span><span class="grow"></span>
      <button type="button" class="btn${v.on?'':' primary'}" data-vent-switch="${v.on?'off':'on'}">${v.on?'收攤':'開放同學來砸'}</button></div>
    <p class="hint">${v.on?`同學現在可以在許願樹下面砸卡通老師、匿名掛上戰果牆${v.n?`，牆上有 ${v.n} 幅`:''}。你也查不到是誰，但不適合的可以從牆上拿下。收攤後不能再掛，牆還看得到。`:`建議期末最後一兩週再開放。打開後，同學會在許願樹看到它，跟「🌰 留給學弟妹」放在一起。群組不會有訊息。${v.n?`牆上的 ${v.n} 幅戰果同學還看得到。`:''}`}</p></div>
    <div class="card"><label class="f">📖 可以丟的知識（一行一個，最多 20 個）<textarea class="t" id="ventTermText" rows="6" placeholder="${esc('長尾理論\n注意力經濟')}">${esc(V.typed??(v.terms||[]).join('\n'))}</textarea></label>
      <p class="hint">同學選「📖 知識」就能挑一個變成書丟給你，也可以自己寫學到的東西。不寫清單也能玩。戰果牆會列出全班最常丟的，以及還沒有人丟的。</p>
      <div class="chips"><button type="button" class="btn" data-vent-draft>從每週摘要挑一批</button><button type="button" class="btn primary" data-vent-terms>儲存清單</button></div></div>`;
  $('ventTermText').addEventListener('input',e=>{V.typed=e.target.value;});
}
const ventTyped=()=>$('ventTermText').value.split(/[\n,，、]/).map(t=>t.trim()).filter(Boolean);
async function ventTermsSave(b){
  const terms=ventTyped();
  await busy(b,async()=>{try{const v=await api('ventTerms',{terms});V.typed=null;if(S.info.vent)S.info.vent={...S.info.vent,terms:v.terms};ventSwitchPaint(v);
    toast(v.terms.length?`存好了，${v.terms.length} 個知識可以丟`:'清單清空了，同學還是可以自己寫');}catch(error){toast(error.message,'alert');}});
}
// Into the box only: the teacher cuts it down and saves. What is already there stays on top.
async function ventTermsDraft(b){
  await busy(b,async()=>{try{const {terms}=await api('ventDraft'),box=$('ventTermText');if(!box)return;
    const had=ventTyped(),added=terms.filter(t=>!had.includes(t)).slice(0,Math.max(0,20-had.length));
    box.value=V.typed=[...had,...added].join('\n');box.focus();
    toast(added.length?`挑了 ${added.length} 個放進來，刪改後記得按「儲存清單」`:'沒有新的可以加，清單裡已經有了');}catch(error){toast(error.message,'alert');}});
}
async function loadVentSwitch(box){
  if(!box)return;
  const had=!!S.ventStatus;if(had)ventSwitchPaint(S.ventStatus);
  // Not under the teacher's fingers: the list may already be being typed.
  try{const v=await api('ventStatus');if($('ventSettings')===box&&!(had&&document.activeElement?.id==='ventTermText'))ventSwitchPaint(v);}
  // A backend from before v460 does not know the action: no card, rather than an error.
  catch(error){if($('ventSettings')!==box)return;if(error.code==='bad_request'){S.ventStatus=null;box.innerHTML='';}else if(!had)box.innerHTML='<h3>🥧 期末出氣包</h3>'+problem(error,'view');}
}

// A small phone cannot show the teacher and the shelf at once: first the books, then back to the teacher.
const ventShow=id=>$(id).scrollIntoView?.({block:'nearest',behavior:ventCalm()?'auto':'smooth'});
function ventClick(e){
  if(S.tab==='vent'&&V.view==='play')ventWake();
  const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
  if('ventEnter' in d){S.tab='vent';V.view=d.ventEnter;render();main.focus({preventScroll:true});}
  else if('ventBack' in d){S.tab='wish';render();main.focus({preventScroll:true});}
  else if('ventView' in d){V.view=d.ventView;render();main.querySelector?.(`[data-vent-view="${V.view}"]`)?.focus({preventScroll:true});}
  else if('ventPick' in d){V.pick=d.ventPick;for(const x of main.querySelectorAll('[data-vent-pick]'))x.setAttribute('aria-pressed',String(x===b));ventShelf();if(V.pick==='book')ventShow($('ventShelf').innerHTML?'ventShelf':'ventForm');}
  else if('ventWord' in d){V.word=d.ventWord;for(const x of main.querySelectorAll('[data-vent-word]'))x.setAttribute('aria-pressed',String(x===b));ventShow('ventScene');}
  else if('ventTerms' in d)ventTermsSave(b);
  else if('ventDraft' in d)ventTermsDraft(b);
  else if('ventSound' in d){V.sound=!ventSoundOn();try{localStorage.setItem('backupBot.vent.sound',V.sound?'1':'0');}catch(error){}b.setAttribute('aria-pressed',String(V.sound));b.innerHTML=ventSoundIcon();ventSound('squeak');}
  else if('ventTurn' in d){const g=V.game,to=((g.hold??0)+1)%VENT_POSES.length;g.hold=to||null;g.turnAt=Date.now()+ventRand(5000,8500);ventTurn(to);ventTurnButton();}
  else if('ventAgain' in d){V.game=ventFresh();ventPlay();}
  else if('ventHang' in d)ventHangSheet();
  else if('ventSee' in d)ventSee(d.ventSee);
  else if('ventMore' in d){V.shown+=VENT_PAGE;ventWallPaint();}
  else if('ventSwitch' in d){const on=d.ventSwitch==='on';
    busy(b,async()=>{try{const v=await api('ventSwitch',{on});S.info.vent=v.on||v.n?{hits:0,...S.info.vent,open:v.on,n:v.n,terms:v.terms}:null;ventSwitchPaint(v);toast(on?'開張了，同學可以來砸你了':'收攤了，戰果牆還看得到');}catch(error){toast(error.message,'alert');}});}
}
main.addEventListener('click',ventClick);
// At the touch itself, not the click after it: fast tapping is the whole point.
main.addEventListener('pointerdown',e=>{
  const box=e.target.closest?.('#ventScene');if(!box||e.button>0)return;
  const r=box.querySelector('.vent-pic').getBoundingClientRect();
  ventThrow((e.clientX-r.left)/r.width*VENT_W,(e.clientY-r.top)/r.height*VENT_H);
});
main.addEventListener('keydown',e=>{
  if(e.target.id!=='ventScene'||(e.key!=='Enter'&&e.key!==' '))return;
  e.preventDefault();ventThrow(ventRand(95,205),ventRand(70,210));
});

// ---------- demo: the same rules as src/vent.js over made-up pictures ----------
const demoVentStore=new Map();
function demoVentWall(){
  if(!demoVentStore.has(demo.course)){
    const made=[[82,['報告改了七版啊啊啊','再也不想看到甘特圖','老師辛苦了（丟）'],['長尾理論','演算法']],[31,['為什麼早八還要點名'],['長尾理論']],[12,[],[]],[52,['分組遇到雷，先丟老師','其實…學到很多啦'],['長尾理論','平台抽成','注意力經濟','同溫層']],[47,['我的週末還給我'],['演算法','甘特圖怎麼看']],[5,['手滑，對不起'],[]]];
    let r=7;const dice=()=>(r=(r*16807)%2147483647)/2147483647;
    demoVentStore.set(demo.course,{open:true,seq:made.length,terms:['長尾理論','演算法','平台抽成','閱聽人','注意力經濟','同溫層','訂閱制','二次創作','群眾募資','媒體素養'],works:made.map(([n,notes,words],i)=>({id:'d'+String(i+1).padStart(15,'0'),key:'',no:i+1,n,books:words.length*2,words,notes,
      marks:Array.from({length:Math.min(VENT_KEEP,n)},(_,at)=>{const word=words[17-at],back=!word&&dice()<.18;return [word?'book':VENT_KINDS[Math.floor(dice()*VENT_KINDS.length)],Math.round(back?(dice()<.5?20+dice()*40:240+dice()*45):88+dice()*124),Math.round(back?70+dice()*150:60+dice()*160),Math.round(dice()*70-35)*(word?.5:1),back?1:0,...(word?[word]:[])];}).slice(i%3?1:0).concat(i%3?[['pose',i%3,0,0,0]]:[])}))});
  }
  return demoVentStore.get(demo.course);
}
const demoVentInfo=()=>{const v=demoVentWall();return v.open||v.works.length?{open:v.open,n:v.works.length,hits:v.works.reduce((sum,w)=>sum+w.n,0),terms:v.terms}:null;};
function demoVent(action,b={}){
  const v=demoVentWall(),teacher=demo.teacher&&!b.asStudent,err=(code,message)=>{throw Object.assign(new Error(message),{code});};
  if(['ventRemove','ventStatus','ventSwitch','ventTerms','ventDraft'].includes(action)&&!teacher)err('teacher_only','這個功能只有老師能用。');
  if(action==='ventSwitch')v.open=b.on===true;
  if(action==='ventDraft')return {terms:['長尾理論','演算法','注意力經濟','平台抽成','閱聽人','同溫層','訂閱制','資訊繭房','群眾募資','IP 授權']};
  if(action==='ventTerms'){
    const long=b.terms.find(t=>[...t].length>VENT_WORD);if(long)err('invalid',`「${[...long].slice(0,8).join('')}…」太長了，每個知識最多 ${VENT_WORD} 個字。`);
    const terms=[...new Set(b.terms)];if(terms.length>20)err('invalid',`最多放 20 個知識，現在有 ${terms.length} 個。`);
    v.terms=terms;
  }
  if(['ventStatus','ventSwitch','ventTerms'].includes(action))return {on:v.open,n:v.works.length,terms:v.terms};
  let saved;
  if(action==='ventHang'){
    if(!v.open)err('vent_off','老師已經收攤了，不能再掛新的戰果。');
    saved={id:'e'+(++v.seq).toString(16).padStart(15,'0'),key:'demo'+v.seq};
    v.works.push({...saved,no:v.seq,n:b.n,books:b.books,words:[...b.words],marks:structuredClone(b.marks),notes:[...b.notes]});
  }else if(action==='ventUndo'||action==='ventRemove'){
    const w=v.works.find(w=>w.id===b.id);if(!w)err('no_work','這幅戰果已經不在牆上了。');
    if(action==='ventUndo'&&w.key!==b.key)err('not_yours','只有掛上去的那支手機可以收回。');
    v.works=v.works.filter(x=>x!==w);
  }
  return {open:v.open,hits:v.works.reduce((sum,w)=>sum+w.n,0),terms:v.terms,works:v.works.slice().sort((x,y)=>y.no-x.no).map(({key,...w})=>w),...(saved?{saved}:{})};
}
