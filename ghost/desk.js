/* Ghost Wealth Systems: Trading Desk at the top of the front page.
   Quotes: TradingView's public scanner (no key). Charts: TradingView's embeddable chart.
   Watchlists, holdings and the practice account are kept in this browser (localStorage).
   Practice orders use practice money only. Nothing here connects to a broker or a bank. */
(()=>{'use strict';
if(window.__gdesk)return;window.__gdesk=1;

const TVQ='https://scanner.tradingview.com/symbol?symbol=';
const TVSCAN='https://scanner.tradingview.com/america/scan';
const F=['close','change','change_abs','description','high','low','open','volume','market_cap_basic','price_52_week_high','price_52_week_low','update_mode'];
const START_CASH=100000;
const TAPE=[['S&P 500','SP:SPX'],['Dow Jones','DJ:DJI'],['Nasdaq','NASDAQ:IXIC'],['Russell 2000','TVC:RUT'],['VIX','TVC:VIX'],['10-Yr Yield','TVC:US10Y','yield'],['Bitcoin','CRYPTO:BTCUSD'],['Ether','CRYPTO:ETHUSD'],['Nvidia','NASDAQ:NVDA'],['Gold','TVC:GOLD'],['Crude Oil','TVC:USOIL']];
const DEF_WATCH={stocks:['NASDAQ:NVDA','NASDAQ:AAPL','NASDAQ:MSFT','NASDAQ:TSLA','NASDAQ:AMZN','NASDAQ:GOOGL','NASDAQ:META','NASDAQ:AVGO','AMEX:SPY','NASDAQ:QQQ'],
  crypto:['CRYPTO:BTCUSD','CRYPTO:ETHUSD','CRYPTO:SOLUSD','CRYPTO:XRPUSD','CRYPTO:DOGEUSD','CRYPTO:ADAUSD','CRYPTO:LINKUSD','CRYPTO:AVAXUSD']};
const BIG=['NASDAQ:NVDA','NASDAQ:AAPL','NASDAQ:MSFT','NASDAQ:AMZN','NASDAQ:GOOGL','NASDAQ:META','NASDAQ:AVGO','NASDAQ:TSLA','NYSE:JPM','NYSE:V','NYSE:MA','NYSE:UNH','NYSE:XOM','NYSE:LLY','NYSE:WMT','NASDAQ:COST','NASDAQ:NFLX','NASDAQ:AMD','NYSE:ORCL','NYSE:CRM','NASDAQ:ADBE','NASDAQ:INTC','NASDAQ:PLTR','NASDAQ:COIN','NASDAQ:MSTR','NYSE:UBER','NYSE:DIS','NYSE:BA','NYSE:KO','NASDAQ:PEP'];
const COINS=['BTC','ETH','SOL','XRP','DOGE','ADA','AVAX','LINK','DOT','LTC','BCH','SHIB','UNI','XLM','AAVE','NEAR'].map(c=>'CRYPTO:'+c+'USD');

/* ---------- storage ---------- */
const K=k=>'gdesk.'+k;
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(K(k)));return v==null?d:v}catch(_){return d}};
const save=(k,v)=>{try{localStorage.setItem(K(k),JSON.stringify(v))}catch(_){}};
const S={
  mode:load('mode','stocks'),
  sel:load('sel',{stocks:'NASDAQ:NVDA',crypto:'CRYPTO:BTCUSD'}),
  watch:load('watch',DEF_WATCH),
  hold:load('hold',[]),
  acct:load('acct',{cash:START_CASH,start:START_CASH,pos:{},orders:[]}),
  tab:load('tab','positions'),
  mv:load('mv','gainers'),
  side:'buy'
};
if(!S.watch.stocks)S.watch.stocks=DEF_WATCH.stocks.slice();if(!S.watch.crypto)S.watch.crypto=DEF_WATCH.crypto.slice();
const Q={};let scanOK=null,movers=null,moversT=0,moversSrc='';
const tradable=s=>isCrypto(s)||(/^(NASDAQ|NYSE|AMEX|CBOE):/.test(s)&&s!=='NASDAQ:IXIC');

/* ---------- formatting ---------- */
const E=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isCrypto=s=>/^CRYPTO:/.test(s);
const short=s=>{const t=String(s).split(':').pop();return isCrypto(s)?t.replace(/USD$/,''):t};
const num=(n,d)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const px=n=>{if(n==null||!isFinite(n))return '—';const a=Math.abs(n);return a>=1?num(n,2):a>=0.01?num(n,4):Number(n).toPrecision(4)};
const usd=n=>n==null||!isFinite(n)?'—':(n<0?'-$':'$')+num(Math.abs(n),2);
const sgnUsd=n=>n==null||!isFinite(n)?'—':(n>0?'+':n<0?'-':'')+'$'+num(Math.abs(n),2);
const pct=n=>n==null||!isFinite(n)?'—':(n>0?'+':'')+n.toFixed(2)+'%';
const cls=n=>n>0?'up':n<0?'dn':'fl';
const arrow=n=>n>0?'▲':n<0?'▼':'■';
const big=n=>{if(n==null||!isFinite(n))return '—';const a=Math.abs(n);return a>=1e12?num(n/1e12,2)+'T':a>=1e9?num(n/1e9,2)+'B':a>=1e6?num(n/1e6,2)+'M':a>=1e3?num(n/1e3,1)+'K':num(n,0)};
const qty=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:8});
const when=t=>new Date(t).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const last=s=>{const q=Q[s];return q&&isFinite(q.close)?q.close:null};
const delay=u=>{const m=/delayed[^0-9]*(\d+)/.exec(u||'');return m?Math.round(+m[1]/60):0};

/* ---------- quotes ---------- */
async function one(s){try{const r=await fetch(TVQ+encodeURIComponent(s)+'&fields='+F.join(',')+'&no_404=true',{cache:'no-store'});if(!r.ok)return null;const d=await r.json();if(d&&isFinite(d.close)){d.t=Date.now();Q[s]=d;return d}}catch(_){}return null}
async function scan(list){if(scanOK===false||!list.length)return false;
  try{const r=await fetch(TVSCAN,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({symbols:{tickers:list},columns:F})});
    if(!r.ok)throw 0;const j=await r.json();(j.data||[]).forEach(row=>{const d={};F.forEach((f,i)=>d[f]=row.d[i]);if(isFinite(d.close)){d.t=Date.now();Q[row.s]=d}});scanOK=true;return true}
  catch(_){scanOK=false;return false}}
const STOCKX=/^(NASDAQ|NYSE|AMEX|CBOE):/;
async function pull(list){list=[...new Set(list.filter(Boolean))];
  const st=list.filter(s=>STOCKX.test(s)),rest=list.filter(s=>!STOCKX.test(s));
  const ok=await scan(st);const per=ok?rest:list;
  for(let i=0;i<per.length;i+=8)await Promise.all(per.slice(i,i+8).map(one))}
function needed(){const a=TAPE.map(t=>t[1]).concat(S.watch.stocks,S.watch.crypto,S.hold.map(h=>h.s),Object.keys(S.acct.pos),S.acct.orders.filter(o=>o.status==='Open').map(o=>o.s),[S.sel.stocks,S.sel.crypto]);return a}

/* symbol lookup: AAPL -> NASDAQ:AAPL, sol -> CRYPTO:SOLUSD */
const RES=load('res',{});
async function resolve(raw,mode){let t=String(raw||'').trim().toUpperCase().replace(/^\$/,'');if(!t||!/^[A-Z0-9.:!-]{1,20}$/.test(t))return null;
  if(t.includes(':')){return (await one(t))?t:null}
  if(mode==='crypto'){const s='CRYPTO:'+t.replace(/[-/]?USDT?$/,'')+'USD';return (await one(s))?s:null}
  const key=t;if(RES[key]&&(await one(RES[key])))return RES[key];
  for(const x of ['NASDAQ','NYSE','AMEX','CBOE']){const s=x+':'+t;if(await one(s)){RES[key]=s;save('res',RES);return s}}
  return null}

/* ---------- practice account ---------- */
function acctValue(){let v=S.acct.cash;for(const [s,p] of Object.entries(S.acct.pos)){const l=last(s);v+=p.qty*(l!=null?l:p.cost)}return v}
function fill(o,price){const A=S.acct;const cost=o.qty*price;
  if(o.side==='buy'){if(cost>A.cash+1e-9){o.status='Rejected';o.note='Not enough practice cash';return false}
    const p=A.pos[o.s]||{qty:0,cost:0};const nq=p.qty+o.qty;p.cost=(p.qty*p.cost+cost)/nq;p.qty=nq;A.pos[o.s]=p;A.cash-=cost}
  else{const p=A.pos[o.s];if(!p||p.qty+1e-12<o.qty){o.status='Rejected';o.note='Not enough held to sell';return false}
    o.gain=(price-p.cost)*o.qty;p.qty-=o.qty;if(p.qty<1e-10)delete A.pos[o.s];A.cash+=cost}
  o.status='Filled';o.fill=price;o.ft=Date.now();return true}
function checkLimits(){let ch=false;S.acct.orders.forEach(o=>{if(o.status!=='Open')return;const l=last(o.s);if(l==null)return;
  if((o.side==='buy'&&l<=o.limit)||(o.side==='sell'&&l>=o.limit)){fill(o,o.side==='buy'?Math.min(l,o.limit):Math.max(l,o.limit));ch=true}});
  if(ch)save('acct',S.acct);return ch}

/* ---------- build ---------- */
const root=document.createElement('div');root.id='gdesk';root.setAttribute('data-clock','');root.setAttribute('aria-label','Trading desk');root.hidden=true;
root.innerHTML=`
<div class="gd-top"><div class="gd-title">Trading Desk</div>
 <div class="gd-seg" role="group" aria-label="Market"><button type="button" data-mode="stocks">Stocks</button><button type="button" data-mode="crypto">Crypto</button></div>
 <div class="gd-stat" id="gdStat" aria-live="polite">Loading quotes…</div></div>
<div class="gd-tape" id="gdTape" aria-label="Market indexes and prices"></div>
<div class="gd-grid">
 <div class="gd-pane gd-watch"><div class="gd-h">Watchlist <i id="gdWN"></i></div>
  <form class="gd-add" id="gdAdd" novalidate><label for="gdAddIn" style="position:absolute;left:-9999px">Add a ticker</label><input id="gdAddIn" autocomplete="off" maxlength="20" spellcheck="false"><button class="gd-btn" type="submit">Add</button></form>
  <div class="gd-msg" id="gdAddMsg" aria-live="polite"></div>
  <div class="gd-rows" id="gdWatch"></div></div>
 <div class="gd-pane gd-main"><div class="gd-quote" id="gdQuote"></div><div class="gd-chart" id="gdChart"></div></div>
 <div class="gd-pane gd-ticket"><div class="gd-h">Practice Order</div>
  <div class="gd-sub">Practice money only. Orders never go to a broker.</div>
  <div class="gd-seg gd-side" role="group" aria-label="Buy or sell"><button type="button" data-side="buy">Buy</button><button type="button" data-side="sell">Sell</button></div>
  <label>Symbol<span class="gd-tsym" id="gdTSym"></span></label>
  <label for="gdQty"><span id="gdQtyL">Quantity (shares)</span><input id="gdQty" type="number" min="0" step="any" inputmode="decimal"></label>
  <label for="gdType">Order type<select id="gdType"><option value="market">Market (fills at the last quoted price)</option><option value="limit">Limit (fills at your price or better)</option></select></label>
  <label for="gdLim" id="gdLimW" hidden>Limit price ($)<input id="gdLim" type="number" min="0" step="any" inputmode="decimal"></label>
  <div class="gd-est" id="gdEst"></div>
  <button type="button" class="gd-go" id="gdPlace">Place practice order</button>
  <div class="gd-msg" id="gdOMsg" aria-live="polite"></div>
  <div class="gd-cash" id="gdCash"></div></div>
</div>
<div class="gd-pane gd-lower">
 <div class="gd-tabs" role="tablist"><button type="button" data-tab="positions" role="tab">Practice Positions</button><button type="button" data-tab="orders" role="tab">Order History</button><button type="button" data-tab="holdings" role="tab">My Holdings</button><button type="button" data-tab="movers" role="tab">Market Movers</button></div>
 <div class="gd-tabbody">
  <form class="gd-form" id="gdHForm" novalidate hidden>
   <label for="gdHM">Market<select id="gdHM"><option value="stocks">Stock or ETF</option><option value="crypto">Crypto</option></select></label>
   <label for="gdHS">Symbol<input id="gdHS" autocomplete="off" maxlength="20" spellcheck="false"></label>
   <label for="gdHQ">Shares or coins<input id="gdHQ" type="number" min="0" step="any" inputmode="decimal"></label>
   <label for="gdHC">Cost per share ($)<input id="gdHC" type="number" min="0" step="any" inputmode="decimal"></label>
   <button class="gd-btn" type="submit">Add holding</button></form>
  <div class="gd-msg" id="gdHMsg" aria-live="polite" hidden></div>
  <div class="gd-mvbar" id="gdMvBar" hidden><label for="gdMv">Show</label><select id="gdMv"><option value="gainers">Biggest gainers today</option><option value="losers">Biggest losers today</option><option value="active">Most traded today</option></select><span id="gdMvSrc"></span></div>
  <div id="gdTab"></div></div>
</div>
<div class="gd-foot">Market data and practice tools only. Nothing on this desk is investment advice. Stock and index quotes are delayed; crypto prices update live. Quotes and charts from <a href="https://www.tradingview.com/" target="_blank" rel="noopener">TradingView</a>. Your watchlist, holdings and practice account are saved in this browser only. Your own accounts: <a href="https://us.etrade.com/" target="_blank" rel="noopener">E*TRADE</a> · <a href="https://www.coinbase.com/" target="_blank" rel="noopener">Coinbase</a></div>`;
const $=id=>root.querySelector('#'+id);

/* ---------- render ---------- */
function rowHTML(s,rm){const q=Q[s];const c=q?q.change:null;
  return `<div class="gd-row${S.sel[S.mode]===s?' sel':''}" role="button" tabindex="0" data-pick="${E(s)}"><div><span class="s">${E(short(s))}</span><span class="d">${E(q&&q.description||'')}</span></div>
  <div class="r num"><span class="p">${q?px(q.close):'…'}</span><span class="c ${cls(c)}">${q?arrow(c)+' '+pct(c):''}</span></div>${rm?`<button type="button" class="gd-x" data-rm="${E(s)}" aria-label="Remove ${E(short(s))} from watchlist">×</button>`:'<span></span>'}</div>`}
function rTape(){$('gdTape').innerHTML=TAPE.map(([n,s,k])=>{const q=Q[s];const c=q?q.change:null;
  return `<button type="button" data-pick="${E(s)}" title="Chart ${E(n)}"><span class="n">${E(n)}</span><span class="p num">${q?(k==='yield'?num(q.close,3)+'%':px(q.close)):'…'}</span><span class="c num ${cls(c)}">${q?arrow(c)+' '+pct(c):''}</span></button>`}).join('')}
function rWatch(){const L=S.watch[S.mode];$('gdWN').textContent=L.length+(L.length===1?' symbol':' symbols');
  $('gdWatch').innerHTML=L.length?L.map(s=>rowHTML(s,1)).join(''):'<div class="gd-empty">Your watchlist is empty. Add a ticker above.</div>'}
function rQuote(){const s=S.sel[S.mode],q=Q[s];
  if(!q){$('gdQuote').innerHTML=`<div class="gd-qh"><span class="s">${E(short(s))}</span><span class="d">Loading quote…</span></div>`;return}
  const dl=delay(q.update_mode);const rng=(a,b)=>a!=null&&b!=null?px(a)+' – '+px(b):'—';
  $('gdQuote').innerHTML=`<div class="gd-qh"><span class="s">${E(short(s))}</span><span class="d">${E(q.description||'')} · ${E(s.split(':')[0]==='CRYPTO'?'Crypto':s.split(':')[0])}</span><span class="p num">${px(q.close)}</span><span class="c num ${cls(q.change)}">${arrow(q.change)} ${q.change_abs!=null?(q.change_abs>0?'+':'')+px(q.change_abs):''} (${pct(q.change)})</span></div>
  <div class="gd-facts num"><span>Open<b>${px(q.open)}</b></span><span>Day range<b>${rng(q.low,q.high)}</b></span><span>52-wk range<b>${rng(q.price_52_week_low,q.price_52_week_high)}</b></span><span>Volume<b>${big(q.volume)}</b></span>${q.market_cap_basic?`<span>Market cap<b>$${big(q.market_cap_basic)}</b></span>`:''}<span>Quote<b>${dl?'Delayed '+dl+' min':'Live'}</b></span></div>`}
let chartSym='';
function rChart(){const s=S.sel[S.mode];if(s===chartSym)return;chartSym=s;const box=$('gdChart');box.innerHTML='';
  const c=document.createElement('div');c.className='tradingview-widget-container';c.innerHTML='<div class="tradingview-widget-container__widget"></div>';
  const sc=document.createElement('script');sc.src='https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';sc.async=true;
  sc.textContent=JSON.stringify({autosize:true,symbol:s,interval:'D',timezone:'America/New_York',theme:'dark',style:'1',locale:'en',backgroundColor:'#0F1F36',gridColor:'rgba(255,255,255,0.06)',hide_side_toolbar:true,allow_symbol_change:false,save_image:false,calendar:false,withdateranges:true,support_host:'https://www.tradingview.com'});
  c.appendChild(sc);box.appendChild(c)}
function rTicket(){const s=S.sel[S.mode];$('gdTSym').textContent=short(s)+(Q[s]&&Q[s].description?' · '+Q[s].description:'');
  $('gdQtyL').textContent=isCrypto(s)?'Quantity (coins)':'Quantity (shares)';
  root.querySelectorAll('[data-side]').forEach(b=>b.classList.toggle('on',b.dataset.side===S.side));
  const go=$('gdPlace');go.classList.toggle('buy',S.side==='buy');go.textContent=(S.side==='buy'?'Buy ':'Sell ')+short(s)+' · practice';
  const lim=$('gdType').value==='limit';$('gdLimW').hidden=!lim;
  const n=parseFloat($('gdQty').value),l=last(s),p=lim?parseFloat($('gdLim').value):l;const held=S.acct.pos[s]?S.acct.pos[s].qty:0;
  $('gdEst').innerHTML=`<span>Last price: <b class="num">${l!=null?'$'+px(l):'…'}</b></span><span>Estimated ${S.side==='buy'?'cost':'proceeds'}: <b class="num">${n>0&&p>0?usd(n*p):'—'}</b></span><span>You hold: <b class="num">${qty(held)} ${isCrypto(s)?'coins':'shares'}</b></span>`;
  const v=acctValue(),g=v-S.acct.start;
  $('gdCash').innerHTML=`<span>Practice cash</span><b class="num">${usd(S.acct.cash)}</b><span>Account value</span><b class="num">${usd(v)}</b><span>Gain since start</span><b class="num ${cls(g)}">${sgnUsd(g)}</b>`}
function rTab(){root.querySelectorAll('[data-tab]').forEach(b=>{const on=b.dataset.tab===S.tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
  $('gdHForm').hidden=$('gdHMsg').hidden=S.tab!=='holdings';$('gdMvBar').hidden=S.tab!=='movers';const T=$('gdTab');
  const lk=s=>`<button type="button" class="lk" data-pick="${E(s)}">${E(short(s))}</button>`;
  if(S.tab==='positions'){const P=Object.entries(S.acct.pos);const v=acctValue(),g=v-S.acct.start;
    T.innerHTML=`<div class="gd-sum num"><div>Account value<b>${usd(v)}</b></div><div>Practice cash<b>${usd(S.acct.cash)}</b></div><div>Gain since start<b class="${cls(g)}">${sgnUsd(g)} (${pct(g/S.acct.start*100)})</b></div><div>Started with<b>${usd(S.acct.start)}</b></div></div>`+
    (P.length?`<table class="num"><thead><tr><th>Symbol</th><th>Quantity</th><th>Avg cost</th><th>Last</th><th>Market value</th><th>Gain</th><th>Gain %</th></tr></thead><tbody>${P.map(([s,p])=>{const l=last(s);const mv=l!=null?p.qty*l:null;const gn=mv!=null?mv-p.qty*p.cost:null;
      return `<tr><td>${lk(s)}</td><td>${qty(p.qty)}</td><td>${px(p.cost)}</td><td>${px(l)}</td><td>${usd(mv)}</td><td class="${cls(gn)}">${sgnUsd(gn)}</td><td class="${cls(gn)}">${gn!=null?pct(gn/(p.qty*p.cost)*100):'—'}</td></tr>`}).join('')}</tbody></table>`:'<div class="gd-empty">No practice positions yet. Pick a symbol and place a practice order.</div>')+
    `<p style="margin:12px 0 0"><button type="button" class="gd-btn" data-act="reset">Reset practice account</button></p>`}
  else if(S.tab==='orders'){const O=S.acct.orders.slice().reverse();
    T.innerHTML=O.length?`<table class="num"><thead><tr><th>Time</th><th>Order</th><th>Quantity</th><th>Type</th><th>Fill price</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>${O.map(o=>`<tr><td>${E(when(o.t))}</td><td style="text-align:left">${o.side==='buy'?'Buy':'Sell'} ${lk(o.s)}</td><td>${qty(o.qty)}</td><td>${o.type==='limit'?'Limit $'+px(o.limit):'Market'}</td><td>${o.fill!=null?px(o.fill):'—'}</td><td>${o.fill!=null?usd(o.fill*o.qty):'—'}</td><td>${E(o.status)}${o.note?' · '+E(o.note):''}${o.gain!=null?` · <span class="${cls(o.gain)}">${sgnUsd(o.gain)}</span>`:''}</td><td>${o.status==='Open'?`<button type="button" class="gd-btn" data-cancel="${E(o.id)}">Cancel</button>`:''}</td></tr>`).join('')}</tbody></table><p class="gd-msg">Open limit orders are checked whenever this page is open.</p>`:'<div class="gd-empty">No practice orders yet.</div>'}
  else if(S.tab==='holdings'){const H=S.hold;let tv=0,td=0,tg=0,ok=0;
    const rows=H.map((h,i)=>{const q=Q[h.s],l=q?q.close:null;const v=l!=null?h.qty*l:null,d=q&&q.change_abs!=null?h.qty*q.change_abs:null,g=v!=null&&h.cost>0?v-h.qty*h.cost:null;if(v!=null){tv+=v;ok++}if(d!=null)td+=d;if(g!=null)tg+=g;
      return `<tr><td>${lk(h.s)}<span class="nm">${E(q&&q.description||'')}</span></td><td>${qty(h.qty)}</td><td>${h.cost>0?px(h.cost):'—'}</td><td>${px(l)}</td><td>${usd(v)}</td><td class="${cls(d)}">${sgnUsd(d)}</td><td class="${cls(g)}">${sgnUsd(g)}</td><td class="${cls(g)}">${g!=null?pct(g/(h.qty*h.cost)*100):'—'}</td><td><button type="button" class="gd-x" data-hrm="${i}" aria-label="Remove ${E(short(h.s))}">×</button></td></tr>`}).join('');
    T.innerHTML=H.length?`<div class="gd-sum num"><div>Total value<b>${ok?usd(tv):'—'}</b></div><div>Today<b class="${cls(td)}">${sgnUsd(td)}</b></div><div>Total gain<b class="${cls(tg)}">${sgnUsd(tg)}</b></div></div><table class="num"><thead><tr><th>Symbol</th><th>Quantity</th><th>Cost</th><th>Last</th><th>Value</th><th>Today</th><th>Gain</th><th>Gain %</th><th></th></tr></thead><tbody>${rows}</tbody></table>`:'<div class="gd-empty">Add the stocks and crypto you own to track them here. They are saved in this browser only, not on any server.</div>'}
  else{const M=movers&&movers[S.mode]&&movers[S.mode][S.mv];$('gdMv').value=S.mv;$('gdMvSrc').textContent=S.mode==='crypto'?'Among 16 large coins, last 24 hours':moversSrc;
    T.innerHTML=!M?'<div class="gd-empty">Loading market movers…</div>':M.length?`<table class="num"><thead><tr><th>Symbol</th><th>Last</th><th>Change</th><th>Volume</th></tr></thead><tbody>${M.map(s=>{const q=Q[s]||{};return `<tr><td>${lk(s)}<span class="nm">${E(q.description||'')}</span></td><td>${px(q.close)}</td><td class="${cls(q.change)}">${arrow(q.change)} ${pct(q.change)}</td><td>${big(q.volume)}</td></tr>`}).join('')}</tbody></table>`:'<div class="gd-empty">No data right now.</div>'}}
function rStat(){const qs=Object.values(Q);if(!qs.length)return;const t=Math.max(...qs.map(q=>q.t||0));
  const sd=Q['SP:SPX']?delay(Q['SP:SPX'].update_mode):0;
  $('gdStat').textContent='Updated '+new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit'})+' · Stock quotes '+(sd?'delayed '+sd+' min':'delayed')+' · Crypto live'}
function rMode(){root.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on',b.dataset.mode===S.mode));
  $('gdAddIn').placeholder=S.mode==='crypto'?'Add a coin, e.g. SOL':'Add a ticker, e.g. AAPL'}
function renderAll(){rMode();rTape();rWatch();rQuote();rChart();rTicket();rTab();rStat()}
function renderData(){rTape();rWatch();rQuote();rTicket();rTab();rStat()}

/* ---------- movers ---------- */
async function loadMovers(){if(Date.now()-moversT<60000&&movers)return;moversT=Date.now();const out={stocks:{},crypto:{}};
  let got=false;
  if(scanOK!==false){try{const q=async(sortBy,order)=>{const r=await fetch(TVSCAN,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({filter:[{left:'market_cap_basic',operation:'egreater',right:2e9},{left:'exchange',operation:'in_range',right:['NASDAQ','NYSE','AMEX']},{left:'type',operation:'in_range',right:['stock','dr']}],markets:['america'],columns:F,sort:{sortBy,sortOrder:order},range:[0,12]})});if(!r.ok)throw 0;const j=await r.json();return (j.data||[]).map(row=>{const d={};F.forEach((f,i)=>d[f]=row.d[i]);d.t=Date.now();Q[row.s]=d;return row.s})};
    [out.stocks.gainers,out.stocks.losers,out.stocks.active]=await Promise.all([q('change','desc'),q('change','asc'),q('volume','desc')]);got=true;moversSrc='U.S. stocks worth $2 billion or more'}catch(_){}}
  if(!got){await pull(BIG);const L=BIG.filter(s=>Q[s]);out.stocks.gainers=L.slice().sort((a,b)=>Q[b].change-Q[a].change).slice(0,12);out.stocks.losers=L.slice().sort((a,b)=>Q[a].change-Q[b].change).slice(0,12);out.stocks.active=L.slice().sort((a,b)=>(Q[b].volume||0)-(Q[a].volume||0)).slice(0,12);moversSrc='Among 30 large U.S. stocks'}
  await pull(COINS);const C=COINS.filter(s=>Q[s]);out.crypto.gainers=C.slice().sort((a,b)=>Q[b].change-Q[a].change).slice(0,12);out.crypto.losers=C.slice().sort((a,b)=>Q[a].change-Q[b].change).slice(0,12);out.crypto.active=C.slice().sort((a,b)=>(Q[b].volume||0)-(Q[a].volume||0)).slice(0,12);
  movers=out;rTab()}

/* ---------- actions ---------- */
function pick(s){S.mode=isCrypto(s)?'crypto':'stocks';S.sel[S.mode]=s;save('mode',S.mode);save('sel',S.sel);$('gdOMsg').textContent='';renderAll();if(!Q[s])one(s).then(renderData)}
root.addEventListener('click',e=>{const t=e.target.closest('button,[data-pick]');if(!t||!root.contains(t))return;
  if(t.dataset.rm){S.watch[S.mode]=S.watch[S.mode].filter(x=>x!==t.dataset.rm);save('watch',S.watch);rWatch();return}
  if(t.dataset.hrm!=null){S.hold.splice(+t.dataset.hrm,1);save('hold',S.hold);rTab();return}
  if(t.dataset.cancel){const o=S.acct.orders.find(x=>x.id===t.dataset.cancel);if(o&&o.status==='Open'){o.status='Canceled';save('acct',S.acct);rTab()}return}
  if(t.dataset.pick){pick(t.dataset.pick);if(innerWidth<760)$('gdQuote').scrollIntoView({block:'start',behavior:'smooth'});return}
  if(t.dataset.mode){S.mode=t.dataset.mode;save('mode',S.mode);renderAll();return}
  if(t.dataset.side){S.side=t.dataset.side;rTicket();return}
  if(t.dataset.tab){S.tab=t.dataset.tab;save('tab',S.tab);rTab();if(S.tab==='movers')loadMovers();return}
  if(t.dataset.act==='reset'){if(confirm('Reset the practice account to $100,000 in practice cash? This clears practice positions and order history.')){S.acct={cash:START_CASH,start:START_CASH,pos:{},orders:[]};save('acct',S.acct);renderData()}return}
  if(t.id==='gdPlace')place()});
root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.gd-row[data-pick]')){e.preventDefault();pick(e.target.dataset.pick)}});
['gdQty','gdLim','gdType'].forEach(id=>$(id).addEventListener('input',rTicket));
$('gdAdd').addEventListener('submit',async e=>{e.preventDefault();const m=$('gdAddMsg'),inp=$('gdAddIn');m.className='gd-msg';m.textContent='Looking up…';
  const s=await resolve(inp.value,S.mode);if(!s){m.className='gd-msg err';m.textContent='No quote found for “'+inp.value.trim()+'”.';return}
  if(!S.watch[S.mode].includes(s)){S.watch[S.mode].unshift(s);save('watch',S.watch)}inp.value='';m.textContent='';pick(s)});
$('gdHForm').addEventListener('submit',async e=>{e.preventDefault();const m=$('gdHMsg');m.className='gd-msg';const mk=$('gdHM').value,n=parseFloat($('gdHQ').value),c=parseFloat($('gdHC').value)||0;
  if(!(n>0)){m.className='gd-msg err';m.textContent='Enter how many shares or coins you own.';return}
  m.textContent='Looking up…';const s=await resolve($('gdHS').value,mk);if(!s){m.className='gd-msg err';m.textContent='No quote found for “'+$('gdHS').value.trim()+'”.';return}
  S.hold.push({s,qty:n,cost:c>0?c:0});save('hold',S.hold);['gdHS','gdHQ','gdHC'].forEach(id=>$(id).value='');m.className='gd-msg ok';m.textContent='Added '+short(s)+'.';rTab()});
$('gdMv').addEventListener('change',e=>{S.mv=e.target.value;save('mv',S.mv);rTab()});
async function place(){const m=$('gdOMsg');m.className='gd-msg';const s=S.sel[S.mode],n=parseFloat($('gdQty').value),lim=$('gdType').value==='limit',lp=parseFloat($('gdLim').value);
  if(!tradable(s)){m.className='gd-msg err';m.textContent='Indexes, yields and futures can be charted but not traded. Pick a stock, ETF or coin.';return}
  if(!(n>0)){m.className='gd-msg err';m.textContent='Enter a quantity.';return}
  if(!isCrypto(s)&&n<0.0001){m.className='gd-msg err';m.textContent='Quantity is too small.';return}
  if(lim&&!(lp>0)){m.className='gd-msg err';m.textContent='Enter a limit price.';return}
  await one(s);const l=last(s);if(l==null){m.className='gd-msg err';m.textContent='No price available right now. Try again in a moment.';return}
  const o={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),t:Date.now(),s,side:S.side,qty:n,type:lim?'limit':'market',limit:lim?lp:null,status:'Open'};
  if(!lim||(S.side==='buy'&&l<=lp)||(S.side==='sell'&&l>=lp)){fill(o,lim?(S.side==='buy'?Math.min(l,lp):Math.max(l,lp)):l)}
  else if(S.side==='buy'&&n*lp>S.acct.cash+1e-9){o.status='Rejected';o.note='Not enough practice cash'}
  else if(S.side==='sell'&&(!S.acct.pos[s]||S.acct.pos[s].qty+1e-12<n)){o.status='Rejected';o.note='Not enough held to sell'}
  S.acct.orders.push(o);if(S.acct.orders.length>500)S.acct.orders=S.acct.orders.slice(-500);save('acct',S.acct);
  m.className='gd-msg '+(o.status==='Rejected'?'err':'ok');
  m.textContent=o.status==='Filled'?`Practice order filled: ${o.side==='buy'?'bought':'sold'} ${qty(n)} ${short(s)} at $${px(o.fill)}.`:o.status==='Open'?`Practice limit order placed for ${qty(n)} ${short(s)} at $${px(lp)}.`:'Order not placed: '+o.note+'.';
  if(o.status!=='Rejected'){$('gdQty').value=''}renderData()}

/* ---------- placement: top of the front page only ---------- */
function front(){try{return STATE.view==='front'}catch(_){return !new URLSearchParams(location.search).has('story')}}
let lastH=0;
function placeDesk(){const w=document.querySelector('.wrap');if(!w)return;const tgt=document.getElementById('main27')||document.getElementById('view');
  if(tgt&&tgt.parentNode===w&&root.nextElementSibling!==tgt)w.insertBefore(root,tgt);
  const f=front();if(root.hidden===f){root.hidden=!f;if(f){renderAll();refresh()}}}
/* tell the page's side columns when the desk's height changes, so they line up with the news below it */
new ResizeObserver(()=>{const h=root.offsetHeight;if(Math.abs(h-lastH)<2)return;lastH=h;const w=root.parentNode;if(!w)return;const c=document.createComment('gd');w.appendChild(c);setTimeout(()=>c.remove(),0)}).observe(root);

let busy=false;
async function refresh(){if(busy||root.hidden||document.hidden)return;busy=true;try{await pull(needed());if(checkLimits())rTab();renderData()}finally{busy=false}}
function start(){placeDesk();setInterval(placeDesk,400);setInterval(refresh,15000);setInterval(()=>{if(!root.hidden&&!document.hidden&&S.tab==='movers')loadMovers()},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  if(new URLSearchParams(location.search).has('deskdebug'))setInterval(()=>{$('gdStat').textContent+=' · scan:'+scanOK+' · quotes:'+Object.keys(Q).length},5000)}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
})();
