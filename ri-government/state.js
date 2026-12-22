(async()=>{
const {$,e,u,n,usd,mil,day,tel,find}=G;let D;
try{const r=await fetch("state.json?v=1");if(!r.ok)throw 0;D=await r.json()}catch(_){$("#answers").innerHTML='<p class="none">The directory did not load. Reload the page to try again.</p>';return}
const KEY="ri-town",SWEARIN=new Date("2027-01-05T00:00:00-05:00"),after=Date.now()>=SWEARIN;let town=null;
const T=x=>D.towns.find(t=>t.name===x);
/* ---- problem finder */
let shown=null;
const START=["Pothole or unplowed road","Lost my job","Need help buying food","Driver's license or registration","Can't pay for heat","Contractor did bad work","Is the state holding my money?","Change a state law"];
$("#chips").innerHTML=START.map(q=>'<button type="button">'+e(q)+"</button>").join("");
const line=(name,note,phone,url)=>'<li><div><div class="n">'+(u(url)?'<a href="'+u(url)+'">'+e(name)+"</a>":e(name))+"</div>"+(note?'<div class="m">'+e(note)+"</div>":"")+"</div>"+tel(phone)+"</li>";
function step(s){
 if(s.k==="office")return line(s.name,s.note,s.phone,s.url);
 if(s.k==="call")return line(s.name,"",s.phone,"");
 if(s.k==="town")return town?line(town.name+" "+town.hall,s.note,town.phone,town.url):line("Your city or town hall",s.note+". Pick your town to get the number.","","");
 return town?reps(town).map(r=>line(r.name,r.c+" District "+r.d+moved(r),r.phone,r.url)).join(""):line("Your legislators","Pick your town to see who they are.","","")}
const box=p=>'<div class="card" style="margin-top:16px"><h3>'+e(p.q)+'</h3><ul class="ans">'+p.to.map(step).join("")+"</ul></div>";
function answer(){const q=$("#q").value.trim();let h="";
 if(shown)h=box(shown);
 else if(q){const p=find(D.problems,q,x=>x.q,x=>x.w).slice(0,3),a=p.length?[]:find(D.agencies,q,x=>x.name,x=>x.does+" "+x.w).slice(0,3);
  h=p.map(box).join("")||(a.length?'<div class="card" style="margin-top:16px"><h3>These offices may help</h3><ul class="ans">'+a.map(x=>line(x.name,x.does,x.phone,x.url)).join("")+"</ul></div>":'<p class="none" style="margin-top:16px">Nothing matched. Try one plain word, or call 211, the free help line.</p>')}
 $("#answers").innerHTML=h;document.querySelectorAll("#chips button").forEach(b=>b.setAttribute("aria-pressed",!!shown&&b.textContent===shown.q))}
$("#q").addEventListener("input",()=>{shown=null;answer()});
$("#chips").addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;shown=D.problems.find(p=>p.q===b.textContent);$("#q").value="";answer()});
/* ---- town */
const reps=t=>D.reps.filter(r=>r.towns.includes(t.name)).sort((a,b)=>(b.c>a.c?1:b.c<a.c?-1:a.d-b.d));
const moved=r=>r.next?(after?". "+r.next+" led the November count for this seat":". "+r.next+" led the November count for this seat and is due to start January 5"):"";
$("#map").setAttribute("viewBox","-4 -4 "+(D.map[0]+8)+" "+(D.map[1]+8));
$("#map").innerHTML=D.towns.map(t=>'<path d="'+t.path+'" data-t="'+e(t.name)+'"/>').join("");
$("#pick").insertAdjacentHTML("beforeend",D.towns.map(t=>"<option>"+e(t.name)+"</option>").join(""));
function set(name,save){town=T(name)||null;$("#pick").value=town?town.name:"";$("#mapname").textContent=town?town.name:"";
 document.querySelectorAll("#map path").forEach(p=>{const on=!!town&&p.dataset.t===town.name;p.classList.toggle("on",on);if(on)p.parentNode.append(p)});
 if(save){try{town?localStorage.setItem(KEY,town.name):localStorage.removeItem(KEY)}catch(_){}history.replaceState(null,"",town?"#town="+encodeURIComponent(town.name):location.pathname)}
 card();answer()}
function card(){const c=$("#town");c.hidden=!town;if(!town)return;const t=town,R=reps(t);
 c.innerHTML="<h3>"+e(t.name)+'</h3><div class="two" style="margin-top:8px"><div><h4>'+e(t.hall)+"</h4><p>"+e(t.leader)+"</p><p>"+e(t.address)+"</p>"+tel(t.phone)+'<p><a href="'+u(t.url)+'">Website</a>'+(u(t.agendas)?' · <a href="'+u(t.agendas)+'">Meeting agendas</a>':"")+"</p><h4>Schools</h4><p>"+e(t.school)+"</p><p>Superintendent: "+e(t.super)+"</p>"
 +(t.name==="Jamestown"?'<p style="margin-top:14px"><a class="tel" href="/ri-government/jamestown/">See Jamestown’s own page</a></p>':"")
 +"</div><div><h4>Who votes for you at the State House</h4><ul>"+R.map(r=>'<li><a href="'+u(r.url)+'">'+e(r.name)+"</a>, "+e(r.c+" District "+r.d)+" ("+e(r.party)+")"+(r.next?'<span class="sw">'+e(moved(r))+"</span>":"")+"</li>").join("")+'</ul><p class="fine" style="margin-top:6px">'+(R.length>2?"These districts each cover part of "+e(t.name)+". ":"")+'<a href="https://vote.sos.ri.gov/Home/PollingPlaces?ActiveFlag=3">Look up your exact address</a></p>'
 +(t.sites.length?"<h4>State buildings and parks in town</h4><details><summary>"+t.sites.length+" in "+e(t.name)+"</summary><ul>"+t.sites.map(s=>'<li><a href="'+u(s.url)+'">'+e(s.name)+"</a></li>").join("")+"</ul></details>":"")+"</div></div>"
 +"<h4>"+(after?"Elected statewide in November":"Changing January 5")+"</h4><p>"+D.offices.filter(o=>o.now.split(" ").pop()!==o.next.split(" ").pop()).map(o=>after?e(o.office+": "+o.next):e(o.office+": "+o.next+" replaces "+(o.now||"the current office holder"))).join(". ")+". Based on the unofficial count.</p>"}
$("#pick").addEventListener("change",ev=>set(ev.target.value,1));
$("#map").addEventListener("click",ev=>{const p=ev.target.closest("path");if(p)set(p.dataset.t,1)});
$("#map").addEventListener("pointerover",ev=>{const p=ev.target.closest("path");if(p)$("#mapname").textContent=p.dataset.t});
$("#map").addEventListener("pointerleave",()=>{$("#mapname").textContent=town?town.name:""});
let saved="";try{saved=localStorage.getItem(KEY)||""}catch(_){}
const m=location.hash.match(/^#town=(.+)/);let hash="";try{hash=m?decodeURIComponent(m[1]):""}catch(_){}
shown=D.problems[0];set(T(hash)?hash:saved);
/* ---- receipt and clock */
const B=D.budget,perSec=B.all/31536000;
function receipt(){const v=Math.min(1e9,+$("#paid").value.replace(/[^\d.]/g,"")||0),s=v/perSec;
 $("#rc").innerHTML='<p class="c"><b>STATE OF RHODE ISLAND</b><br>'+e(B.fy.replace("FY","Budget year "))+"</p><hr><ul>"+B.parts.slice().sort((a,b)=>b[1]-a[1]).map(p=>"<li><span>"+e(p[0])+"</span><span>"+usd(v*p[1]/B.general,1)+"</span></li>").join("")+'</ul><hr><p class="t"><span>TOTAL</span><span>'+usd(v,1)+'</span></p><hr><p class="c">Your money runs the whole state for '+(s<60?s.toFixed(1)+" seconds":s<3600?(s/60).toFixed(1)+" minutes":(s/3600).toFixed(1)+" hours")+'.</p><p class="c" style="margin-top:10px">Roads show $0.00 because transportation runs on federal money, the gas tax and other funds.</p>'}
$("#paid").addEventListener("input",receipt);$("#paid").addEventListener("blur",ev=>{const v=+ev.target.value.replace(/[^\d.]/g,"");if(v)ev.target.value=v.toLocaleString("en-US")});receipt();
function tick(){const now=new Date(),mid=new Date(now);mid.setHours(0,0,0,0);$("#clock").textContent=usd((now-mid)/1000*perSec)}
tick();setInterval(tick,matchMedia("(prefers-reduced-motion:reduce)").matches?10000:200);
$("#clockline").textContent="since midnight. That is about "+usd(perSec*60)+" a minute.";
$("#budgetnote").innerHTML="The receipt splits your payment the way lawmakers split general revenue, "+usd(B.general)+". The clock spreads the full budget, "+usd(B.all)+" with federal and other money, evenly over the year. Real spending is uneven. "+'<a href="'+u(B.url)+'">'+e(B.fy)+" budget as enacted</a>";
/* ---- overtime */
const O=D.overtime,J=O.jobs.slice(0,8).sort((a,b)=>b[4]-a[4]),jm=J[0][4],PL={"Correctional Officer":["Correctional officers","prisons"],"Community Living Aide":["Community living aides","disability services"],"Corr Officer Lt":["Correctional lieutenants","prisons"],"Soc Case Worker Ii":["Child welfare case workers","DCYF"],"Non Classified":["University staff, many job types","URI"],"Inst Attndnt  Psychiatric":["Psychiatric attendants","state hospitals"],"Highway Maintenance Operator I":["Highway maintenance operators","RIDOT"],"Registered Nurse B":["Registered nurses","state hospitals"]};
$("#otlead").textContent="In "+O.years.at(-1)[0]+" the state paid "+mil(O.years.at(-1)[1])+" in overtime. One tenth of the people who earned it took home "+Math.round(O.share)+"% of it. Here is how many full-time workers the same money would pay for.";
$("#otjobs").innerHTML=J.map(j=>{const p=PL[j[1]]||[j[1],j[0]];return"<li><span>"+e(p[0])+"</span><span>"+Math.round(j[4])+' more</span><i style="width:'+(j[4]/jm*100).toFixed(1)+'%"></i><small>'+mil(j[2])+" in overtime, "+e(p[1])+"</small></li>"}).join("");
const Y=O.years,ym=Math.max(...Y.map(y=>y[1])),yr=i=>{$("#otread").textContent=Y[i][0]+": "+mil(Y[i][1])};
$("#otyears").innerHTML=Y.map((y,i)=>'<button type="button" data-i="'+i+'" aria-label="'+y[0]+": "+mil(y[1])+'"><i style="height:'+(y[1]/ym*100).toFixed(1)+'%"></i></button>').join("");
$("#otx").innerHTML=Y.map((y,i)=>"<span>"+(i%7===0?y[0]:"")+"</span>").join("");yr(Y.length-1);
["pointerover","focusin","click"].forEach(t=>$("#otyears").addEventListener(t,ev=>{const b=ev.target.closest("button");if(b)yr(+b.dataset.i)}));
$("#otnote").innerHTML="A new hire is counted at average base pay for that job plus 60% for benefits. Some overtime can’t be avoided, so read this as a scale, not a staffing plan. "+'<a href="'+u(O.url)+'">State payroll portal</a>';
/* ---- seats */
const S=D.seats,groups=[["Serving",S.listed-S.expired,"#4F8FD0"],["Serving past the end of their term",S.expired,"#C98A1B"],["Empty",S.empty,"#D6456A"]];
$("#seathead").textContent=n(S.empty)+" seats on state boards are empty";
$("#seatkey").innerHTML=groups.map((g,i)=>'<span class="'+(i===2?"o":"")+'" style="--k:'+g[2]+'">'+g[0]+": "+n(g[1])+"</span>").join("");
$("#seats").setAttribute("aria-label",groups.map(g=>g[0]+", "+n(g[1])).join(". "));
function seats(){const c=$("#seats"),w=c.clientWidth,tot=groups.reduce((a,g)=>a+g[1],0),s=w<600?6.5:11,cols=Math.floor(w/s),h=Math.ceil(tot/cols)*s,r=devicePixelRatio||1;c.width=w*r;c.height=h*r;c.style.height=h+"px";const x=c.getContext("2d");x.scale(r,r);let i=0;
 groups.forEach((g,k)=>{x.fillStyle=x.strokeStyle=g[2];x.lineWidth=s*.16;for(let a=0;a<g[1];a++,i++){x.beginPath();x.arc((i%cols+.5)*s,(Math.floor(i/cols)+.5)*s,s*(k===2?.29:.36),0,7);k===2?x.stroke():x.fill()}})}
let lw=0;const ro=new ResizeObserver(()=>{const w=$("#seats").clientWidth;if(w!==lw){lw=w;seats()}});ro.observe($("#seats"));
$("#seatnote").textContent="Across "+S.boards+" state boards and commissions, from the Department of State’s list on "+day(D.checked)+". Members often stay after a term ends until someone replaces them.";
const BD=D.boards.slice().sort((a,b)=>b.met-a.met);let all=false;
function blist(){const q=$("#bq").value.trim(),L=q?find(BD,q,b=>b.name,b=>b.does+" "+b.by):BD,V=all||q?L:L.slice(0,5);
 $("#boardlist").innerHTML=V.map(b=>'<li><h3><a href="'+u(b.law)+'">'+e(b.name)+"</a></h3><p>"+e(b.does)+'</p><p class="f">'+(b.met?"Met "+b.met+(b.met===1?" time":" times")+" in a year":"No meetings posted in a year")+(b.seats==="not published"?"":" · "+e(b.seats)+" seats")+" · Appointed by: "+e(b.by)+"</p></li>").join("")||'<li class="none">No board matched.</li>';$("#more").hidden=!!q||all}
$("#bq").addEventListener("input",blist);$("#more").addEventListener("click",()=>{all=true;blist()});blist();
$("#src").textContent="Public records checked "+day(D.checked)+". Offices change, so confirm before you rely on a name. Election results are the unofficial count of November 9, 2026. House District 31 was vacant and is not listed.";
})();
