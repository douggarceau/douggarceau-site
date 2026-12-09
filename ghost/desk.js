/* Ghost Wealth Systems: Trading Desk at the top of the front page.
   Quotes: TradingView's public scanner (no key). Charts: TradingView's embeddable chart.
   Watchlists, holdings, price alerts and the practice account are kept in this browser (localStorage).
   Practice orders use practice money only. Nothing here connects to a broker or a bank.
   Every number shown comes from the quote feed; alerts are generated only from real quote moves. */
(()=>{'use strict';
if(window.__gdesk)return;window.__gdesk=1;

const TVQ='https://scanner.tradingview.com/symbol?symbol=';
const TVSCAN='https://scanner.tradingview.com/america/scan';
const F=['close','change','change_abs','description','high','low','open','volume','market_cap_basic','price_52_week_high','price_52_week_low','update_mode'];
const START_CASH=100000;
const TAPE=[['S&P 500','SP:SPX','idx'],['Dow Jones','DJ:DJI','idx'],['Nasdaq','NASDAQ:IXIC','idx'],['Russell 2000','TVC:RUT','idx'],['VIX','TVC:VIX','vix'],['10-Yr Yield','TVC:US10Y','yield'],['Bitcoin','CRYPTO:BTCUSD'],['Ether','CRYPTO:ETHUSD'],['Gold','TVC:GOLD','cmd'],['Crude Oil','NYMEX:CL1!','cmd']];
const SECT=[['Technology','AMEX:XLK'],['Communication','AMEX:XLC'],['Consumer Disc.','AMEX:XLY'],['Financials','AMEX:XLF'],['Health Care','AMEX:XLV'],['Industrials','AMEX:XLI'],['Energy','AMEX:XLE'],['Materials','AMEX:XLB'],['Consumer Staples','AMEX:XLP'],['Utilities','AMEX:XLU'],['Real Estate','AMEX:XLRE']];
const DEF_WATCH={stocks:['NASDAQ:NVDA','NASDAQ:AAPL','NASDAQ:MSFT','NASDAQ:TSLA','NASDAQ:AMZN','NASDAQ:GOOGL','NASDAQ:META','NASDAQ:AVGO','AMEX:SPY','NASDAQ:QQQ'],
  crypto:['CRYPTO:BTCUSD','CRYPTO:ETHUSD','CRYPTO:SOLUSD','CRYPTO:XRPUSD','CRYPTO:DOGEUSD','CRYPTO:ADAUSD','CRYPTO:LINKUSD','CRYPTO:AVAXUSD']};
const BIG=['NASDAQ:NVDA','NASDAQ:AAPL','NASDAQ:MSFT','NASDAQ:AMZN','NASDAQ:GOOGL','NASDAQ:META','NASDAQ:AVGO','NASDAQ:TSLA','NYSE:JPM','NYSE:V','NYSE:MA','NYSE:UNH','NYSE:XOM','NYSE:LLY','NYSE:WMT','NASDAQ:COST','NASDAQ:NFLX','NASDAQ:AMD','NYSE:ORCL','NYSE:CRM','NASDAQ:ADBE','NASDAQ:INTC','NASDAQ:PLTR','NASDAQ:COIN','NASDAQ:MSTR','NYSE:UBER','NYSE:DIS','NYSE:BA','NYSE:KO','NASDAQ:PEP'];
const COINS=['BTC','ETH','SOL','XRP','DOGE','ADA','AVAX','LINK','DOT','LTC','BCH','SHIB','UNI','XLM','AAVE','NEAR'].map(c=>'CRYPTO:'+c+'USD');
/* NYSE full-day closures, 2026-2027 */
const HOLI=['2026-12-25','2027-01-01','2027-01-18','2027-02-15','2027-03-26','2027-05-31','2027-06-18','2027-07-05','2027-09-06','2027-11-25','2027-12-24'];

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
  palert:load('palert',[]),
  tab:load('tab','positions'),
  mv:load('mv','gainers'),
  side:'buy'
};
if(!S.watch.stocks)S.watch.stocks=DEF_WATCH.stocks.slice();if(!S.watch.crypto)S.watch.crypto=DEF_WATCH.crypto.slice();
const Q={};let scanOK=null,scanFailAt=0,movers=null,moversT=0,moversSrc='',lastOK=0,lastFail=0,unseen=0,pauseTill=0,fails=0,cacheT=0;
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
const hm=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'});
const last=s=>{const q=Q[s];return q&&isFinite(q.close)?q.close:null};
const delay=u=>{const m=/delayed[^0-9]*(\d+)/.exec(u||'');return m?Math.round(+m[1]/60):0};
const fresh=q=>q&&q.tk&&Date.now()-q.tk<1600?(q.tick>0?' fu':' fd'):'';
const nameOf=s=>{const t=TAPE.find(x=>x[1]===s)||SECT.find(x=>x[1]===s);return t?t[0]:short(s)};
const rangeBar=q=>{if(!q||!(q.high>q.low))return '';const p=Math.max(0,Math.min(100,(q.close-q.low)/(q.high-q.low)*100));return `<i class="rb" title="Where the price sits in today's range"><i style="left:${p.toFixed(1)}%"></i></i>`};
function nyParts(d=new Date()){const o={};new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',weekday:'short',hour12:false}).formatToParts(d).forEach(p=>o[p.type]=p.value);return o}
const nyDate=()=>{const p=nyParts();return p.year+'-'+p.month+'-'+p.day};
/* last prices seen, kept 12 hours, so a slow or busy feed still shows real numbers with their time */
(()=>{const c=load('qc',null);if(c&&c.t&&c.d===nyDate()&&Date.now()-c.t<432e5&&c.q){Object.assign(Q,c.q);cacheT=c.t}})();
function saveQ(){const q={};for(const k in Q){const d=Q[k];if(d&&d.t>cacheT){const o=Object.assign({},d);delete o.tick;delete o.tk;q[k]=o}}if(Object.keys(q).length)save('qc',{t:lastOK,d:nyDate(),q:Object.assign({},(load('qc',{}).d===nyDate()&&load('qc',{}).q)||{},q)})}

/* ---------- quotes ---------- */
function put(s,d){const old=Q[s];d.t=Date.now();if(old&&isFinite(old.close)&&d.close!==old.close){d.tick=d.close>old.close?1:-1;d.tk=d.t}else if(old){d.tick=old.tick;d.tk=old.tk}Q[s]=d}
async function one(s){try{const r=await fetch(TVQ+encodeURIComponent(s)+'&fields='+F.join(',')+'&no_404=true',{cache:'no-store'});if(!r.ok)throw 0;const d=await r.json();lastOK=Date.now();if(d&&isFinite(d.close)){put(s,d);return d}}catch(_){lastFail=Date.now()}return null}
async function scan(list){if(!list.length||(scanOK===false&&Date.now()-scanFailAt<60000))return false;
  try{const r=await fetch(TVSCAN,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({symbols:{tickers:list},columns:F})});
    if(!r.ok)throw 0;const j=await r.json();(j.data||[]).forEach(row=>{const d={};F.forEach((f,i)=>d[f]=row.d[i]);if(isFinite(d.close))put(row.s,d)});scanOK=true;lastOK=Date.now();return true}
  catch(_){scanOK=false;scanFailAt=Date.now();lastFail=Date.now();return false}}
const STOCKX=/^(NASDAQ|NYSE|AMEX|CBOE):/;
async function pull(list){if(Date.now()<pauseTill)return;list=[...new Set(list.filter(Boolean))];const before=lastOK;
  const st=list.filter(s=>STOCKX.test(s)),rest=list.filter(s=>!STOCKX.test(s));
  const ok=await scan(st);const per=ok?rest:list;
  for(let i=0;i<per.length;i+=6){await Promise.all(per.slice(i,i+6).map(one));if(lastFail>lastOK&&lastOK===before)break}
  if(lastOK>before){fails=0;pauseTill=0;saveQ()}else{fails++;pauseTill=Date.now()+Math.min(300000,15000*2**Math.min(fails,5))}}
/* only ask the feed for what is on screen or owned, to keep the request count low */
function needed(){const cr=S.mode==='crypto';return TAPE.map(t=>t[1]).concat(cr?S.watch.crypto.concat(COINS.slice(0,12)):SECT.map(t=>t[1]).concat(S.watch.stocks),S.hold.map(h=>h.s),Object.keys(S.acct.pos),S.acct.orders.filter(o=>o.status==='Open').map(o=>o.s),S.palert.filter(a=>!a.hit).map(a=>a.s),[S.sel[S.mode]])}
function neededCrypto(){return S.mode==='crypto'?[S.sel.crypto]:[]}

/* symbol lookup: AAPL -> NASDAQ:AAPL, sol -> CRYPTO:SOLUSD */
const RES=load('res',{});
async function resolve(raw,mode){let t=String(raw||'').trim().toUpperCase().replace(/^\$/,'');if(!t||!/^[A-Z0-9.:!-]{1,20}$/.test(t))return null;
  if(t.includes(':')){return (await one(t))?t:null}
  if(mode==='crypto'){const s='CRYPTO:'+t.replace(/[-/]?USDT?$/,'')+'USD';return (await one(s))?s:null}
  const key=t;if(RES[key]&&(await one(RES[key])))return RES[key];
  for(const x of ['NASDAQ','NYSE','AMEX','CBOE']){const s=x+':'+t;if(await one(s)){RES[key]=s;save('res',RES);return s}}
  return null}

/* ---------- market session (New York time) ---------- */
function session(){const p=nyParts();const d=p.year+'-'+p.month+'-'+p.day;const m=(+p.hour%24)*60+ +p.minute;
  if(p.weekday==='Sat'||p.weekday==='Sun')return ['closed','U.S. market closed · weekend'];
  if(HOLI.includes(d))return ['closed','U.S. market closed · holiday'];
  if(m>=570&&m<960)return ['open','U.S. market open'];
  if(m>=240&&m<570)return ['pre','Pre-market'];
  if(m>=960&&m<1200)return ['post','After hours'];
  return ['closed','U.S. market closed']}

/* ---------- alerts: real moves only ---------- */
/* Move alerts fire the first time a symbol's change for the day crosses a step, and are kept for the day. */
let AL=load('alerts',{d:'',list:[],lvl:{}});
function dayReset(){const d=nyDate();if(AL.d!==d){AL={d,list:[],lvl:{}};save('alerts',AL)}}
function steps(s,kind){if(kind==='idx')return [1,1.5,2,3,4,5];if(kind==='vix')return [5,10,15,20,30];if(kind==='yield'||kind==='cmd')return [2,3,5,8];if(kind==='sect')return [1.5,2.5,4];if(isCrypto(s))return [5,8,12,20];return [3,5,8,10,15,20]}
function kindOf(s){const t=TAPE.find(x=>x[1]===s);if(t)return t[2]||'';if(SECT.some(x=>x[1]===s))return 'sect';return ''}
function addAlert(a){a.t=Date.now();a.id=a.t.toString(36)+Math.random().toString(36).slice(2,5);AL.list.unshift(a);if(AL.list.length>80)AL.list.length=80;save('alerts',AL);unseen++;return a}
function scanAlerts(quiet){dayReset();const watched=new Set(TAPE.map(t=>t[1]).concat(SECT.map(t=>t[1]),S.watch.stocks,S.watch.crypto,S.hold.map(h=>h.s),Object.keys(S.acct.pos)));
  const got=[];
  watched.forEach(s=>{const q=Q[s];if(!q||!isFinite(q.change))return;const k=kindOf(s);const a=Math.abs(q.change);const sv=steps(s,k);const st=sv.filter(x=>a>=x);const lv=st.length?st[st.length-1]:0;const key=s+(q.change<0?'-':'+');
    if(lv&&lv>(AL.lvl[key]||0)){AL.lvl[key]=lv;const urg=lv>=sv[2]?3:lv>=sv[1]?2:1;
      got.push(addAlert({kind:'move',s,ch:q.change,price:q.close,urg,txt:`${nameOf(s)} ${q.change<0?'down':'up'} ${Math.abs(q.change).toFixed(2)}% ${isCrypto(s)?'in 24 hours':'today'}`}))}});
  /* price alerts set by the user */
  S.palert.forEach(p=>{if(p.hit)return;const l=last(p.s);if(l==null)return;if((p.dir==='above'&&l>=p.price)||(p.dir==='below'&&l<=p.price)){p.hit=Date.now();
    got.push(addAlert({kind:'price',s:p.s,ch:Q[p.s].change,price:l,urg:3,txt:`${short(p.s)} ${p.dir==='above'?'rose above':'fell below'} your alert price of $${px(p.price)}`}))}});
  if(got.length){save('alerts',AL);save('palert',S.palert)}
  if(!quiet)got.forEach(a=>toast(a));else unseen=0;
  return got.length}

/* ---------- practice account ---------- */
function acctValue(){let v=S.acct.cash;for(const [s,p] of Object.entries(S.acct.pos)){const l=last(s);v+=p.qty*(l!=null?l:p.cost)}return v}
function fill(o,price){const A=S.acct;const cost=o.qty*price;
  if(o.side==='buy'){if(cost>A.cash+1e-9){o.status='Rejected';o.note='Not enough practice cash';return false}
    const p=A.pos[o.s]||{qty:0,cost:0};const nq=p.qty+o.qty;p.cost=(p.qty*p.cost+cost)/nq;p.qty=nq;A.pos[o.s]=p;A.cash-=cost}
  else{const p=A.pos[o.s];if(!p||p.qty+1e-12<o.qty){o.status='Rejected';o.note='Not enough held to sell';return false}
    o.gain=(price-p.cost)*o.qty;p.qty-=o.qty;if(p.qty<1e-10)delete A.pos[o.s];A.cash+=cost}
  o.status='Filled';o.fill=price;o.ft=Date.now();return true}
function checkLimits(){let ch=false;S.acct.orders.forEach(o=>{if(o.status!=='Open')return;const l=last(o.s);if(l==null)return;
  if((o.side==='buy'&&l<=o.limit)||(o.side==='sell'&&l>=o.limit)){if(fill(o,o.side==='buy'?Math.min(l,o.limit):Math.max(l,o.limit)))toast(addAlert({kind:'fill',s:o.s,urg:2,ch:0,price:o.fill,txt:`Practice limit order filled: ${o.side==='buy'?'bought':'sold'} ${qty(o.qty)} ${short(o.s)} at $${px(o.fill)}`}));ch=true}});
  if(ch)save('acct',S.acct);return ch}

/* ---------- build ---------- */
const root=document.createElement('div');root.id='gdesk';root.setAttribute('data-clock','');root.setAttribute('aria-label','Trading desk');root.hidden=true;
root.innerHTML=`
<div class="gd-top"><div class="gd-brand"><i class="led" id="gdFeed" title="Quote feed status"></i><b>Trading Desk</b><span class="gd-feedt" id="gdFeedT">Connecting</span></div>
 <div class="gd-clocks num" id="gdClocks" aria-label="World clocks"></div>
 <div class="gd-mkt" id="gdMkt"><i class="led"></i><span></span></div>
 <div class="gd-seg" role="group" aria-label="Market"><button type="button" data-mode="stocks">Stocks</button><button type="button" data-mode="crypto">Crypto</button></div>
 <i class="gd-sweep" aria-hidden="true"></i></div>
<div class="gd-tape" aria-label="Market indexes and prices"><div class="gd-track" id="gdTrack"></div></div>
<div class="gd-alerts" id="gdAlerts" aria-label="Market alerts today"><div class="gd-al-h"><i class="led red"></i><b>Market Alerts</b><span id="gdAlN"></span></div><div class="gd-al-list" id="gdAlList"></div></div>
<div class="gd-heat gd-pane"><div class="gd-h" id="gdHeatH"></div><div class="gd-heat-g num" id="gdHeat"></div></div>
<div class="gd-grid">
 <div class="gd-pane gd-watch"><div class="gd-h">Watchlist <i id="gdWN"></i></div>
  <form class="gd-add" id="gdAdd" novalidate><label for="gdAddIn" class="gd-sr">Add a ticker</label><input id="gdAddIn" autocomplete="off" maxlength="20" spellcheck="false"><button class="gd-btn" type="submit">Add</button></form>
  <div class="gd-msg" id="gdAddMsg" aria-live="polite"></div>
  <div class="gd-rows" id="gdWatch"></div></div>
 <div class="gd-pane gd-main"><div class="gd-quote" id="gdQuote"></div>
  <form class="gd-palert" id="gdPA" novalidate><span class="gd-pal-l">Price alert</span><label for="gdPAd" class="gd-sr">When the price</label><select id="gdPAd"><option value="above">Rises above</option><option value="below">Falls below</option></select><label for="gdPAp" class="gd-sr">Price</label><input id="gdPAp" type="number" min="0" step="any" inputmode="decimal" placeholder="Price $"><button class="gd-btn" type="submit">Set alert</button><span class="gd-msg" id="gdPAm" aria-live="polite"></span></form>
  <div class="gd-chart" id="gdChart"></div></div>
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
  <div class="gd-cash num" id="gdCash"></div></div>
</div>
<div class="gd-pane gd-lower">
 <div class="gd-tabs" role="tablist"><button type="button" data-tab="positions" role="tab">Practice Positions</button><button type="button" data-tab="orders" role="tab">Order History</button><button type="button" data-tab="holdings" role="tab">My Holdings</button><button type="button" data-tab="movers" role="tab">Market Movers</button><button type="button" data-tab="alerts" role="tab">Alerts <i class="gd-badge" id="gdBadge" hidden></i></button></div>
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
<div class="gd-foot">Market data and practice tools only. Nothing on this desk is investment advice. Stock and index quotes are delayed; crypto prices update live. Alerts are recorded from real quote moves while this page is open. Quotes and charts from <a href="https://www.tradingview.com/" target="_blank" rel="noopener">TradingView</a>. Your watchlist, holdings, alerts and practice account are saved in this browser only. Your own accounts: <a href="https://us.etrade.com/" target="_blank" rel="noopener">E*TRADE</a> · <a href="https://www.coinbase.com/" target="_blank" rel="noopener">Coinbase</a></div>
<div class="gd-toasts" id="gdToasts" aria-live="assertive"></div>`;
const $=id=>root.querySelector('#'+id);

/* ---------- render ---------- */
function rowHTML(s,rm){const q=Q[s];const c=q?q.change:null;
  return `<div class="gd-row${S.sel[S.mode]===s?' sel':''}" role="button" tabindex="0" data-pick="${E(s)}"><div class="l"><span class="s">${E(short(s))}</span><span class="d">${E(q&&q.description||'')}</span>${rangeBar(q)}</div>
  <div class="r num"><span class="p${fresh(q)}">${q?px(q.close):'…'}</span><span class="c ${cls(c)}">${q?arrow(c)+' '+pct(c):''}</span></div>${rm?`<button type="button" class="gd-x" data-rm="${E(s)}" aria-label="Remove ${E(short(s))} from watchlist">×</button>`:'<span></span>'}</div>`}
let trackSig='';
function tapeList(){return [...new Set(TAPE.map(t=>t[1]).concat(S.watch.stocks.slice(0,8),S.watch.crypto.slice(0,6)))]}
function rTape(){const L=tapeList(),sig=L.join(',');const tr=$('gdTrack');
  if(sig!==trackSig){trackSig=sig;const item=(s,dup)=>`<button type="button" data-pick="${E(s)}"${dup?' tabindex="-1" aria-hidden="true"':''} data-tq="${E(s)}"><span class="n">${E(nameOf(s))}</span><span class="p num"></span><span class="c num"></span></button>`;
    tr.innerHTML=L.map(s=>item(s)).join('')+L.map(s=>item(s,1)).join('');tr.style.animationDuration=Math.max(40,L.length*4.5)+'s'}
  tr.querySelectorAll('[data-tq]').forEach(b=>{const s=b.dataset.tq,q=Q[s];if(!q)return;const k=(TAPE.find(x=>x[1]===s)||[])[2];
    const p=b.querySelector('.p'),c=b.querySelector('.c');const pv=k==='yield'?num(q.close,3)+'%':px(q.close);
    if(p.textContent!==pv){const had=p.textContent!=='';p.textContent=pv;if(had&&q.tk&&Date.now()-q.tk<1600){p.classList.remove('fu','fd');void p.offsetWidth;p.classList.add(q.tick>0?'fu':'fd')}}
    c.textContent=arrow(q.change)+' '+pct(q.change);c.className='c num '+cls(q.change)})}
function heatColor(ch,cap){if(ch==null||!isFinite(ch))return 'background:#0B1424';const a=Math.min(1,Math.abs(ch)/cap);const base=ch>=0?'25,212,106':'255,59,59';return `background:rgba(${base},${(0.12+a*0.55).toFixed(2)});box-shadow:0 0 ${Math.round(4+a*16)}px rgba(${base},${(a*0.45).toFixed(2)})`}
function rHeat(){const cr=S.mode==='crypto';const L=cr?COINS.slice(0,12).map(s=>[short(s),s]):SECT;
  $('gdHeatH').innerHTML=cr?'Crypto Heat Map <i>last 24 hours · live</i>':'S&amp;P 500 Sectors <i>sector ETFs · today</i>';
  $('gdHeat').innerHTML=L.map(([n,s])=>{const q=Q[s];const c=q?q.change:null;return `<button type="button" data-pick="${E(s)}" style="${heatColor(c,cr?6:2.5)}" title="${E(n)}: ${q?pct(c):'loading'}"><span class="n">${E(n)}</span><span class="c${fresh(q)}">${q?pct(c):'…'}</span><span class="t">${E(short(s))}</span></button>`}).join('')}
function rAlerts(){dayReset();const L=AL.list;const now=Date.now();
  $('gdAlN').textContent=L.length?L.length+' today':'';
  $('gdAlList').innerHTML=L.length?L.slice(0,14).map(a=>`<button type="button" class="al u${a.urg}${now-a.t<90000?' new':''} ${a.ch<0?'neg':a.ch>0?'pos':'neu'}" data-pick="${E(a.s)}"><span class="tm num">${E(hm(a.t))}</span><span class="tx">${E(a.txt)}</span>${a.price!=null?`<span class="pr num">$${px(a.price)}</span>`:''}</button>`).join(''):'<span class="al-empty">Watching the market. Big moves in indexes, sectors, your watchlist and your holdings will appear here as they happen today.</span>';
  const b=$('gdBadge');b.hidden=!unseen;b.textContent=unseen}
function rWatch(){const L=S.watch[S.mode];$('gdWN').textContent=L.length+(L.length===1?' symbol':' symbols');
  $('gdWatch').innerHTML=L.length?L.map(s=>rowHTML(s,1)).join(''):'<div class="gd-empty">Your watchlist is empty. Add a ticker above.</div>'}
function rQuote(){const s=S.sel[S.mode],q=Q[s];
  if(!q){$('gdQuote').innerHTML=`<div class="gd-qh"><span class="s">${E(short(s))}</span><span class="d">Loading quote…</span></div>`;return}
  const dl=delay(q.update_mode);const rng=(a,b)=>a!=null&&b!=null?px(a)+' – '+px(b):'—';const ex=s.split(':')[0];
  $('gdQuote').innerHTML=`<div class="gd-qh"><span class="s">${E(short(s))}</span><span class="d">${E(q.description||'')} · ${E(ex==='CRYPTO'?'Crypto':ex)}</span><span class="lv"><i class="led ${dl?'blue':'green'}"></i>${dl?'Delayed '+dl+' min':'Live'}</span><span class="p num${fresh(q)}">${px(q.close)}</span><span class="c num ${cls(q.change)}">${arrow(q.change)} ${q.change_abs!=null?(q.change_abs>0?'+':'')+px(q.change_abs):''} (${pct(q.change)})</span></div>
  <div class="gd-facts num"><span>Open<b>${px(q.open)}</b></span><span>Day range<b>${rng(q.low,q.high)}</b></span><span>52-wk range<b>${rng(q.price_52_week_low,q.price_52_week_high)}</b></span><span>Volume<b>${big(q.volume)}</b></span>${q.market_cap_basic?`<span>Market cap<b>$${big(q.market_cap_basic)}</b></span>`:''}</div>${rangeBar(q)}`}
let chartSym='';
function rChart(){const s=S.sel[S.mode];if(s===chartSym)return;chartSym=s;const box=$('gdChart');box.innerHTML='';
  const c=document.createElement('div');c.className='tradingview-widget-container';c.innerHTML='<div class="tradingview-widget-container__widget"></div>';
  const sc=document.createElement('script');sc.src='https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';sc.async=true;
  sc.textContent=JSON.stringify({autosize:true,symbol:s,interval:'D',timezone:'America/New_York',theme:'dark',style:'1',locale:'en',backgroundColor:'#060B15',gridColor:'rgba(255,255,255,0.05)',hide_side_toolbar:true,allow_symbol_change:false,save_image:false,calendar:false,withdateranges:true,support_host:'https://www.tradingview.com'});
  c.appendChild(sc);box.appendChild(c)}
function rTicket(){const s=S.sel[S.mode];$('gdTSym').textContent=short(s)+(Q[s]&&Q[s].description?' · '+Q[s].description:'');
  $('gdQtyL').textContent=isCrypto(s)?'Quantity (coins)':'Quantity (shares)';
  root.querySelectorAll('[data-side]').forEach(b=>b.classList.toggle('on',b.dataset.side===S.side));
  const go=$('gdPlace');go.classList.toggle('buy',S.side==='buy');go.textContent=tradable(s)?(S.side==='buy'?'Buy ':'Sell ')+short(s)+' · practice':'Pick a stock, ETF or coin';
  const lim=$('gdType').value==='limit';$('gdLimW').hidden=!lim;
  const n=parseFloat($('gdQty').value),l=last(s),p=lim?parseFloat($('gdLim').value):l;const held=S.acct.pos[s]?S.acct.pos[s].qty:0;
  $('gdEst').innerHTML=`<span>Last price <b class="num">${l!=null?'$'+px(l):'…'}</b></span><span>Estimated ${S.side==='buy'?'cost':'proceeds'} <b class="num">${n>0&&p>0?usd(n*p):'—'}</b></span><span>You hold <b class="num">${qty(held)} ${isCrypto(s)?'coins':'shares'}</b></span>`;
  const v=acctValue(),g=v-S.acct.start;
  $('gdCash').innerHTML=`<span>Practice cash</span><b>${usd(S.acct.cash)}</b><span>Account value</span><b>${usd(v)}</b><span>Gain since start</span><b class="${cls(g)}">${sgnUsd(g)}</b>`}
function rTab(){root.querySelectorAll('[data-tab]').forEach(b=>{const on=b.dataset.tab===S.tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
  $('gdHForm').hidden=$('gdHMsg').hidden=S.tab!=='holdings';$('gdMvBar').hidden=S.tab!=='movers';const T=$('gdTab');
  const lk=s=>`<button type="button" class="lk" data-pick="${E(s)}">${E(short(s))}</button>`;
  if(S.tab==='positions'){const P=Object.entries(S.acct.pos);const v=acctValue(),g=v-S.acct.start;
    T.innerHTML=`<div class="gd-sum num"><div>Account value<b>${usd(v)}</b></div><div>Practice cash<b>${usd(S.acct.cash)}</b></div><div>Gain since start<b class="${cls(g)}">${sgnUsd(g)} (${pct(g/S.acct.start*100)})</b></div><div>Started with<b>${usd(S.acct.start)}</b></div></div>`+
    (P.length?`<table class="num"><thead><tr><th>Symbol</th><th>Quantity</th><th>Avg cost</th><th>Last</th><th>Market value</th><th>Gain</th><th>Gain %</th></tr></thead><tbody>${P.map(([s,p])=>{const l=last(s);const mv=l!=null?p.qty*l:null;const gn=mv!=null?mv-p.qty*p.cost:null;
      return `<tr><td>${lk(s)}</td><td>${qty(p.qty)}</td><td>${px(p.cost)}</td><td class="${fresh(Q[s]).trim()}">${px(l)}</td><td>${usd(mv)}</td><td class="${cls(gn)}">${sgnUsd(gn)}</td><td class="${cls(gn)}">${gn!=null?pct(gn/(p.qty*p.cost)*100):'—'}</td></tr>`}).join('')}</tbody></table>`:'<div class="gd-empty">No practice positions yet. Pick a symbol and place a practice order.</div>')+
    `<p style="margin:12px 0 0"><button type="button" class="gd-btn" data-act="reset">Reset practice account</button></p>`}
  else if(S.tab==='orders'){const O=S.acct.orders.slice().reverse();
    T.innerHTML=O.length?`<table class="num"><thead><tr><th>Time</th><th>Order</th><th>Quantity</th><th>Type</th><th>Fill price</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>${O.map(o=>`<tr><td>${E(when(o.t))}</td><td style="text-align:left">${o.side==='buy'?'Buy':'Sell'} ${lk(o.s)}</td><td>${qty(o.qty)}</td><td>${o.type==='limit'?'Limit $'+px(o.limit):'Market'}</td><td>${o.fill!=null?px(o.fill):'—'}</td><td>${o.fill!=null?usd(o.fill*o.qty):'—'}</td><td>${E(o.status)}${o.note?' · '+E(o.note):''}${o.gain!=null?` · <span class="${cls(o.gain)}">${sgnUsd(o.gain)}</span>`:''}</td><td>${o.status==='Open'?`<button type="button" class="gd-btn" data-cancel="${E(o.id)}">Cancel</button>`:''}</td></tr>`).join('')}</tbody></table><p class="gd-msg">Open limit orders are checked whenever this page is open.</p>`:'<div class="gd-empty">No practice orders yet.</div>'}
  else if(S.tab==='holdings'){const H=S.hold;let tv=0,td=0,tg=0,ok=0;
    const rows=H.map((h,i)=>{const q=Q[h.s],l=q?q.close:null;const v=l!=null?h.qty*l:null,d=q&&q.change_abs!=null?h.qty*q.change_abs:null,g=v!=null&&h.cost>0?v-h.qty*h.cost:null;if(v!=null){tv+=v;ok++}if(d!=null)td+=d;if(g!=null)tg+=g;
      return `<tr><td>${lk(h.s)}<span class="nm">${E(q&&q.description||'')}</span></td><td>${qty(h.qty)}</td><td>${h.cost>0?px(h.cost):'—'}</td><td class="${fresh(q).trim()}">${px(l)}</td><td>${usd(v)}</td><td class="${cls(d)}">${sgnUsd(d)}</td><td class="${cls(g)}">${sgnUsd(g)}</td><td class="${cls(g)}">${g!=null?pct(g/(h.qty*h.cost)*100):'—'}</td><td><button type="button" class="gd-x" data-hrm="${i}" aria-label="Remove ${E(short(h.s))}">×</button></td></tr>`}).join('');
    T.innerHTML=H.length?`<div class="gd-sum num"><div>Total value<b>${ok?usd(tv):'—'}</b></div><div>Today<b class="${cls(td)}">${sgnUsd(td)}</b></div><div>Total gain<b class="${cls(tg)}">${sgnUsd(tg)}</b></div></div><table class="num"><thead><tr><th>Symbol</th><th>Quantity</th><th>Cost</th><th>Last</th><th>Value</th><th>Today</th><th>Gain</th><th>Gain %</th><th></th></tr></thead><tbody>${rows}</tbody></table>`:'<div class="gd-empty">Add the stocks and crypto you own to track them here. They are saved in this browser only, not on any server.</div>'}
  else if(S.tab==='movers'){const M=movers&&movers[S.mode]&&movers[S.mode][S.mv];$('gdMv').value=S.mv;$('gdMvSrc').textContent=S.mode==='crypto'?'Among 16 large coins, last 24 hours':moversSrc;
    T.innerHTML=!M?'<div class="gd-empty">Loading market movers…</div>':M.length?`<table class="num"><thead><tr><th>Symbol</th><th>Last</th><th>Change</th><th>Volume</th></tr></thead><tbody>${M.map(s=>{const q=Q[s]||{};return `<tr><td>${lk(s)}<span class="nm">${E(q.description||'')}</span></td><td>${px(q.close)}</td><td class="${cls(q.change)}">${arrow(q.change)} ${pct(q.change)}</td><td>${big(q.volume)}</td></tr>`}).join('')}</tbody></table>`:'<div class="gd-empty">No data right now.</div>'}
  else{unseen=0;const P=S.palert;
    T.innerHTML=`<div class="gd-h gd-h2">Your price alerts <i>set them from the quote panel above</i></div>`+(P.length?`<table class="num"><thead><tr><th>Symbol</th><th>Condition</th><th>Last</th><th>Status</th><th></th></tr></thead><tbody>${P.map((p,i)=>`<tr><td>${lk(p.s)}</td><td>${p.dir==='above'?'Rises above':'Falls below'} $${px(p.price)}</td><td>${px(last(p.s))}</td><td>${p.hit?'<span class="up">Triggered '+E(when(p.hit))+'</span>':'<i class="led green"></i> Watching'}</td><td><button type="button" class="gd-x" data-parm="${i}" aria-label="Delete alert">×</button></td></tr>`).join('')}</tbody></table>`:'<div class="gd-empty">No price alerts yet.</div>')+
    `<div class="gd-h gd-h2">Today's market alerts <i>${AL.list.length}</i></div>`+(AL.list.length?`<table class="num"><thead><tr><th>Time (ET)</th><th>Alert</th><th>Price</th></tr></thead><tbody>${AL.list.map(a=>`<tr><td>${E(hm(a.t))}</td><td style="text-align:left"><span class="${a.ch<0?'dn':a.ch>0?'up':''}">${E(a.txt)}</span></td><td>${a.price!=null?'$'+px(a.price):''}</td></tr>`).join('')}</tbody></table>`:'<div class="gd-empty">No big moves recorded yet today.</div>');
    const b=$('gdBadge');b.hidden=true}}
function rStat(){const ok=lastOK&&Date.now()-lastOK<60000&&!(lastFail>lastOK);const led=$('gdFeed');led.className='led '+(ok?'green':lastOK||lastFail?'red':'blue');
  const n=Object.keys(Q).length;$('gdFeedT').textContent=ok?'Feed live · '+n+' symbols · updated '+new Date(lastOK).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit'}):(lastOK||cacheT)&&lastFail?'Feed busy, retrying · prices as of '+new Date(lastOK||cacheT).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):lastFail?'Feed not reachable, retrying':cacheT?'Connecting · prices as of '+new Date(cacheT).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):'Connecting'}
function rClock(){const z=[['New York','America/New_York'],['London','Europe/London'],['Tokyo','Asia/Tokyo']];
  $('gdClocks').innerHTML=z.map(([n,tz],i)=>`<span><em>${n}</em>${new Date().toLocaleTimeString('en-US',{timeZone:tz,hour:'2-digit',minute:'2-digit',second:i?undefined:'2-digit',hour12:false})}</span>`).join('');
  const [k,t]=session();const m=$('gdMkt');m.className='gd-mkt '+k;m.querySelector('span').textContent=t;m.querySelector('.led').className='led '+(k==='open'?'green':k==='closed'?'red':'blue')}
function rMode(){root.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on',b.dataset.mode===S.mode));
  $('gdAddIn').placeholder=S.mode==='crypto'?'Add a coin, e.g. SOL':'Add a ticker, e.g. AAPL'}
function renderAll(){rMode();rClock();rTape();rAlerts();rHeat();rWatch();rQuote();rChart();rTicket();rTab();rStat()}
function renderData(){rTape();rAlerts();rHeat();rWatch();rQuote();rTicket();rTab();rStat()}

/* ---------- toasts ---------- */
function toast(a){if(root.hidden)return;const box=$('gdToasts');const d=document.createElement('button');d.type='button';d.className='gd-toast u'+a.urg+' '+(a.ch<0?'neg':a.ch>0?'pos':'neu');d.dataset.pick=a.s;
  d.innerHTML=`<i class="led ${a.ch<0?'red':'green'}"></i><span><b>${E(a.txt)}</b><em class="num">${E(hm(a.t))} ET${a.price!=null?' · $'+px(a.price):''}</em></span>`;box.prepend(d);while(box.children.length>3)box.lastChild.remove();
  setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),500)},9000)}

/* ---------- movers ---------- */
async function loadMovers(){if(Date.now()-moversT<60000&&movers)return;moversT=Date.now();const out={stocks:{},crypto:{}};
  let got=false;
  if(scanOK!==false){try{const q=async(sortBy,order)=>{const r=await fetch(TVSCAN,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({filter:[{left:'market_cap_basic',operation:'egreater',right:2e9},{left:'exchange',operation:'in_range',right:['NASDAQ','NYSE','AMEX']},{left:'type',operation:'in_range',right:['stock','dr']}],markets:['america'],columns:F,sort:{sortBy,sortOrder:order},range:[0,12]})});if(!r.ok)throw 0;const j=await r.json();return (j.data||[]).map(row=>{const d={};F.forEach((f,i)=>d[f]=row.d[i]);put(row.s,d);return row.s})};
    [out.stocks.gainers,out.stocks.losers,out.stocks.active]=await Promise.all([q('change','desc'),q('change','asc'),q('volume','desc')]);got=true;moversSrc='U.S. stocks worth $2 billion or more'}catch(_){}}
  if(!got){await pull(BIG);const L=BIG.filter(s=>Q[s]);out.stocks.gainers=L.slice().sort((a,b)=>Q[b].change-Q[a].change).slice(0,12);out.stocks.losers=L.slice().sort((a,b)=>Q[a].change-Q[b].change).slice(0,12);out.stocks.active=L.slice().sort((a,b)=>(Q[b].volume||0)-(Q[a].volume||0)).slice(0,12);moversSrc='Among 30 large U.S. stocks'}
  await pull(COINS);const C=COINS.filter(s=>Q[s]);out.crypto.gainers=C.slice().sort((a,b)=>Q[b].change-Q[a].change).slice(0,12);out.crypto.losers=C.slice().sort((a,b)=>Q[a].change-Q[b].change).slice(0,12);out.crypto.active=C.slice().sort((a,b)=>(Q[b].volume||0)-(Q[a].volume||0)).slice(0,12);
  movers=out;rTab()}

/* ---------- actions ---------- */
function pick(s){S.mode=isCrypto(s)?'crypto':'stocks';S.sel[S.mode]=s;save('mode',S.mode);save('sel',S.sel);$('gdOMsg').textContent='';$('gdPAm').textContent='';renderAll();if(!Q[s])one(s).then(renderData)}
root.addEventListener('click',e=>{const t=e.target.closest('button,[data-pick]');if(!t||!root.contains(t))return;
  if(t.dataset.rm){S.watch[S.mode]=S.watch[S.mode].filter(x=>x!==t.dataset.rm);save('watch',S.watch);rWatch();rTape();return}
  if(t.dataset.hrm!=null){S.hold.splice(+t.dataset.hrm,1);save('hold',S.hold);rTab();return}
  if(t.dataset.parm!=null){S.palert.splice(+t.dataset.parm,1);save('palert',S.palert);rTab();return}
  if(t.dataset.cancel){const o=S.acct.orders.find(x=>x.id===t.dataset.cancel);if(o&&o.status==='Open'){o.status='Canceled';save('acct',S.acct);rTab()}return}
  if(t.dataset.pick){pick(t.dataset.pick);if(innerWidth<760)$('gdQuote').scrollIntoView({block:'start',behavior:'smooth'});return}
  if(t.dataset.mode){S.mode=t.dataset.mode;save('mode',S.mode);renderAll();refresh();return}
  if(t.dataset.side){S.side=t.dataset.side;rTicket();return}
  if(t.dataset.tab){S.tab=t.dataset.tab;save('tab',S.tab);rTab();if(S.tab==='movers')loadMovers();return}
  if(t.dataset.act==='reset'){if(confirm('Reset the practice account to $100,000 in practice cash? This clears practice positions and order history.')){S.acct={cash:START_CASH,start:START_CASH,pos:{},orders:[]};save('acct',S.acct);renderData()}return}
  if(t.id==='gdPlace')place()});
root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.gd-row[data-pick]')){e.preventDefault();pick(e.target.dataset.pick)}});
['gdQty','gdLim','gdType'].forEach(id=>$(id).addEventListener('input',rTicket));
$('gdAdd').addEventListener('submit',async e=>{e.preventDefault();const m=$('gdAddMsg'),inp=$('gdAddIn');m.className='gd-msg';m.textContent='Looking up…';
  const s=await resolve(inp.value,S.mode);if(!s){m.className='gd-msg err';m.textContent='No quote found for “'+inp.value.trim()+'”.';return}
  if(!S.watch[S.mode].includes(s)){S.watch[S.mode].unshift(s);save('watch',S.watch)}inp.value='';m.textContent='';pick(s)});
$('gdPA').addEventListener('submit',e=>{e.preventDefault();const m=$('gdPAm'),s=S.sel[S.mode],p=parseFloat($('gdPAp').value),dir=$('gdPAd').value;
  if(!(p>0)){m.className='gd-msg err';m.textContent='Enter a price.';return}
  S.palert.push({s,dir,price:p,set:Date.now()});save('palert',S.palert);$('gdPAp').value='';m.className='gd-msg ok';m.textContent=`Alert set: ${short(s)} ${dir==='above'?'above':'below'} $${px(p)}`;if(S.tab==='alerts')rTab()});
$('gdHForm').addEventListener('submit',async e=>{e.preventDefault();const m=$('gdHMsg');m.className='gd-msg';const mk=$('gdHM').value,n=parseFloat($('gdHQ').value),c=parseFloat($('gdHC').value)||0;
  if(!(n>0)){m.className='gd-msg err';m.textContent='Enter how many shares or coins you own.';return}
  m.textContent='Looking up…';const s=await resolve($('gdHS').value,mk);if(!s){m.className='gd-msg err';m.textContent='No quote found for “'+$('gdHS').value.trim()+'”.';return}
  S.hold.push({s,qty:n,cost:c>0?c:0});save('hold',S.hold);['gdHS','gdHQ','gdHC'].forEach(id=>$(id).value='');m.className='gd-msg ok';m.textContent='Added '+short(s)+'.';rTab()});
$('gdMv').addEventListener('change',e=>{S.mv=e.target.value;save('mv',S.mv);rTab()});
async function place(){const m=$('gdOMsg');m.className='gd-msg';const s=S.sel[S.mode],n=parseFloat($('gdQty').value),lim=$('gdType').value==='limit',lp=parseFloat($('gdLim').value);
  if(!tradable(s)){m.className='gd-msg err';m.textContent='Indexes, yields and futures can be charted but not traded. Pick a stock, ETF or coin.';return}
  if(!(n>0)){m.className='gd-msg err';m.textContent='Enter a quantity.';return}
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
let lastH=0,booted=false;
function placeDesk(){const w=document.querySelector('.wrap');if(!w)return;const tgt=document.getElementById('main27')||document.getElementById('view');
  if(tgt&&tgt.parentNode===w&&root.nextElementSibling!==tgt)w.insertBefore(root,tgt);
  const f=front();if(root.hidden===f){root.hidden=!f;if(f){if(!booted){booted=true;root.classList.add('boot');setTimeout(()=>root.classList.remove('boot'),2600)}renderAll();refresh()}}}
/* tell the page's side columns when the desk's height changes, so they line up with the news below it */
new ResizeObserver(()=>{const h=root.offsetHeight;if(Math.abs(h-lastH)<2)return;lastH=h;const w=root.parentNode;if(!w)return;const c=document.createComment('gd');w.appendChild(c);setTimeout(()=>c.remove(),0)}).observe(root);

let busy=false,first=true,cbusy=false;
async function refresh(){if(busy||root.hidden||document.hidden)return;busy=true;try{await pull(needed());if(checkLimits())rTab();scanAlerts(first);first=false;renderData()}finally{busy=false}}
async function refreshCrypto(){if(cbusy||busy||first||root.hidden||document.hidden)return;cbusy=true;try{await pull(neededCrypto());if(checkLimits())rTab();scanAlerts(false);renderData()}finally{cbusy=false}}
function start(){placeDesk();setInterval(placeDesk,400);setInterval(refresh,20000);setInterval(refreshCrypto,10000);setInterval(()=>{if(!root.hidden)rClock()},1000);
  setInterval(()=>{if(!root.hidden&&!document.hidden&&S.tab==='movers')loadMovers()},60000);
  setInterval(()=>{if(!root.hidden)rAlerts()},30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  if(new URLSearchParams(location.search).has('deskdebug'))setInterval(()=>{$('gdFeedT').textContent+=' · scan:'+scanOK},5000)}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
})();
