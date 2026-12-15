/* Quartzsite, Arizona edition. Pages are drawn from the files in data/. Every listing links its source. */
(function(){
'use strict';
var LAT=33.6639,LON=-114.2299;
var D={};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var safeUrl=function(u){u=String(u||'');return /^https?:\/\//i.test(u)?u:(/^(\.\/|#)/.test(u)?u:'')};
var ext=function(u,t){u=safeUrl(u);return u?'<a href="'+esc(u)+'"'+(/^https?:/i.test(u)?' target="_blank" rel="noopener"':'')+'>'+esc(t)+'</a>':esc(t)};
var MON=['Jan.','Feb.','March','April','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
var DAY=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function fd(s){if(!s)return'';var p=String(s).slice(0,10).split('-');if(p.length<3)return esc(s);var d=new Date(+p[0],+p[1]-1,+p[2]);return DAY[d.getDay()]+', '+MON[d.getMonth()]+' '+d.getDate()+', '+d.getFullYear()}
function azDate(){var y,m,d;try{new Intl.DateTimeFormat('en-US',{timeZone:'America/Phoenix',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date()).forEach(function(p){if(p.type==='year')y=+p.value;else if(p.type==='month')m=+p.value;else if(p.type==='day')d=+p.value})}catch(e){}if(!(y&&m&&d)){var u=new Date(Date.now()-7*36e5);y=u.getUTCFullYear();m=u.getUTCMonth()+1;d=u.getUTCDate()}return new Date(y,m-1,d)}
function today(){var az=azDate();return az.getFullYear()+'-'+String(az.getMonth()+1).padStart(2,'0')+'-'+String(az.getDate()).padStart(2,'0')}
function isNew(s){if(!s)return false;var t=Date.parse(String(s).slice(0,10)+'T12:00:00-07:00');return Date.now()-t<36e5*24}

/* ---------- top menu ---------- */
var NAV=[['front','Now'],['news','News'],['calendar','Calendar'],['fun','Things to Do'],['community','Community'],['camping','Winter Camping in Quartzsite'],['intown','In Town'],['services','Services and Safety'],['faith','Religious Services'],['map','Map'],['distances','Distances'],['directory','Business Directory']];

/* ---------- side panel: add a box by adding a line here ---------- */
var SIDE=[
 ['Things to Do'],
 ['calendar','Event Calendar'],
 ['concerts','Concerts and Live Performances in Quartzsite'],
 ['activities','Activities and Groups'],
 ['funlinks','10 Fun Links'],
 ['rockgem','Rock and Gem Corner'],
 ['music-night',"Doug's Music Night"],
 ['hippies','Hippies and Jam Band Folks'],
 ['photos','Submit Your Photos'],
 ['chat','Quartzsite Chat Room'],
 ['shows','Big Show Guide: RV, Gem and Mineral Shows'],
 ['festivals','Major Music and Festival Events Within 50 Miles'],
 ['Winter Camper Needs'],
 ['water','Dump, Water and Trash Stations'],
 ['mail','Mail and Package Pickup'],
 ['medical','Medical Care'],
 ['internet','Cell Signal and Internet'],
 ['fuel','Propane and Fuel'],
 ['gas','Gas and Propane Prices'],
 ['camping-rules','Camping Rules and Permits'],
 ['laposa','La Posa Front Office'],
 ['weather','Weather Alerts'],
 ['calendar','Event Calendar'],
 ['open-season',"What's Open This Season"],
 ['rv-repair','RV Repair'],
 ['More in Quartzsite'],
 ['gov','Local Government Announcements'],
 ['announcements','Community Announcements'],
 ['classifieds','Quartzsite Classified Ads'],
 ['personals','Personals'],
 ['lost-pets','Lost Pets'],
 ['roommates','Roommate, RV Mate, or Tent and Campsite Mate Wanted'],
 ['stores','Stores in Quartzsite'],
 ['jobs','Local Help Wanted'],
 ['media','Local Media'],
 ['news-sources','Other Quartzsite News Sources'],
 ['newcomers',"Newcomer's Guide"],
 ['emergency','Emergency Information'],
 ['distances','Distances'],
 ['map','Interactive Map']
];

/* ---------- listing pages: [title, lede, sources] ---------- */
function V(key){var v=D.visit&&D.visit.sections||[];for(var i=0;i<v.length;i++)if(v[i].key===key)return v[i].items;return[]}
function P(key){var a=[].concat((D.pa&&D.pa.sections)||[],(D.pb&&D.pb.sections)||[]);for(var i=0;i<a.length;i++)if(a[i].key===key)return a[i];return null}
function PI(key){var s=P(key);return s?s.items:[]}
function DIR(cat){return((D.dir&&D.dir.items)||[]).filter(function(x){return x.c===cat})}
var PAGES={
 'camping-rules':{t:'Camping Rules and Permits',l:'Federal Bureau of Land Management camping around Quartzsite: the La Posa Long-Term Visitor Area permits and the 14-day areas.',get:function(){return V('camping')}},
 'water':{t:'Dump, Water and Trash Stations',get:function(){return V('water').concat(DIR('Laundry, showers, water and dump'))}},
 'mail':{t:'Mail and Package Pickup',get:function(){return V('mail').concat(DIR('Mail and packages'))}},
 'medical':{t:'Medical Care',l:'For an emergency, call 911.',get:function(){return V('medical').concat(DIR('Health and medical'))}},
 'emergency':{t:'Emergency Information',l:'For a fire, crime in progress or medical emergency, call 911.',get:function(){return V('medical').concat(PI('tires'))}},
 'internet':{t:'Cell Signal and Internet',sec:'internet'},
 'fuel':{t:'Propane and Fuel',get:function(){return DIR('Fuel and propane')}},
 'weather':{t:'Weather Alerts',l:'Current conditions and any active National Weather Service alerts for Quartzsite appear at the top of this page.',wx:1,get:function(){return V('weather')}},
 'rv-repair':{t:'RV Repair and Service',get:function(){return DIR('RV repair and parts')}},
 'getting':{t:'Getting to Quartzsite',get:function(){return V('getting')}},
 'sights':{t:'Things to See Near Quartzsite',get:function(){return V('sights')}},
 'restaurants':{t:'Restaurants',get:function(){return DIR('Restaurants')}},
 'bars':{t:'Bars',get:function(){return DIR('Food and drink')}},
 'music-venues':{t:'Music Venues',soon:1},
 'treats':{t:'Ice Cream and Treats',soon:1},
 'groceries':{t:'Groceries, Water Jugs and Ice',sec:'groceries',plus:function(){return DIR('Groceries')}},
 'pharmacy':{t:'Pharmacies and Prescription Refills',sec:'pharmacy'},
 'laundry':{t:'Laundromats',sec:'laundry'},
 'banks':{t:'Banks and ATMs',sec:'banks',plus:function(){return DIR('Banks and money')}},
 'tires':{t:'Tire Shops and Towing',sec:'tires',plus:function(){return DIR('Auto and tire service')}},
 'camping-supply':{t:'Camping Supply Shops',sec:'camping-supply'},
 'gyms':{t:'Local Gyms',sec:'gyms'},
 'showers':{t:'Showers in the Area',sec:'showers'},
 'rvparks':{t:'RV Parks',get:function(){return DIR('RV parks')}},
 'lodging':{t:'Lodging',get:function(){return DIR('Lodging')}},
 'rockshops':{t:'Gems, Rocks and Swap Meet Venues',get:function(){return DIR('Gems, rocks and swap meets')}},
 'shops':{t:'Shops',get:function(){return DIR('Shops and gifts')}},
 'delivery':{t:'Delivery and Rides',sec:'delivery'},
 'marijuana':{t:'Marijuana and Dispensaries',sec:'marijuana'},
 'guns':{t:'Gun Laws, Gun Shops and Shooting Ranges',sec:'guns'},
 'safety':{t:'Desert Safety',sec:'safety'},
 'border':{t:'Los Algodones Border Crossing',sec:'border'},
 'scams':{t:'Scam and Theft Warnings',sec:'scams'},
 'pets':{t:'Pet Corner: Veterinarians and Pet Care',sec:'pets',board:'pets'},
 'town':{t:'Town Government and Public Services',get:function(){return V('government').concat(DIR('Community and public services'))}},
 'open-season':{t:"What's Open This Season",l:'Many Quartzsite businesses keep seasonal hours that change during the winter. Confirmed seasonal hours will be listed here as each business posts them; until then, check the In Town listings and call ahead.',soon:1},
 'festivals':{t:'Major Music and Festival Events Within 50 Miles'},
 'donate':{t:'Support This Site'},
 'media':{t:'Local Media'},
 'stores':{t:'Stores in Quartzsite'},
 'jobs':{t:'Local Help Wanted'},
 'advertise':{t:'Advertise'},
 'laposa':{t:'La Posa Front Office',l:'Where to pay for a La Posa Long-Term Visitor Area permit, and what the camping area has.',get:function(){return(D.fun&&D.fun.laposa)||[]}},
 'facts':{t:'Quartzsite Facts',sec:'facts'},
 'funlinks':{t:'10 Fun Links',get:function(){return(D.fun&&D.fun.items)||[]}},
 'news-sources':{t:'Other Quartzsite News Sources',l:'Other places that report Quartzsite news and events. Each link was opened and checked on Dec. 14, 2026.',get:function(){return(D.fun&&D.fun.sources)||[]}}
};
var HUBS={
 fun:{t:'Things to Do',l:'Shows, music, dances, groups and gatherings in and around Quartzsite.',rows:['calendar','concerts','shows','rockgem','festivals','activities','funlinks','music-night','jams','musicians','hippies','hippies-chat','photos','chat','sights','critters','hometowns']},
 camping:{t:'Winter Camping in Quartzsite',l:'What winter visitors need: where to camp, where to dump and fill, mail, medical care and the rules on federal land.',rows:['newcomers','camping-rules','water','mail','showers','fuel','medical','weather','safety','internet','getting','sights','shows']},
 newcomers:{t:"Newcomer's Guide",l:'Start here if this is your first winter in Quartzsite: where to camp, where to get water and dump, where to meet people and what to do. Each page lists sources.',rows:['fun','activities','chat','camping-rules','water','mail','fuel','showers','medical','emergency','safety','weather','internet','delivery','town','gas','rockgem','distances','map']},
 intown:{t:'In Town',l:'Businesses and services in the town of Quartzsite.',rows:['stores','restaurants','bars','music-venues','treats','groceries','pharmacy','laundry','banks','fuel','rv-repair','tires','camping-supply','gyms','showers','rvparks','lodging','rockshops','shops','open-season']},
 services:{t:'Services and Safety',rows:['emergency','medical','pharmacy','internet','delivery','safety','weather','border','scams','marijuana','guns','pets','town','gov','facts']},
 community:{t:'Community',l:'Boards where anyone can post. Groups and events are run by the volunteers who post them.',rows:['activities','announcements','classifieds','volunteer','musicians','music-night','jams','hippies','hippies-chat','personals','chat','photos','hometowns','lost-pets','roommates','lostfound','rides','pets-board','checkin','swap','critters','cleanup']}
};
/* community boards: open posting; posting goes live when the board server is connected */
var BOARDS={
 announcements:{t:'Community Announcements',l:'Post your own Quartzsite-related announcement. Official town notices are under Local Government Announcements.',f:['What is the announcement?','Date and place, if any','Contact (optional)']},
 classifieds:{t:'Quartzsite Classified Ads',l:'Two kinds of ads: Help Wanted and For Sale.',kinds:['Help Wanted','For Sale'],f:['What is it?','Price or pay','Contact information'],photo:1},
 volunteer:{t:'Volunteer Board: Needing Help and Offering Help',l:'If you need a hand, post what you need. If you can help, post what you can do.',kinds:['Needing Help','Offering Help'],f:['What help?','When and where','Contact']},
 activities:{t:'Activities and Groups',groups:1,l:'Groups are run by the volunteers who post them. To start a group, post it here.',kinds:['Hiking','Yoga','Mahjong and Card Games','Rockhounding and Gem Hunting','Off-Road and ATV Rides','Pickleball','Potlucks and Campfire Nights','Stargazing','Metal Detecting','Arts, Crafts and Jewelry Making','Other'],f:['What are you trying to do?','What day, time and place?','Do you want help setting it up?','Contact']},
 musicians:{t:'Musicians Board',l:'Musicians in Quartzsite this winter: list what you play and the gear you brought.',f:['Name to show','Instrument','Gear you brought','How to reach you']},
 'music-night':{t:"Doug's Music Night",l:'A music night is coming. Date and place have not been set. Musicians can list themselves on the Musicians Board.',soon:1,link:'musicians'},
 jams:{t:'Jam Sessions and Music Nights',l:'Post a jam session or music night.',f:['What and who can join','Day, time and place','Contact']},
 chat:{t:'Quartzsite Chat Room',l:'Open chat for people in Quartzsite.',chat:1},
 photos:{t:'Submit Your Photos',l:'Photos from concerts, last night’s activities, sunsets, rigs and campsites. Real photos only.',f:['Caption'],photo:1},
 hometowns:{t:'Where Are You From',l:'Add your hometown (town and state only) to the map of where visitors come from.',f:['Town','State or province']},
 lostfound:{t:'Lost and Found',kinds:['Lost','Found'],f:['What was lost or found?','Where and when','Contact']},
 rides:{t:'Ride Board',l:'Rides to the airport, hospital, Yuma, Los Algodones or errands.',kinds:['Ride Needed','Ride Offered'],f:['Where to, and when','Contact']},
 'pets-board':{t:'Pet Corner: Lost Pets and Pet Sitting',kinds:['Lost Pet','Found Pet','Pet Sitting'],f:['Details','Where and when','Contact'],link:'pets'},
 checkin:{t:'Neighbor Check-In',l:'For people camping alone: find a neighbor who will check on you, or offer to check on someone.',kinds:['Would like a check-in','Can check on someone'],f:['Where you are camping (general area only)','Contact']},
 swap:{t:'Swap and Giveaway',l:'Tools, parts and gear to swap, lend or give away.',kinds:['Swap','Lend','Give Away','Wanted'],f:['What is it?','Contact'],photo:1},
 critters:{t:'Critter Sightings',l:'Wildlife you have seen around Quartzsite. Live animals only.',f:['What did you see?','Where and when'],photo:1},
 hippies:{t:'Hippies and Jam Band Folks',l:'A board for hanging out, drum circles, jam sessions, jam-band and Dead-style shows, and meeting people. Adults 18 and over only for meeting and dating posts.',kinds:['Hang Out','Drum Circle','Jam Session','Show or Gathering','Meet Someone (18+)'],f:['What is it?','Day, time and place','Contact']},
 'hippies-chat':{t:'Hippies and Jam Band Folks Chat Room',l:'Open chat for the hippie and jam band crowd in Quartzsite. Adults 18 and over.',chat:1},
 personals:{t:'Personals',l:'Personal ads for adults 18 and over. No explicit content. For your safety, use a separate email address to be contacted, not your home address or phone number.',kinds:['Men Seeking Women','Women Seeking Men','Women Seeking Women','Men Seeking Men','Friends Only','Activity Partner','Other'],sex:['Friends Only','Activity Partner'],f:['About you and who you would like to meet','Contact (a separate email address is safest)'],photo:1,post:'Post a Personal Ad',note:'Post whatever you like, but please keep it clean and respectful. Nothing vulgar or sexually explicit, please.'},
 'lost-pets':{t:'Lost Pets',l:'Post a photo of your pet and the details.',f:['Details: pet’s name, where and when last seen, how to reach you'],photo:1,post:'Post a Lost Pet'},
 roommates:{t:'Roommate, RV Mate, or Tent and Campsite Mate Wanted',l:'For people looking for a roommate, an RV mate or a tent and campsite mate, and for people who want to share expenses or space in their RV. For your safety, use a separate email address to be contacted and meet in a public place first.',f:['Details and how to reach you'],photo:1,post:'Post an Ad'},
 finds:{t:"Readers' Best Finds",l:'Share a photo of a rock, mineral or gem you found or bought in Quartzsite, and where you found it if you like.',f:['What is it, and where did you find or buy it?'],photo:1,post:'Post a Find'},
 cleanup:{t:'Volunteer Cleanup Days',l:'Post a cleanup day on the desert land.',f:['Where and when','Contact']}
};

function nav(cur){var top=cur;['newcomers'].concat(HUBS.camping.rows).forEach(function(k){if(cur===k)top='camping'});
 if(HUBS.intown.rows.indexOf(cur)>-1)top='intown';if(HUBS.services.rows.indexOf(cur)>-1&&!(cur in HUBS))top=top==='camping'?top:'services';if(BOARDS[cur])top='community';if(cur.indexOf('story/')===0)top='news';
 document.getElementById('nav').innerHTML=NAV.map(function(n){return'<a class="nb27" href="#'+n[0]+'"'+(n[0]===top?' aria-current="page"':'')+'>'+esc(n[1])+'</a>'}).join('')}
function side(){document.getElementById('side').innerHTML=SIDE.map(function(s){return s.length===1?'<h3>'+esc(s[0])+'</h3>':'<a class="sbox" href="#'+s[0]+'">'+esc(s[1])+'</a>'}).join('')}
function title(k){if(PAGES[k])return PAGES[k].t;if(HUBS[k])return HUBS[k].t;if(BOARDS[k])return BOARDS[k].t;var m={fun:'Things to Do',rockgem:'Rock and Gem Corner',gas:'Gas and Propane Prices',gov:'Local Government Announcements',calendar:'Event Calendar',concerts:'Concerts and Live Performances in Quartzsite',shows:'Big Show Guide: RV, Gem and Mineral Shows',faith:'Religious Services and Spiritual Observances',news:'Quartzsite News',map:'Interactive Map',distances:'Distances',directory:'Business Directory'};return m[k]||k}

/* ---------- row renderers ---------- */
function itemRow(x){
 var name=x.name||x.n||'',url=x.url||x.w||'',about=x.about||x.blurb||x.b||'',addr=x.address||x.a||x.where||'',phone=x.phone||x.p||'',hours=x.hours||x.when||'',price=x.price||'';
 var src=x.src||'';if(!src&&x.s&&x.s[0])src=x.s[0][1];
 var meta=[addr,hours,price,phone?'<a href="tel:'+esc(phone.replace(/[^\d+]/g,''))+'">'+esc(phone)+'</a>':''].filter(Boolean);
 return'<li><span class="t">'+ext(url||src,name)+'</span>'+(x.kind?'<span class="m">'+esc(x.kind)+'</span>':'')+(about?'<span class="d">'+esc(about)+'</span>':'')+(meta.length?'<span class="m">'+meta.map(function(m){return/^<a /.test(m)?m:esc(m)}).join(' · ')+'</span>':'')+(src&&src!==url?'<span class="s">Source: '+ext(src,hostOf(src))+'</span>':'')+'</li>'}
function hostOf(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return'source'}}
function evRow(e){var when=fd(e.date)+(e.end&&e.end!==e.date?' to '+fd(e.end):'')+(e.time?' · '+esc(e.time):'');
 return'<li><span class="date">'+when+'</span><span class="t">'+ext(e.url,e.artists)+'</span>'+(e.blurb?'<span class="d">'+esc(e.blurb)+'</span>':'')+'<span class="m">'+[e.venue,e.address,e.hours,e.price].filter(Boolean).map(esc).join(' · ')+'</span>'+(e.src?'<span class="s">Source: '+ext(e.url,e.src)+'</span>':'')+'</li>'}
function navRows(keys){return'<ul class="rows navrows">'+keys.map(function(k){return'<li><a href="#'+k+'">'+esc(title(k))+'</a></li>'}).join('')+'</ul>'}
function list(items){return items&&items.length?'<ul class="rows">'+items.map(itemRow).join('')+'</ul>':'<p class="soon">Listings coming soon.</p>'}

/* ---------- pages ---------- */
function storiesSorted(){return((D.stories)||[]).slice().sort(function(a,b){return String(b.date).localeCompare(String(a.date))})}
function storyRow(s){return'<li><span class="date">'+(isNew(s.date)?'<span class="new">NEW</span>':'')+fd(s.date)+'</span><span class="t"><a href="#story/'+esc(s.slug)+'">'+esc(s.title)+'</a></span><span class="d">'+esc(s.dek)+'</span></li>'}
function upcoming(ev){var t=today(),seen={};return(ev||[]).filter(function(e){var k=e.date+'|'+(e.url||e.artists);if(seen[k])return false;seen[k]=1;return(e.end||e.date)>=t}).sort(function(a,b){return String(a.date).localeCompare(String(b.date))})}
function govRows(n,front){var g=((D.gov&&D.gov.items)||[]).filter(function(x){return!front||noSr(x)}).sort(function(a,b){return String(b.date).localeCompare(String(a.date))});if(n)g=g.slice(0,n);
 return'<ul class="rows">'+g.map(function(x){return'<li><span class="date">'+fd(x.date)+' · '+esc(x.agency)+'</span><span class="t">'+ext(x.url,x.title)+'</span><span class="d">'+esc(x.sum)+'</span></li>'}).join('')+'</ul>'}
function factOfDay(){var f=PI('facts').filter(noSr);if(!f.length)return'';var d=new Date(),n=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5),x=f[n%f.length];
 return'<section class="panel"><h2>Quartzsite Fact of the Day</h2><p class="d" style="font-size:19px;margin:0">'+esc(x.about||x.name)+'</p><p class="s" style="font-size:15px;margin:8px 0 0">Source: '+ext(x.url,hostOf(x.url))+'</p></section>'}
var SENIOR=/\b(senior|seniors|retiree|retirees|retired|retirement|elderly|medicare|aarp|55\+|over 55)\b/i;
function noSr(x){if(!x)return true;return!['name','title','h','dek','where','venue','artists','sum','about','agency','genre'].some(function(k){return typeof x[k]==='string'&&SENIOR.test(x[k])})}
function todayList(){var T=(D.tonight&&D.tonight.items)||[];var az=azDate(),dw=az.getDay(),mo=az.getMonth()+1,nth=Math.ceil(az.getDate()/7);
 var ymd=az.getFullYear()+'-'+('0'+mo).slice(-2)+'-'+('0'+az.getDate()).slice(-2);return T.filter(function(t){if(t.until&&ymd>t.until)return false;if(t.days.indexOf(dw)<0||t.months.indexOf(mo)<0)return false;if(t.nth==null)return true;return[].concat(t.nth).indexOf(nth)>-1})}
function todayStrip(){var L=todayList().filter(noSr);if(!L.length)return'';return'<section class="panel today"><h2>What\'s On Today</h2><ul class="rows">'+L.map(function(t){return'<li><span class="t">'+ext(t.url,t.name)+'</span><span class="m">'+esc(t.where)+'</span></li>'}).join('')+'</ul><p class="s" style="font-size:15px;margin:8px 0 0">'+esc(D.tonight.note)+' <a href="#activities">More things to do</a></p></section>'}
function dirLink(a){return'<a href="https://www.google.com/maps/dir/?api=1&amp;origin=Quartzsite%2C%20AZ&amp;destination='+encodeURIComponent(a)+'" target="_blank" rel="noopener">Directions</a>'}
function wxPanel(){return'<section class="panel" id="wxp"><h2>Quartzsite Weather</h2><div id="wxb"><p class="soon">Loading the forecast…</p></div><p class="s" style="font-size:15px;margin:10px 0 0">Forecast from <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>; alerts from the <a href="https://forecast.weather.gov/MapClick.php?lat=33.6639&amp;lon=-114.2299" target="_blank" rel="noopener">National Weather Service</a>.</p></section>'}

function render(key,el){
 var k=(typeof key==='string'&&key)||decodeURIComponent((location.hash||'#front').slice(1))||'front',h='';
 if(!el){nav(k);window.scrollTo(0,0);}
 if(k==='front'){
  var all=storiesSorted(),st=all.filter(function(s){return noSr(s)&&s.title&&s.slug&&(!s.until||s.until>=today())&&(!s.date||s.date<=today())});
  var first=st.shift();
  var cover=first?'<a class="nd-hero" data-edition-date="'+esc(first.date)+'" href="#story/'+esc(first.slug)+'"><span class="ht">'+esc(first.title)+'</span><span class="hd">'+esc(first.dek)+'</span><span class="hg">Read the story →</span></a>':'';

  h='<h1 class="sr">Quartzsite, Arizona Community Website</h1>'+cover
   +'<section class="panel nd-news"><h2>News</h2><ul class="rows">'+st.slice(0,6).map(storyRow).join('')+'</ul><p><a class="btn btn2" href="#news">All Quartzsite news</a></p></section>'
   +todayStrip()+wxPanel()
   +'<section class="panel"><h2>Coming Up in Quartzsite</h2><ul class="rows">'+upcoming((D.cal&&D.cal.events||[]).concat(D.concerts&&D.concerts.events||[])).filter(noSr).slice(0,8).map(evRow).join('')+'</ul><p><a class="btn btn2" href="#calendar">Full event calendar</a></p></section>'
   +'<section class="panel"><h2>Join In</h2>'+navRows(['activities','hippies','chat','photos','music-night','musicians','personals','classifieds'])+'</section>'

   +'<section class="panel"><h2>Local Government Announcements</h2>'+govRows(4,1)+'<p><a class="btn btn2" href="#gov">All announcements</a></p></section>'
   +factOfDay();
 }else if(k==='news'){
  h='<h1 class="room">Quartzsite News</h1><section class="panel"><ul class="rows">'+storiesSorted().map(storyRow).join('')+'</ul></section>'
   +'<section class="panel"><h2>Quartzsite News Links</h2><ul class="rows">'+((D.hl&&D.hl.items)||[]).slice().sort(function(a,b){return String(b.date).localeCompare(String(a.date))}).map(function(x){return'<li><span class="date">'+fd(x.date)+' · '+esc(x.outlet)+'</span><span class="t">'+ext(x.url,x.h)+'</span><span class="d">'+esc(x.sum)+'</span></li>'}).join('')+'</ul></section>';
 }else if(k.indexOf('story/')===0){
  var s=(D.stories||[]).filter(function(x){return x.slug===k.slice(6)})[0];
  h=s?'<article class="story"><p class="date">'+fd(s.date)+'</p><h1 class="room">'+esc(s.title)+'</h1><p class="dek">'+esc(s.dek)+'</p>'+s.body.map(function(p){return'<p>'+esc(p)+'</p>'}).join('')+'<section class="panel"><h2>Sources</h2><ul class="rows">'+(s.sources||[]).map(function(x){return'<li><span class="t">'+ext(x.url,x.title)+'</span><span class="m">'+esc(x.outlet)+(x.date?' · '+fd(x.date):'')+'</span></li>'}).join('')+'</ul></section><p><a class="btn btn2" href="#news">All Quartzsite news</a></p></article>':'<p class="soon">That story is no longer listed.</p>';
 }else if(k==='calendar'){
  var ev=upcoming((D.cal&&D.cal.events||[]).concat(D.concerts&&D.concerts.events||[]));
  h='<h1 class="room">Event Calendar</h1><p class="lede">Events in Quartzsite, soonest first. Each links the page that lists it.</p><section class="panel"><ul class="rows">'+ev.map(evRow).join('')+'</ul></section>';
 }else if(k==='concerts'){
  h='<h1 class="room">Concerts and Live Performances in Quartzsite</h1><section class="panel"><ul class="rows">'+upcoming(D.concerts&&D.concerts.events).map(evRow).join('')+'</ul></section><section class="panel"><h2>Doug\'s Music Night</h2><p class="d">A music night is coming. Date and place have not been set. Musicians can list themselves on the <a href="#musicians">Musicians Board</a>.</p></section>'+navRows(['festivals','jams','musicians']);
 }else if(k==='shows'){
  h='<h1 class="room">Big Show Guide: RV, Gem and Mineral Shows</h1><section class="panel"><h2>Show Dates</h2><ul class="rows">'+upcoming(D.cal&&D.cal.events).filter(function(e){return/show|market/.test(e.genre)}).map(evRow).join('')+'</ul></section><section class="panel"><h2>Show Venues</h2>'+list(V('gems'))+'</section>';
 }else if(k==='gov'){
  h='<h1 class="room">Local Government Announcements</h1><p class="lede">Official notices from the Town of Quartzsite, La Paz County and state agencies, newest first.</p><section class="panel">'+govRows()+'</section>'+navRows(['town']);
 }else if(k==='faith'){
  h='<h1 class="room">Religious Services and Spiritual Observances</h1><p class="lede">Worship services and spiritual gatherings in Quartzsite, listed alphabetically. Confirm times with each group.</p><section class="panel">'+list(D.faith&&D.faith.items)+'</section>';
 }else if(k==='directory'){
  var cats=(D.dir&&D.dir.cats)||[];h='<h1 class="room">Business Directory</h1><p class="lede">Businesses and services in Quartzsite. Confirm hours before you go.</p>'+cats.map(function(c){var it=DIR(c);return it.length?'<section class="panel"><h2>'+esc(c)+'</h2>'+list(it)+'</section>':''}).join('');
 }else if(k==='gas'){var fs=DIR('Fuel and propane').filter(function(x){return!/Supercharger/.test(x.n)});
  h='<h1 class="room">Gas and Propane Prices</h1><p class="lede">Fuel prices in Quartzsite change often. Current prices for each station are on <a href="https://www.gasbuddy.com/gasprices/arizona/quartzsite" target="_blank" rel="noopener">GasBuddy\'s Quartzsite page</a>, which shows when each price was last reported.</p><section class="panel"><h2>Fuel Stations in Quartzsite</h2><ul class="rows">'+fs.map(function(x){return'<li><span class="t">'+esc(x.n)+'</span><span class="m">'+esc(x.a)+'</span>'+(x.b?'<span class="d">'+esc(x.b)+'</span>':'')+'<span class="s">'+dirLink(x.a)+'</span></li>'}).join('')+'</ul></section>'+navRows(['fuel','distances']);
}else if(k==='media'||k==='stores'||k==='jobs'){var LD={media:'Radio, newspapers, scanner feeds and radio channels for the Quartzsite area, plus jam band radio.',stores:'Groceries, camping supplies, RV dealers and repair, oil changes, firewood and ice, and liquor in and around Quartzsite. Miles are from the center of town.',jobs:'Job openings in Quartzsite and where to look for more. Check each listing with the employer before you apply.'};
  h='<h1 class="room">'+esc(title(k))+'</h1><p class="lede">'+LD[k]+'</p>'+((D.fun&&D.fun[k])||[]).map(function(g){return'<section class="panel"><h2>'+esc(g.h)+'</h2><ul class="rows">'+g.items.map(function(x){var r=itemRow(x),add='';if(x.live)add+='<a class="qzlive" href="'+esc(x.live)+'" target="_blank" rel="noopener">Listen Live</a>';if(k==='stores'&&x.address&&/^\d/.test(x.address))add+='<a class="qzlive" href="https://www.google.com/maps/dir/?api=1&amp;destination='+encodeURIComponent(x.address)+'" target="_blank" rel="noopener">Directions</a>';return add?r.replace(/<\/li>$/,add+'</li>'):r}).join('')+'</ul></section>'}).join('')+(k==='jobs'?'<p class="lede"><a href="#classifieds">Hiring? Post a help wanted ad in the Quartzsite Classified Ads.</a></p>':'');
 }else if(k==='advertise'){
  h='<div class="qzquiet"><p class="qzadcp">Contact the Publisher: <a href="mailto:publisher@islandnewsmedia.com">publisher@islandnewsmedia.com</a></p><h1 class="room">Advertise</h1><section class="panel qzdon"><h2>Put your business in front of the Quartzsite area</h2><p>A box in the side panel of the Quartzsite, Arizona Community Website runs $30 for 30 days. It carries your name, a line about you and a link or phone number, and it shows on every page, on desktop and phone.</p><p><strong>No money up front. No design needed.</strong> Send your business name, a logo or photo, a line about you and a phone number or website. We design the ad, run it and bill you.</p><ul class="rows"><li><span class="t">Side panel box</span><span class="d">$30 for 30 days. Shows on every page.</span></li><li><span class="t">Larger ads</span><span class="d">Ask us.</span></li></ul><p><a class="btn qzpay" href="mailto:publisher@islandnewsmedia.com?subject=Advertising%20on%20the%20Quartzsite%2C%20Arizona%20Community%20Website">Advertise with us</a></p></section></div>';
 }else if(k==='donate'){
  h='<div class="qzquiet"><h1 class="room">Support This Site</h1><section class="panel qzdon"><p style="font-size:13px;line-height:1.5;opacity:.8">This is a community resource being run and managed at substantial cost. Please do your part.</p><p>Researching and maintaining these sites come with real costs, and your support keeps them online and the research going. If you&#x27;ve used the listings, the stories or the research, please send what you believe is fair. Thank you.</p><p><a class="btn qzpay" href="https://donate.stripe.com/eVq28s4nr6fn32K0i42cg00" target="_blank" rel="noopener">Help cover the costs by credit or debit card</a></p><p class="qzcards" aria-label="Cards accepted"><span class="qzcard">VISA</span><span class="qzcard">Mastercard</span><span class="qzcard">AMEX</span><span class="qzcard">Discover</span><span class="qzcard">Apple Pay</span><span class="qzcard">Google Pay</span></p><p class="qzsmall">Card payments are processed securely by Stripe.</p><div class="btcbox"><p class="btch">Help cover the costs with Bitcoin</p><p class="qzsmall">Send on the Bitcoin network only (not Bitcoin Cash or other networks).</p><code>32vkMa1Lixt3zBsStWmqNRubpotAPVkdWf</code><button type="button" onclick="navigator.clipboard.writeText(\'32vkMa1Lixt3zBsStWmqNRubpotAPVkdWf\');this.textContent=\'Copied\'">Copy address</button> <a href="bitcoin:32vkMa1Lixt3zBsStWmqNRubpotAPVkdWf">Open in wallet app</a></div></section></div>';
 }else if(k==='festivals'){var FP=['Arise Alliance Church gospel','Tyson Wells Rock','Desert Gardens International','Parker 400','Quartzsite Sports','Content Creators','QuartzFest','QIA Pow Wow','BlueWater headline','Quartzsite Quilt','Quartzsite Gold Show','Colorado River Fair','Buck Connors'];var AL=D.actfull?[].concat.apply([],D.actfull.groups.map(function(g){return g.items})):[];
  h='<h1 class="room">Major Music and Festival Events Within 50 Miles</h1><p class="lede">The big shows, festivals and concerts of the 2026-27 season in Quartzsite, Parker and Blythe, in date order. Each one is confirmed for this season by its source.</p><section class="panel"><ul class="rows">'+FP.map(function(n){return AL.filter(function(x){return x.n.indexOf(n)===0&&x.st==='c'})[0]}).filter(Boolean).map(actRow).join('')+'</ul></section>'+navRows(['calendar','concerts','shows','activities']);
 }else if(k==='rockgem'){var rh=((D.acts&&D.acts.items)||[]).filter(function(x){return/rockhound/i.test(x.name)});
  h='<h1 class="room">Rock and Gem Corner</h1><p class="lede">Gem and mineral shows in Quartzsite, where to look for rocks, and readers\' best finds.</p><section class="panel"><h2>Show Dates</h2><ul class="rows">'+upcoming(D.cal&&D.cal.events).filter(function(e){return/gem|rock|mineral|prospect|treasure/i.test(e.artists)}).map(evRow).join('')+'</ul></section><section class="panel"><h2>Show Grounds and Venues</h2>'+list(V('gems'))+'</section><section class="panel"><h2>Where to Look for Rocks</h2>'+list(rh)+(D.actfull?'<ul class="rows">'+[].concat.apply([],D.actfull.groups.map(function(g){return g.items})).filter(function(x){return/Gem & Mineral Club|Metal Detecting|Crystal Hill/.test(x.n)}).map(actRow).join('')+'</ul>':'')+'<p class="d" style="font-size:16px">Collecting rules differ on Bureau of Land Management land, state trust land and the Kofa National Wildlife Refuge. Check with the managing agency before you collect.</p></section>'+navRows(['finds','shows','rockshops']);
 }else if(k==='map'){h=mapPage()}
 else if(k==='distances'){h=distPage()}
 else if(HUBS[k]){h='<h1 class="room">'+esc(HUBS[k].t)+'</h1>'+(HUBS[k].l?'<p class="lede">'+esc(HUBS[k].l)+'</p>':'')+'<section class="panel">'+navRows(HUBS[k].rows)+'</section>'+(k==='community'?'<p class="qznote">This site is run by a volunteer as a public service. The webmaster does not organize and is not responsible for any events, groups or posts listed here.</p>':'')}
 else if(BOARDS[k]){h=boardPage(k)}
 else if(k==='admin'){h='<h1 class="room">Webmaster: Site Activity and Reported Posts</h1><section class="panel" id="adm"></section>'}
 else if(PAGES[k]){var p=PAGES[k],items=p.get?p.get():(p.sec?PI(p.sec):[]);if(p.plus)items=items.concat(p.plus());var sec=p.sec?P(p.sec):null;
  h='<h1 class="room">'+esc(p.t)+'</h1>'+(p.l?'<p class="lede">'+esc(p.l)+'</p>':'')+(p.wx?wxPanel():'')+(sec&&sec.intro?'<section class="panel"><p class="d" style="margin:0;font-size:19px">'+esc(sec.intro)+'</p></section>':'')+'<section class="panel">'+(p.soon&&!items.length?'<p class="soon">Listings coming soon.</p>':list(items))+'</section>'+(p.board?navRows(['pets-board']):'');}
 else h='<p class="soon">Page not found. <a href="#front">Front page</a></p>';
 if(el)h=h.replace(/<section class="panel([^"]*)">(?:\s*<h2>([\s\S]*?)<\/h2>)?/g,function(m,c,t){return'<section class="box qzp'+c+'">'+(t?'<div class="bh"><b>'+t+'</b></div>':'')+'<div class="qzin">'}).replace(/<\/section>/g,'</div></section>');
 (el||document.getElementById('view')).innerHTML=h;
 if(document.getElementById('wxb'))weather();
 if(k==='map')mapInit();
 if(window.QZB&&(BOARDS[k]||k==='admin'))window.QZB.load(k);
 document.querySelectorAll('[data-jump]').forEach(function(l){l.onclick=function(e){e.preventDefault();var t=document.getElementById(l.getAttribute('data-jump'));if(t)t.scrollIntoView({behavior:'smooth'})}});
 if(el)return;
 document.title=(k==='front'?'':title(k.indexOf('story/')===0?'news':k)+' · ')+'Quartzsite, Arizona Community Website';
 try{var hk=(location.hash||'').slice(1),wp=hk.indexOf('story/')===0?'/quartzsite/s/'+hk.slice(6)+'/':'/quartzsite/';if(location.pathname!==wp)history.replaceState(history.state,'',wp+location.search+location.hash)}catch(_){}
}

function actRow(x){var L=[['What',x.w],['Where',x.p],['When',x.d&&x.t?x.d+', '+x.t.charAt(0).toLowerCase()+x.t.slice(1):(x.d||x.t)],['Season',x.s],["Who's welcome",x.o],['Cost',x.c],['Running since',x.y],['Contact',x.k]];
 var ST={c:'Confirmed for 2026-27',h:'Venue hours',n:'Not yet confirmed for 2026-27'};return'<li><span class="t">'+esc(x.n)+'</span>'+(ST[x.st]?'<span class="d"><b>Status:</b> '+ST[x.st]+'</span>':'')+L.filter(function(r){return r[1]}).map(function(r){return'<span class="d"><b>'+esc(r[0])+':</b> '+esc(r[1])+'</span>'}).join('')+(!x.u&&x.src?'<span class="s">Source: '+esc(x.src)+'</span>':'')+(x.u?'<span class="s">Source: '+ext(x.u,/squarespace\.com/.test(x.u)?'Quartzsite Chamber of Commerce events page':/calendarwiz/.test(x.u)?'Desert Messenger community calendar':hostOf(x.u))+'</span>':'')+'</li>'}
function allActs(){var A=D.actfull;if(!A||!A.groups)return'<section class="panel"><h2>What Campers Do in Quartzsite</h2>'+list(D.acts&&D.acts.items)+'</section>';
 var n=0;A.groups.forEach(function(g){n+=g.items.length});
 return'<section class="panel"><h2>Things to Do in and Around Quartzsite</h2><p class="d" style="font-size:19px">'+n+' activities, gatherings, shows and clubs. '+esc(A.note)+'</p><ul class="rows navrows">'+A.groups.map(function(g,i){return'<li><a href="#activities" data-jump="ag'+i+'">'+esc(g.t)+' ('+g.items.length+')</a></li>'}).join('')+'</ul></section>'
  +A.groups.map(function(g,i){return'<section class="panel" id="ag'+i+'"><h2>'+esc(g.t)+'</h2>'+(g.l?'<p class="d" style="font-size:18px">'+esc(g.l)+'</p>':'')+'<ul class="rows">'+g.items.map(actRow).join('')+'</ul></section>'}).join('')}
function boardPage(k){var b=BOARDS[k];var h='<h1 class="room">'+esc(b.t)+'</h1>'+(b.l?'<p class="lede">'+esc(b.l)+'</p>':'');
 if(b.soon)return h+(b.link?navRows([b.link]):'');
 if(b.groups){h+='<section class="panel"><h2>Groups</h2><p class="d" style="font-size:19px">Start a group with one tap, then others can add their names.</p><p><button class="btn" type="button" id="gform"'+(window.QZB&&QZB.ready?'':' disabled')+'>Form a Group</button></p><div id="gbox"></div><div id="glist">'+(window.QZB&&QZB.ready?'':'<p class="soon">Groups open when posting opens.</p>')+'</div></section>';
  h+=allActs()}
 h+='<section class="panel" id="bform"><p><button class="btn" type="button" id="bopen"'+(window.QZB&&QZB.ready?'':' disabled')+'>'+(b.chat?'Join the chat':(b.post||'Write a post'))+'</button></p>'+(b.note?'<p class="d" style="font-size:19px">'+esc(b.note)+'</p>':'')+(window.QZB&&QZB.ready?'':'<p class="soon">Posting opens soon.</p>')+'</section>';
 if(b.kinds)h+='<section class="panel"><h2>Choose a section</h2><div class="kinds">'+b.kinds.map(function(x,i){return'<button type="button" class="btn btn2 kind" data-kind="'+esc(x)+'" aria-pressed="'+(i===0)+'">'+esc(x)+'</button>'}).join('')+'</div></section>';
 h+='<section class="panel"><h2>'+(b.chat?'Messages':'Posts')+'</h2><div id="bposts"><p class="soon">No posts yet.</p></div></section>';
 h+='<p class="qznote">This site is run by a volunteer as a public service. The webmaster does not organize and is not responsible for any events, groups or posts listed here.</p>';
 return h}

/* ---------- weather: Open-Meteo forecast, NWS alerts ---------- */
var WXC={0:'Clear',1:'Mostly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Fog',51:'Light drizzle',53:'Drizzle',55:'Heavy drizzle',61:'Light rain',63:'Rain',65:'Heavy rain',71:'Light snow',73:'Snow',75:'Heavy snow',80:'Rain showers',81:'Rain showers',82:'Heavy showers',95:'Thunderstorms',96:'Thunderstorms with hail',99:'Thunderstorms with hail'};
var wxCache=null;
function getWx(){if(wxCache)return wxCache;wxCache=fetch('https://api.open-meteo.com/v1/forecast?latitude='+LAT+'&longitude='+LON+'&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,weather_code&hourly=cloud_cover&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_gusts_10m_max,sunrise,sunset&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=America%2FPhoenix&forecast_days=5').then(function(r){return r.json()});return wxCache}
function hm(s){var d=new Date(s);return d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}
function weather(){var box=document.getElementById('wxb');
 getWx().then(function(w){var c=w.current,d=w.daily;
  var night=(w.hourly.time||[]).map(function(t,i){return[t,w.hourly.cloud_cover[i]]}).filter(function(x){return x[0].slice(0,10)===d.time[0]&&+x[0].slice(11,13)>=20});
  var cc=night.length?Math.round(night.reduce(function(a,x){return a+x[1]},0)/night.length):null;
  var star=cc==null?'':cc<20?'Good: mostly clear skies expected after 8 PM ('+cc+'% cloud cover).':cc<50?'Fair: some clouds expected after 8 PM ('+cc+'% cloud cover).':'Poor: cloudy skies expected after 8 PM ('+cc+'% cloud cover).';
  box.innerHTML='<div class="wx"><div class="big">'+Math.round(c.temperature_2m)+'°F</div><div class="now"><b>'+esc(WXC[c.weather_code]||'')+'</b><br>Feels like '+Math.round(c.apparent_temperature)+'°F · Wind '+Math.round(c.wind_speed_10m)+' mph, gusts '+Math.round(c.wind_gusts_10m)+' mph · Humidity '+c.relative_humidity_2m+'%</div></div>'
   +'<p class="d" style="margin:10px 0 0">Sunrise '+hm(d.sunrise[0])+' · Sunset '+hm(d.sunset[0])+(star?'<br>Stargazing tonight: '+esc(star):'')+'</p>'
   +'<div class="wxd">'+d.time.map(function(t,i){return'<div><b>'+(i===0?'Today':DAY[new Date(t+'T12:00').getDay()])+'</b>'+Math.round(d.temperature_2m_max[i])+'° / '+Math.round(d.temperature_2m_min[i])+'°<br>'+esc(WXC[d.weather_code[i]]||'')+'<br>Rain '+d.precipitation_probability_max[i]+'%<br>Gusts '+Math.round(d.wind_gusts_10m_max[i])+' mph</div>'}).join('')+'</div><div id="wxal"></div>';
  alerts();
 }).catch(function(){box.innerHTML='<p class="soon">The forecast could not be loaded. <a href="https://forecast.weather.gov/MapClick.php?lat=33.6639&amp;lon=-114.2299" target="_blank" rel="noopener">National Weather Service forecast for Quartzsite</a></p>'})}
function alerts(){fetch('https://api.weather.gov/alerts/active?point='+LAT+','+LON).then(function(r){return r.json()}).then(function(a){var el=document.getElementById('wxal');if(!el)return;var f=a.features||[];
 el.innerHTML=f.length?f.map(function(x){var p=x.properties;return'<div class="alert"><b>'+esc(p.event)+'</b>: '+esc(p.headline||'')+' <a href="https://alerts.weather.gov/search?area=AZ" target="_blank" rel="noopener">Details</a></div>'}).join(''):'<p class="d" style="margin:10px 0 0">No active weather alerts for Quartzsite.</p>'}).catch(function(){})}
function topbar(){var t=document.getElementById('twTime');function tick(){t.textContent=new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Phoenix'})}tick();setInterval(tick,3e4);
 getWx().then(function(w){document.getElementById('twTemp').textContent=Math.round(w.current.temperature_2m)+'°F';document.getElementById('twCond').textContent=WXC[w.current.weather_code]||''}).catch(function(){})}
function ticker(){var it=((D.hl&&D.hl.items)||[]).filter(noSr).slice(0,10);document.getElementById('tick').innerHTML=it.map(function(x){return ext(x.url,x.h)}).join('')}

/* ---------- map and distances (filled by qzmap.js when present) ---------- */
function mapPage(){return window.QZMAP?window.QZMAP.page():'<h1 class="room">Interactive Map</h1><p class="soon">The map is being built.</p>'}
function mapInit(){if(window.QZMAP)window.QZMAP.init(D)}
function distPage(){var L=(D.dist&&D.dist.items)||[];return'<h1 class="room">Distances</h1><p class="lede">Driving miles and typical drive times from Quartzsite.'+(D.dist&&D.dist.note?' '+esc(D.dist.note):'')+'</p><section class="panel">'+(L.length?'<ul class="rows">'+L.map(function(x){return'<li><span class="t">'+esc(x.name)+'</span><span class="d">'+esc(x.miles)+' miles · about '+esc(x.time)+'</span>'+(x.about?'<span class="m">'+esc(x.about)+'</span>':'')+'<span class="s"><a href="'+esc(x.dir)+'" target="_blank" rel="noopener">Directions</a></span></li>'}).join('')+'</ul>':'<p class="soon">Listings coming soon.</p>')+'</section>'}

/* ---------- visit counter, shown only to the publisher (?mh) ---------- */
function visits(){fetch('https://api.counterapi.dev/v1/douggarceau/quartzsite-visits/up').then(function(r){return r.json()}).then(function(j){if(/[?&]mh\b/.test(location.search)){var v=document.getElementById('visits');v.hidden=false;v.textContent='Page visits: '+j.count}}).catch(function(){})}

var files={stories:'stories',hl:'headlines',cal:'cal',dir:'directory',visit:'visit',faith:'faith',concerts:'concerts',gov:'gov',pa:'practical-a',pb:'practical-b',dist:'distances',places:'places',acts:'activities',fun:'funlinks',tonight:'tonight',actfull:'activities-full'};
Promise.all(Object.keys(files).map(function(k){return fetch('data/'+files[k]+'.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null}).then(function(j){D[k]=j}).catch(function(){D[k]=null})})).then(function(){
 if(D.stories&&!Array.isArray(D.stories))D.stories=D.stories.items||[];
 if(window.QZ_EMBED){window.QZ={D:D,page:render,title:title,BOARDS:BOARDS,esc:esc};document.dispatchEvent(new Event('qz-ready'));return}
 side();ticker();topbar();render();visits();
 document.dispatchEvent(new CustomEvent('quartzsite-edition',{detail:(D.stories||[]).map(s=>s.date).concat([D.hl&&D.hl.items&&D.hl.items.length&&D.hl.asof,D.cal&&D.cal.events&&D.cal.events.length&&D.cal.asof])}));window.addEventListener('hashchange',render);window.QZ={D:D,render:render,BOARDS:BOARDS,esc:esc};
});
})();
