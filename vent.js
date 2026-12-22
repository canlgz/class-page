// 🥧 期末出氣包: throw silly things at a cartoon teacher until they give up, then hang the
// result on the class's 戰果牆. Beside 留給學弟妹 on the wish tree screen; the teacher opens and closes
// it in 設定. The server is src/vent.js: it keeps no name, id or time with a picture.
// The game never waits for the network: only 掛上戰果牆 and the wall itself talk to the bot.
// A picture is data, not an image: {n, books, words:[word], marks:[[kind,x,y,turn,back,word?]], notes:[text]},
// drawn by ventPicture() in the game and on the wall alike. Coordinates are the drawing's own (300 × 330);
// back = on the blackboard.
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
const VENT_STAGE_CRIES=['期末辛苦了，來吧！','哎唷！來真的？','我的髮型！','我看到星星了…','眼鏡！我的眼鏡！','同學…手下留情…','我投降！大家辛苦了 🏳️'];

const ventFresh=()=>({n:0,books:0,words:[],marks:[],notes:[],combo:0,last:0,say:VENT_STAGE_CRIES[0]});
// word: the book chosen from the shelf ('' = any). own: words written on this phone. typed: the teacher's list being edited.
const V={view:'',pick:'any',word:'',own:[],typed:null,game:ventFresh(),wall:null,shown:VENT_PAGE,sound:null,audio:null,pending:false,kick:0,side:1,frame:0,tilt:[0,0]};
const ventInfo=()=>S.info.vent||null;
const ventOpen=()=>!!ventInfo()?.open;
// Which pictures this phone hung: {id:key}. Lost with the browser's storage; then only the teacher can take one down.
const ventMineKey=()=>`backupBot.vent.mine.${DEMO?'demo.'+demo.course:auth.course}`;
function ventMine(){try{const v=JSON.parse(localStorage.getItem(ventMineKey())||'{}');return v&&typeof v==='object'?v:{};}catch(error){return {};}}
function ventMineSet(id,key){try{const v=ventMine();if(key)v[id]=key;else delete v[id];localStorage.setItem(ventMineKey(),JSON.stringify(v));}catch(error){}}
const ventCalm=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const ventRand=(low,high)=>low+Math.random()*(high-low);
const ventOne=list=>list[Math.floor(Math.random()*list.length)];

// ---------- the drawing ----------
function ventFace(level,moved){
  const L=level,ink='#3b2f2f',bruise=(x,y,rx,ry)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#8a63a8" opacity=".55"/><ellipse cx="${x}" cy="${y+3}" rx="${rx*.7}" ry="${ry*.62}" fill="#5c4690" opacity=".5"/>`;
  const spiral=x=>`<path d="M${x} 134a3 3 0 0 1 5 3 7 7 0 0 1-12 1 10 10 0 0 1 17-10 13 13 0 0 1 0 17" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>`;
  const eye=(x,look=0)=>{const wide=L===1||L===2,ry=wide?9.5:6.2;return `<ellipse cx="${x}" cy="136" rx="9.5" ry="${ry}" fill="#fff"/><circle cx="${x+look}" cy="136.5" r="${wide?4.4:5}" fill="#2a2120"/><circle cx="${x+look+1.7}" cy="134.6" r="1.5" fill="#fff"/><path d="M${x-10.5} ${wide?131:134}Q${x} ${wide?122.5:126.5} ${x+10.5} ${wide?131:134}" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>`;};
  const shut=(x,flip)=>`<path d="M${x-9*flip} 128L${x+7*flip} 136 ${x-9*flip} 144" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const plaster=(x,y,turn)=>`<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-15" y="-6" width="30" height="12" rx="6" fill="#f0c08a" stroke="#d39a5e" stroke-width="1.2"/><rect x="-5.5" y="-5" width="11" height="10" fill="#fbe3c4"/></g>`;
  let out='';
  // skin: cheeks, black eyes, bumps
  if(L>=1)out+=`<ellipse cx="103" cy="163" rx="${L>=4?17:13}" ry="${L>=4?13:9}" fill="#ee6a62" opacity=".6"/>`;
  if(L>=5)out+='<ellipse cx="199" cy="165" rx="20" ry="17" fill="#ee6a62" opacity=".65"/><path d="M186 160q12-8 25 1" fill="none" stroke="#c94a47" stroke-width="2"/>';
  if(L>=3)out+=bruise(121,136,21,19);
  if(L>=5)out+=bruise(180,136,20,18);
  if(L>=4)out+=`<ellipse cx="184" cy="66" rx="${L>=5?21:16}" ry="${L>=5?25:18}" fill="#ef8f86" stroke="#cf655f" stroke-width="2"/><path d="M178 52q5-6 11-3" fill="none" stroke="#fbd0ca" stroke-width="3" stroke-linecap="round"/>${plaster(186,68,40)}${plaster(186,68,-45)}`;
  // eyebrows and eyes
  const brows=[['M104 114q13-9 30-3','M196 114q-13-9-30-3'],['M108 111q13-9 26 0','M166 111q13-9 26 0'],['M108 113l26 6','M192 113l-26 6'],['M108 119q13-9 27 2','M166 112q13-8 26 2'],['M108 122l26-9','M192 122l-26-9'],['M106 123l27-10','M194 123l-27-10'],['M106 119l27-9','M194 119l-27-9']][L];
  out+=`<g fill="none" stroke="#54433b" stroke-width="6" stroke-linecap="round"><path d="${brows[0]}"/><path d="${brows[1]}"/></g>`;
  out+=L>=6?spiral(120)+spiral(178):L>=5?shut(121,1)+shut(179,-1):L>=3?`<path d="M112 138q10-7 20 0" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>${eye(179,L>=4?0:-2)}`:eye(121,L===1?2:0)+eye(179,L===1?-2:0);
  if(L>=4)out+=`<g fill="#79c5f2" stroke="#4d9fd0" stroke-width="1"><path d="M108 150q-7 11 0 14 7-3 0-14Z"/>${L>=5?'<path d="M196 150q-7 11 0 14 7-3 0-14ZM100 168q-6 9 0 12 6-3 0-12Z"/>':''}</g>`;
  // glasses: straight, crooked, cracked, hanging off one ear
  const frame=[0,0,5,9,-13,-20,24][L],drop=[0,0,2,4,8,14,20][L];
  out+=`<g transform="translate(0 ${drop}) rotate(${frame} 150 136)" fill="#ffffff" fill-opacity=".2" stroke="#7f8b96" stroke-width="2.6" stroke-linejoin="round"><path d="M95 122h48q0 18-4 26-3 6-10 6h-18q-9 0-12-7-4-9-4-25Z"/><path d="M205 122h-48q0 18 4 26 3 6 10 6h18q9 0 12-7 4-9 4-25Z"/><path d="M143 128q7-5 14 0" fill="none"/><path d="M80 130l15-7M95 122h48M157 122h48l15 8" fill="none" stroke="#55606b" stroke-width="3.6" stroke-linecap="round"/>${L>=3?'<path d="M166 121l11 13-6 5 10 13M177 134l14-6" fill="none" stroke-width="1.8"/>':''}${L>=5?'<path d="M105 124l14 12-5 6 12 9M119 136l14-9" fill="none" stroke-width="1.8"/>':''}</g>`;
  if(moved)out+='<g fill="#8fd0f7" stroke="#5aa9d6" stroke-width="1"><path d="M112 149q-6 22-3 44 4 5 8 0 3-22 1-44Z"/><path d="M188 149q6 22 3 44-4 5-8 0-3-22-1-44Z"/></g>';
  // nose, with a tissue in it later
  out+='<path d="M145 147q-3 10-7 15-3 7 5 8 7 4 14 0 8-1 5-8" fill="none" stroke="#c48a60" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M127 184q4-8 14-8 9-3 18 0 10 0 14 8-11-5-23-4-12-1-23 4Z" fill="#6f5a50" opacity=".28"/>';
  if(L>=5)out+='<path d="M152 168l4 16 6-2 3 5 2-18Z" fill="#fff" stroke="#ccd3da" stroke-width="1.3"/><path d="M152 168l13 1-2 5-10 0Z" fill="#e4504d"/>';
  out+='<g transform="translate(0 7)">'+['<path d="M129 181q21 13 42 0" fill="none" stroke="#a04f49" stroke-width="4.5" stroke-linecap="round"/><path d="M126 178q1 3 4 4M174 178q-1 3-4 4" fill="none" stroke="#c48a60" stroke-width="2.4" stroke-linecap="round"/>',
    '<ellipse cx="150" cy="184" rx="9" ry="10" fill="#7c2f2d"/>',
    '<path d="M130 187q20-10 40 0" fill="none" stroke="#8d3f3a" stroke-width="4.5" stroke-linecap="round"/>',
    '<path d="M126 185q8-9 16 0t16 0 16 0" fill="none" stroke="#8d3f3a" stroke-width="4.5" stroke-linecap="round"/>',
    '<path d="M126 178h48q-3 20-24 20t-24-20Z" fill="#7c2f2d"/><path d="M130 179h40v6h-40Z" fill="#fff"/><path d="M141 179h9v6h-9Z" fill="#7c2f2d"/>',
    '<path d="M124 194q26-24 52 0-26 10-52 0Z" fill="#7c2f2d"/><path d="M134 186q16-9 32 0l-2 4h-28Z" fill="#fff"/><path d="M143 182h8v8h-8ZM158 184h6v6h-6Z" fill="#7c2f2d"/>',
    '<path d="M124 180h52q-4 21-26 21t-26-21Z" fill="#7c2f2d"/><path d="M130 181h9v7h-9ZM160 181h8v7h-8Z" fill="#fff"/><path d="M144 190h17v14q-8 9-17 0Z" fill="#f08a8c" stroke="#d2656a" stroke-width="1.5"/>'][L]+'</g>';
  if(L>=2)out+=plaster(204,182,-28);
  if(L>=4)out+=plaster(98,190,24);
  if(L>=6)out+=`<g class="vent-dizzy">${['⭐','🐤','⭐','🐤'].map((e,i)=>`<text x="${84+i*44}" y="${i%3?30:42}" text-anchor="middle" font-size="20">${e}</text>`).join('')}</g>`;
  return out;
}
const VENT_BOARD=`<rect width="300" height="330" fill="#7a5638"/><rect x="8" y="8" width="284" height="262" rx="4" fill="#2c5a47"/><path d="M8 40h284M8 150h284" stroke="#326350" stroke-width="10" opacity=".5"/>
  <g fill="#dfeee4" opacity=".75" font-weight="700"><text x="22" y="40" font-size="17" transform="rotate(-3 22 40)">期末</text><text x="22" y="62" font-size="17" transform="rotate(-3 22 62)">快樂</text><text x="234" y="236" font-size="14" transform="rotate(4 234 236)">作業+1</text><path d="M232 230l54 5" stroke="#dfeee4" stroke-width="2.5"/></g>
  <rect y="270" width="300" height="60" fill="#8d6846"/><rect y="270" width="300" height="7" fill="#a37b56"/>`;
// The plaid of the shirt, cut to the shoulders by arithmetic: a clip or a pattern needs an id, and the wall draws many.
const VENT_PLAID=(()=>{
  const side=t=>44+4*t+70*t*t,top=x=>{x=Math.min(x,300-x);if(x>=118)return 254;const t=(Math.sqrt(16+280*Math.max(0,x-44))-4)/140;return 356-184*t+82*t*t;},left=y=>side((184-Math.sqrt(184*184-328*(356-Math.max(254,y))))/164);
  const down=[],over=[];for(let x=56;x<=244;x+=17)down.push(`M${x} ${(top(x)+1.5).toFixed(1)}V340`);for(let y=264;y<340;y+=17){const x=left(y)+1.5;over.push(`M${x.toFixed(1)} ${y}H${(300-x).toFixed(1)}`);}
  return `<g fill="none" stroke="#7fa0c8"><path d="${down.join('')}${over.join('')}" stroke-width="5" opacity=".2"/><path d="${down.join('')}${over.join('')}" stroke-width="1.2" opacity=".5"/></g>`;
})();
const VENT_HAIR='#2f2724';
const ventBody=level=>`<path d="M44 356q2-92 74-102h64q72 10 74 102Z" fill="#2c3d58"/>${VENT_PLAID}
  <path d="M126 248h48l-24 46Z" fill="#1d2838"/><path d="M128 208h44v44l-22 30-22-30Z" fill="#e2b189"/><path d="M128 228q22 20 44 0v8q-22 20-44 0Z" fill="#c9956c" opacity=".55"/>
  <path d="M126 240l-18 12 14 34 28 4Z" fill="#364a69" stroke="#1d2838" stroke-width="1.6" stroke-linejoin="round"/><path d="M174 240l18 12-14 34-28 4Z" fill="#364a69" stroke="#1d2838" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M150 290V340" stroke="#1d2838" stroke-width="2"/><circle cx="154" cy="304" r="3.4" fill="#55677f" stroke="#1d2838"/>
  <ellipse cx="77" cy="148" rx="11" ry="18" fill="#e9b88f"/><ellipse cx="223" cy="148" rx="11" ry="18" fill="#e9b88f"/>
  <path d="M79 122C78 72 106 48 150 48s72 24 71 74c2 38-3 64-20 83-14 15-31 22-51 22s-37-7-51-22c-17-19-22-45-20-83Z" fill="${level>=5?'#f6bb9b':'#f3c8a0'}"/>
  <path d="M75 146C65 96 74 58 104 40 136 20 190 22 212 54c17 26 20 60 13 92l-9-4c1-22-1-38-9-51-7-9-17-9-28-15-18-9-38-3-56-4-15 0-24 9-29 21-6 14-10 30-10 49Z" fill="${VENT_HAIR}"/>
  <path d="M104 68c20-22 56-28 88-10M122 70c20-14 50-16 78 6M88 92c0-14 4-26 12-34" fill="none" stroke="#5d4d45" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
  ${level>=2?`<path d="M88 66L70 34 104 44 100 8 130 32 142 0 156 30 184 6 182 36 214 24 206 62Z" fill="${VENT_HAIR}"/>`:`<path d="M112 38q-6-12-18-15M124 33q-4-13-13-20M138 29q2-12-3-20M153 28q4-8 3-15" fill="none" stroke="${VENT_HAIR}" stroke-width="2.2" stroke-linecap="round"/>`}`;
const ventMarks=(marks,back,fresh=false)=>marks.filter(m=>!!m[4]===back&&Object.hasOwn(VENT_THINGS,m[0])).map((m,i,all)=>`<g transform="translate(${+m[1]||0} ${+m[2]||0}) rotate(${+m[3]||0})"><g${fresh&&i===all.length-1?' class="vent-land"':''}>${m[0]==='book'?ventBook(m[5]):VENT_THINGS[m[0]].mark}</g></g>`).join('');
// Eight characters a line, three lines: a note the phone can read without opening it.
function ventNoteLines(text){const all=[...text],out=[];while(all.length)out.push(all.splice(0,8).join(''));return out.slice(0,3);}
const ventStickers=notes=>notes.slice(0,VENT_NOTES).map((text,i)=>`<g transform="translate(${52+i*98} 295) rotate(${[-4,3,-2][i]})"><rect x="-48" y="-28" width="96" height="58" rx="2" fill="${['#fff2a8','#ffd9e2','#d3f0ff'][i]}" stroke="#00000022"/><rect x="-14" y="-33" width="28" height="9" fill="#ffffffb0"/>${(lines=>lines.map((line,k)=>`<text text-anchor="middle" x="0" y="${5-(lines.length-1)*7.5+k*15}" font-size="11.5" font-weight="600" fill="#3a3226">${esc(line)}</text>`).join(''))(ventNoteLines(text))}</g>`).join('');
const VENT_FLAG='<g transform="translate(262 196) rotate(12)"><path d="M0 84V0" stroke="#c9a06a" stroke-width="6" stroke-linecap="round"/><path d="M2 0q18-10 34 0t30 0v36q-14 9-30 0T2 36Z" transform="translate(-68 0)" fill="#fff" stroke="#cfd6dc" stroke-width="1.5"/><text x="-34" y="25" text-anchor="middle" font-size="17" font-weight="800" fill="#d3222a">投降</text></g>';
function ventPicture(work,label){
  const level=ventLevel(ventForce(work));
  return `<svg class="vent-pic" viewBox="0 0 ${VENT_W} ${VENT_H}" role="img" aria-label="${esc(label||ventLabel(work))}">${VENT_BOARD}<g data-v="back">${ventMarks(work.marks,true)}</g>
    <g data-v="teacher"><g data-v="body">${ventBody(level)}</g><g data-v="marks">${ventMarks(work.marks,false)}</g><g data-v="face">${ventFace(level,ventMoved(work))}</g></g><g data-v="flag">${level>=6?VENT_FLAG:''}</g><g data-v="notes">${ventStickers(work.notes)}</g></svg>`;
}
const VENT_STATES=['還很有精神','有點痛','頭髮亂了','鼻青臉腫','滿頭包','快不行了','徹底投降'];
const ventLabel=work=>`卡通老師被砸中 ${work.n} 下，${VENT_STATES[ventLevel(ventForce(work))]}${ventMoved(work)?'，感動得哭了':''}${work.words?.length?`，被丟了知識：${work.words.join('、')}`:''}${work.notes.length?`，身上貼著：${work.notes.join('；')}`:''}`;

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
function ventPlay(){
  const g=V.game;
  const thing=(id,name,art)=>`<button type="button" class="vent-thing${id==='book'?' vent-know':''}" data-vent-pick="${id}" aria-pressed="${V.pick===id}">${art}<span>${name}</span></button>`;
  main.innerHTML=`${ventHead()}<section class="vent" aria-labelledby="ventTitle"><h2 class="sr" id="ventTitle">期末出氣包</h2>
    <div class="vent-scene" id="ventScene" role="button" tabindex="0" aria-label="老師在這裡，點一下就丟過去">${ventPicture(g)}
      <p class="vent-say" id="ventSay">${esc(g.say)}</p><span class="vent-combo" id="ventCombo" aria-hidden="true"></span><div class="vent-air" id="ventAir" aria-hidden="true"></div></div>
    <div class="vent-meter"><span id="ventLeft" role="status"></span><i aria-hidden="true"><b id="ventBar"></b></i><button type="button" class="vent-sound" data-vent-sound aria-pressed="${ventSoundOn()}" aria-label="音效">${ventSoundOn()?'🔊':'🔇'}</button></div>
    <div class="vent-tray" role="group" aria-label="選一樣來丟">${thing('any','隨便丟',`<svg viewBox="-26 -26 52 52" aria-hidden="true">${ventEmoji('🎲',38)}</svg>`)}${[...VENT_KINDS,'book'].map(k=>thing(k,VENT_THINGS[k].name,`<svg viewBox="-30 -30 60 60" aria-hidden="true">${VENT_THINGS[k].art}</svg>`)).join('')}</div>
    <div class="vent-shelf" id="ventShelf" role="group" aria-label="選一本知識來丟" hidden></div>
    <form class="vent-form" id="ventForm"><input class="t" id="ventText" autocomplete="off" enterkeyhint="send"><button type="submit" class="btn">丟出去</button></form>
    <div class="vent-end"><button type="button" class="btn" data-vent-again>換個新老師</button><button type="button" class="btn primary grow" data-vent-hang>🖼️ 掛上戰果牆</button></div>
    <p class="hint">🔒 全程匿名，連老師也查不到是誰。紙條最多 ${VENT_NOTE} 字、留最新 ${VENT_NOTES} 張；知識不計分，也沒有對錯。請對著老師發洩就好，不要寫同學的名字。</p></section>`;
  $('ventForm').addEventListener('submit',e=>{e.preventDefault();ventNote();});
  ventShelf();ventMeter();ventSway();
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
// The teacher sways; every hit adds a push that dies away. Stops by itself once the scene is gone.
function ventSway(){
  if(V.frame||typeof requestAnimationFrame!=='function')return;
  const calm=ventCalm();
  const step=t=>{
    const body=S.tab==='vent'&&V.view==='play'&&ventPart('teacher');
    if(!body){V.frame=0;return;}
    V.kick*=.88;if(Math.abs(V.kick)<.01)V.kick=0;
    const tired=1-ventLevel(ventForce(V.game))*.08;
    V.tilt=calm?[0,0]:[Math.sin(t/620)*15*tired+V.kick*13,Math.sin(t/620+.6)*2.4+V.kick*6];
    body.setAttribute('transform',`translate(${V.tilt[0].toFixed(2)} 0) rotate(${V.tilt[1].toFixed(2)} 150 330)`);
    V.frame=requestAnimationFrame(step);
  };
  V.frame=requestAnimationFrame(step);
}
// From the drawing's own place to the teacher's, who has moved meanwhile.
function ventOnTeacher(x,y){
  const [dx,turn]=V.tilt,a=-turn*Math.PI/180,px=x-dx-150,py=y-330;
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
    g.marks.push([kind,Math.round(hit?tx:x),Math.round(hit?ty:y),know?Math.round(turn/2):turn,hit?0:1,...(know?[word]:[])]);
    if(g.marks.length>VENT_KEEP)g.marks.shift();
  }
  if(hit){g.n=Math.min(9999,g.n+1);g.combo=now-g.last<1100?g.combo+1:1;g.last=now;V.kick=Math.max(-1.6,Math.min(1.6,V.kick+(tx<150?1:-1)));}
  else g.combo=0;
  if(hit&&know){g.books=Math.min(g.n,g.books+1);if(chosen)g.words=[...g.words.filter(w=>w!==word),word].slice(-VENT_WORDS);}
  const level=ventLevel(ventForce(g)),up=level>before;
  g.say=up?VENT_STAGE_CRIES[level]:hit&&know?ventOne(VENT_TOUCHED):!hit?ventOne(VENT_MISSES):thing?.cry&&Math.random()<.6?thing.cry:g.n%5===0?ventOne(VENT_CRIES):g.say;
  ventPaint(note?'notes':hit?'marks':'back',up,dry&&ventMoved(g));
  ventWord(x,y,note?'啪！貼上去了':hit?ventOne(thing.says):'咻～');
  ventSound(hit?(note?'bonk':thing.sound):'miss');
  if(hit)try{navigator.vibrate?.(up?[30,40,60]:18);}catch(error){}
  if(up&&level===VENT_STAGES.length-1)ventSound('win');
}
function ventPaint(part,up,weeps){
  const g=V.game,level=ventLevel(ventForce(g)),put=(name,html)=>{const el=ventPart(name);if(el)el.innerHTML=html;};
  if(part==='notes')put('notes',ventStickers(g.notes));
  // The oldest mark makes room whichever side it is on, so both are drawn again.
  else{put('marks',ventMarks(g.marks,false,part==='marks'));put('back',ventMarks(g.marks,true,part==='back'));}
  if(up||weeps)put('face',ventFace(level,ventMoved(g)));
  if(up){put('body',ventBody(level));put('flag',level>=6?VENT_FLAG:'');}
  $('ventSay').textContent=g.say;$('ventCombo').textContent=g.combo>=3?`連擊 ×${g.combo}`:'';
  ventMeter();
  if(part!=='back'&&!ventCalm())$('ventScene').querySelector?.('.vent-pic')?.animate?.([{transform:'none'},{transform:'translate(-5px,3px) rotate(-1deg)'},{transform:'translate(4px,-2px) rotate(.8deg)'},{transform:'none'}],{duration:up?320:150});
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
  const close=sheet(`<h3 id="sheetTitle">掛上戰果牆？</h3><div class="vent-big">${ventPicture(g)}</div>
    <p>全班都看得到這幅畫${g.notes.length?'、紙條':''}${g.words.length?`和你丟的知識（${g.words.map(esc).join('、')}）`:''}，但不會顯示是誰，老師也查不到。之後用這支手機可以收回。</p><p class="err" id="ventErr" role="alert" hidden></p>
    <div class="row"><button type="button" class="btn" data-close>再砸一下</button><button type="button" class="btn primary" id="ventYes">匿名掛上去</button></div>`);
  $('ventYes').addEventListener('click',e=>ventSend(e.currentTarget,'ventHang',{n:g.n,books:g.books,words:g.words,marks:g.marks,notes:g.notes},()=>{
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
  else if('ventSound' in d){V.sound=!ventSoundOn();try{localStorage.setItem('backupBot.vent.sound',V.sound?'1':'0');}catch(error){}b.setAttribute('aria-pressed',String(V.sound));b.textContent=V.sound?'🔊':'🔇';ventSound('squeak');}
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
      marks:Array.from({length:Math.min(VENT_KEEP,n)},(_,at)=>{const word=words[17-at],back=!word&&dice()<.18;return [word?'book':VENT_KINDS[Math.floor(dice()*VENT_KINDS.length)],Math.round(back?(dice()<.5?20+dice()*40:240+dice()*45):88+dice()*124),Math.round(back?70+dice()*150:60+dice()*160),Math.round(dice()*70-35)*(word?.5:1),back?1:0,...(word?[word]:[])];})}))});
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
