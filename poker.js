// Poker engine: decks, evaluators, side pots, rake. Pure functions.
const P=(()=>{
const SUITS=['c','d','h','s'],SYM={c:'♣',d:'♦',h:'♥',s:'♠'},RN={11:'J',12:'Q',13:'K',14:'A',10:'T'};
const rn=r=>RN[r]||String(r);
const RANKNAME={2:'Two',3:'Three',4:'Four',5:'Five',6:'Six',7:'Seven',8:'Eight',9:'Nine',10:'Ten',11:'Jack',12:'Queen',13:'King',14:'Ace',1:'Ace'};
function deck(short){const d=[];for(const s of SUITS)for(let r=short?6:2;r<=14;r++)d.push({r,s});return d}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function combos(a,k){const out=[];const rec=(st,cur)=>{if(cur.length===k){out.push(cur.slice());return}for(let i=st;i<a.length;i++){cur.push(a[i]);rec(i+1,cur);cur.pop()}};rec(0,[]);return out}
const cmp=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const x=a[i]||0,y=b[i]||0;if(x!==y)return x-y}return 0};
// High hand. cat: 0 high,1 pair,2 two pair,3 trips,4 straight,5 flush,6 full house,7 quads,8 straight flush
// short deck: flush(6) beats full house(5); A-6-7-8-9 is the low straight.
function eval5(cs,short){
  const rs=cs.map(c=>c.r).sort((a,b)=>b-a);const fl=cs.every(c=>c.s===cs[0].s);
  const cnt={};rs.forEach(r=>cnt[r]=(cnt[r]||0)+1);
  const g=Object.entries(cnt).map(([r,n])=>[+n,+r]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
  const uniq=[...new Set(rs)];let st=0;
  if(uniq.length===5){if(rs[0]-rs[4]===4)st=rs[0];else if(!short&&rs.join()==='14,5,4,3,2')st=5;else if(short&&rs.join()==='14,9,8,7,6')st=9;}
  const ord=g.map(x=>x[1]);let cat;
  if(st&&fl)return[8,st];if(g[0][0]===4)cat=7;else if(g[0][0]===3&&g[1][0]===2)cat=6;else if(fl)cat=5;else if(st)return[short?(4):4,st];
  else if(g[0][0]===3)cat=3;else if(g[0][0]===2&&g[1][0]===2)cat=2;else if(g[0][0]===2)cat=1;else cat=0;
  if(short){if(cat===5)cat=6;else if(cat===6)cat=5;}
  return [cat,...(cat===5&&!short||cat===6&&short?rs:ord)];
}
const CATS=['High Card','One Pair','Two Pair','Three of a Kind','Straight','Flush','Full House','Four of a Kind','Straight Flush'];
const CATS_SD=['High Card','One Pair','Two Pair','Three of a Kind','Straight','Full House','Flush','Four of a Kind','Straight Flush'];
function name(sc,short){const c=(short?CATS_SD:CATS)[sc[0]];if(sc[0]===8&&sc[1]===14)return'Royal Flush';const t=RANKNAME[sc[1]];
  return {0:`High Card, ${t}`,1:`One Pair, ${t}s`,2:`Two Pair, ${t}s and ${RANKNAME[sc[2]]}s`,3:`Three ${t}s`,4:`Straight, ${t} high`,7:`Four ${t}s`,8:`Straight Flush, ${t} high`}[sc[0]]||(c==='Flush'?`Flush, ${t} high`:`Full House, ${t}s full of ${RANKNAME[sc[2]]}s`)}
function bestOf(cards,short){let b=null,bc=null;for(const c of combos(cards,5)){const s=eval5(c,short);if(!b||cmp(s,b)>0){b=s;bc=c}}return{score:b,cards:bc,name:name(b,short)}}
function omahaHigh(hole,board){let b=null;for(const h of combos(hole,2))for(const bd of combos(board,3)){const c=[...h,...bd],s=eval5(c);if(!b||cmp(s,b.score)>0)b={score:s,cards:c,name:name(s)}}return b}
// A-5 lowball key (lower is better): pairs ruin hand; straights/flushes ignored; ace = 1
function lowKey5(cs){const rs=cs.map(c=>c.r===14?1:c.r);const cnt={};rs.forEach(r=>cnt[r]=(cnt[r]||0)+1);
  const g=Object.entries(cnt).map(([r,n])=>[+n,+r]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
  const cat=g.length===5?0:g[0][0]===2&&g.length===4?1:g[0][0]===2?2:g.length===3?3:g[0][0]===3?4:5;return[cat,...g.map(x=>x[1])]}
function lowName(k){const f=r=>r===1?'A':rn(r);return k[0]?'(paired) '+k.slice(1).map(f).join('-'):k.slice(1).map(r=>r===1?'A':rn(r)).join('-')+' low'}
function low8(cs){const k=lowKey5(cs);return k[0]===0&&k[1]<=8?k:null}
function omahaLow(hole,board){let b=null;for(const h of combos(hole,2))for(const bd of combos(board,3)){const c=[...h,...bd],k=low8(c);if(k&&(!b||cmp(k,b.key)<0))b={key:k,cards:c,name:lowName(k)}}return b}
function bestLow(cards,need8){let b=null;for(const c of combos(cards,5)){const k=need8?low8(c):lowKey5(c);if(k&&(!b||cmp(k,b.key)<0))b={key:k,cards:c,name:lowName(k)}}return b}
// 2-7 lowball: aces high, straights & flushes count against; lowest high-hand wins
function deuce7(cs){const s=eval5(cs);// wheel A2345 is NOT a straight in 2-7: ace high card
  if(s[0]===4&&s[1]===5)return{key:[0,14,5,4,3,2],name:'A-5-4-3-2 (ace high, no straight)'};
  if(s[0]===8&&s[1]===5)return{key:[5,14,5,4,3,2],name:'Flush, ace high'};
  return{key:s,name:s[0]===0?cs.map(c=>c.r).sort((a,b)=>b-a).map(rn).join('-'):name(s)}}
// side pots from contributions; folded players fund pots but can't win
function sidePots(players){// players:[{id,put,folded}]
  const lv=[...new Set(players.filter(p=>!p.folded).map(p=>p.put))].sort((a,b)=>a-b);const pots=[];let prev=0;
  for(const L of lv){let amt=0;players.forEach(p=>amt+=Math.max(0,Math.min(p.put,L)-prev));
    const elig=players.filter(p=>!p.folded&&p.put>=L).map(p=>p.id);if(amt>0)pots.push({amount:amt,eligible:elig});prev=L}
  // dead money above top live level (from folded players) goes to last pot
  let extra=0;players.forEach(p=>extra+=Math.max(0,p.put-prev));if(extra&&pots.length)pots[pots.length-1].amount+=extra;
  return pots}
function rake(pot,cfg,flopSeen){if(cfg.nfnd&&!flopSeen)return{rake:0,why:`No flop, no drop: hand ended before the flop, so rake = $0.`};
  const raw=pot*cfg.pct/100,fl=Math.floor(raw+1e-9);let r=fl,why=`${pot} × ${cfg.pct}% = ${+raw.toFixed(4)} → floor = $${fl}`;
  if(cfg.capOn&&fl>cfg.cap){r=cfg.cap;why+=` → capped at $${cfg.cap}`}return{rake:r,why}}
// split amount among winners, odd chips go to first winner(s) in seat order left of button
function split(amount,n){const base=Math.floor(amount/n),odd=amount-base*n;return Array.from({length:n},(_,i)=>base+(i<odd?1:0))}
const str=c=>rn(c.r)+SYM[c.s];
return{SUITS,SYM,rn,deck,shuffle,combos,cmp,eval5,bestOf,omahaHigh,omahaLow,bestLow,lowKey5,low8,lowName,deuce7,name,sidePots,rake,split,str,CATS,CATS_SD,RANKNAME};
})();
if(typeof module!=='undefined')module.exports=P;
