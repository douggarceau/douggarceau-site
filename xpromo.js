/* Cross-promotion side columns on the home page, in the same tiles the news sites use (news-layout/press.css):
   a column on each side on wide screens, read top to bottom: Amadeus School of Drums, the news sites, then Enclave
   and Global Enclave. On narrower screens they sit in a two-column grid under the lead book, like the news sites on phones. */
(function(){
var M='/showcase/img/mast/';
var PUBS=[
 ['amadeus','Amadeus School of Drums','https://amadeusschoolofdrums.com/','Drum lessons','/news-layout/amadeus.png'],
 ['jamestown','Jamestown Island News','https://jamestownislandnews.com/','Jamestown',M+'jamestown-2027.webp'],
 ['hurricane','Rhode Island Hurricane','https://rhodeislandhurricane.com/','Rhode Island',M+'hurricane-2027.webp'],
 ['scream','New York City Scream','https://newyorkcityscream.com/','New York',M+'scream-2027.webp'],
 ['rambler','The Boston Rambler','https://thebostonrambler.com/','Boston',M+'rambler-2027.webp'],
 ['guitardoug','The Guitar Doug Report','https://theguitardougreport.com/','Seattle',M+'guitardoug-2027.webp'],
 ['enclave','Enclave · Global Cancer Resource Center','/enclave/','Cancer news','/og/enclave-grc-v2.png'],
 ['genclave','Global Enclave','https://newspace.douggarceau.workers.dev/','Cancer community','type']
];
var css='@media(min-width:1280px){main .layout.has-xp{display:grid;grid-template-columns:250px minmax(0,1fr) 250px;gap:20px;align-items:start;width:min(1460px,calc(100% - 40px))}'+
 'main .layout.has-xp>.mid{grid-column:2;grid-row:1}main .layout.has-xp>.xp-l{grid-column:1;grid-row:1}main .layout.has-xp>.xp-r{grid-column:3;grid-row:1}}'+
 '.xp-rail{margin-top:10px;min-width:0}.xp-rail .np-set.np-rail{gap:14px!important}'+
 '.np-set .news-promo[data-pub=genclave] .np-type small{margin-bottom:4px}'+
 '.xp-row.np-set{max-width:472px!important;margin:0 auto 22px!important;gap:10px!important}';
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
function tile(p){var id=p[0],title=p[1],url=p[2],label=p[3],img=p[4];
 var a=el('a','news-promo');a.dataset.pub=id;a.href=url;if(/^https?:/.test(url)){a.target='_blank';a.rel='noopener'}
 a.setAttribute('aria-label',title+' — '+label);
 var frame=el('span','np-art'),name=el('span','np-type',title);
 if(img==='type'){name.textContent='';name.appendChild(el('small','','Cancer news and community'));name.appendChild(document.createTextNode('Global Enclave'));frame.appendChild(name)}
 else{var art=new Image();art.alt=title;art.decoding='async';art.loading='lazy';art.onerror=function(){art.replaceWith(name)};art.src=img;frame.appendChild(art)}
 var line=el('span','np-label',label);line.appendChild(el('span','','→'));a.appendChild(frame);a.appendChild(line);return a}
function set(list,cls){var g=el('div','np-set '+cls);g.setAttribute('role','group');g.setAttribute('aria-label','Our other publications');list.forEach(function(p){g.appendChild(tile(p))});return g}
var mq=window.matchMedia('(min-width:1280px)');
function place(){
 if(!document.getElementById('xpcss')){var st=document.createElement('style');st.id='xpcss';st.textContent=css;document.head.appendChild(st)}
 var layout=document.querySelector('main .layout');if(!layout)return;
 [].forEach.call(document.querySelectorAll('.xp-rail,.xp-row'),function(e){e.remove()});
 if(mq.matches){layout.classList.add('has-xp');
  [0,1].forEach(function(side){var r=el('aside','xp-rail '+(side?'xp-r':'xp-l'));r.setAttribute('aria-label','Our other publications');
   r.appendChild(set(PUBS.filter(function(_,i){return i%2===side}),'np-rail'));layout.appendChild(r)});return}
 layout.classList.remove('has-xp');
 var book=document.getElementById('book');if(book)book.parentNode.insertBefore(set(PUBS,'xp-row'),book.nextSibling);
}
function go(){place();if(mq.addEventListener)mq.addEventListener('change',place);else mq.addListener(place)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
