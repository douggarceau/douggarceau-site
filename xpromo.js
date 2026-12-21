/* Home page side columns: exactly the columns every news front page shows (news-layout/press.js, styled by
   news-layout/press.css). Same twelve tiles in the same order, the owner's projects first and foremost, then the
   support and advertising boxes at the foot of each column and the Blizzard book under the right column.
   Keep HOMES in step with the homes list in press.js. On phones: the first two tiles, the rest behind
   "Other publications", then the support and advertising boxes, under the lead book. */
(function(){
var base='https://douggarceau.com';
var HOMES=[
 ['amadeus','Amadeus School of Drums','https://amadeusschoolofdrums.com/','Amadeus School of Drums'],
 ['jamestown','Jamestown Island News','https://jamestownislandnews.com/',''],
 ['hurricane','Rhode Island Hurricane','https://rhodeislandhurricane.com/',''],
 ['scream','New York City Scream','https://newyorkcityscream.com/',''],
 ['rambler','The Boston Rambler','https://thebostonrambler.com/',''],
 ['guitardoug','The Guitar Doug Report','https://theguitardougreport.com/',''],
 ['enclave','Enclave · Global Cancer Resource Center','/enclave/','Cancer news'],
 ['genclave','Global Enclave','https://newspace.douggarceau.workers.dev/','Cancer community'],
 ['quartzsite','Quartzsite, Arizona','/quartzsite/',''],
 ['future','Future Watch','/future-watch/','Technology'],
 ['ghost','Ghost Wealth Systems','/ghost/','Markets']
];
var css='@media(min-width:1280px){main .layout.has-xp{display:grid;grid-template-columns:250px minmax(0,1fr) 250px;gap:20px;align-items:start;width:min(1460px,calc(100% - 40px))}'+
 'main .layout.has-xp>.mid{grid-column:2;grid-row:1}main .layout.has-xp>.xp-l{grid-column:1;grid-row:1}main .layout.has-xp>.xp-r{grid-column:3;grid-row:1}}'+
 '.xp-rail{margin-top:10px;min-width:0;display:flex;flex-direction:column;gap:12px}'+
 '.xp-phone{margin:0 auto 22px}.xp-phone.np-set.np-phone{display:grid!important}';
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
function tile(p,compact){var id=p[0],title=p[1],url=p[2],label=p[3];
 var a=el('a','news-promo');a.dataset.pub=id;a.href=url;if(/^https?:/.test(url)){a.target='_blank';a.rel='noopener noreferrer'}
 a.setAttribute('aria-label',title+(label?' — '+label:''));
  const frame=el('span','np-art');
  const art=new Image();
  art.alt=title;art.decoding='async';art.referrerPolicy='no-referrer';
  if(compact||!['amadeus','enclave'].includes(id))art.loading='lazy';
  const mark=['enclave','genclave','ghost','future','dg'].includes(id);
  art.src=id==='amadeus'?''+'/showcase/img/drums-white-kit.webp':''+'/showcase/img/mast/'+id+'-fill.png?v=1';
  frame.appendChild(art);a.appendChild(frame);return a;
 }
 function group(rows,kind){var g=el('div','np-set '+kind);g.setAttribute('role','group');g.setAttribute('aria-label','Other publications');
 rows.forEach(function(p){g.appendChild(tile(p,kind==='np-more'))});return g}
function book(){var b=el('a','np-book');b.href='/blizzard1978/';var c=new Image();c.src='/blizzard-anniversary-cover.webp';c.alt='';c.loading='lazy';
 c.onerror=function(){c.remove()};b.appendChild(c);b.appendChild(el('span','','The Blizzard of ’78'));return b}
var holidayEnd=Date.parse('2027-01-02T00:00:00-05:00');
function character(side){
 var img=el('img','np-christmas');
 img.alt='';img.setAttribute('aria-hidden','true');img.draggable=false;
 img.style.cssText='display:block;width:100%!important;height:clamp(120px,15vw,192px)!important;max-width:210px!important;min-width:0;object-fit:contain!important;margin:0 auto!important;pointer-events:none;flex:none';
 img.onerror=function(){img.remove()};
 img.src=side?'/holiday-rudolph.webp':'/holiday-santa.webp';
 return img;
}
function festiveMobile(g){
 if(Date.now()<holidayEnd){
  var pair=el('div','xp-holiday-pair');
  pair.style.cssText='grid-column:1/-1;display:flex;justify-content:center;width:100%;max-width:420px;margin:0 auto';
  [0,1].forEach(function(side){var img=character(side);img.style.setProperty('width','50%','important');pair.appendChild(img)});
  g.insertBefore(pair,g.children[tablet.matches?3:2]||null);
 }
 return g;
}
var remaining=holidayEnd-Date.now();
if(remaining>0&&remaining<2147483647)setTimeout(function(){
 document.querySelectorAll('.xp-rail .np-christmas,.xp-holiday-pair').forEach(function(e){e.remove()});
},remaining);
function stack(side){var g=group(HOMES.filter(function(_,i){return i%2===side}),'np-rail');if(Date.now()<holidayEnd)g.firstElementChild.after(character(side));return g}
var tablet=window.matchMedia('(min-width:900px)');
function phone(){if(tablet.matches)return group(HOMES,'np-phone xp-phone xp-wide');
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
 var anchor=layout.querySelector('[data-publication-promos]')||document.getElementById('book');
 if(anchor)anchor.after(festiveMobile(phone()));
}
function go(){place();[mq,tablet].forEach(function(query){if(query.addEventListener)query.addEventListener('change',place);else query.addListener(place)})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
;(function(){/* Side box text fills its box (owner's rule, Dec 15, 2026) */
function fit(){var L=document.querySelectorAll('a.np-revenue,a.news-promo .np-type,a.np-book>span');for(var i=0;i<L.length;i++){var e=L[i];if(!e.offsetWidth||!e.offsetHeight)continue;var cs=getComputedStyle(e),box=e.getBoundingClientRect(),W=box.width-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-2,H=box.height-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-2;if(e.tagName==='SPAN'&&e.parentNode.classList.contains('np-book')){var pb=e.parentNode.getBoundingClientRect();H=pb.height-16}var r=document.createRange();r.selectNodeContents(e);e.style.setProperty('white-space','normal','important');e.style.setProperty('overflow-wrap','normal','important');e.style.setProperty('word-break','normal','important');var lo=8,hi=90;while(hi-lo>1){var m=(lo+hi)>>1;e.style.setProperty('font-size',m+'px','important');e.style.setProperty('line-height','1.08','important');var rb=r.getBoundingClientRect();if(rb.width>W+.5||rb.height>H+.5||e.scrollWidth>e.clientWidth+1)hi=m;else lo=m}e.style.setProperty('font-size',lo+'px','important')}}
var t;function q(){clearTimeout(t);t=setTimeout(fit,80)}addEventListener('resize',q);addEventListener('load',q);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(q);[300,1200,3000,6000].forEach(function(d){setTimeout(q,d)});
})();
