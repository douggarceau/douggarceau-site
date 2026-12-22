(async()=>{
const {$,e,u,n,usd,mil,day,tel,find}=G;let D;
try{const r=await fetch("jamestown.json?v=1");if(!r.ok)throw 0;D=await r.json()}catch(_){$("#taxnote").textContent="The town data did not load. Reload the page to try again.";return}
/* ---- tax */
const P=D.budget.parts,other=P.at(-1),order=P.slice(0,-1).sort((a,b)=>b[1]-a[1]).concat([other]),mx=order[0][1];
function tax(){const v=+$("#val").value,b=v/1000*D.rate;$("#valout").textContent=usd(v);$("#bill").textContent=usd(b);
 $("#split").innerHTML=order.map(p=>"<li><span>"+e(p[0])+"</span><span>"+usd(b*p[1]/D.budget.total)+'</span><i style="width:'+(p[1]/mx*100).toFixed(1)+'%"></i></li>').join("")}
$("#val").addEventListener("input",tax);tax();
$("#taxnote").innerHTML='At <a href="'+u(D.rate_url)+'">$'+D.rate+" per $1,000</a>, before any exemption. The split follows the "+'<a href="'+u(D.budget.url)+'">'+usd(D.budget.total)+" town and school budget</a>, which also gets state aid, grants and fees. Water, sewer and harbor are billed separately.";
/* ---- calls */
function calls(){const q=$("#jq").value.trim(),L=q?find(D.calls,q,c=>c.q+" "+c.office,c=>c.w):D.calls.slice(0,6);
 $("#calls").innerHTML=(L.length?L.slice(0,6):[D.calls.at(-1)]).map(c=>'<li><div><div class="n">'+e(c.q)+'</div><div class="m"><a href="'+u(c.url)+'">'+e(c.office)+"</a></div></div>"+tel(c.phone)+"</li>").join("")}
$("#jq").addEventListener("input",calls);calls();
/* ---- projects */
const ST=["Being discussed","Being studied or designed","Approved or funded","Under way","Done"],TP=[...new Set(D.projects.map(p=>p.topic))].sort();let topic="";
$("#projlead").textContent=D.projects.length+" projects and decisions, from first idea to finished. Tap one for the details and the record it came from.";
function board(){$("#topics").innerHTML=["",...TP].map(t=>'<button type="button" data-t="'+e(t)+'" aria-pressed="'+(t===topic)+'">'+e(t||"Everything")+"</button>").join("");
 const L=D.projects.filter(p=>!topic||p.topic===topic);
 $("#board").innerHTML=ST.map((s,i)=>{const X=L.filter(p=>p.stage===i+1);return'<div class="lane"><h3>'+s+"</h3>"+(X.map(p=>"<details><summary>"+e(p.title)+"<span>"+e(p.line)+"</span></summary><div>"+(p.detail?"<p>"+e(p.detail)+"</p>":"")+"<p><b>Who decides:</b> "+e(p.who)+"</p><p>"+(p.date?"Record dated "+e(day(p.date))+". ":"")+'<a href="'+u(p.url)+'">'+(p.news?"Jamestown Island News report":"Town source")+"</a>"+(p.where?" ("+e(p.where)+")":"")+"</p></div></details>").join("")||'<p class="fine">Nothing here.</p>')+"</div>"}).join("")}
$("#topics").addEventListener("click",ev=>{const b=ev.target.closest("button");if(b){topic=b.dataset.t;board();[...document.querySelectorAll("#topics button")].find(x=>x.dataset.t===topic).focus()}});board();
/* ---- papers */
const A=D.papers,MN=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov"],ms=MN.map((_,i)=>"2026-"+String(i+1).padStart(2,"0"));let month="",lim=12;
$("#paperlead").textContent=A.length+" agendas, minutes, packets and videos from 2026 in one list. Tap a month to narrow it.";
$("#body").insertAdjacentHTML("beforeend",[...new Set(A.map(p=>p.b))].sort().map(b=>"<option>"+e(b)+"</option>").join(""));
$("#monx").innerHTML=MN.map(m=>"<span>"+m+"</span>").join("");
$("#months").innerHTML=ms.map((m,i)=>'<button type="button" data-m="'+m+'" style="cursor:pointer"><i></i></button>').join("");
function papers(){const q=$("#pq").value.trim(),b=$("#body").value;let L=A.filter(p=>!b||p.b===b);
 if(q){const hits=new Set(find(L,q,p=>p.t+" "+p.b,p=>p.k)),t=q.toLowerCase().split(/\s+/);L=L.filter(p=>hits.has(p)&&t.every(w=>(p.t+" "+p.b+" "+p.k+" "+day(p.d)).toLowerCase().includes(w)))}
 const c=ms.map(m=>L.filter(p=>p.d.startsWith(m)).length),mx=Math.max(1,...c);
 document.querySelectorAll("#months button").forEach((x,i)=>{x.firstChild.style.height=c[i]/mx*100+"%";x.setAttribute("aria-label",MN[i]+", "+c[i]+" papers");x.setAttribute("aria-pressed",x.dataset.m===month);x.title=MN[i]+": "+c[i]});
 if(month)L=L.filter(p=>p.d.startsWith(month));
 $("#pcount").textContent=L.length+(L.length===1?" paper":" papers")+(month?" from "+day(month):"");
 $("#docs").innerHTML=L.slice(0,lim).map(p=>"<li><span>"+e(day(p.d)||"No date")+"</span><div>"+(u(p.u)?'<a href="'+u(p.u)+'">'+e(p.t)+"</a>":e(p.t)+" <span>(no link posted)</span>")+"</div><span>"+e(p.k)+"</span></li>").join("");$("#pmore").hidden=L.length<=lim}
["#pq","#body"].forEach(s=>$(s).addEventListener("input",()=>{lim=12;papers()}));
$("#months").addEventListener("click",ev=>{const b=ev.target.closest("button");if(b){month=month===b.dataset.m?"":b.dataset.m;lim=12;papers()}});
$("#pmore").addEventListener("click",()=>{lim+=40;papers()});papers();
$("#src").textContent="Town records checked "+day(D.checked)+". Meetings since then may have moved a project forward. Stages are our reading of the records, not an official status.";
})();
