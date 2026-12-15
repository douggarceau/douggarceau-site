/* Home page side columns: exactly the columns every news front page shows (news-layout/press.js, styled by
   news-layout/press.css). Same twelve tiles in the same order, the owner's projects first and foremost, then the
   support and advertising boxes at the foot of each column and the Blizzard book under the right column.
   Keep HOMES in step with the homes list in press.js. On phones: the first two tiles, the rest behind
   "Other publications", then the support and advertising boxes, under the lead book. */
(function(){
var base='https://douggarceau.com';
var HOMES=[
 ['amadeus','Amadeus School of Drums','https://amadeusschoolofdrums.com/','Amadeus School of Drums','/showcase/img/drums-white-kit.webp'],
 ['jamestown','Jamestown Island News','https://jamestownislandnews.com/','Local news'],
 ['hurricane','Rhode Island Hurricane','https://rhodeislandhurricane.com/','Local news'],
 ['scream','New York City Scream','https://newyorkcityscream.com/','Local news'],
 ['rambler','The Boston Rambler','https://thebostonrambler.com/','Local news'],
 ['guitardoug','The Guitar Doug Report','https://theguitardougreport.com/','Local news'],
 ['enclave','Enclave · Global Cancer Resource Center','/enclave/','Cancer news','type'],
 ['genclave','Global Enclave','https://newspace.douggarceau.workers.dev/','Cancer community','type'],
 ['quartzsite','Quartzsite, Arizona','/quartzsite/','Local news'],
 ['future','Future Watch','/future-watch/','Technology','type'],
 ['ghost','Ghost Wealth Systems','/ghost/','Markets','type'],
 ['dg','Doug Garceau','/','Books and projects','type']
];
var css='@media(min-width:1280px){main .layout.has-xp{display:grid;grid-template-columns:250px minmax(0,1fr) 250px;gap:20px;align-items:start;width:min(1460px,calc(100% - 40px))}'+
 'main .layout.has-xp>.mid{grid-column:2;grid-row:1}main .layout.has-xp>.xp-l{grid-column:1;grid-row:1}main .layout.has-xp>.xp-r{grid-column:3;grid-row:1}}'+
 '.xp-rail{margin-top:10px;min-width:0;display:flex;flex-direction:column;gap:12px}'+
 '.xp-phone{margin:0 auto 22px}.xp-phone.np-set.np-phone{display:grid!important}';
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
function tile(p,compact){var id=p[0],title=p[1],url=p[2],label=p[3],img=p[4];
 var a=el('a','news-promo');a.dataset.pub=id;a.href=url;if(/^https?:/.test(url)){a.target='_blank';a.rel='noopener noreferrer'}
 a.setAttribute('aria-label',title+' — '+label);
 var frame=el('span','np-art'),name=el('span','np-type',title);
 if(img==='type'){
  if(id==='ghost'){name.textContent='';name.appendChild(el('small','','Wealth Systems'));name.appendChild(el('b','','Ghost'))}
  if(id==='future')name.insertBefore(el('small','','Doug Garceau’s'),name.firstChild);
  if(id==='genclave')name.insertBefore(el('small','','Cancer news and community'),name.firstChild);
  if(id==='enclave'){name.textContent='Enclave';name.insertBefore(el('small','','Global Cancer Resource Center'),name.firstChild)}
  if(id==='dg'){var s2=el('small','','Publisher · Island News Media Productions LLC');s2.style.marginTop='3px';name.appendChild(s2)}
  if(['enclave','genclave','dg'].indexOf(id)>=0){var st=function(e,k,v){e.style.setProperty(k,v,'important')};st(name,'font-size','clamp(16px,1.4vw,22px)');st(name,'line-height','1.05');st(name,'overflow-wrap','normal');[].forEach.call(name.querySelectorAll('small'),function(s){st(s,'font-size','8.5px');st(s,'line-height','1.3');st(s,'letter-spacing','.05em')})}
  frame.appendChild(name);
 }else{var art=new Image();art.alt=title;art.decoding='async';if(compact||['amadeus','enclave'].indexOf(id)<0)art.loading='lazy';
  art.onerror=function(){art.replaceWith(name)};art.src=img||'/showcase/img/mast/'+id+'-2027.webp?v=3';frame.appendChild(art)}
 var line=el('span','np-label',label);line.appendChild(el('span','','→'));a.appendChild(frame);a.appendChild(line);return a}
function group(rows,kind){var g=el('div','np-set '+kind);g.setAttribute('role','group');g.setAttribute('aria-label','Other publications');
 rows.forEach(function(p){g.appendChild(tile(p,kind==='np-more'))});return g}
function revenue(side){var a=el('a','np-revenue',side?'Advertise your business here':'Support local media');
 a.href=side?'https://islandnewsmedia.com/#advertise':base+'/independent-media/';a.target='_blank';a.rel='noopener noreferrer';return a}
function book(){var b=el('a','np-book');b.href='/blizzard1978/';var c=new Image();c.src='/blizzard-anniversary-cover.webp';c.alt='';c.loading='lazy';
 c.onerror=function(){c.remove()};b.appendChild(c);b.appendChild(el('span','','The Blizzard of ’78'));return b}
function stack(side){var g=group(HOMES.filter(function(_,i){return i%2===side}),'np-rail');return g}
function phone(){if(window.matchMedia('(min-width:900px)').matches)return group(HOMES,'np-phone xp-phone xp-wide');
 var g=group(HOMES.slice(0,2),'np-phone xp-phone');var more=el('details','np-details');
 more.appendChild(el('summary','','Other publications'));more.appendChild(group(HOMES.slice(2),'np-more'));g.appendChild(more);return g}
var mq=window.matchMedia('(min-width:1280px)');
function place(){
 if(!document.getElementById('xpcss')){var st=document.createElement('style');st.id='xpcss';st.textContent=css;document.head.appendChild(st)}
 var layout=document.querySelector('main .layout');if(!layout)return;
 [].forEach.call(document.querySelectorAll('.xp-rail,.xp-phone'),function(e){e.remove()});
 if(mq.matches){layout.classList.add('has-xp');
  [0,1].forEach(function(side){var r=el('aside','xp-rail '+(side?'xp-r':'xp-l'));r.setAttribute('aria-label','Other publications');
   r.appendChild(stack(side));if(side)r.appendChild(book());layout.appendChild(r)});return}
 layout.classList.remove('has-xp');
 var lead=document.getElementById('book');if(lead)lead.parentNode.insertBefore(phone(),lead.nextSibling);
}
function go(){place();if(mq.addEventListener)mq.addEventListener('change',place);else mq.addListener(place)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
