/* Cross-promotion boxes, laid out like New York City Scream's house ads: cards at the top of the right rail on wide screens; on narrow screens, compact cards under the lead story. */
(function(){
var ADS=[
 {id:'asd',url:'https://amadeusschoolofdrums.com/',img:'https://amadeusschoolofdrums.com/logo.jpg',shape:'sq',
  k:'Drum lessons',title:'Amadeus School of Drums',sub:'Online drum lessons from beginner to advanced: grooves, reading, fills and drum set.',d:'amadeusschoolofdrums.com',alt:'Amadeus School of Drums logo'},
 {id:'jin',url:'https://jamestownislandnews.com/',img:'/showcase/img/xp/jamestown.webp',shape:'sq',
  k:'News',title:'Jamestown Island News',sub:'News and the events calendar for Jamestown, Rhode Island.',d:'jamestownislandnews.com',alt:'Jamestown Island News masthead'},
 {id:'rih',url:'https://rhodeislandhurricane.com/',img:'/showcase/img/xp/hurricane.webp',shape:'sq',
  k:'News',title:'Rhode Island Hurricane',sub:'Music, the arts and events across all 39 cities and towns.',d:'rhodeislandhurricane.com',alt:'Rhode Island Hurricane masthead'},
 {id:'nycs',url:'https://newyorkcityscream.com/',img:'/showcase/img/xp/scream.webp',shape:'sq',
  k:'News',title:'New York City Scream',sub:'New York City news, music, clubs and events.',d:'newyorkcityscream.com',alt:'New York City Scream masthead'},
 {id:'tbr',url:'https://thebostonrambler.com/',img:'/showcase/img/xp/rambler.webp',shape:'sq',
  k:'News',title:'The Boston Rambler',sub:'Boston news, music, clubs and events.',d:'thebostonrambler.com',alt:'The Boston Rambler masthead'},
 {id:'gdr',url:'https://theguitardougreport.com/',img:'/showcase/img/xp/guitardoug.webp',shape:'sq',
  k:'News',title:'The Guitar Doug Report',sub:'Seattle news, rock and punk shows, clubs and events.',d:'theguitardougreport.com',alt:'The Guitar Doug Report masthead'},
 {id:'enc',url:'/enclave/',img:'/enclave/icons/enclave-192.png',shape:'sq',
  k:'Cancer research',title:'Enclave',sub:'Search cancer research, clinical trials, publications and facilities by cancer type.',d:'Global Cancer Resource Center',alt:'Enclave logo'},
 {id:'genc',url:'https://newspace.douggarceau.workers.dev/',img:'/showcase/img/xp/global-enclave.svg',shape:'sq',
  k:'Community',title:'Global Enclave',sub:'Cancer news and a social community for patients, families and caregivers.',d:'Join the community',alt:'Global Enclave logo'}
];
var css='@media(min-width:1280px){main .layout.has-xp{display:grid;grid-template-columns:minmax(0,1fr) 290px;gap:28px;align-items:start;width:min(1460px,calc(100% - 40px))}main .layout.has-xp>.mid{grid-column:1;grid-row:1}}'+
'.xp-rail{grid-column:2;grid-row:1;margin-top:10px;min-width:0}'+
'.ad27{display:flex;gap:14px;align-items:center;text-decoration:none!important;color:#F3E9D2!important;background:linear-gradient(#1B3460,#12284A);border:1px solid rgba(243,233,210,.28);border-radius:14px;padding:12px;margin:0 0 16px;box-sizing:border-box}'+
'.ad27 img{width:74px;height:auto;object-fit:cover;border-radius:3px;box-shadow:0 8px 18px -8px #000;flex:none;display:block;background:#000}'+
'.ad27.book img{aspect-ratio:2/3}.ad27.sq img{aspect-ratio:1;border-radius:8px}'+
'.ad27 .k{display:block;font:700 10px/1.2 "Libre Franklin",system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;opacity:.75;margin-bottom:4px}'+
'.ad27 b{display:block;font:800 18px/1.15 "Playfair Display",Georgia,serif;margin-bottom:3px}'+
'.ad27 .s{display:block;font:13px/1.3 "PT Serif",Georgia,serif;opacity:.85;margin-bottom:6px}'+
'.ad27 .d{display:block;font:700 12px/1.2 "Libre Franklin",system-ui,sans-serif;color:#fff;overflow-wrap:anywhere}.ad27>span{min-width:0}'+
'.ad27:hover{border-color:rgba(243,233,210,.7)}'+
'.ads27m{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;margin:14px 0;padding:0 0 8px;scrollbar-width:thin}'+
'.ads27m .ad27{flex:0 0 min(84%,340px);scroll-snap-align:start;margin:0}';
function card(a){var e=document.createElement('a');e.className='ad27 '+a.shape;e.dataset.ad=a.id;e.href=a.url;
 if(/^https?:/.test(a.url)){e.target='_blank';e.rel='noopener'}
 e.innerHTML='<img src="'+a.img+'" alt="'+a.alt+'" loading="lazy" width="74" height="74"><span><span class="k">'+a.k+'</span><b>'+a.title+'</b><span class="s">'+a.sub+'</span><span class="d">'+a.d+'</span></span>';return e}
function box(){var w=document.createElement('div');w.className='ads27';ADS.forEach(function(a){w.appendChild(card(a))});return w}
var mq=window.matchMedia('(min-width:1280px)');
function place(){
 if(!document.getElementById('ads27css')){var st=document.createElement('style');st.id='ads27css';st.textContent=css;document.head.appendChild(st)}
 var have=document.querySelector('.ads27');
 var layout=document.querySelector('main .layout');if(!layout)return;
 var rail=layout.querySelector(':scope>.xp-rail');
 if(mq.matches){
  layout.classList.add('has-xp');
  if(!rail){rail=document.createElement('aside');rail.className='xp-rail';rail.setAttribute('aria-label','More from Doug Garceau');layout.appendChild(rail)}
  if(have&&have.parentNode===rail)return;if(have)have.remove();var b=box();rail.appendChild(b);return}
 layout.classList.remove('has-xp');if(rail)rail.remove();
 var hero=document.getElementById('book');
 if(hero){if(have&&have.previousElementSibling===hero)return;if(have)have.remove();var m=box();m.classList.add('ads27m');hero.parentNode.insertBefore(m,hero.nextSibling)}
}
function go(){place();if(mq.addEventListener)mq.addEventListener('change',place);else mq.addListener(place)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
