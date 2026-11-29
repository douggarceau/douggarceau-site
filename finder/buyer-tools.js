(() => {
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=n=>n==null?'Price unlisted':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:Number(n)%1?2:0}).format(n);
  const date=n=>n?new Date(n).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'}):'Date unknown';
  const types={any:'Any item type',kit:'Drum kits',snare:'Snare drums',single:'Individual drums',electronic:'Electronic drums',hardware:'Drum hardware',cymbal:'Cymbals',other:'Other items'};
  const safe=url=>{try{const u=new URL(url);return u.protocol==='https:'&&/^[a-z0-9]+\.craigslist\.org$/.test(u.hostname)&&!u.port&&!u.username&&!u.password?u.href:'';}catch{return '';}};
  const link=(url,content)=>'<a href="'+esc(safe(url))+'" target="_blank" rel="noopener noreferrer nofollow">'+content+'</a>';
  function highlight(text,q){
    const words=[...new Set(String(q||'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[])].sort((a,b)=>b.length-a.length);
    if(!words.length)return esc(text);
    return String(text||'').split(new RegExp('('+words.join('|')+')','gi')).map((part,i)=>i%2?'<mark>'+esc(part)+'</mark>':esc(part)).join('');
  }
  function table(headers,rows){
    return '<div class="table-scroll"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map(row=>'<tr>'+row.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  }
  function comparison(i){
    const c=i.comparison;if(!c)return '';
    if(!c.sample)return '<span class="subnote">No comparable earlier listings yet.</span>';
    return '<details class="evidence"><summary>Price evidence · '+c.sample+' earlier '+(c.sample===1?'listing':'listings')+'</summary><p>Median '+money(c.median)+' · Range '+money(c.low)+'–'+money(c.high)+'. '+(c.sample<8?'Eight comparable listings are needed for a rating.':'Low is below 75% of the median. High is above 125%.')+'</p>'+
      table(['Comparable listing','Asking price','Observed'],c.examples.map(x=>[link(x.url,esc(x.title)),money(x.price),date(x.at)]))+'</details>';
  }
  function history(i){
    if(!i.priceHistory?.length)return '';
    return '<details class="evidence"><summary>Price history'+(i.drop?' · '+money(i.drop.from)+' → '+money(i.drop.to):'')+'</summary>'+
      table(['Observed','Asking price'],[...i.priceHistory].reverse().map(x=>[esc(new Date(x.at).toLocaleString()),money(x.price)]))+'</details>';
  }
  function copies(i){
    if(!i.also?.length)return '';
    return '<details class="evidence"><summary>Compare '+(i.also.length+1)+' cross-posts</summary>'+
      table(['Original post','Location','Price','Index date'],[i,...i.also].map(x=>[link(x.url,esc(x.title||i.title)),esc([x.city,x.state].filter(Boolean).join(', ')),money(x.price),date(x.date)]))+'</details>';
  }
  const key='finder:private-shortlist:v1',statuses=['Considering','Contacted','Passed','Purchased'];
  const known=new Map();let shortlistError='';
  function saved(){try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a.filter(x=>safe(x.url)):[];}catch{return [];}}
  function persist(rows){try{localStorage.setItem(key,JSON.stringify(rows));shortlistError='';return true;}catch{shortlistError='This browser could not save the shortlist.';return false;}}
  function compact(i){return {url:i.url,title:i.title,price:i.price,city:i.city,state:i.state,date:i.date,deal:i.deal,type:i.type,flags:i.flags||[],miles:i.miles,distanceBasis:i.distanceBasis||'Market center'};}
  function syncButtons(){
    const pins=new Set(saved().map(x=>x.url));for(const b of document.querySelectorAll('[data-pin]')){const checked=pins.has(b.dataset.pin);b.textContent=checked?'Shortlisted':'Add to shortlist';b.setAttribute('aria-pressed',String(checked));}
  }
  function drawShortlist(){
    const list=saved(),selected=list.filter(x=>x.compare).slice(0,4),root=document.getElementById('shortlist-rows');
    if(!root)return;
    root.innerHTML=list.length?list.map(x=>'<div class="wl"><div>'+link(x.url,esc(x.title))+'<small>'+money(x.price)+' · '+esc([x.city,x.state].filter(Boolean).join(', '))+'</small></div><label class="pick"><input type="checkbox" data-compare="'+esc(x.url)+'" '+(x.compare?'checked':'')+(!x.compare&&selected.length>=4?' disabled':'')+'> Compare</label><select aria-label="Buyer status" data-status="'+esc(x.url)+'">'+statuses.map(t=>'<option '+(t===x.status?'selected':'')+'>'+t+'</option>').join('')+'</select><button class="btn sm" data-forget="'+esc(x.url)+'">Remove</button></div>').join(''):'<p class="note">Add listings from search results or alerts.</p>';
    const fields=[['Asking price',x=>money(x.price)],['Item type',x=>esc(types[x.type]||'Unclassified')],['Location',x=>esc([x.city,x.state].filter(Boolean).join(', '))],['Distance',x=>x.miles==null?'—':esc(x.miles+' miles · '+x.distanceBasis)],['Index date',x=>date(x.date)],['Price score',x=>esc(x.deal||'Insufficient history')],['Flags',x=>esc(x.flags.join(', ')||'None detected')],['Buyer status',x=>esc(x.status)]];
    document.getElementById('comparison').innerHTML=selected.length>=2?'<h3>Compare listings</h3>'+table(['Detail',...selected.map(i=>i.title)],fields.map(([title,fn])=>[esc(title),...selected.map(fn)])):'';
    document.getElementById('shortlist-note').textContent=shortlistError||'Private to this browser. Select two to four listings to compare.';
    syncButtons();
  }
  function bind(){
    document.addEventListener('click',e=>{
      const b=e.target.closest('[data-pin],[data-forget]');if(!b)return;
      const url=b.dataset.pin||b.dataset.forget,rows=saved();
      if(rows.some(x=>x.url===url))persist(rows.filter(x=>x.url!==url));
      else if(known.has(url))persist([...rows,{...known.get(url),status:statuses[0],compare:false}]);drawShortlist();
      if(shortlistError){const notice=document.getElementById('buyer-feedback');if(notice)notice.textContent=shortlistError;}
    });
    document.addEventListener('change',e=>{
      const target=e.target;if(!target.matches('[data-status],[data-compare]'))return;
      const url=target.dataset.status||target.dataset.compare,list=saved(),item=list.find(x=>x.url===url);if(!item)return;
      if(target.dataset.status&&statuses.includes(target.value))item.status=target.value;
      if(target.dataset.compare)item.compare=target.checked&&(item.compare||list.filter(x=>x.compare).length<4);
      persist(list);drawShortlist();
    });window.addEventListener('storage',e=>{if(e.key===key)drawShortlist();});drawShortlist();
  }
  function details(i){
    known.set(i.url,compact(i));const pins=saved().some(x=>x.url===i.url);
    const risks=(i.risks||[]).map(f=>'<li><strong>'+esc(f.label)+'</strong> · '+esc(f.evidence)+'</li>').join('');
    return '<div class="evidence-block">'+(risks?'<details class="evidence risk"><summary>Why flagged</summary><ul>'+risks+'</ul></details>':'')+comparison(i)+history(i)+copies(i)+
      '<button type="button" class="btn sm pin" aria-pressed="'+pins+'" data-pin="'+esc(i.url)+'">'+(pins?'Shortlisted':'Add to shortlist')+'</button></div>';
  }
  function coverage(meta,names){
    const batches=meta.coverage||[];if(!batches.length)return '';
    const all=batches.flatMap(b=>b.sites),failed=batches.filter(b=>!b.ok).flatMap(b=>b.sites);
    return '<details class="evidence"><summary>Search coverage · '+(all.length-failed.length)+' of '+all.length+' markets checked</summary><p>Index checked '+esc(new Date(meta.at).toLocaleString())+' · '+batches.length+' planned '+(batches.length===1?'batch':'batches')+' · '+failed.length+' markets in failed batches.</p>'+batches.map((b,n)=>'<p><b>Batch '+(n+1)+' · '+(b.ok?'Checked':'Failed')+'</b><br>'+b.sites.map(s=>esc(names.get(s)||s)).join(' · ')+'</p>').join('')+'</details>';
  }
  window.FinderBuyer={types,highlight,details,coverage,bind,drawShortlist,safe,esc,money,date};
})();
