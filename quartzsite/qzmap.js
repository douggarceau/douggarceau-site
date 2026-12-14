/* Interactive map: Leaflet with OpenStreetMap tiles. Pins come from data/places.json and data/distances.json. */
(function(){
'use strict';
var COL={'Food and Drink':'#E63946','Shows, Sights and Shops':'#1466D6','Groceries and Supplies':'#FFFFFF','Camping, RV and Fuel':'#FF7A00','Services':'#00A3E0','Religious Services':'#111111','Places to Drive To':'#9DA3AE'};
var map=null,layers={},on={};
function esc(s){return window.QZ.esc(s)}
function page(){
 return'<h1 class="room">Interactive Map</h1><p class="lede">Quartzsite, the surrounding desert and western Arizona. Tap a pin for the name, address and a link. Use the buttons to show or hide each kind of place.</p>'
  +'<div class="mapctl" id="mapctl"></div><div id="map" role="region" aria-label="Map of Quartzsite and western Arizona"></div>'
  +'<p class="mapbtns"><button class="btn btn2" type="button" id="mzTown">Show Quartzsite</button> <button class="btn btn2" type="button" id="mzRegion">Show western Arizona</button></p>'
  +'<p class="s" style="font-size:15px">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. Pin locations from the U.S. Census Bureau geocoder and are approximate. Distances are driving miles from the center of Quartzsite.</p>'}
function need(cb){if(window.L)return cb();
 var c=document.createElement('link');c.rel='stylesheet';c.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';c.integrity='sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';c.crossOrigin='';document.head.appendChild(c);
 var s=document.createElement('script');s.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';s.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';s.crossOrigin='';s.onload=cb;s.onerror=function(){var m=document.getElementById('map');if(m)m.innerHTML='<p class="soon" style="padding:20px">The map could not be loaded.</p>'};document.head.appendChild(s)}
function pin(color){return L.divIcon({className:'qzpin',html:'<span style="background:'+color+'"></span>',iconSize:[26,26],iconAnchor:[13,13],popupAnchor:[0,-12]})}
function init(D){need(function(){
 var el=document.getElementById('map');if(!el)return;if(map){map.remove();map=null}
 map=L.map(el,{scrollWheelZoom:false,tap:true}).setView([33.6639,-114.2299],13);
 L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(map);
 L.marker([33.6639,-114.2299],{icon:pin('#F3E9D2'),title:'Quartzsite, Arizona'}).addTo(map).bindPopup('<b>Quartzsite, Arizona</b>');
 layers={};
 ((D.places&&D.places.items)||[]).forEach(function(x){var g=x.group;layers[g]=layers[g]||L.layerGroup();
  L.marker([x.lat,x.lon],{icon:pin(COL[g]||'#fff'),title:x.name}).bindPopup('<b>'+esc(x.name)+'</b><br>'+esc(x.address)+(x.url&&/^https?:/.test(x.url)?'<br><a href="'+esc(x.url)+'" target="_blank" rel="noopener">Website or listing</a>':'')+'<br><a href="https://www.google.com/maps/dir/?api=1&origin=Quartzsite%2C%20AZ&destination='+encodeURIComponent(x.address)+'" target="_blank" rel="noopener">Directions</a>').addTo(layers[g])});
 var g='Places to Drive To';layers[g]=L.layerGroup();
 ((D.dist&&D.dist.items)||[]).forEach(function(x){L.marker([x.lat,x.lon],{icon:pin(COL[g]),title:x.name}).bindPopup('<b>'+esc(x.name)+'</b><br>'+esc(x.miles)+' miles, about '+esc(x.time)+'<br><a href="'+esc(x.dir)+'" target="_blank" rel="noopener">Directions</a>').addTo(layers[g])});
 var ctl=document.getElementById('mapctl');
 ctl.innerHTML=Object.keys(COL).filter(function(k){return layers[k]}).map(function(k){if(!(k in on))on[k]=k!=='Places to Drive To';return'<button type="button" class="btn btn2 kind" data-l="'+esc(k)+'" aria-pressed="'+on[k]+'"><i class="qzdot" style="background:'+COL[k]+'"></i>'+esc(k)+'</button>'}).join('');
 Object.keys(layers).forEach(function(k){if(on[k])layers[k].addTo(map)});
 ctl.querySelectorAll('button').forEach(function(b){b.onclick=function(){var k=b.getAttribute('data-l');on[k]=!on[k];b.setAttribute('aria-pressed',on[k]);if(on[k]){layers[k].addTo(map);if(k==='Places to Drive To')region()}else map.removeLayer(layers[k])}});
 function region(){map.fitBounds([[32.5,-117.3],[36.3,-111.6]])}
 document.getElementById('mzTown').onclick=function(){map.setView([33.6639,-114.2299],13)};
 document.getElementById('mzRegion').onclick=function(){if(!on['Places to Drive To']){on['Places to Drive To']=true;layers['Places to Drive To'].addTo(map);var b=ctl.querySelector('[data-l="Places to Drive To"]');if(b)b.setAttribute('aria-pressed','true')}region()};
})}
window.QZMAP={page:page,init:init};
})();
