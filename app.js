// ===== state =====
const LS='pdt_v1';
let S=JSON.parse(localStorage.getItem(LS)||'null')||{cfg:{pct:7,capOn:false,cap:5,nfnd:true},voice:false,prog:{},streak:0,best:0,chips:1000};
const save=()=>localStorage.setItem(LS,JSON.stringify(S));
const $=s=>document.querySelector(s),app=$('#app');
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
function say(t){$('#tutorText').innerHTML=t;if(S.voice&&'speechSynthesis'in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/<[^>]+>/g,'').replace(/♠/g,' spades').replace(/♥/g,' hearts').replace(/♦/g,' diamonds').replace(/♣/g,' clubs'));u.rate=1.02;speechSynthesis.speak(u)}}
$('#voiceBtn').onclick=()=>{S.voice=!S.voice;save();$('#voiceBtn').textContent=S.voice?'🔊':'🔇';say(S.voice?'Tutor voice on.':'Tutor voice muted.')};
$('#voiceBtn').textContent=S.voice?'🔊':'🔇';$('#homeBtn').onclick=()=>go('home');
function score(id,ok){const p=S.prog[id]||(S.prog[id]={r:0,t:0});p.t++;if(ok){p.r++;S.streak++;S.best=Math.max(S.best,S.streak)}else S.streak=0;save()}
const card=c=>c?`<span class="card ${'hd'.includes(c.s)?'r':''}">${P.rn(c.r)}<span>${P.SYM[c.s]}</span></span>`:'<span class="card back">?</span>';
const cards=a=>a.map(card).join('');
const money=n=>'$'+n.toLocaleString();
function result(ok,msg,ex){return `<div class="panel"><div class="${ok?'ok':'no'}">${ok?'✔ Correct!':'✘ Not quite.'} ${msg||''}</div>${ex?`<div class="explain">${ex}</div>`:''}<button onclick="D.next()">Next ▶</button> <button class="ghost" onclick="goBack()">Back</button></div>`}
let D={};function goBack(){const b=D.back;if(typeof b==='function')b();else go(b||'home')}
function go(v,arg){window.scrollTo(0,0);D={};if(speechSynthesis)try{speechSynthesis.cancel()}catch(e){};(VIEWS[v]||VIEWS.home)(arg);location.hash=v+(arg?':'+arg:'')}
function tiles(list){return `<div class="grid">${list.map(([t,sub,on,id])=>`<button class="tile ${id&&S.prog[id]&&S.prog[id].r?'done':''}" onclick="${on}">${t}<small>${sub||''}${id&&S.prog[id]?` · ${S.prog[id].r}/${S.prog[id].t}`:''}</small></button>`).join('')}</div>`}
// table drawing
function tableHTML(n,{btn=-1,labels=[],sel=[],onclick='',board=''}={}){let h='<div class="table">';for(let i=0;i<n;i++){const a=Math.PI/2+i*2*Math.PI/n;const x=50+44*Math.cos(a),y=50+42*Math.sin(a);
 h+=`<div class="seat ${i===btn?'btn':''} ${sel.includes(i)?'sel':''}" style="left:${x}%;top:${y}%" onclick="${onclick?onclick+'('+i+')':''}"><div class="num">Seat ${i+1}</div>${labels[i]||''}</div>`}return h+`<div class="board">${board}</div></div>`}
// ===== views =====
const VIEWS={};
VIEWS.home=()=>{say('Welcome to Poker Dealer Trainer. Choose Dealer mode to learn the box, Player mode to learn the game. Practice chips only.');
 app.innerHTML=`<h2>Learn poker from both sides of the table</h2>
 ${tiles([['🃏 Dealer Mode','Deal, burn, blinds, action, side pots, rake, cash-out',"go('dealer')"],['🎯 Player Mode','Rankings, positions, odds, strategy, play vs AI',"go('player')"],['📝 Quizzes','Every game, scored',"go('quizzes')"],['📋 Cheat Sheet','Rankings, positions, rake formula, checklist',"go('cheat')"],['⚙️ Settings','Rake % / cap / no flop no drop',"go('settings')"],['📈 Progress',`Streak ${S.streak} · best ${S.best}`,"go('progress')"]])}
 <div class="panel"><b>Current rake:</b> ${S.cfg.pct}% ${S.cfg.capOn?'capped at '+money(S.cfg.cap):'(no cap)'} · No flop, no drop: ${S.cfg.nfnd?'ON':'OFF'}<br><small>Rounding: rake is always rounded DOWN to the whole dollar (floor).</small></div>`};
VIEWS.dealer=()=>{say('Dealer mode. Pick a game. Each game has its own deal procedure, showdown reading and rake drills.');
 app.innerHTML=`<h2>Dealer Mode — pick a game</h2>${tiles(Object.entries(GAMES).map(([k,g])=>[g.name,g.short,`go('dgame','${k}')`]))}
 <h3>Universal drills</h3>${tiles([['💵 Cash-out','Count chip stacks to cash',"go('cashout')",'cashout'],['🎨 Color-up','Change chips up/down',"go('colorup')",'colorup']])}`};
VIEWS.dgame=k=>{const g=GAMES[k];say(`${g.name} dealer drills. Start with the procedure, then work up to rake and payouts.`);
 const L=[['📜 Deal procedure','Put the steps in order',`go('proc','${k}')`,'proc_'+k]];
 if(k==='holdem'||k==='short')L.push(['👉 Pitch order','Who gets cards first',`go('pitch','${k}')`,'pitch'],['🔘 Button & blinds','SB/BB placement and rotation',`go('blinds')`,'blinds'],['📣 Calling the action','Who acts next',`go('action')`,'action']);
 if(g.board)L.push(['🧱 Side pots','Multiple all-ins',`go('sidepot')`,'sidepot']);
 if(g.bet==='PL')L.push(['📐 Pot-limit math','Max raise = pot',`go('plmath')`,'plmath']);
 if(g.ante)L.push(['⬇️ Bring-in','Who posts the bring-in',`go('bringin','${k}')`,'bringin_'+k]);
 L.push(['👁️ Read the winner','Best hand at showdown',`go('showdown','${k}')`,'show_'+k],['💰 Rake & payout','Calculate rake and push the pot',`go('rake','${k}')`,'rake_'+k]);
 app.innerHTML=`<h2>${g.name} — Dealer</h2>${tiles(L)}<button class="ghost" onclick="go('player_game','${k}')">Player lessons for ${g.short} ▶</button>`};
// --- procedure ordering
VIEWS.proc=k=>{const g=GAMES[k];D.back=()=>go('dgame',k);const steps=g.proc;let pool=P.shuffle(steps.map((s,i)=>i)),done=[];
 const r=()=>{app.innerHTML=`<h2>${g.name}: deal procedure</h2><p>Tap the steps in the correct order.</p><div class="panel"><ol>${done.map(i=>`<li class="ok">${steps[i]}</li>`).join('')}</ol></div>${pool.map(i=>`<button class="alt" style="display:block;width:100%;text-align:left" onclick="D.tap(${i})">${steps[i]}</button>`).join('')}<div id="fb"></div>`};
 D.miss=0;D.tap=i=>{if(i===done.length){done.push(i);pool=pool.filter(x=>x!==i);if(!pool.length){score('proc_'+k,D.miss===0);r();$('#fb').innerHTML=result(true,`Procedure complete with ${D.miss} mistakes.`);say('Procedure complete. Nice dealing.')}else r()}else{D.miss++;say(`Not yet. Next step is number ${done.length+1}. Hint: ${steps[done.length].slice(0,40)}…`)}};
 D.next=()=>go('proc',k);say('Put the deal procedure in order. Tap the first step.');r()};
// fix back handlers to support functions
const _result=result;
// --- pitch order
VIEWS.pitch=k=>{const n=rnd(6,9),btn=rnd(0,n-1);let order=[];D.next=()=>go('pitch',k);D.back='dealer';
 const exp=[...Array(n)].map((_,i)=>(btn+1+i)%n);
 const r=()=>{app.innerHTML=`<h2>Pitch order</h2><p>Button is on seat ${btn+1}. Tap seats in the order they receive their FIRST card.</p>${tableHTML(n,{btn,sel:order,onclick:'D.tap',labels:order.map(()=>'')})}<p>${order.map(i=>'Seat '+(i+1)).join(' → ')}</p><div id="fb"></div>`};
 D.tap=i=>{if(order.includes(i))return;order.push(i);r();if(order.length===n){const ok=order.every((v,j)=>v===exp[j]);score('pitch',ok);$('#fb').innerHTML=result(ok,'',`Correct order: ${exp.map(i=>'Seat '+(i+1)).join(' → ')}\nRule: first card to the seat directly LEFT of the button (small blind), clockwise, button gets the last card.`);say(ok?'Perfect pitch order.':'The deal starts left of the button and goes clockwise; the button gets the last card.')}};
 say('Deal starts with the first seat to the left of the button.');r()};
// --- blinds
VIEWS.blinds=()=>{const n=rnd(5,9),btn=rnd(0,n-1),sb=(btn+1)%n,bb=(btn+2)%n;let st=0,picks=[];D.next=()=>go('blinds');D.back='dealer';
 const qs=['Tap the SMALL BLIND','Tap the BIG BLIND','Next hand: tap where the BUTTON moves'];const ans=[sb,bb,(btn+1)%n];
 const r=()=>{app.innerHTML=`<h2>Button & blinds</h2><p>${n}-handed, button on seat ${btn+1}. <b>${qs[st]||''}</b></p>${tableHTML(n,{btn,sel:picks,onclick:'D.tap'})}<div id="fb"></div>`};
 D.tap=i=>{picks.push(i);if(i!==ans[st]){score('blinds',false);r();$('#fb').innerHTML=result(false,'',`SB = seat ${sb+1} (left of button), BB = seat ${bb+1} (two left), button moves clockwise one seat to seat ${(btn+1)%n+1} next hand.`);return}st++;if(st===3){score('blinds',true);r();$('#fb').innerHTML=result(true,'Blinds and rotation all right.');say('Correct. Button moves one seat clockwise every hand.')}else{r();say(qs[st])}};
 say(qs[0]);r()};
// --- calling the action
VIEWS.action=()=>{const n=rnd(6,9),btn=rnd(0,n-1),street=pick(['preflop','flop','turn','river']);const folded=[];const k=street==='preflop'?0:rnd(1,3);while(folded.length<k){const f=rnd(0,n-1);if(!folded.includes(f))folded.push(f)}
 D.next=()=>go('action');D.back='dealer';let first;if(street==='preflop')first=(btn+3)%n;else{for(let i=1;i<=n;i++){const s=(btn+i)%n;if(!folded.includes(s)){first=s;break}}}
 app.innerHTML=`<h2>Calling the action</h2><p>${n}-handed, button seat ${btn+1}. Street: <b>${street}</b>. ${folded.length?'Folded: '+folded.map(x=>'seat '+(x+1)).join(', '):''}<br>Tap the player you announce “Action is on…”.</p>${tableHTML(n,{btn,onclick:'D.tap',labels:[...Array(n)].map((_,i)=>folded.includes(i)?'<i>folded</i>':i===(btn+1)%n?'SB':i===(btn+2)%n?'BB':'')})}<div id="fb"></div>`;
 D.tap=i=>{const ok=i===first;score('action',ok);$('#fb').innerHTML=result(ok,`Action is on seat ${first+1}.`,street==='preflop'?'Preflop: action starts UTG, the first seat left of the big blind. The BB acts last preflop.':'Postflop: first ACTIVE player left of the button. Skip folded seats.\nAnnounce: "Check" / "Bet $X" / "Call" / "Raise to $X" / "Fold" — and always give the amount to call when asked.');say(ok?'Right — action is on seat '+(first+1):'Action starts on seat '+(first+1))};
 say(street==='preflop'?'Preflop. Who is first to act?':'Postflop. Who is first to act?')};
// --- side pots
VIEWS.sidepot=()=>{const n=rnd(3,4),stacks=[...new Set([...Array(n)].map(()=>rnd(2,40)*5))];while(stacks.length<n)stacks.push(stacks[stacks.length-1]+rnd(1,10)*5);stacks.sort(()=>Math.random()-.5);
 const pl=stacks.map((s,i)=>({id:i,put:s}));const big=Math.max(...stacks),sorted=[...stacks].sort((a,b)=>b-a);const cover=sorted[1];pl.forEach(p=>p.put=Math.min(p.put,cover));// uncalled excess returned
 const pots=P.sidePots(pl);D.next=()=>go('sidepot');D.back='dealer';
 app.innerHTML=`<h2>Build the side pots</h2><p>All-in preflop. Starting stacks: ${stacks.map((s,i)=>`<span class="pill">P${i+1}: ${money(s)}</span>`).join('')}<br>Uncalled chips above the second-largest stack go back to the big stack.</p>
 <div class="panel">${pots.map((p,i)=>`<label>${i?'Side pot '+i:'Main pot'} $<input id="sp${i}" type="number" inputmode="numeric"></label>`).join('')}<br><button onclick="D.check()">Check</button></div><div id="fb"></div>`;
 D.check=()=>{const ok=pots.every((p,i)=>+$('#sp'+i).value===p.amount);score('sidepot',ok);let ex=`Largest stack ${money(big)} is only called up to ${money(cover)} → return ${money(big-cover)}.\n`;let prev=0;const lv=[...new Set(pl.map(p=>p.put))].sort((a,b)=>a-b);
  lv.forEach((L,i)=>{const c=pl.filter(p=>p.put>=L);ex+=`${i?'Side pot '+i:'Main pot'}: (${L}-${prev}) × ${c.length} players = ${money(pots[i].amount)}  eligible: ${c.map(p=>'P'+(p.id+1)).join(', ')}\n`;prev=L});
  $('#fb').innerHTML=result(ok,'',ex);say(ok?'Side pots built correctly.':'Build from the smallest all-in up: each level times the number of players who covered it.')};
 say('Build the main pot from the smallest all-in, then each side pot.')};
// --- PL math
VIEWS.plmath=()=>{const bl=pick([[1,2],[2,5],[5,10]]);let pot,bet,mine=0,desc;const t=rnd(0,2);
 if(t===0){pot=bl[0]+bl[1];bet=bl[1];mine=0;desc=`Preflop, blinds ${money(bl[0])}/${money(bl[1])}. UTG wants to raise the pot.`}
 else if(t===1){const p0=rnd(2,40)*5,b=rnd(1,Math.max(1,p0/5))*5;pot=p0+b;bet=b;desc=`Pot was ${money(p0)} at the start of the street. Player A bets ${money(b)}. Player B says “pot.”`}
 else{const p0=rnd(4,30)*5,b=rnd(1,6)*5,c=b,rs=b*3;pot=p0+b+c;bet=b;desc=`Pot ${money(p0)}. A bets ${money(b)}, B calls ${money(c)}. C says “pot.”`;}
 const call=bet-mine,maxTo=bet+(pot+call);D.next=()=>go('plmath');D.back='dealer';
 app.innerHTML=`<h2>Pot-limit max raise</h2><p>${desc}</p><div class="panel"><label>Max raise TO: $<input id="a" type="number" inputmode="numeric"></label><button onclick="D.check()">Check</button></div><div id="fb"></div>`;
 D.check=()=>{const ok=+$('#a').value===maxTo;score('plmath',ok);$('#fb').innerHTML=result(ok,'',`Pot on table (incl. all bets) = ${money(pot)}\nAmount to call = ${money(call)}\nPot after call = ${money(pot+call)}\nMax raise-to = bet ${money(bet)} + ${money(pot+call)} = ${money(maxTo)}`);say(ok?'Correct pot-sized raise.':`Call first, then raise the size of the pot: ${maxTo} dollars.`)};
 say('Pot limit. Call first, then add the whole pot.')};
// --- bring-in
VIEWS.bringin=k=>{const g=GAMES[k],n=rnd(5,8),d=P.shuffle(P.deck()),door=d.slice(0,n);const so={c:0,d:1,h:2,s:3};const lowR=c=>k==='razz'?(c.r===14?1:c.r):c.r;
 let ans=0;door.forEach((c,i)=>{const a=door[ans];if(k==='razz'){if(lowR(c)>lowR(a)||(lowR(c)===lowR(a)&&so[c.s]>so[a.s]))ans=i}else{const cr=c.r,ar=a.r;if(cr<ar||(cr===ar&&so[c.s]<so[a.s]))ans=i}});
 D.next=()=>go('bringin',k);D.back=()=>go('dgame',k);
 app.innerHTML=`<h2>${g.name}: bring-in</h2><p>Antes are in. Door cards are dealt. Tap the player who must post the bring-in.</p>${tableHTML(n,{labels:door.map(card),onclick:'D.tap'})}<div id="fb"></div>`;
 D.tap=i=>{const ok=i===ans;score('bringin_'+k,ok);$('#fb').innerHTML=result(ok,`Seat ${ans+1} (${P.str(door[ans])}) brings in.`,k==='razz'?'Razz: HIGHEST up-card brings in (king worst, ace is low). Tie on rank: higher suit (♠ highest) brings in.':'Stud: LOWEST up-card brings in (ace is high). Tie on rank: lowest suit brings in — ♣ < ♦ < ♥ < ♠.');say(ok?'Correct bring-in.':'Seat '+(ans+1)+' brings in.')};
 say(k==='razz'?'Razz: highest door card brings in.':'Lowest door card brings in.')};
// ===== showdown engine per game =====
function dealGame(k,n){const g=GAMES[k];if(k==='horse'){k=pick(HORSE_SET);return dealGame(k,n)}
 const d=P.shuffle(P.deck(k==='short'));const hands=[];for(let i=0;i<n;i++)hands.push(d.splice(0,g.hole));const board=g.board?d.splice(0,5):[];return{k,hands,board}}
function evalHand(k,hole,board){// returns {hi:{score,name}|null, lo:{key,name}|null}
 switch(GAMES[k].kind){case'hi':return{hi:P.bestOf([...hole,...board])};case'short':return{hi:P.bestOf([...hole,...board],true)};
 case'omaha':return{hi:P.omahaHigh(hole,board)};case'omaha8':return{hi:P.omahaHigh(hole,board),lo:P.omahaLow(hole,board)};
 case'stud':return{hi:P.bestOf(hole)};case'stud8':return{hi:P.bestOf(hole),lo:P.bestLow(hole,true)};
 case'razz':{const l=P.bestLow(hole,false);return{lo:l,razz:true}}
 case'27':{const x=P.deuce7(hole);return{lo:x,d27:true}}case'draw':return{hi:P.bestOf(hole)}}}
function winners(k,ev,elig){// elig = indices; returns {hi:[idx], lo:[idx]}
 const kind=GAMES[k].kind;const out={hi:[],lo:[]};
 if(kind==='razz'||kind==='27'){let b=null;elig.forEach(i=>{const c=b===null?-1:P.cmp(ev[i].lo.key,ev[b[0]].lo.key);if(b===null||c<0)b=[i];else if(c===0)b.push(i)});out.lo=b;return out}
 let b=null;elig.forEach(i=>{const c=b===null?1:P.cmp(ev[i].hi.score,ev[b[0]].hi.score);if(c>0)b=[i];else if(c===0)b.push(i)});out.hi=b;
 if(kind==='omaha8'||kind==='stud8'){let l=null;elig.forEach(i=>{if(!ev[i].lo)return;const c=l===null?-1:P.cmp(ev[i].lo.key,ev[l[0]].lo.key);if(c<0)l=[i];else if(c===0)l.push(i)});out.lo=l||[]}
 return out}
const isSplitGame=k=>['omaha8','stud8'].includes(GAMES[k].kind),isLowOnly=k=>['razz','27'].includes(GAMES[k].kind);
function handLine(k,ev){return [ev.hi&&('High: '+ev.hi.name),ev.lo&&((isLowOnly(k)?'Low: ':'Low: ')+ev.lo.name),isSplitGame(k)&&!ev.lo&&'Low: none (no 8-or-better)'].filter(Boolean).join(' · ')}
VIEWS.showdown=k=>{const n=3,G=dealGame(k,n),kk=G.k,g=GAMES[kk];const ev=G.hands.map(h=>evalHand(kk,h,G.board));const W=winners(kk,ev,[0,1,2]);let sel={hi:[],lo:[]};
 D.next=()=>go('showdown',k);D.back=()=>go('dgame',k);const split=isSplitGame(kk);
 const r=()=>{app.innerHTML=`<h2>${GAMES[k].name}: read the winner</h2>${k==='horse'?`<p class="pill">This hand: ${g.name}</p>`:''}${g.board?`<div class="panel">Board: ${cards(G.board)}</div>`:''}
 ${G.hands.map((h,i)=>`<div class="panel">Player ${i+1}: ${cards(h)}<br>${isLowOnly(kk)?'':`<button class="${sel.hi.includes(i)?'':'ghost'}" onclick="D.t('hi',${i})">${split?'Wins HIGH':'Winner'}</button>`}${split||isLowOnly(kk)?`<button class="${sel.lo.includes(i)?'':'ghost'}" onclick="D.t('lo',${i})">${isLowOnly(kk)?'Winner (low)':'Wins LOW'}</button>`:''}</div>`).join('')}
 <p><small>Select all winners for ties. ${split?'If no one qualifies for low, select no low winner.':''}</small></p><button onclick="D.check()">Check</button><div id="fb"></div>`};
 D.t=(w,i)=>{sel[w]=sel[w].includes(i)?sel[w].filter(x=>x!==i):[...sel[w],i];r()};
 D.check=()=>{const eq=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));const ok=eq(sel.hi,W.hi||[])&&eq(sel.lo,W.lo||[]);score('show_'+k,ok);
  const ex=G.hands.map((h,i)=>`P${i+1}: ${handLine(kk,ev[i])}`).join('\n')+`\n\n`+(W.hi.length?`High: P${W.hi.map(x=>x+1).join(' & P')}${W.hi.length>1?' (split)':''}\n`:'')+(W.lo.length?`Low: P${W.lo.map(x=>x+1).join(' & P')}\n`:split?'No qualifying low — high scoops.\n':'')+({omaha:'Omaha: exactly 2 hole + 3 board cards.',omaha8:'Omaha Hi-Lo: exactly 2 hole + 3 board for BOTH high and low.',razz:'Razz: A-5 low, straights/flushes ignored.','27':'2-7: aces high, straights and flushes count against.',short:'Short deck: flush beats full house; A-6-7-8-9 is a straight.'}[g.kind]||'');
  $('#fb').innerHTML=result(ok,'',ex);say(ok?'You read it right.':'Check the breakdown below.')};
 say('Read every hand, then select the winner'+(split?'s for high and low.':'.'));r()};
// ===== rake & payout drill =====
function buildRakeHand(k){let G=dealGame(k,rnd(2,4));const kk=G.k,g=GAMES[kk],n=G.hands.length;
 const flopGame=g.board;const early=Math.random()<.2;// hand ends early → one winner w/o showdown
 const players=G.hands.map((h,i)=>({id:i,put:rnd(1,30)*(g.bet==='FL'?2:5),folded:false}));
 let allin=g.board&&!early&&n>2&&Math.random()<.4;
 if(!allin){const top=Math.max(...players.map(p=>p.put));players.forEach((p,i)=>{if(i<2)p.put=top})}
 if(early){players.forEach((p,i)=>{if(i>0){p.folded=true;p.put=Math.max(1,Math.floor(p.put/3))}});players[0].put=Math.max(...players.slice(1).map(p=>p.put))}
 else players.forEach((p,i)=>{if(i>=2&&!allin&&Math.random()<.5)p.folded=true,p.put=Math.max(1,Math.floor(p.put/3))});
 const pot=players.reduce((a,p)=>a+p.put,0);const reached=!early; // flop (or 4th street/draw) reached
 const cfg=S.cfg,rk=P.rake(pot,cfg,reached);const pots=P.sidePots(players);
 // uncalled bet: if the single top contributor alone, return excess
 const live=players.filter(p=>!p.folded);let ret=null;
 if(pots.length&&pots[pots.length-1].eligible.length===1&&live.length>1){const lp=pots.pop();ret={id:lp.eligible[0],amt:lp.amount}}
 const totalPot=pots.reduce((a,p)=>a+p.amount,0);const rk2=P.rake(totalPot,cfg,reached);
 const ev=G.hands.map(h=>evalHand(kk,h,G.board));const pay=Array(n).fill(0);let ex=`Total pot (called chips) = ${money(totalPot)}${ret?` (uncalled ${money(ret.amt)} returned to P${ret.id+1})`:''}\nRake: ${rk2.why}${cfg.capOn?` (cap ${money(cfg.cap)})`:''}\nRake comes out of the main pot first.\n`;
 let rem=rk2.rake;pots.forEach((pt,pi)=>{let amt=pt.amount;const take=Math.min(rem,amt);amt-=take;rem-=take;
  const W=pt.eligible.length===1?{hi:pt.eligible,lo:isLowOnly(kk)?pt.eligible:[]}:winners(kk,ev,pt.eligible);
  const nm=pi?`Side pot ${pi}`:'Main pot';ex+=`\n${nm}: ${money(pt.amount)}${take?` − rake ${money(take)}`:''} = ${money(amt)}  (eligible ${pt.eligible.map(x=>'P'+(x+1)).join(',')})\n`;
  const give=(arr,a,label)=>{const sh=P.split(a,arr.length);arr.forEach((w,j)=>pay[w]+=sh[j]);ex+=`  ${label}: ${arr.map((w,j)=>`P${w+1} ${money(sh[j])}`).join(', ')}${arr.length>1?` (split; odd chip → first left of button)`:''}\n`};
  if(isLowOnly(kk))give(W.lo,amt,'Low wins');
  else if(isSplitGame(kk)&&W.lo&&W.lo.length){const hi=Math.ceil(amt/2),lo=amt-hi;ex+=`  Split hi/lo: high half ${money(hi)}, low half ${money(lo)} (odd chip to HIGH)\n`;give(W.hi,hi,'High');give(W.lo,lo,'Low')}
  else give(W.hi,amt,isSplitGame(kk)?'No low — high scoops':'Winner')});
 if(ret){pay[ret.id]+=ret.amt}
 ex+=`\nCheck: payouts ${money(pay.reduce((a,b)=>a+b,0)-(ret?ret.amt:0))} + rake ${money(rk2.rake)} = ${money(totalPot)} ✔`;
 return{G,kk,players,pots,rk:rk2,pay,ex,reached,ret,ev}}
VIEWS.rake=k=>{const H=buildRakeHand(k),g=GAMES[H.kk];D.next=()=>go('rake',k);D.back=()=>go('dgame',k);
 const stage=g.board?(H.reached?'Hand went to showdown (flop seen).':'Everyone folded PREFLOP — no flop.'):(H.reached?'Hand went to showdown.':'Everyone folded on the first round (equivalent of no flop).');
 app.innerHTML=`<h2>${GAMES[k].name}: rake & payout</h2>${k==='horse'?`<p class="pill">This hand: ${g.name}</p>`:''}
 <div class="panel">Rake: <b>${S.cfg.pct}%</b>, floor to $1 ${S.cfg.capOn?`, cap ${money(S.cfg.cap)}`:'(no cap)'}, no-flop-no-drop ${S.cfg.nfnd?'ON':'OFF'}<br>${stage}</div>
 ${H.G.board.length&&H.reached?`<div class="panel">Board: ${cards(H.G.board)}</div>`:''}
 ${H.players.map((p,i)=>`<div class="panel">P${i+1} put in ${money(p.put)} ${p.folded?'<i>(folded)</i>':''}${!p.folded&&H.reached?'<br>'+cards(H.G.hands[i])+'<br><small>'+handLine(H.kk,H.ev[i])+'</small>':''}<br><label>Payout to P${i+1}: $<input id="p${i}" type="number" inputmode="numeric" value="${p.folded?0:''}"></label></div>`).join('')}
 <div class="panel"><label>Rake: $<input id="rk" type="number" inputmode="numeric"></label><button onclick="D.check()">Check</button></div><div id="fb"></div>`;
 D.check=()=>{let ok=+$('#rk').value===H.rk.rake;H.pay.forEach((v,i)=>{if(+$('#p'+i).value!==v)ok=false});score('rake_'+k,ok);score('rake_all',ok);
  $('#fb').innerHTML=result(ok,'',H.ex);say(ok?'Rake and payouts correct.':'Here is the exact math, step by step.')};
 say('Work out the pot, take the rake, then push each pot to the winner.')};
// ===== cash out / color up =====
const CHIPS=[[1,'White','#eee'],[5,'Red','#c0262d'],[25,'Green','#1f8a4c'],[100,'Black','#111'],[500,'Purple','#6b2fa3'],[1000,'Orange','#e07b1a']];
const chipDot=c=>`<span class="chip" style="background:${c[2]}"></span>`;
VIEWS.cashout=()=>{const st=CHIPS.map(c=>[c,rnd(0,c[0]>=500?3:12)]);const tot=st.reduce((a,[c,n])=>a+c[0]*n,0);D.next=()=>go('cashout');D.back='dealer';
 app.innerHTML=`<h2>Cash-out</h2><p>Count the stack and convert it to cash value (practice chips).</p><div class="panel">${st.map(([c,n])=>`<div>${chipDot(c)} ${n} × ${c[1]} (${money(c[0])})</div>`).join('')}</div><div class="panel"><label>Total: $<input id="a" type="number" inputmode="numeric"></label><button onclick="D.check()">Check</button></div><div id="fb"></div>`;
 D.check=()=>{const ok=+$('#a').value===tot;score('cashout',ok);$('#fb').innerHTML=result(ok,'',st.filter(x=>x[1]).map(([c,n])=>`${n} × ${money(c[0])} = ${money(n*c[0])}`).join('\n')+`\nTotal = ${money(tot)}\nDealer tip: stack by color in 20s (or 5s for high denominations), spread for the camera, announce the amount.`);say(ok?'Correct count.':'Total is '+tot+' dollars.')};
 say('Multiply each color by its value and add.')};
VIEWS.colorup=()=>{const i=rnd(0,4),lo=CHIPS[i],hi=CHIPS[i+1],ratio=hi[0]/lo[0];const up=Math.random()<.6;D.next=()=>go('colorup');D.back='dealer';let q,a1,a2,ex;
 if(up){const n=rnd(ratio,ratio*6+ratio-1);q=`A player has ${n} ${lo[1]} (${money(lo[0])}) chips. Color up: how many ${hi[1]} (${money(hi[0])}) chips, and how many ${lo[1]} left over?`;a1=Math.floor(n/ratio);a2=n%ratio;ex=`${n} × ${money(lo[0])} = ${money(n*lo[0])}\n${money(n*lo[0])} ÷ ${money(hi[0])} = ${a1} ${hi[1]} with ${a2} ${lo[1]} (${money(a2*lo[0])}) remaining.`}
 else{const n=rnd(1,4);q=`Break ${n} ${hi[1]} (${money(hi[0])}) chips into ${lo[1]} (${money(lo[0])}). How many ${lo[1]}? (second box: 0)`;a1=n*ratio;a2=0;ex=`${n} × ${money(hi[0])} = ${money(n*hi[0])} ÷ ${money(lo[0])} = ${a1} ${lo[1]} chips. Ratio: 1 ${hi[1]} = ${ratio} ${lo[1]}.`}
 app.innerHTML=`<h2>Color-up / break down</h2><div class="panel">${chipDot(lo)} ${lo[1]} ${money(lo[0])} ⇄ ${chipDot(hi)} ${hi[1]} ${money(hi[0])}<p>${q}</p><label>#1 <input id="a" type="number" inputmode="numeric"></label><label>#2 <input id="b" type="number" inputmode="numeric" value="${up?'':0}"></label><button onclick="D.check()">Check</button></div><div id="fb"></div>`;
 D.check=()=>{const ok=+$('#a').value===a1&&+$('#b').value===a2;score('colorup',ok);$('#fb').innerHTML=result(ok,'',ex);say(ok?'Correct.':'See the math.')};say('Convert value, then divide by the bigger chip.')};
// ===== player mode =====
VIEWS.player=()=>{say('Player mode. Learn rankings, positions, odds, and practice against AI with play chips.');
 app.innerHTML=`<h2>Player Mode</h2>${tiles([['🏆 Hand rankings','Learn + quiz',"go('rankings')",'rankings'],['🪑 Positions','BTN, SB, BB, UTG…',"go('positions')",'positions'],['🎲 Outs & pot odds','Calculator + drills',"go('odds')",'odds'],['🧠 Strategy tips','Common spots',"go('strategy')"],['🤖 Play vs AI',`Hold'em / PLO / O8 · ${money(S.chips)} play chips`,"go('playpick')"]])}<h3>Lessons by game</h3>${tiles(Object.entries(GAMES).map(([k,g])=>[g.name,'Lessons + quiz',`go('player_game','${k}')`,'quiz_'+k]))}`};
VIEWS.player_game=k=>{const g=GAMES[k];say(g.lessons[0]);app.innerHTML=`<h2>${g.name} — how to play</h2><div class="panel"><ol>${g.lessons.map(l=>`<li style="margin:6px 0">${l} <button class="ghost" style="padding:2px 8px" onclick='say(${JSON.stringify(l)})'>🔈</button></li>`).join('')}</ol></div>
 <button onclick="go('quiz','${k}')">Take the ${g.short} quiz</button><button class="alt" onclick="go('showdown','${k}')">Which hand wins?</button><button class="ghost" onclick="go('dgame','${k}')">Dealer drills</button>`};
VIEWS.quizzes=()=>{say('Pick a quiz. Scores are saved on this device.');app.innerHTML=`<h2>Quizzes</h2>${tiles([['Hand rankings','',"go('rankings')",'rankings'],['Positions','',"go('positions')",'positions'],['Outs & odds','',"go('odds')",'odds'],...Object.entries(GAMES).map(([k,g])=>[g.name,'Rules quiz',`go('quiz','${k}')`,'quiz_'+k]),['Mixed: all games','Random from every game',"go('quiz','all')",'quiz_all']])}`};
VIEWS.quiz=k=>{let pool=k==='all'?Object.values(GAMES).flatMap(g=>g.quiz):GAMES[k].quiz;const q=pick(pool);const order=P.shuffle(q[1].map((_,i)=>i));D.next=()=>go('quiz',k);D.back='quizzes';
 app.innerHTML=`<h2>${k==='all'?'Mixed':GAMES[k].name} quiz</h2><div class="panel"><p><b>${q[0]}</b></p>${order.map(i=>`<button class="alt" style="display:block;width:100%;text-align:left" onclick="D.a(${i})">${q[1][i]}</button>`).join('')}</div><div id="fb"></div>`;
 D.a=i=>{const ok=i===q[2];score('quiz_'+k,ok);$('#fb').innerHTML=result(ok,'Answer: '+q[1][q[2]],q[3]);say(q[3])};say(q[0])};
const RANKS=[['Royal Flush','A♠ K♠ Q♠ J♠ T♠'],['Straight Flush','9♥ 8♥ 7♥ 6♥ 5♥'],['Four of a Kind','Q♣ Q♦ Q♥ Q♠ 4♦'],['Full House','K♠ K♦ K♣ 7♥ 7♠'],['Flush','A♦ J♦ 8♦ 5♦ 2♦'],['Straight','T♣ 9♦ 8♠ 7♥ 6♣'],['Three of a Kind','8♠ 8♥ 8♦ K♣ 3♠'],['Two Pair','J♥ J♣ 4♠ 4♦ A♥'],['One Pair','T♠ T♦ K♥ 7♣ 2♠'],['High Card','A♣ Q♦ 9♠ 6♥ 3♣']];
VIEWS.rankings=()=>{const d=P.shuffle(P.deck());const a=d.slice(0,2),b=d.slice(2,4),bd=d.slice(4,9);const ea=P.bestOf([...a,...bd]),eb=P.bestOf([...b,...bd]);const c=P.cmp(ea.score,eb.score);D.next=()=>go('rankings');D.back='player';
 app.innerHTML=`<h2>Hand rankings</h2><div class="panel"><table class="cs">${RANKS.map((r,i)=>`<tr><td>${i+1}</td><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table></div>
 <h3>Quiz: which hand wins? (Hold'em)</h3><div class="panel">Board: ${cards(bd)}<br>A: ${cards(a)} &nbsp; B: ${cards(b)}<br><button onclick="D.a(1)">A wins</button><button onclick="D.a(-1)">B wins</button><button onclick="D.a(0)">Split</button></div><div id="fb"></div>`;
 D.a=x=>{const ok=Math.sign(c)===x;score('rankings',ok);$('#fb').innerHTML=result(ok,'',`A: ${ea.name} (${ea.cards.map(P.str).join(' ')})\nB: ${eb.name} (${eb.cards.map(P.str).join(' ')})\n${c>0?'A wins':c<0?'B wins':'Split pot — same best five cards'}${c&&ea.score[0]===eb.score[0]?'\nSame category: decided by the next highest card(s) — the kicker.':''}`);say(ok?'Correct.':'Look at the best five cards for each.')};say('Ten hand ranks, highest first. Then test yourself.')};
const POS6=['BTN','SB','BB','UTG','MP','CO'],POS9=['BTN','SB','BB','UTG','UTG+1','MP','LJ','HJ','CO'];
VIEWS.positions=()=>{const full=Math.random()<.5,ps=full?POS9:POS6,n=ps.length,btn=rnd(0,n-1),t=rnd(0,n-1),name=ps[(t-btn+n)%n];D.next=()=>go('positions');D.back='player';
 app.innerHTML=`<h2>Positions</h2><p>${n}-max order clockwise from the button: ${ps.join(' → ')}</p>${tableHTML(n,{btn,labels:[...Array(n)].map((_,i)=>i===t?'<b>❓</b>':'')})}<div class="panel">What position is the ❓ seat?<br>${ps.map(p=>`<button class="alt" onclick="D.a('${p}')">${p}</button>`).join('')}</div><div id="fb"></div>`;
 D.a=p=>{const ok=p===name;score('positions',ok);$('#fb').innerHTML=result(ok,'It is '+name,`Count clockwise from the button (D): ${ps.map((x,i)=>`seat ${(btn+i)%n+1}=${x}`).join(', ')}\nEarly (UTG) acts first preflop → play tight. CO/BTN act last postflop → play more hands.`);say(ok?'Right.':'That seat is the '+name)};say('Find the position, counting clockwise from the button.')};
const DRAWS=[['Flush draw',9],['Open-ended straight draw',8],['Gutshot straight draw',4],['Two overcards',6],['Flush draw + open-ender',15],['Flush draw + gutshot',12],['Pocket pair to a set',2],['Two pair to a full house',4],['Set to full house or better (flop)',7],['Overcard + gutshot',7]];
const pct=x=>(x*100).toFixed(1)+'%';
VIEWS.odds=()=>{const [nm,o]=pick(DRAWS),street=pick(['flop','turn']),pot=rnd(4,40)*5,bet=rnd(1,Math.ceil(pot/5))*5;
 const exact=street==='flop'?1-((47-o)*(46-o))/(47*46):o/46,rule=Math.min(1,o*(street==='flop'?4:2)/100),need=bet/(pot+bet+bet);D.next=()=>go('odds');D.back='player';
 app.innerHTML=`<h2>Outs & pot odds</h2><div class="panel">You have a <b>${nm}</b> on the <b>${street}</b>. Pot is ${money(pot)}, opponent bets ${money(bet)}.<br>
 <label>Outs: <input id="o" type="number"></label><label>Equity % (by river): <input id="e" type="number" step="0.1"></label><br>
 <button onclick="D.a(1)">Call</button><button class="bad" onclick="D.a(0)">Fold</button></div><div id="fb"></div>
 <h3>Calculator</h3><div class="panel"><label>Outs <input id="co" type="number" value="9"></label><label>Cards to come <select id="cc"><option value="2">2 (flop)</option><option value="1">1 (turn)</option></select></label><label>Pot $<input id="cp" type="number" value="100"></label><label>Bet $<input id="cb" type="number" value="50"></label><button onclick="D.calc()">Calc</button><div id="cr" class="explain"></div></div>`;
 D.calc=()=>{const o=+$('#co').value,cc=+$('#cc').value,p=+$('#cp').value,b=+$('#cb').value;const e=cc===2?1-((47-o)*(46-o))/(47*46):o/46;$('#cr').textContent=`Exact equity: ${pct(e)}  (rule of ${cc===2?4:2}: ${o*(cc===2?4:2)}%)\nNeeded to call: ${b} ÷ (${p}+${b}+${b}) = ${pct(b/(p+2*b))}\n→ ${e>=b/(p+2*b)?'CALL is profitable on direct odds':'FOLD on direct odds (unless implied odds)'}`};
 D.a=c=>{const right=exact>=need;const oe=+$('#o').value===o,ee=Math.abs(+$('#e').value-exact*100)<=4;const ok=oe&&ee&&(c===1)===right;score('odds',ok);
  $('#fb').innerHTML=result(ok,'',`Outs: ${o}\nExact ${street==='flop'?'(two cards)':'(one card)'}: ${pct(exact)}  · Rule of ${street==='flop'?4:2}: ${pct(rule)}\nPot odds: call ${money(bet)} to win ${money(pot+bet)} → need ${money(bet)} ÷ ${money(pot+2*bet)} = ${pct(need)}\n${right?'Equity ≥ needed → CALL':'Equity < needed → FOLD (on direct odds)'}${street==='flop'?'\n(Note: two-card equity assumes you see both cards; facing more bets on the turn, use one-card odds.)':''}`);say(right?'Calling is correct here.':'Folding is correct on direct odds.')};say('Count your outs, estimate equity, compare to pot odds.')};
VIEWS.strategy=()=>{say('Strategy tips for common spots.');const T=[['Preflop, early position','Play tight: big pairs, AK, AQ, strong broadway. Raise, don\'t limp.'],['Button / cutoff, folded to you','Open wider: suited aces, suited connectors, broadways, small pairs.'],['Facing a raise','3-bet your best hands and some suited blockers; call with hands that play well; fold the weak offsuit trash.'],['Missed the flop as preflop raiser','C-bet small on dry, high boards; check more on wet, connected boards.'],['Drawing hand facing a bet','Compare equity to pot odds; add implied odds only if stacks are deep and the draw is disguised.'],['River with a medium hand','Check-call more, bet less — value-bet only when worse hands can call.'],['Short stack (≤15 BB)','Push/fold: shove strong hands rather than raise-fold.'],['Omaha','Play hands that work together (double-suited, connected). Draw to the nuts; non-nut flushes get you in trouble.'],['Hi-Lo games','Prefer hands that can scoop; A-2 with a suited ace is gold; avoid playing for half the pot only.'],['Stud','Watch dead cards; start with three to a big pair, trips, or 3 to a high flush.'],['Tilt control','Set a stop-loss even with play chips; review hands, not results.']];
 app.innerHTML=`<h2>Strategy tips</h2>${T.map(t=>`<div class="panel"><b>${t[0]}</b><br>${t[1]}</div>`).join('')}`};
// ===== cheat sheet =====
VIEWS.cheat=()=>{say('Cheat sheet: hand rankings, positions, rake formula and the dealer checklist.');
 app.innerHTML=`<h2>Cheat Sheet</h2><div class="panel"><h3>Hand rankings (high)</h3><table class="cs">${RANKS.map((r,i)=>`<tr><td>${i+1}</td><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table><small>Short Deck: Flush beats Full House. Lowball: A-5 (Razz/8-or-better lows): A-2-3-4-5 best. 2-7: 7-5-4-3-2 best, aces high, straights/flushes count.</small></div>
 <div class="panel"><h3>Positions</h3>9-max: ${POS9.join(' → ')}<br>6-max: ${POS6.join(' → ')}<br>Preflop first: UTG (left of BB). Postflop first: first active left of BTN.</div>
 <div class="panel"><h3>Rake</h3><div class="explain">rake = floor(pot × pct)            (cap OFF)
rake = min(floor(pot × pct), cap)   (cap ON)
rake = 0 if no-flop-no-drop and hand ends preflop
Current: ${S.cfg.pct}%  cap ${S.cfg.capOn?money(S.cfg.cap):'off'}  NFND ${S.cfg.nfnd?'on':'off'}
Rake comes from the main pot first. Uncalled bets are returned BEFORE rake.
Split: floor(pot ÷ winners); odd chip(s) to first winner left of button.
Hi-Lo: high gets ceil(half), low gets floor(half).</div></div>
 <div class="panel"><h3>Pot-limit</h3><div class="explain">max raise-to = current bet + (pot incl. all bets + amount to call)</div></div>
 <div class="panel"><h3>Dealer checklist (Hold'em)</h3><ol><li>Button placed, blinds posted, count players</li><li>Shuffle, riffle, cut (protect the bottom card)</li><li>Pitch clockwise from SB, two cards each, button last</li><li>“Action is on UTG” — announce bets, raises, amount to call</li><li>Pull bets into pot at end of round; count the pot</li><li>Burn & flop · burn & turn · burn & river</li><li>Showdown: last aggressor shows first; read hands aloud</li><li>Side pots smallest first; remove uncalled bets</li><li>Take rake (floor; cap; NFND), push pots, split odd chips correctly</li><li>Move button, start next hand</li></ol></div>
 <div class="panel"><h3>Chips</h3>${CHIPS.map(c=>`${chipDot(c)}${c[1]} ${money(c[0])}`).join(' &nbsp; ')}</div>`};
VIEWS.settings=()=>{say('Set rake percent, optional cap, and no flop no drop.');const c=S.cfg;
 app.innerHTML=`<h2>Settings</h2><div class="panel"><label>Rake % <input id="pct" type="number" step="0.5" value="${c.pct}"></label><br><label><input id="capOn" type="checkbox" style="width:auto" ${c.capOn?'checked':''}> Rake cap</label><label>Cap $<input id="cap" type="number" value="${c.cap}"></label><br><label><input id="nfnd" type="checkbox" style="width:auto" ${c.nfnd?'checked':''}> No flop, no drop</label><br><small>Rounding: floor to whole dollar.</small><br><button onclick="D.s()">Save</button></div>
 <div class="panel"><button class="bad" onclick="if(confirm('Reset all progress?')){S.prog={};S.streak=0;S.best=0;S.chips=1000;save();go('progress')}">Reset progress</button></div>`;
 D.s=()=>{c.pct=Math.max(0,+$('#pct').value||0);c.capOn=$('#capOn').checked;c.cap=Math.max(0,+$('#cap').value||0);c.nfnd=$('#nfnd').checked;save();say(`Saved. Rake ${c.pct} percent${c.capOn?', cap '+c.cap+' dollars':''}.`)}};
VIEWS.progress=()=>{const e=Object.entries(S.prog);const R=e.reduce((a,[,p])=>a+p.r,0),T=e.reduce((a,[,p])=>a+p.t,0);say(`You have ${R} correct out of ${T}. Current streak ${S.streak}.`);
 app.innerHTML=`<h2>Progress</h2><div class="panel">Accuracy: <b>${T?Math.round(R/T*100):0}%</b> (${R}/${T}) · Streak ${S.streak} · Best ${S.best} · Play chips ${money(S.chips)}</div><div class="panel"><table class="cs"><tr><th>Drill</th><th>Right</th><th>Tries</th><th>%</th></tr>${e.sort().map(([k,p])=>`<tr><td>${k}</td><td>${p.r}</td><td>${p.t}</td><td>${Math.round(p.r/p.t*100)}%</td></tr>`).join('')}</table></div>`};
// ===== Play vs AI (Hold'em NL, PLO, Omaha Hi-Lo) =====
VIEWS.playpick=()=>{say('Choose a game. Play chips only — rebuys are free.');app.innerHTML=`<h2>Play vs AI</h2><p>4-handed, blinds $1/$2, 200 chip stacks. Bots use simple equity-based logic.</p>${tiles([["Texas Hold'em","No-limit","go('play','holdem')"],['Pot-Limit Omaha','PL, exactly 2 hole cards',"go('play','plo')"],['Omaha Hi-Lo 8','PL split pot',"go('play','o8')"]])}`};
function equity(k,hole,board,nOpp,sims=120){const g=GAMES[k];let w=0;const known=new Set([...hole,...board].map(P.str));const base=P.deck().filter(c=>!known.has(P.str(c)));
 for(let s=0;s<sims;s++){const d=P.shuffle(base.slice());const bd=[...board,...d.splice(0,5-board.length)];const me=evalHand(k,hole,bd);let best=true,tie=0;
  for(let o=0;o<nOpp;o++){const oh=d.splice(0,g.hole),oe=evalHand(k,oh,bd);const c=P.cmp(me.hi.score,oe.hi.score);if(c<0){best=false;break}if(c===0)tie++}
  let v=best?(tie?1/(tie+1):1):0;if(g.kind==='omaha8'&&me.lo)v=v*0.6+0.4*(me.lo.key[1]<=6?0.8:0.4);w+=v}return w/sims}
VIEWS.play=k=>{const g=GAMES[k];const T={k,ps:[{n:'You',st:200,h:[],me:1},{n:'Ace Bot',st:200},{n:'Lucky Bot',st:200},{n:'Rock Bot',st:200}],btn:0,log:[]};D.T=T;D.back='playpick';
 T.ps.forEach(p=>{p.h=[];p.put=0;p.bet=0});newHand();
 function lg(t){T.log.unshift(t);if(T.log.length>40)T.log.pop()}
 function pot(){return T.ps.reduce((a,p)=>a+p.put,0)}
 function newHand(){T.ps.forEach(p=>{if(p.st<=0){p.st=200;lg(`${p.n} rebuys 200 play chips.`)}p.put=0;p.bet=0;p.f=false;p.ai=false;p.acted=false;p.h=[]});T.btn=(T.btn+1)%4;T.deck=P.shuffle(P.deck());T.board=[];T.street=0;T.done=false;T.res='';
  for(let r=0;r<g.hole;r++)for(let i=1;i<=4;i++)T.ps[(T.btn+i)%4].h.push(T.deck.pop());
  post((T.btn+1)%4,1);post((T.btn+2)%4,2);T.cur=2;T.minR=2;T.turn=(T.btn+3)%4;lg(`— New hand. Button: ${T.ps[T.btn].n}. Blinds 1/2.`);say(`New hand. You are ${posName(0)}. Action starts left of the big blind.`);loop()}
 function posName(i){return['BTN','SB','BB','UTG'][(i-T.btn+4)%4]}
 function post(i,a){const p=T.ps[i];a=Math.min(a,p.st);p.st-=a;p.bet+=a;p.put+=a;if(!p.st)p.ai=true}
 function live(){return T.ps.filter(p=>!p.f)}
 function canAct(p){return!p.f&&!p.ai}
 function maxTo(p){if(g.bet==='PL'){const call=T.cur-p.bet;return Math.min(p.bet+p.st,T.cur+pot()+call)}return p.bet+p.st}
 function act(i,a,amt){const p=T.ps[i];const call=T.cur-p.bet;p.acted=true;
  if(a==='fold'){p.f=true;lg(`${p.n} folds.`)}
  else if(a==='call'){if(call===0)lg(`${p.n} checks.`);else{const c=Math.min(call,p.st);post(i,c);lg(`${p.n} calls ${c}${p.ai?' (all-in)':''}.`)}}
  else{amt=Math.max(Math.min(amt,maxTo(p)),Math.min(T.cur+T.minR,p.bet+p.st));const add=amt-p.bet;post(i,add);if(amt-T.cur>=T.minR)T.minR=amt-T.cur;const wasBet=T.cur===0;T.cur=Math.max(T.cur,p.bet);T.ps.forEach((q,j)=>{if(j!==i&&canAct(q))q.acted=false});lg(`${p.n} ${wasBet?'bets':'raises to'} ${p.bet}${p.ai?' (all-in)':''}.`)}
  advance(i)}
 function advance(i){if(live().length===1)return finish();
  for(let s=1;s<=4;s++){const j=(i+s)%4,q=T.ps[j];if(canAct(q)&&(!q.acted||q.bet<T.cur)){T.turn=j;return loop()}}
  nextStreet()}
 function nextStreet(){T.ps.forEach(p=>{p.bet=0;p.acted=false});T.cur=0;T.minR=2;if(T.street===3)return finish();T.street++;T.deck.pop();// burn
  const n=T.street===1?3:1;for(let x=0;x<n;x++)T.board.push(T.deck.pop());lg(`Burn, ${['','flop','turn','river'][T.street]}: ${T.board.map(P.str).join(' ')}`);
  const actors=T.ps.filter(canAct);if(actors.length<=1&&live().length>1){return nextStreet()}
  for(let s=1;s<=4;s++){const j=(T.btn+s)%4;if(canAct(T.ps[j])){T.turn=j;break}}loop()}
 function finish(){T.done=true;const pl=T.ps.map((p,i)=>({id:i,put:p.put,folded:p.f}));let pots=P.sidePots(pl);const L=live();
  // return uncalled
  if(pots.length&&pots[pots.length-1].eligible.length===1&&L.length>1){const lp=pots.pop();T.ps[lp.eligible[0]].st+=lp.amount;lg(`Uncalled ${lp.amount} returned to ${T.ps[lp.eligible[0]].n}.`)}
  const tot=pots.reduce((a,p)=>a+p.amount,0),rk=P.rake(tot,S.cfg,T.street>0);let rem=rk.rake;
  if(L.length>1&&T.board.length<5){while(T.board.length<5)T.board.push(T.deck.pop());}
  const ev2=T.ps.map(p=>p.f?null:evalHand(k,p.h,T.board));let txt=`Pot ${tot}. Rake: ${rk.why}.\n`;
  pots.forEach((pt,pi)=>{let a=pt.amount;const tk=Math.min(rem,a);a-=tk;rem-=tk;const W=pt.eligible.length===1?{hi:pt.eligible,lo:[]}:winners(k,ev2,pt.eligible);
   const give=(arr,amt,lb)=>{const sh=P.split(amt,arr.length);arr.forEach((w,j)=>{T.ps[w].st+=sh[j];txt+=`${lb}: ${T.ps[w].n} +${sh[j]}${ev2[w]&&L.length>1?' ('+handLine(k,ev2[w])+')':''}\n`})};
   if(g.kind==='omaha8'&&W.lo&&W.lo.length){give(W.hi,Math.ceil(a/2),(pi?'Side ':'')+'High');give(W.lo,Math.floor(a/2),(pi?'Side ':'')+'Low')}else give(W.hi,a,pi?`Side pot ${pi}`:'Main pot')});
  T.res=txt;lg(txt.trim());S.chips=T.ps[0].st;save();say(txt.split('\n').slice(1).join('. '));render()}
 function loop(){render();const p=T.ps[T.turn];if(T.done)return;if(!p.me)setTimeout(()=>bot(T.turn),450);else{const call=T.cur-p.bet;say(`Action is on you. ${call?call+' to call':'You can check'}. Pot ${pot()}.`)}}
 function bot(i){const p=T.ps[i],call=T.cur-p.bet,P0=pot();const opp=live().length-1;const e=equity(k,p.h,T.board,opp,T.board.length?100:60)+(Math.random()-.5)*.12;const need=call/(P0+call||1);
  const big=e>(opp>1?0.55:0.68),mx=maxTo(p);
  if(call===0){if(e>0.5&&Math.random()<.7)act(i,'raise',Math.min(mx,Math.max(T.minR,Math.round(P0*0.6))));else act(i,'call')}
  else if(big&&Math.random()<.6)act(i,'raise',Math.min(mx,T.cur+Math.max(T.minR,Math.round((P0+call)*0.75))));
  else if(e>=need+0.03||(call<=2&&T.street===0&&e>0.15))act(i,'call');else act(i,'fold')}
 function render(){const me=T.ps[0],call=T.cur-me.bet,my=T.turn===0&&!T.done,mx=maxTo(me),mn=Math.min(T.cur+T.minR,me.bet+me.st);const show=T.done&&live().length>1;
  app.innerHTML=`<h2>${g.name} vs AI</h2><div class="panel">Board: ${T.board.length?cards(T.board):'<i>preflop</i>'} &nbsp; <b>Pot ${pot()}</b>${T.cur?` · to call ${call}`:''}</div>
  ${T.ps.map((p,i)=>`<div class="panel" style="${T.turn===i&&!T.done?'border-color:#6fd39a':''}"><b>${p.n}</b> <span class="pill">${posName(i)}</span> stack ${p.st} ${p.bet?'· bet '+p.bet:''} ${p.f?'<i>folded</i>':''}${p.ai?' <b>ALL-IN</b>':''}<br>${p.me||show&&!p.f?cards(p.h):p.h.map(()=>card(null)).join('')}</div>`).join('')}
  ${my?`<div class="panel"><button class="bad" onclick="D.A('fold')">Fold</button><button class="alt" onclick="D.A('call')">${call?'Call '+Math.min(call,me.st):'Check'}</button>${me.st>call?`<br><label>${T.cur?'Raise to':'Bet'} <input id="ra" type="number" value="${Math.min(mx,mn)}" min="${mn}" max="${mx}"></label><button onclick="D.A('raise')">${T.cur?'Raise':'Bet'}</button><small>${g.bet==='PL'?'Pot-limit max: '+mx:'Max: '+mx}</small>`:''}<br><small>Tip: you need ${call?Math.round(call/(pot()+call)*100):0}% equity to call.</small></div>`:''}
  ${T.done?`<div class="panel"><div class="explain">${T.res}</div><button onclick="D.N()">Next hand ▶</button></div>`:''}<div class="log">${T.log.join('<br>')}</div>`}
 D.A=a=>{if(a==='raise')act(0,'raise',+$('#ra').value||0);else act(0,a)};D.N=()=>newHand();D.next=D.N};
// ===== boot =====
(function(){const h=location.hash.slice(1);if(h){const [v,a]=h.split(':');if(VIEWS[v]&&v!=='play'){go(v,a);return}}go('home')})();
