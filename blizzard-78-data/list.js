/* The list itself is already in the page. This file adds the three buttons, the search, the order and the written records. */
(function(){
var $=function(i){return document.getElementById(i)},all=function(q,r){return [].slice.call((r||document).querySelectorAll(q))};
var M="January February March April May June July August September October November December".split(" ");
function h(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function day(d){var m=/^(\d{4})(?:-(\d\d))?(?:-(\d\d))?(?:T(\d\d):(\d\d))?$/.exec(d||"");if(!m)return d||"";var t=m[2]?M[m[2]-1]+(m[3]?" "+(+m[3])+",":"")+" "+m[1]:m[1];if(m[4]){var H=+m[4];t+=", "+(H%12||12)+(m[5]!=="00"?":"+m[5]:"")+(H<12?" AM":" PM")}return t}
var sets=all(".set"),tabs=all(".kinds a"),rows=all(".set li"),kind="photo",words=[];
rows.forEach(function(li){li._t=li.textContent.toLowerCase()});
function norm(s){return s.toLowerCase().replace(/[’‘]/g,"'")}
function hit(t){t=norm(t);return words.every(function(w){return t.indexOf(w)>=0})}
function show(){
  var n=0;
  sets.forEach(function(s){var c=0;all("li",s).forEach(function(li){var ok=!words.length||hit(li._t);li.hidden=!ok;if(ok)c++});
    s.hidden=words.length?!c:s.dataset.k!==kind;n+=c});
  tabs.forEach(function(a){a.setAttribute("aria-current",String(!words.length&&a.dataset.k===kind))});
  $("foundCount").textContent=words.length?(n?n+(n===1?" thing":" things")+" found.":"Nothing found in the lists.")+" Clear the search box to see the lists again.":"";
  all("video").forEach(function(v){if(!v.offsetParent)v.pause()});
}
function pick(k){kind=k;words=[];$("q").value="";show()}
tabs.forEach(function(a){a.addEventListener("click",function(e){e.preventDefault();pick(a.dataset.k);history.replaceState(null,"",a.getAttribute("href"));notes()})});
function look(){words=norm($("q").value).split(/\s+/).filter(Boolean);show();if(words.length||D)load().then(notes)}
var wait;$("q").addEventListener("input",function(){clearTimeout(wait);wait=setTimeout(look,250)});
$("f").addEventListener("submit",function(e){e.preventDefault();clearTimeout(wait);look()});
$("vo").addEventListener("change",function(){var z=this.value==="z";sets.forEach(function(s){var ul=s.querySelector("ul");all(":scope>li",ul).sort(function(a,b){var d=a.dataset.d.localeCompare(b.dataset.d);return(z?-d:d)||a.dataset.n-b.dataset.n}).forEach(function(li){ul.appendChild(li)})})});
document.addEventListener("toggle",function(e){var d=e.target;if(!d.matches||!d.matches(".tb>li>details"))return;var v=d.querySelector("video");
  if(d.open){d.parentNode.scrollIntoView({block:"start"});all("video").forEach(function(o){if(o!==v)o.pause()});if(v){var p=v.play();if(p)p.catch(function(){})}}else if(v)v.pause()},true);
document.addEventListener("click",function(e){var b=e.target.closest(".zoom");if(!b)return;var o=b.closest(".op"),on=o.classList.toggle("big");b.textContent=on?"Make it smaller":"Make it bigger"});
/* Written records: loaded only when the line is opened or a search is made. No row leaves this page. */
var D=null,P=null,K=["ID","Title","Date","Creator","Place","Format","Extent","Description","Repository","Rights","Added"];
function load(){return P||(P=fetch("data.json").then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){var pay=/^https?:\/\/(?:[\w-]+\.)*(?:washingtonpost|warwickonline|nhregister|newsbank|newspapers|newspaperarchive|providencejournal|bostonglobe|newportri)\.com/i;j.records=j.records.filter(function(x){return x.g!=="papers"&&!pay.test(x.u||"")});D=j;return j}).catch(function(){P=null;$("cats").innerHTML='<p class="lead">The records did not load. Reload the page to try again.</p>'}))}
function dl(q){return'<dl class="ac">'+K.map(function(k,i){return'<dt>'+k+'</dt><dd>'+h(q[i]||"Unknown")+'</dd>'}).join("")+'</dl>'}
function rec(x){return'<li><details><summary><b>'+h(x.t)+'</b><span>'+h(day(x.d)||"No date given")+'</span></summary><div class="op">'+dl([x.i,x.t,day(x.d),x.c,x.p,x.f,x.n,x.e,x.s,x.r,day(x.a)])+(x.u?'<p class="src">Web address of the holder: '+h(x.u)+'</p>':"")+'</div></details></li>'}
function evt(x){return'<li><div class="m">'+h(day(x.d))+(x.p?" · "+h(x.p):"")+'</div><div class="x">'+h(x.t)+'</div><div class="m">Source: '+h(x.s)+'</div></li>'}
var U={"in":" inches",ft:" feet",mph:" mph",inHg:" inches of mercury"};
function fig(x){return'<li><div class="t">'+h(x.p)+": "+h(x.v+(U[x.n]||" "+x.n))+'</div><div class="m">'+h(x.m)+" · "+h(x.d.replace(/\d{4}-\d\d(-\d\d)?/g,day))+" · "+h(x.s)+'</div></li>'}
function lead(x){return'<li><div class="t">'+h(x.t)+'</div><div class="m">Held by '+h(x.s)+'</div></li>'}
function drop(t,L,f,c){var d=document.createElement("details"),n=0;d.innerHTML='<summary><span>'+h(t)+'</span></summary><div class="in"></div>';
  d.addEventListener("toggle",function(e){if(e.target!==d||!d.open||n)return;var ul=document.createElement("ul"),b=document.createElement("button");ul.className=c;b.className="more";b.type="button";b.textContent="Show more";
    function add(){ul.insertAdjacentHTML("beforeend",L.slice(n,n+60).map(f).join(""));n+=60;b.hidden=n>=L.length}b.onclick=add;d.lastChild.appendChild(ul);d.lastChild.appendChild(b);add()});return d}
function notes(){if(!D)return;var el=$("cats"),f=function(L){return words.length?L.filter(function(x){return hit(Object.keys(x).map(function(k){return k==="u"?"":x[k]}).join(" "))}):L},n=0;el.textContent="";
  function put(t,L,g,c){L=f(L);n+=L.length;if(L.length)el.appendChild(drop(t,L,g,c))}
  put("Storm timeline",D.events,evt,"r");put("Snow, wind and tide figures",D.figures,fig,"r");
  put("Warwick, Rhode Island",D.records.filter(function(x){return x.w&&x.g!=="papers"}),rec,"tb nt");
  D.cats.forEach(function(c){if(c.id!=="warwick"&&c.id!=="papers")put(c.t,D.records.filter(function(x){return x.g===c.id&&!x.w}),rec,"tb nt")});
  put("Known to exist, not yet collected",D.leads,lead,"r");
  if(!n)el.innerHTML='<p class="lead">Nothing found in the written records.</p>';
  $("notes").querySelector("summary span").textContent=words.length?"Written records that match your search: "+n:"Written records only, with nothing to open yet"}
$("notes").addEventListener("toggle",function(e){if(e.target===this&&this.open&&!D)load().then(notes)});
var H=location.hash.slice(1),s0=H&&$(H);
if(s0&&s0.classList&&s0.classList.contains("set"))kind=s0.dataset.k;
show();
})();
