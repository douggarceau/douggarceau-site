// Historical Evidence Library: browse the 9,327 museum records with their original photographs.
(function(){
const $=id=>document.getElementById(id);
const inches=d=>{if(!d)return d;const m=[...d.matchAll(/\(([^()]*\bin\.[^()]*)\)/g)].map(x=>x[1]);return m.length?m.join('; '):d.replace(/[\d.]+\s*(cm|mm|m)\b/g,'').trim()||null};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('en-US');
const yr=y=>y<0?fmt(-y)+' BCE':fmt(y)+' CE';
const API='https://collectionapi.metmuseum.org/public/collection/v1/objects/';

const TYPES=[[/cylinder seal/,'Cylinder seal'],[/scarab/,'Scarab'],[/stamp seal|seal stamp|scaraboid|gable seal|compartmented|button seal|seal ring|signet/,'Stamp seal or signet'],[/sealing|seal impression|bulla|sealing wax/,'Sealing or seal impression'],[/amulet|pendant/,'Amulet'],[/tablet/,'Tablet'],[/qur.?an|manuscript|folio|leaf|page|book|album/,'Manuscript or book page'],[/calligraph/,'Calligraphy'],[/funerary cone/,'Funerary cone'],[/shabti|ushebti/,'Shabti figure'],[/ostracon|ostraca/,'Ostracon'],[/stela|stele/,'Stela'],[/figure|figurine|statuette/,'Figure'],[/vessel|jar|bowl|cup|vase/,'Vessel'],[/inscri|inscribed/,'Inscribed object'],[/seal/,'Seal (other)']];
const WRIT=[[/hieroglyph|cartouche/,'Egyptian hieroglyphs'],[/hieratic/,'Hieratic'],[/demotic/,'Demotic'],[/cuneiform/,'Cuneiform'],[/arabic|qur.?an|kufic|naskh|nasta.?liq|thuluth/,'Arabic script'],[/[一-鿿]|chinese/,'Chinese characters'],[/japanese|kana/,'Japanese'],[/greek/,'Greek'],[/latin|roman letters/,'Latin'],[/hebrew/,'Hebrew'],[/aramaic/,'Aramaic'],[/syriac/,'Syriac'],[/coptic/,'Coptic'],[/sanskrit|devanagari|brahmi/,'Indic scripts'],[/persian|pahlavi/,'Persian / Pahlavi'],[/indus/,'Indus signs']];
const PER=[[-1e9,-3000,'Before 3000 BCE'],[-3000,-2000,'3000–2000 BCE'],[-2000,-1000,'2000–1000 BCE'],[-1000,-500,'1000–500 BCE'],[-500,1,'500–1 BCE'],[1,500,'1–500 CE'],[500,1000,'500–1000 CE'],[1000,1500,'1000–1500 CE'],[1500,1800,'1500–1800 CE'],[1800,1e9,'After 1800 CE']];
let R=[],OBJ={},STATE=null,shown=60,view='grid',list=[];
const F={civ:'Civilization',geo:'Geography',per:'Historical period',type:'Artifact type',writ:'Writing system',sym:'Symbol or subject',mat:'Material',inst:'Source institution'};

function material(m){m=(m||'').toLowerCase();const k=['faience','steatite','hematite','chalcedony','carnelian','lapis lazuli','limestone','clay','mud','pottery','gold','silver','bronze','copper','glass','ivory','jade','agate','jasper','marble','serpentine','wood','paper','parchment','silk','ink','tempera','watercolor','stone','bone','shell','quartz','obsidian','alabaster','travertine'];for(const w of k)if(m.includes(w))return w==='mud'?'Clay':w[0].toUpperCase()+w.slice(1);return m?'Other':'Not recorded'}
function derive(r){const o=OBJ[r.id]||{},name=(o.objectName||r.title||'').toLowerCase(),blob=(r.title+' '+r.tags+' '+r.medium+' '+(o.objectName||'')+' '+(o.tags||[]).join(' ')).toLowerCase();
r.type=(TYPES.find(([re])=>re.test(name))||TYPES.find(([re])=>re.test(blob))||[0,'Other'])[1];
r.writ=WRIT.filter(([re])=>re.test(blob)||re.test(r.title)).map(x=>x[1]);if(!r.writ.length)r.writ=['None identified'];
r.sym=[...new Set([...(r.tags||'').split('|'),...(o.tags||[])].filter(Boolean))];
r.mat=material(r.medium);r.civ=r.culture||o.culture||'Not recorded';r.geo=r.region||o.country||o.region||'Not recorded';
r.per=r.s===null?'Undated':(PER.find(([a,b])=>r.s>=a&&r.s<b)||[0,0,'Undated'])[2];r.inst=o.repository?o.repository.replace(/, New York, NY$/,''):'Metropolitan Museum of Art';
r.img=o.primaryImageSmall||null;r.hasImg=o.primaryImageSmall?1:(o.accessionNumber||o.error?0:null)}

function opts(){const box=$('lfilters');box.innerHTML='';for(const [k,label] of Object.entries(F)){const c=new Map();R.forEach(r=>{(Array.isArray(r[k])?r[k]:[r[k]]).forEach(v=>c.set(v,(c.get(v)||0)+1))});let e=[...c];if(k==='per')e.sort((a,b)=>PER.findIndex(p=>p[2]===a[0])-PER.findIndex(p=>p[2]===b[0]));else e.sort((a,b)=>(/^(Not recorded|None identified|Undated|Other)$/.test(a[0])-/^(Not recorded|None identified|Undated|Other)$/.test(b[0]))||b[1]-a[1]);if(k==='sym')e=e.slice(0,250);const s=document.createElement('select');s.id='lf_'+k;s.setAttribute('aria-label',label);s.add(new Option(label+': all',''));e.forEach(([v,n])=>s.add(new Option(`${v} (${fmt(n)})`,v)));s.onchange=()=>{shown=60;run()};box.append(s)}}

function filtered(){const q=$('lq').value.toLowerCase().split(/\s+/).filter(Boolean),f=$('lfrom').value===''?null:+$('lfrom').value,t=$('lto').value===''?null:+$('lto').value,ph=$('lphoto').checked;
const sel=Object.keys(F).map(k=>[k,$('lf_'+k).value]).filter(x=>x[1]);
let r=R.filter(x=>sel.every(([k,v])=>Array.isArray(x[k])?x[k].includes(v):x[k]===v)&&(f===null||(x.e??x.s??-1e9)>=f)&&(t===null||(x.s??1e9)<=t)&&(!ph||x.hasImg===1)&&(!q.length||q.every(w=>(x.title+' '+x.medium+' '+x.sym.join(' ')+' '+x.civ+' '+x.geo+' '+x.type).toLowerCase().includes(w))));
const so=$('lsort').value;r.sort(so==='name'?(a,b)=>a.title.localeCompare(b.title):so==='new'?(a,b)=>(b.s??-1e9)-(a.s??-1e9):(a,b)=>(a.s??1e9)-(b.s??1e9));return r}

function dateTxt(x){return x.s===null?'Date not recorded':x.s===x.e||x.e===null?yr(x.s):yr(x.s)+' – '+yr(x.e)}
function card(x,i){const im=x.img?`<img loading="lazy" src="${esc(x.img)}" alt="${esc(x.title)}">`:`<div class="im" data-id="${esc(x.id)}">${x.hasImg===0?'Photograph unavailable':'Loading photograph…'}</div>`;return `<button class="lcard" data-i="${i}">${im}<div class="tx"><b>${esc(x.title||'Untitled')}</b><span>${esc(x.civ)} · ${esc(dateTxt(x))}</span></div></button>`}
function row(x,i){return `<tr data-i="${i}" style="cursor:pointer"><td>${x.img?`<img loading="lazy" src="${esc(x.img)}" alt="" style="width:56px;height:56px;object-fit:cover">`:'<span class="note">—</span>'}</td><td><b>${esc(x.title||'Untitled')}</b><br><span class="note">${esc(x.type)}</span></td><td>${esc(x.civ)}<br><span class="note">${esc(x.geo)}</span></td><td class="mono">${esc(dateTxt(x))}</td><td>${esc(x.mat)}</td><td class="mono">${esc((OBJ[x.id]||{}).accessionNumber||'—')}</td></tr>`}

function run(){list=filtered();const withImg=list.filter(x=>x.hasImg===1).length,unk=list.filter(x=>x.hasImg===null).length;
$('lcount').textContent=`${fmt(list.length)} of ${fmt(R.length)} objects · ${fmt(withImg)} with museum photographs${unk?` · ${fmt(unk)} not yet checked for photos`:''}`;
const part=list.slice(0,shown);
if(view==='grid'){$('lgrid').innerHTML=part.map(card).join('');$('lgrid').style.display='';$('ltablewrap').style.display='none'}else{$('ltable').innerHTML=part.map(row).join('');$('lgrid').style.display='none';$('ltablewrap').style.display=''}
$('lmore').style.display=list.length>shown?'':'none';$('lmore').textContent=`Show more (${fmt(list.length-shown)} remaining)`;observe()}

// live photo lookup for objects not in the cache yet (throttled)
const queue=[],seen=new Set();let busy=0;
function pump(){while(busy<3&&queue.length){const id=queue.shift();busy++;fetch(API+id).then(r=>r.ok?r.json():{error:'unavailable'}).then(j=>{OBJ[id]=j.error?{error:j.error}:{primaryImageSmall:j.primaryImageSmall,primaryImage:j.primaryImage,additionalImages:(j.additionalImages||[]).slice(0,4),accessionNumber:j.accessionNumber,objectName:j.objectName,period:j.period,dynasty:j.dynasty,country:j.country,region:j.region,city:j.city,excavation:j.excavation,dimensions:j.dimensions,creditLine:j.creditLine,repository:j.repository,objectDate:j.objectDate,department:j.department};const r=R.find(x=>x.id===id);derive(r);document.querySelectorAll(`.im[data-id="${CSS.escape(id)}"]`).forEach(el=>{el.outerHTML=r.img?`<img src="${esc(r.img)}" alt="${esc(r.title)}">`:`<div class="im">Photograph unavailable</div>`})}).catch(()=>{}).finally(()=>{busy--;setTimeout(pump,150)})}}
const io='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const id=e.target.dataset.id;io.unobserve(e.target);if(!seen.has(id)){seen.add(id);queue.push(id);pump()}}}),{rootMargin:'300px'}):null;
function observe(){if(io)document.querySelectorAll('.im[data-id]').forEach(el=>io.observe(el))}

function related(x){const s=new Set(x.sym);return R.filter(y=>y!==x&&y.civ===x.civ&&y.sym.some(t=>s.has(t))).slice(0,8)}
function investigations(x){if(!STATE)return[];const words=[x.civ,x.geo,x.type,...x.sym].filter(w=>w&&w!=='Not recorded'&&w.length>3).map(w=>w.toLowerCase());return STATE.investigations.filter(i=>{const t=JSON.stringify(i).toLowerCase();return words.some(w=>t.includes(w))})}
async function open(i){const x=list[i];if(!OBJ[x.id]||(!OBJ[x.id].accessionNumber&&!OBJ[x.id].error)){try{const j=await fetch(API+x.id).then(r=>r.json());OBJ[x.id]={...j,tags:(j.tags||[]).map(t=>t.term)};derive(x)}catch(e){}}
const o=OBJ[x.id]||{},imgs=[o.primaryImage||o.primaryImageSmall,...(o.additionalImages||[])].filter(Boolean),rel=related(x),inv=investigations(x);
const place=[o.city,o.region,o.country,x.region].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(', ')||'Not recorded';
$('ldet').innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;padding:14px 20px;border-bottom:1px solid var(--line)"><b style="font:700 20px var(--hd)">${esc(x.title||'Untitled')}</b><button class="sec" type="button" onclick="document.getElementById('ldlg').close()">Close</button></div>
<div class="det"><div>${imgs.length?`<img id="lbig" src="${esc(imgs[0])}" alt="${esc(x.title)}"><div class="thumbs">${imgs.length>1?imgs.map(u=>`<img src="${esc(u)}" alt="" onclick="document.getElementById('lbig').src=this.src">`).join(''):''}</div><p class="note">Photograph: The Metropolitan Museum of Art, Open Access.</p>`:'<div class="im" style="height:260px;display:flex;align-items:center;justify-content:center;background:#081226;border-radius:6px">Photograph unavailable</div>'}</div>
<dl><dt>Artifact type</dt><dd>${esc(o.objectName||x.type)}</dd><dt>Date</dt><dd>${esc(o.objectDate||dateTxt(x))}${o.objectDate?` <span class="note">(${esc(dateTxt(x))})</span>`:''}</dd><dt>Civilization</dt><dd>${esc(x.civ)}${o.period?' · '+esc(o.period):''}${o.dynasty?' · '+esc(o.dynasty):''}</dd><dt>Place of origin</dt><dd>${esc(place)}${o.excavation?`<br><span class="note">Excavation: ${esc(o.excavation)}</span>`:''}</dd><dt>Material</dt><dd>${esc(x.medium||'Not recorded')}</dd>${inches(o.dimensions)?`<dt>Size</dt><dd>${esc(inches(o.dimensions))}</dd>`:''}<dt>Catalog entry</dt><dd>${esc(x.title)}${o.department?` · ${esc(o.department)} department`:''}${o.creditLine?`<br><span class="note">${esc(o.creditLine)}</span>`:''}</dd><dt>Accession number</dt><dd class="mono">${esc(o.accessionNumber||'Not loaded')}</dd><dt>Original source</dt><dd><a href="${esc(x.url)}" target="_blank" rel="noopener">View at the Metropolitan Museum of Art</a></dd><dt>Symbols and inscriptions</dt><dd>${x.writ[0]!=='None identified'?'<b>Writing:</b> '+esc(x.writ.join(', '))+'<br>':''}${x.sym.length?esc(x.sym.join(', ')):'None catalogued'}<br><span class="note">From the museum's catalog tags; the lab has not yet extracted symbols from this photograph.</span></dd>
<dt>AI investigations</dt><dd>${inv.length?inv.map(i=>`<a href="#" onclick="document.getElementById('ldlg').close();location.hash='dashboard';return false">${esc(i.id)}: ${esc(i.title)}</a>`).join('<br>'):'None yet'}</dd></dl></div>
${rel.length?`<div style="padding:0 20px 20px"><h3 style="margin:6px 0 8px">Related objects (same civilization, shared symbols)</h3><div class="lgrid" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${rel.map(y=>`<button class="lcard" data-rid="${esc(y.id)}">${y.img?`<img loading="lazy" src="${esc(y.img)}" alt="" style="height:110px">`:`<div class="im" style="height:110px">No photo loaded</div>`}<div class="tx"><b style="font-size:12px">${esc(y.title)}</b></div></button>`).join('')}</div></div>`:''}`;
$('ldet').querySelectorAll('[data-rid]').forEach(b=>b.onclick=()=>{const k=R.findIndex(y=>y.id===b.dataset.rid);list=[R[k]];open(0)});
if(!$('ldlg').open)$('ldlg').showModal();$('ldlg').scrollTop=0}

window.initLibrary=(rows,state)=>{R=rows;STATE=state;fetch('data/objects.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{objects:{}}).catch(()=>({objects:{}})).then(j=>{OBJ=j.objects||{};R.forEach(derive);
const cached=Object.keys(OBJ).length,withImg=R.filter(x=>x.hasImg===1).length;
$('lede2').innerHTML=`The actual objects the lab collected: <b>${fmt(R.length)}</b> public-domain records from the Metropolitan Museum of Art, with the museum's own photographs. ${cached?`<b>${fmt(withImg)}</b> have photographs; ${fmt(R.filter(x=>x.hasImg===0).length)} are marked unavailable.`:'Photographs load as you scroll.'} Click any object for its full record.`;
opts();run()})};
window.libFilter=(k,v)=>{location.hash='evidence';const s=$('lf_'+k);if(s){s.value=v;shown=60;run()}};
window.libSearch=q=>{$('lq').value=q;shown=60;run()};
document.addEventListener('DOMContentLoaded',()=>{});
$('lq').oninput=$('lsort').onchange=$('lphoto').onchange=$('lfrom').oninput=$('lto').oninput=()=>{shown=60;run()};
$('lreset').onclick=()=>{$('lq').value='';$('lfrom').value='';$('lto').value='';$('lphoto').checked=false;Object.keys(F).forEach(k=>$('lf_'+k).value='');shown=60;run()};
$('lmore').onclick=()=>{shown+=60;run()};
$('lview').onclick=()=>{view=view==='grid'?'table':'grid';$('lview').textContent=view==='grid'?'Table view':'Gallery view';run()};
document.addEventListener('click',e=>{const c=e.target.closest('#lgrid .lcard,#ltable tr[data-i]');if(c)open(+c.dataset.i)});
$('ldlg').addEventListener('click',e=>{if(e.target===$('ldlg'))$('ldlg').close()});
})();
