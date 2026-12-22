/* Shared helpers. Everything from the data files is escaped before it becomes HTML. */
window.G={
 $:s=>document.querySelector(s),
 e:s=>String(s==null?"":s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),
 u:s=>/^https?:\/\//.test(s||"")?G.e(s):"",
 n:x=>Math.round(x).toLocaleString("en-US"),
 usd:(x,c)=>x.toLocaleString("en-US",{style:"currency",currency:"USD",minimumFractionDigits:c?2:0,maximumFractionDigits:c?2:0}),
 mil:x=>"$"+(x/1e6).toFixed(1)+" million",
 day:s=>{if(!s)return"";const p=s.split("-").map(Number),M=["January","February","March","April","May","June","July","August","September","October","November","December"];return p[1]?M[p[1]-1]+(p[2]?" "+p[2]+",":"")+" "+p[0]:""+p[0]},
 tel:p=>{const m=(p||"").match(/^\(?(\d{3})\)?[ -]?(\d{3})-(\d{4})(?:.*?(\d+))?/);const d=m?"+1"+m[1]+m[2]+m[3]:(p||"").replace(/\D/g,"");return d?'<a class="tel" href="tel:'+d+'">'+G.e(p)+"</a>":""},
 /* Plain-word search: every word typed must start a word in the entry; the title counts most. */
 find(list,q,title,words){const t=q.toLowerCase().replace(/['’]/g,"").split(/[^a-z0-9-]+/).filter(w=>w&&!STOP.has(w));if(!t.length)return[];
  const W=s=>s.toLowerCase().replace(/['’]/g,"").split(/[^a-z0-9-]+/),hit=(ws,w)=>ws.some(x=>(w.length>3?x.startsWith(w):x===w||x===w+"s"||x===w+"es")||(w.length>4&&x.length>3&&w.length-x.length<4&&w.startsWith(x)));
  return list.map(x=>{const a=W(title(x)),b=W(words(x));let s=0,m=0;for(const w of t){if(hit(a,w)){s+=3;m++}else if(hit(b,w)){s+=1;m++}}return{x,s:s+(m===t.length?10:0),m}}).filter((r,i,a)=>r.m&&r.m===Math.max(...a.map(z=>z.m))).sort((p,q)=>q.s-p.s).map(r=>r.x)}
};
const STOP=new Set("a an the i im my me is are was to of for in on at and or do does how can cant who what where when with need want get there about it this that call have has someone off me being been guy got getting has had not no help from by its they he she him her us we our you your bill bills".split(" "));
