// ===== Live table vs bots (practice chips only) =====
// Hold'em NL, Short Deck NL, PLO, Omaha Hi-Lo (PL); 7-Card Stud, Stud Hi-Lo, Razz (fixed limit).
const LIVE_GAMES={holdem:{fam:'flop',bet:'NL'},plo:{fam:'flop',bet:'PL'},o8:{fam:'flop',bet:'PL'},short:{fam:'flop',bet:'NL'},stud:{fam:'stud',bet:'FL'},stud8:{fam:'stud',bet:'FL'},razz:{fam:'stud',bet:'FL'}};
const LIVE_BOTS=[{n:'Ace',av:'A',t:0,ag:.55},{n:'Rocky',av:'R',t:.12,ag:.3},{n:'Lucky',av:'L',t:-.1,ag:.45},{n:'Maven',av:'M',t:.05,ag:.6},{n:'Dutch',av:'D',t:-.04,ag:.75}];
const LSTK=200,SB=1,BB=2,ANTE=1,BRING=2,SMALLB=5,BIGB=10;
const lsleep=ms=>new Promise(r=>setTimeout(r,window.__FAST?0:ms));
S.live=Object.assign({game:'holdem',n:6,speed:1,peek:false,hints:true,quiz:false,watch:false},S.live||{});
VIEWS.playpick=()=>go('live');
VIEWS.live=arg=>{if(arg&&LIVE_GAMES[arg])S.live.game=arg;save();liveStart()};
function liveStart(){
 const C=S.live,k=LIVE_GAMES[C.game]?C.game:'holdem',G=GAMES[k],L=LIVE_GAMES[k],n=Math.max(4,Math.min(6,+C.n||6));
 if(!(S.chips>0))S.chips=LSTK;
 const T={k,G,L,n,ps:[],btn:-1,log:[],fresh:new Set(),betFresh:new Set(),rakeTotal:0,rebuys:0,hands:0,board:[],burn:0,turn:-1,thinking:-1,done:true,raiseVal:0,win:new Set()};
 T.ps.push({n:'You',av:'Y',me:1,st:S.chips});LIVE_BOTS.slice(0,n-1).forEach(b=>T.ps.push({n:b.n,av:b.av,bot:b,st:LSTK}));
 T.ps.forEach(p=>Object.assign(p,{h:[],put:0,bet:0,f:true,ai:false,acted:false,shown:false,last:'',won:0}));
 T.start=T.ps.reduce((a,p)=>a+p.st,0);D.T=T;D.back='home';window.__LIVE=T;
 const alive=()=>D.T===T,sp=()=>+S.live.speed||1,stud=L.fam==='stud';
 const lg=t=>{T.log.unshift(t);if(T.log.length>80)T.log.pop()};
 const pot=()=>T.ps.reduce((a,p)=>a+p.put,0),collected=()=>T.ps.reduce((a,p)=>a+p.put-p.bet,0);
 const live=()=>T.ps.filter(p=>!p.f),idx=p=>T.ps.indexOf(p);
 const canAct=p=>!p.f&&!p.ai&&p.st>0;
 const POSN={4:['BTN','SB','BB','UTG'],5:['BTN','SB','BB','UTG','CO'],6:['BTN','SB','BB','UTG','HJ','CO']};
 const pos=i=>stud?'':POSN[n][(i-T.btn+n)%n];
 const betSize=()=>stud&&T.street>=5?BIGB:SMALLB;
 function post(i,a,lab){const p=T.ps[i];a=Math.min(a,p.st);p.st-=a;p.bet+=a;p.put+=a;if(!p.st)p.ai=true;if(a>0)T.betFresh.add(i);if(lab)p.last=lab;return a}
 function fixedTo(){return stud&&T.street===3&&T.cur<SMALLB?SMALLB:T.cur+betSize()}
 function maxTo(p){const all=p.bet+p.st;if(L.bet==='FL')return Math.min(all,fixedTo());if(L.bet==='PL')return Math.min(all,T.cur+pot()+(T.cur-p.bet));return all}
 function minTo(p){const all=p.bet+p.st;if(L.bet==='FL')return Math.min(all,fixedTo());return Math.min(all,T.cur+Math.max(T.minR,BB))}
 function canRaise(p){if(p.st<=T.cur-p.bet)return false;if(L.bet==='FL'&&T.bets>=4)return false;return T.ps.some(q=>q!==p&&canAct(q))}
 function act(i,a,amt){const p=T.ps[i],call=T.cur-p.bet;p.acted=true;
  if(a==='fold'){p.f=true;p.last='Fold';lg(`${p.n} folds.`);return}
  if(a==='call'||(a==='raise'&&!canRaise(p))){if(call<=0){p.last='Check';lg(`${p.n} checks.`)}else{const c=post(i,call);p.last=p.ai?`All-in ${c}`:`Call ${c}`;lg(`${p.n} calls ${c}${p.ai?' (all-in)':''}.`)}return}
  const to=Math.max(minTo(p),Math.min(Math.round(amt)||0,maxTo(p))),wasOpen=T.cur===0,completing=stud&&T.street===3&&T.cur<SMALLB;
  if(to<=T.cur){return act(i,'call')}
  post(i,to-p.bet);const inc=to-T.cur;
  if(inc>=T.minR||L.bet==='FL'){T.minR=Math.max(inc,BB);T.ps.forEach((q,j)=>{if(j!==i&&canAct(q))q.acted=false})}
  T.cur=to;if(L.bet==='FL')T.bets++;
  const verb=completing?'completes to':wasOpen?'bets':'raises to';p.last=(p.ai?'All-in ':'')+(completing?'Complete ':wasOpen?'Bet ':'Raise ')+to;lg(`${p.n} ${verb} ${to}${p.ai?' (all-in)':''}.`)}
 function nextActor(i){for(let s=1;s<=n;s++){const j=(i+s)%n,q=T.ps[j];if(canAct(q)&&(!q.acted||q.bet<T.cur))return j}return -1}
 // stud showing-hand keys
 const upc=p=>p.h.filter(c=>c.up);
 function showKey(cs,low){const rs=cs.map(c=>low&&c.r===14?1:c.r),cnt={};rs.forEach(r=>cnt[r]=(cnt[r]||0)+1);
  const g=Object.entries(cnt).map(([r,c])=>[c,+r]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);return [g[0][0],...g.map(x=>x[1])]}
 function firstActor(){
  if(!stud){if(T.street===0)return nextActorFrom((T.btn+2)%n);return nextActorFrom(T.btn)}
  if(T.street===3)return nextActorFrom(T.bringIn);
  const low=k==='razz';let best=-1,bk=null;for(let s=1;s<=n;s++){const j=(T.btn+s)%n,p=T.ps[j];if(!canAct(p))continue;const key=showKey(upc(p),low);const c=bk?P.cmp(key,bk):1;if(!bk||(low?c<0:c>0)){best=j;bk=key}}return best}
 function nextActorFrom(i){for(let s=1;s<=n;s++){const j=(i+s)%n;if(canAct(T.ps[j]))return j}return -1}
 function giveCard(p,up){const c=T.deck.pop();c.up=!!up;p.h.push(c);T.fresh.add(c);return c}
 // ---------- hand flow ----------
 async function newHand(){if(!alive())return;T.hands++;
  T.ps.forEach(p=>{if(p.st<=0){p.st=LSTK;T.rebuys+=LSTK;lg(`${p.n} rebuys ${LSTK} practice chips.`)}Object.assign(p,{h:[],put:0,bet:0,f:false,ai:false,acted:false,shown:false,last:'',won:0})});
  Object.assign(T,{board:[],burn:0,street:stud?3:0,done:false,res:null,quizState:null,cur:0,minR:BB,bets:0,turn:-1,thinking:-1,win:new Set(),fresh:new Set(),betFresh:new Set(),bringIn:-1});
  T.btn=(T.btn+1)%n;T.deck=P.shuffle(P.deck(k==='short'));lg(`— Hand #${T.hands}: ${G.name}. ${stud?'Antes '+ANTE+', bring-in '+BRING+', limits '+SMALLB+'/'+BIGB:'Button: '+T.ps[T.btn].n+'. Blinds '+SB+'/'+BB}.`);
  render();await lsleep(350*sp());if(!alive())return;
  if(!stud){const sb=(T.btn+1)%n,bb=(T.btn+2)%n;post(sb,SB,'SB '+SB);post(bb,BB,'BB '+BB);T.cur=BB;T.minR=BB;
   say(`Dealer: ${T.ps[sb].n} posts the small blind, ${T.ps[bb].n} the big blind. Pitching ${G.hole} cards each, starting with the small blind, button last.`);render();await lsleep(500*sp());
   for(let r=0;r<G.hole;r++)for(let s=1;s<=n;s++){if(!alive())return;giveCard(T.ps[(T.btn+s)%n],false);render();await lsleep(110*sp())}}
  else{T.ps.forEach((p,i)=>post(i,ANTE,'Ante '+ANTE));say('Dealer: everyone antes. Two cards down, one door card up, starting left of the dealer.');render();await lsleep(500*sp());
   T.ps.forEach(p=>{p.bet=0;p.last=''});T.betFresh.clear();
   for(let r=0;r<3;r++)for(let s=1;s<=n;s++){if(!alive())return;giveCard(T.ps[(T.btn+s)%n],r===2);render();await lsleep(110*sp())}
   const so={c:0,d:1,h:2,s:3};let bi=-1;T.ps.forEach((p,i)=>{const d=p.h[2];if(bi<0){bi=i;return}const a=T.ps[bi].h[2];
    if(k==='razz'){const lr=c=>c.r===14?1:c.r;if(lr(d)>lr(a)||lr(d)===lr(a)&&so[d.s]>so[a.s])bi=i}else if(d.r<a.r||d.r===a.r&&so[d.s]<so[a.s])bi=i});
   T.bringIn=bi;post(bi,BRING,'Bring-in '+BRING);T.cur=Math.min(BRING,T.ps[bi].bet);T.ps[bi].acted=true;lg(`${T.ps[bi].n} brings in for ${BRING} (${P.str(T.ps[bi].h[2])} is the ${k==='razz'?'highest':'lowest'} door card).`);
   say(`Dealer: ${T.ps[bi].n} has the ${k==='razz'?'highest':'lowest'} door card, ${P.str(T.ps[bi].h[2])}, and brings it in for ${BRING}. Action is to the left.`);render();await lsleep(600*sp())}
  await playStreets()}
 async function playStreets(){
  for(;;){if(!alive())return;await bettingRound();if(!alive())return;
   if(live().length===1)break;await collect();
   if(stud?T.street>=7:T.street>=3)break;await dealStreet()}
  await showdown()}
 async function bettingRound(){const actors=T.ps.filter(canAct);
  if(actors.length===0||actors.length===1&&actors[0].bet>=T.cur)return;
  T.turn=firstActor();
  while(alive()&&T.turn>=0){const i=T.turn,p=T.ps[i];
   if(p.me&&!S.live.watch){render();say(`Action is on you${pos(i)?' ('+pos(i)+')':''}. ${T.cur-p.bet>0?'$'+(T.cur-p.bet)+' to call':'You can check'}. Pot $${pot()}.`);
    const a=await new Promise(res=>{T.resolve=res;render()});T.resolve=null;if(!alive())return;act(i,a.a,a.amt)}
   else{T.thinking=i;render();await lsleep((p.me?500:600+Math.random()*800)*sp());if(!alive())return;const a=botDecide(i);T.thinking=-1;act(i,a.a,a.amt)}
   render();await lsleep(260*sp());if(!alive())return;
   if(live().length===1){T.turn=-1;return}
   T.turn=nextActor(i)}}
 async function collect(){if(!T.ps.some(p=>p.bet>0)){T.ps.forEach(p=>{p.acted=false;p.last=p.f?'Fold':''});return}
  document.querySelectorAll('#ltable .lbet').forEach(e=>e.classList.add('collect'));await lsleep(420*sp());
  T.ps.forEach(p=>{p.bet=0;p.acted=false;p.last=p.f?'Fold':''});T.cur=0;T.minR=BB;T.bets=0;T.betFresh.clear();render()}
 async function dealStreet(){T.deck.pop();T.burn++;T.burnFresh=true;
  if(!stud){T.street++;const nm=['','flop','turn','river'][T.street];say(`Dealer: burn one, deal the ${nm}.`);render();await lsleep(350*sp());
   const m=T.street===1?3:1;for(let x=0;x<m;x++){const c=T.deck.pop();T.board.push(c);T.fresh.add(c);render();await lsleep(170*sp())}
   lg(`Burn, ${nm}: ${T.board.map(P.str).join(' ')}`)}
  else{T.street++;const down=T.street===7;say(`Dealer: burn one, ${['','','','','4th','5th','6th','7th'][T.street]} street — one card ${down?'DOWN':'up'} to each live player.${T.street===5?' Limits double to the big bet.':''}`);render();await lsleep(300*sp());
   for(let s=1;s<=n;s++){const p=T.ps[(T.btn+s)%n];if(p.f)continue;giveCard(p,!down);render();await lsleep(120*sp())}lg(`Burn, ${T.street}th street dealt.`)}
  await lsleep(250*sp())}
 async function showdown(){T.done=true;T.turn=-1;T.thinking=-1;
  // return uncalled chips first
  const order=T.ps.map((p,i)=>i).sort((a,b)=>T.ps[b].put-T.ps[a].put);const top=T.ps[order[0]],second=T.ps[order[1]].put;let notes='';
  if(top.put>second){const r=top.put-second;top.put-=r;top.st+=r;notes+=`Uncalled $${r} returned to ${top.n} (before rake).\n`;lg(`Uncalled ${r} returned to ${top.n}.`)}
  const Lp=live(),reached=stud?T.street>=4:T.street>=1,sd=Lp.length>1;
  const pots=P.sidePots(T.ps.map((p,i)=>({id:i,put:p.put,folded:p.f})));const tot=pots.reduce((a,p)=>a+p.amount,0);
  const rk=P.rake(tot,S.cfg,reached);let rem=rk.rake;
  const ev=T.ps.map(p=>p.f||!sd?null:evalHand(k,p.h,T.board));const pay=Array(n).fill(0);
  let ex=notes+`Pot $${tot}. Rake ${S.cfg.pct}%: ${rk.why}\n`;
  const seatOrd=arr=>[...arr].sort((a,b)=>((a-T.btn-1+n)%n)-((b-T.btn-1+n)%n));
  pots.forEach((pt,pi)=>{let a=pt.amount;const tk=Math.min(rem,a);a-=tk;rem-=tk;const nm=pi?`Side pot ${pi}`:'Main pot';
   ex+=`${nm} $${pt.amount}${tk?' − rake $'+tk:''} = $${a} (${pt.eligible.map(x=>T.ps[x].n).join(', ')})\n`;
   const W=pt.eligible.length===1?{hi:isLowOnly(k)?[]:pt.eligible,lo:isLowOnly(k)?pt.eligible:[]}:winners(k,ev,pt.eligible);
   const give=(arr,amt,lb)=>{arr=seatOrd(arr);const sh=P.split(amt,arr.length);arr.forEach((w,j)=>{pay[w]+=sh[j];if(sd){T.win.add(w);const e=ev[w],cs=(lb.includes('Low')||isLowOnly(k))?e.lo&&e.lo.cards:e.hi&&e.hi.cards;(cs||[]).forEach(c=>T.win.add(c))}else T.win.add(w)});
    ex+=`  ${lb}: ${arr.map((w,j)=>`${T.ps[w].n} $${sh[j]}${sd&&ev[w]?' — '+handLine(k,ev[w]):''}`).join('; ')}${arr.length>1?' (split, odd chip to first seat left of button)':''}\n`};
   if(isLowOnly(k))give(W.lo,a,'Low wins');
   else if(isSplitGame(k)&&W.lo&&W.lo.length&&pt.eligible.length>1){const hi=Math.ceil(a/2);ex+=`  Split: high $${hi} / low $${a-hi} (odd chip to high)\n`;give(W.hi,hi,'High');give(W.lo,a-hi,'Low')}
   else give(W.hi,a,isSplitGame(k)&&pt.eligible.length>1?'No qualifying low — high scoops':'Winner')});
  if(sd)Lp.forEach(p=>p.shown=true);
  const apply=()=>{pay.forEach((v,i)=>{T.ps[i].st+=v;T.ps[i].won=v});T.rakeTotal+=rk.rake;T.applied=true;S.chips=T.ps[0].st;save();
   const tot2=T.ps.reduce((a,p)=>a+p.st,0)+T.rakeTotal;T.balanced=tot2===T.start+T.rebuys;if(!T.balanced)console.error('chip mismatch',tot2,T.start+T.rebuys);
   T.ps.forEach(p=>{p.put=0;p.bet=0})};
  T.res={ex,rk:rk.rake,tot,sd,pay};T.applied=false;
  const wn=pay.map((v,i)=>v?`${T.ps[i].n} ${money(v)}`:'').filter(Boolean).join(', ');
  if(S.live.quiz&&sd&&!S.live.watch){T.quizState='ask';say(`Showdown! Dealer check: what is the rake on a $${tot} pot, and who gets pushed what? Enter the rake, then reveal.`);render();return}
  apply();lg(ex.trim());say(sd?`Showdown. ${wn}. Rake $${rk.rake}.`:`${wn} takes it — everyone else folded. ${reached||!S.cfg.nfnd?'Rake $'+rk.rake+'.':'No flop, no drop: no rake.'}`);render();
  if(S.live.watch){await lsleep(2600*sp()*(window.__FAST?0.01:1));if(alive()&&S.live.watch&&T.done)newHand()}}
 // ---------- bots ----------
 function equityOf(i,sims){const p=T.ps[i];const opp=T.ps.filter((q,j)=>j!==i&&!q.f);if(!opp.length)return 1;
  const known=new Set([...p.h,...T.board,...T.ps.filter(q=>q!==p).flatMap(q=>stud?upc(q):[])].map(P.str));
  const base=P.deck(k==='short').filter(c=>!known.has(P.str(c)));let w=0,cnt=0;
  for(let s=0;s<sims;s++){const d=P.shuffle(base.slice());const bd=stud?[]:[...T.board,...d.splice(0,5-T.board.length)];
   const mine=stud?[...p.h,...d.splice(0,7-p.h.length)]:p.h;
   const hands=[mine,...opp.map(q=>stud?[...upc(q),...d.splice(0,7-upc(q).length)]:d.splice(0,G.hole))];
   if(hands.some(h=>h.length<(stud?7:G.hole)))continue;
   const evs=hands.map(h=>evalHand(k,h,bd)),all=evs.map((_,j)=>j),W=winners(k,evs,all);cnt++;
   if(isLowOnly(k))w+=W.lo.includes(0)?1/W.lo.length:0;
   else if(isSplitGame(k)&&W.lo&&W.lo.length)w+=(W.hi.includes(0)?.5/W.hi.length:0)+(W.lo.includes(0)?.5/W.lo.length:0);
   else w+=W.hi.includes(0)?1/W.hi.length:0}
  return cnt?w/cnt:0}
 function botDecide(i){const p=T.ps[i],b=p.bot||{t:0,ag:.5},call=Math.min(T.cur-p.bet,p.st),tot=pot(),opp=live().length-1;
  const e=Math.max(0,Math.min(1,equityOf(i,T.board.length||stud?70:50)+(Math.random()-.5)*.08)),rel=e*(opp+1),need=call/(tot+call||1),R=Math.random();
  const cr=canRaise(p),pre=!stud&&T.street===0;
  const sz=f=>pre&&L.bet!=='FL'?Math.max(T.cur*3,BB*3):T.cur+Math.round((tot+call)*f);
  if(call<=0){if(cr&&(rel>1.35+b.t&&R<.45+b.ag*.5||R<b.ag*.1))return{a:'raise',amt:sz(.5+Math.random()*.3)};return{a:'call'}}
  if(cr&&rel>1.75+b.t&&R<b.ag+.15)return{a:'raise',amt:sz(.75)};
  const allin=call>=p.st;if(e>=need*(1+b.t)+(allin?.06:.01)||(pre&&call<=BB&&rel>.75-b.t)||(L.bet==='FL'&&call<=SMALLB&&rel>.8-b.t))return{a:'call'};
  if(cr&&R<b.ag*.04)return{a:'raise',amt:sz(.7)};return{a:'fold'}}
 // ---------- view ----------
 const geo=i=>{const a=(90+i*360/n)*Math.PI/180;return{x:50+41*Math.cos(a),y:50+36*Math.sin(a),bx:50+26*Math.cos(a),by:50+24*Math.sin(a)}};
 const DECK={x:50,y:31},POT={x:50,y:64};
 function lcard(c,{size='',down=false,dx=0,dy=0}={}){const fr=c&&T.fresh.has(c);const st=fr?` style="--dx:${dx}px;--dy:${dy}px"`:'';const w=c&&T.win.has(c)?' win':'';
  if(!c||down)return`<span class="lc back ${size}${fr?' deal':''}${c&&c.up===false&&false?'':''}"${st}></span>`;
  return`<span class="lc ${size}${'hd'.includes(c.s)?' r':''}${fr?' deal':''}${w}${stud&&!c.up?' dn':''}"${st}><b>${P.rn(c.r)}</b><i>${P.SYM[c.s]}</i></span>`}
 function chipStack(v){let h='',left=v;const cols=[[100,'#111'],[25,'#1f8a4c'],[5,'#c0262d'],[1,'#eee']];let k2=0;for(const [d,c] of cols){let m=Math.floor(left/d);left-=m*d;m=Math.min(m,4);for(let j=0;j<m&&k2<8;j++,k2++)h+=`<span class="cd" style="background:${c};bottom:${k2*3}px"></span>`}return`<span class="cs2">${h}</span>`}
 function render(){if(!alive())return;const W=(document.getElementById('ltable')||{}).clientWidth||600,H=(document.getElementById('ltable')||{}).clientHeight||380;
  const me=T.ps[0],my=T.resolve&&T.turn===0,call=Math.min(T.cur-me.bet,me.st);
  const seats=T.ps.map((p,i)=>{const g=geo(i),dx=(DECK.x-g.x)*W/100,dy=(DECK.y-g.y)*H/100;
   const showFace=p.me||(p.shown&&!p.f)||(S.live.peek&&!p.f);
   const cs=p.f&&!p.me?'<span class="muck">mucked</span>':p.me?'':p.h.map(c=>stud&&c.up?lcard(c,{size:'mini',dx,dy}):lcard(c,{size:'mini',down:!showFace,dx,dy})).join('');
   const cls=['lseat',T.turn===i&&!T.done?'turn':'',T.thinking===i?'thinking':'',p.f?'folded':'',T.win.has(i)&&T.done?'winner':'',p.me?'me':''].join(' ');
   return`<div class="${cls}" style="left:${g.x}%;top:${g.y}%"><div class="lcards">${cs}</div><div class="lplate"><span class="av">${p.av}</span><span class="nm">${p.n}${pos(i)?` <em>${pos(i)}</em>`:''}</span><span class="stk">${money(p.st)}</span>${p.ai&&!p.f?'<span class="tag">ALL-IN</span>':''}</div>${T.thinking===i?`<div class="think"><span style="animation-duration:${1.2*sp()}s"></span>thinking…</div>`:p.last?`<div class="bub">${p.last}</div>`:''}${T.done&&p.won?`<div class="bub wonb">+${p.won}</div>`:''}${i===T.btn&&!stud?'<span class="dbtn">D</span>':''}</div>`}).join('');
  const bets=T.ps.map((p,i)=>{if(!p.bet)return'';const g=geo(i);return`<div class="lbet${T.betFresh.has(i)?' pop':''}" style="left:${g.bx}%;top:${g.by}%;--cx:${(POT.x-g.bx)*W/100}px;--cy:${(POT.y-g.by)*H/100}px">${chipStack(p.bet)}<span>${p.bet}</span></div>`}).join('');
  const board=T.board.map(c=>lcard(c,{size:'bd',dx:0,dy:(DECK.y-46)*H/100})).join('')+(!stud?'<span class="lc slot bd"></span>'.repeat(Math.max(0,5-T.board.length)):'');
  const pv=T.done&&T.applied?0:collected();
  const myCards=me.h.map(c=>lcard(c,{size:'big',dx:(DECK.x-50)*W/100,dy:-H*.7})).join('');
  let hn='';if(me.h.length&&!me.f){const e=stud?(me.h.length>=5?evalHand(k,me.h,[]):null):(T.board.length>=3?evalHand(k,me.h,T.board):null);if(e)hn=handLine(k,e)}
  let ctrl='';
  if(my){const mx=maxTo(me),mn=minTo(me),cr=canRaise(me);if(!T.raiseVal||T.raiseVal<mn||T.raiseVal>mx)T.raiseVal=mn;const need=call?Math.round(call/(pot()+call)*100):0;
   const potTo=Math.min(mx,T.cur+pot()+call),half=Math.min(mx,Math.max(mn,T.cur+Math.round((pot()+call)/2)));
   ctrl=`<div class="lact"><div class="row"><button class="bad" onclick="D.A('fold')">Fold</button><button class="alt" onclick="D.A('call')">${call?(call>=me.st?'All-in '+call:'Call '+call):'Check'}</button>${cr?(L.bet==='FL'?`<button onclick="D.A('raise',${mn})">${T.cur?(stud&&T.street===3&&T.cur<SMALLB?'Complete to ':'Raise to '):'Bet '}${mn}</button>`:`<button onclick="D.A('raise')" id="rbtn">${T.cur?'Raise to':'Bet'} ${T.raiseVal}</button>`):''}</div>
   ${cr&&L.bet!=='FL'&&mx>mn?`<div class="row"><input id="rsl" type="range" min="${mn}" max="${mx}" value="${T.raiseVal}" oninput="D.R(this.value)"><span class="qk"><button class="ghost" onclick="D.R(${mn})">Min</button><button class="ghost" onclick="D.R(${half})">½ Pot</button><button class="ghost" onclick="D.R(${potTo})">Pot</button>${L.bet==='NL'?`<button class="ghost" onclick="D.R(${mx})">All-in</button>`:''}</span></div><small>${L.bet==='PL'?`Pot-limit max raise-to = ${T.cur} + (pot ${pot()} + call ${call}) = ${T.cur+pot()+call}${mx<T.cur+pot()+call?' (capped by your stack)':''}`:`No-limit: min ${mn}, max ${mx} (all-in)`}</small>`:''}
   ${S.live.hints?`<div class="hint">${call?`Pot odds: call ${call} to win ${pot()} → need ${need}% equity.`:'No bet to you — checking is free.'}${hn?' You have: <b>'+hn+'</b>.':''} <button class="ghost sm" onclick="D.EQ()">Estimate my equity</button><span id="eqo"></span></div>`:''}</div>`}
  else if(!T.done&&T.turn>=0){const p=T.ps[T.turn];ctrl=`<div class="lact wait">${T.thinking>=0?`${p.av} ${p.n} is thinking…`:'Dealing…'}</div>`}
  else if(!T.done)ctrl=`<div class="lact wait">Dealing…</div>`;
  let res='';if(T.done&&T.res){
   if(T.quizState==='ask')res=`<div class="panel ldeal"><b>Dealer check</b> — total pot $${T.res.tot}, rake ${S.cfg.pct}%${S.cfg.capOn?' cap $'+S.cfg.cap:''}.<br><label>Rake: $<input id="lqr" type="number" inputmode="numeric"></label><button onclick="D.Q()">Reveal & check</button></div>`;
   else res=`<div class="panel ldeal">${T.quizState?`<div class="${T.quizState==='ok'?'ok':'no'}">${T.quizState==='ok'?'✔ Rake correct!':'✘ Rake was $'+T.res.rk}</div>`:''}<div class="explain">${T.res.ex}</div>${T.balanced===false?'<div class="no">Chip check failed — please report.</div>':''}<button onclick="D.N()">Next hand ▶</button></div>`}
  else if(T.hands===0)res=`<div class="panel ldeal"><button onclick="D.N()">Deal first hand ▶</button></div>`;
  app.innerHTML=`<div class="lhead"><select id="lg" onchange="D.G(this.value)">${Object.keys(LIVE_GAMES).map(x=>`<option value="${x}" ${x===k?'selected':''}>${GAMES[x].name}${LIVE_GAMES[x].bet==='NL'?' (NL)':LIVE_GAMES[x].bet==='PL'?' (PL)':' (Limit)'}</option>`).join('')}</select>
   <select onchange="D.SET('n',+this.value)">${[4,5,6].map(x=>`<option value="${x}" ${x===n?'selected':''}>${x} seats (${x-1} bots)</option>`).join('')}</select>
   <select onchange="D.SET('speed',+this.value)">${[[1.7,'Slow'],[1,'Normal'],[.5,'Fast']].map(([v,t])=>`<option value="${v}" ${+S.live.speed===v?'selected':''}>${t}</option>`).join('')}</select>
   <details class="lopt"><summary>Options</summary>${[['peek','Show bot cards (learning)'],['hints','Hints & pot odds'],['quiz','Dealer rake quiz at showdown'],['watch','Watch mode (bots play my seat)']].map(([kk,t])=>`<label><input type="checkbox" style="width:auto" ${S.live[kk]?'checked':''} onchange="D.SET('${kk}',this.checked)"> ${t}</label>`).join('')}</details></div>
  <div class="ltwrap"><div id="ltable" class="ltable"><div class="felt-logo">PRACTICE CHIPS ONLY</div>
   <div class="ldeck" style="left:${DECK.x}%;top:${DECK.y}%"><span class="lc back mini"></span><small>deck</small>${T.burn?`<span class="burn${T.burnFresh?' deal':''}" style="--dx:0px;--dy:0px"><span class="lc back mini"></span><small>burn ×${T.burn}</small></span>`:''}</div>
   <div class="lboard">${board}</div>
   <div class="lpot" style="left:${POT.x}%;top:${POT.y}%">${pv?chipStack(pv)+`<b>Pot ${money(pv)}</b>`:''}${pot()>pv&&!T.done?`<small>total ${money(pot())}</small>`:''}</div>
   ${bets}${seats}</div></div>
  <div class="ldock"><div class="lme">${myCards?`<div class="lhand${me.f?' folded':''}">${myCards}</div>`:''}<div class="lmeinfo">${me.f&&!T.done?'You folded — watch the hand play out.':hn?'You: <b>'+hn+'</b>':''}</div></div>
  ${ctrl}${res}</div>
  <details class="llog"><summary>Hand history</summary><div class="log">${T.log.join('<br>')}</div></details>
  <p class="bot-note">Bots: ${LIVE_BOTS.slice(0,n-1).map(b=>b.n+(b.t>.05?' (tight)':b.t<-.05?' (loose)':'')+(b.ag>.6?' aggressive':'')).join(' · ')}. Rake ${S.cfg.pct}% applies (Settings). Practice chips only — free rebuys.</p>`;
  T.fresh.clear();T.betFresh.clear();T.burnFresh=false}
 D.A=(a,amt)=>{if(T.resolve)T.resolve({a,amt:amt!=null?amt:T.raiseVal})};
 D.R=v=>{T.raiseVal=+v;const b=document.getElementById('rbtn');if(b)b.textContent=(T.cur?'Raise to ':'Bet ')+v;const s=document.getElementById('rsl');if(s&&s.value!=v)s.value=v};
 D.EQ=()=>{const e=equityOf(0,300);const o=document.getElementById('eqo');if(o)o.innerHTML=` ≈ <b>${Math.round(e*100)}%</b> vs ${live().length-1} opponent(s) (random hands)`};
 D.N=()=>{if(T.done)newHand()};D.next=D.N;
 D.Q=()=>{const v=+document.getElementById('lqr').value;const ok=v===T.res.rk;score('live_rake',ok);T.quizState=ok?'ok':'no';const r=T.res;T.applied||(()=>{r.pay.forEach((x,i)=>{T.ps[i].st+=x;T.ps[i].won=x});T.rakeTotal+=r.rk;T.applied=true;S.chips=T.ps[0].st;save();T.balanced=T.ps.reduce((a,p)=>a+p.st,0)+T.rakeTotal===T.start+T.rebuys;T.ps.forEach(p=>{p.put=0;p.bet=0})})();lg(r.ex.trim());render()};
 D.G=v=>{S.live.game=v;save();go('live',v)};
 D.SET=(kk,v)=>{S.live[kk]=v;save();if(kk==='n')return go('live',k);render();if(kk==='watch'&&v){if(T.resolve)T.resolve(botDecide(0));else if(T.done&&T.hands)newHand()}};
 say(`Live ${G.name} table. You sit at the bottom with ${money(T.ps[0].st)} practice chips; ${n-1} bots fill the other seats. Tap Deal to start.`);
 render()}
// ===== boot =====
(function(){const h=location.hash.slice(1);if(h){const [v,a]=h.split(':');if(VIEWS[v]&&v!=='play'){go(v,a&&a!=='undefined'?a:undefined);return}}go('home')})();
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1),[v,a]=h.split(':');if(VIEWS[v]&&h!==window.__lastHash)go(v,a)});
