/* AI Career Training: Copy buttons, the Listen control and earlier days' lessons.
   Used by the home page and by /ai-training/lessons/. Listen uses the browser's own voice: no audio files, no service. */
(function(){
var root=document.getElementById("ai-training");if(!root)return;
function el(tag,cls,words){var e=document.createElement(tag);if(cls)e.className=cls;if(words)e.textContent=words;if(tag==="button")e.type="button";return e}

/* Copy */
function addCopy(c){
  if(c.querySelector("button"))return;
  var b=el("button","sbtn","Copy"),p=c.querySelector("pre");
  function done(t){b.textContent=t;setTimeout(function(){b.textContent="Copy"},2000)}
  function pick(){var r=document.createRange(),s=getSelection(),k=false;r.selectNodeContents(p);s.removeAllRanges();s.addRange(r);try{k=document.execCommand("copy")}catch(e){}done(k?"Copied":"Selected")}
  b.onclick=function(){if(navigator.clipboard)navigator.clipboard.writeText(p.textContent).then(function(){done("Copied")},pick);else pick()};
  c.appendChild(b);
}

/* What the voice says: symbols, formulas and running times put into words. */
function formula(s){return "Formula: "+s.slice(1).replace(/""/g," blank ").replace(/"/g,"").replace(/\$/g," dollar ").replace(/\(/g," of ").replace(/\)/g," ").replace(/:/g," to ").replace(/>/g," greater than ").replace(/=/g," equals ").replace(/\//g," divided by ").replace(/-/g," minus ").replace(/,/g,", ")}
function hours(m,h,n){h=+h;n=+n;return (h?h+(h===1?" hour":" hours")+(n?" ":""):"")+(n?n+(n===1?" minute":" minutes"):"")}
function say(s){
  return s.replace(/\b(\d{1,2}):(\d\d):\d\d\b/g,hours).replace(/Running time (\d+):\d\d\b/g,"Running time $1 minutes")
    .replace(/https?:\/\/\S+/g,"the address on the page").replace(/^-{3,}$/gm,"")
    .replace(/\s*−\s*/g," minus ").replace(/\s*÷\s*/g," divided by ").replace(/\s*×\s*/g," times ").replace(/ = /g," equals ").replace(/ · /g,", ")
    .replace(/[“”]/g,'"').replace(/[ \t]+/g," ").trim();
}
/* Short pieces: some browsers cut a long passage off, and a pause starts again from the last piece. */
function pieces(s){
  var out=[];
  s.split(/\n+/).forEach(function(line){
    (line.match(/[^.!?]+(?:[.!?]+(?!\s|$)[^.!?]*)*[.!?]*["')]*\s*/g)||[]).forEach(function(x){
      x=x.trim();
      while(x.length>220){var i=x.lastIndexOf(", ",200);if(i<60)i=x.lastIndexOf(" ",200);if(i<1)break;out.push(x.slice(0,i+1).trim());x=x.slice(i+1).trim()}
      if(/^\d+\.$/.test(out[out.length-1]))x=out.pop()+" "+x;
      if(/[A-Za-z0-9]/.test(x))out.push(x);
    });
  });
  return out;
}
function words(n){n=n.cloneNode(true);n.querySelectorAll("button,.more,.ls,.dn,.fin").forEach(function(x){x.remove()});return n.textContent}
function read(box,brief){
  var q=[];
  function add(e,s,wait){pieces(say(s)).forEach(function(t,i){q.push({e:e,t:t,wait:i?0:wait||0})})}
  function end(s){s=s.trim();return /[.!?:"”]$/.test(s)?s:s+"."}
  function go(e,first){
    if(e.matches(".ls,.fine,.fin,button"))return;
    if(e.matches("details.an")){add(e,"Answer.",first?0:4000);[].forEach.call(e.querySelector(".in").children,function(x){go(x)});return}
    if(e.tagName==="DETAILS")return;
    if(e.matches(".cp")){var s=e.querySelector("pre").textContent;add(e,s[0]==="="?formula(s):/^curl /.test(s)?"The command is on the page, with a Copy button.":s);return}
    if(e.matches("ul,ol")){[].forEach.call(e.children,function(li,i){
      var a=li.querySelector("details.an");
      if(a){add(li,"Question "+(i+1)+". "+end(words(li.querySelector("p"))));go(a)}
      else add(li,(e.tagName==="OL"?(i+1)+". ":"")+end(words(li)));
    });return}
    add(e,end(words(e)),/^H\d$/.test(e.tagName)?500:0);
  }
  var kids=[].slice.call(box.children);
  if(brief){var i=kids.findIndex(function(k){return k.matches("h4.co")});kids=kids.slice(i,i+2)}
  else add(box.parentElement.querySelector("summary"),end(words(box.parentElement.querySelector("summary"))));
  kids.forEach(function(k){go(k)});
  return q;
}

/* Listen, Pause, Resume and Stop. One lesson plays at a time. */
var S=window.speechSynthesis,cur=null,run=0,timer=0,watch=0,keep=null,lock=null;
function voice(){
  var v=S.getVoices().filter(function(x){return/^en[-_]US/i.test(x.lang)});
  return v.find(function(x){return/natural|premium|enhanced/i.test(x.name)})||v.find(function(x){return/google us|samantha/i.test(x.name)})||v.find(function(x){return x.default})||v[0]||null;
}
function hush(){run++;clearTimeout(timer);clearInterval(watch);if(S.speaking||S.pending)S.cancel()}
function mark(e){root.querySelectorAll(".now").forEach(function(x){x.classList.remove("now")});if(e)e.classList.add("now")}
function awake(on){
  if(on){if(!lock&&navigator.wakeLock)navigator.wakeLock.request("screen").then(function(l){if(cur&&cur.on)lock=l;else l.release()},function(){})}
  else if(lock){lock.release();lock=null}
}
function show(c){c.play.textContent=c.on?"Pause":c.i?"Resume":c.label;c.play.setAttribute("aria-label",c.play.textContent+": "+c.name);c.stop.hidden=!(c.on||c.i)}
function stop(c,note){if(!c)return;if(c===cur){hush();cur=null;mark();awake(false)}c.on=false;c.i=0;c.note.textContent=note||"";show(c)}
function pause(c){hush();c.on=false;awake(false);show(c)}
function speak(c,now){
  if(c.i>=c.q.length)return stop(c);
  var id=++run,p=c.q[c.i],done=false;
  function next(){if(done||id!==run)return;done=true;clearInterval(watch);c.i++;speak(c)}
  function start(){
    if(id!==run)return;
    var u=keep=new SpeechSynthesisUtterance(p.t),v=voice(),quiet=0;
    u.lang="en-US";if(v)u.voice=v;
    u.onstart=function(){if(id===run)mark(p.e)};
    u.onend=next;
    u.onerror=function(e){if(id!==run||/interrupted|canceled/.test(e.error))return;stop(c,"No voice is available in this browser.")};
    S.speak(u);
    clearInterval(watch);watch=setInterval(function(){if(id!==run)return;quiet=S.speaking||S.pending?0:quiet+1;if(quiet>3)next()},700);
  }
  clearTimeout(timer);
  if(now&&!S.speaking&&!S.pending)start();else timer=setTimeout(start,now?120:p.wait);
}
function play(c){
  if(cur&&cur!==c)stop(cur);
  hush();cur=c;c.on=true;c.note.textContent="";
  if(!c.i)c.q=read(c.box,c.brief);
  show(c);awake(true);speak(c,true);
}
function control(box,label,name,brief){
  var w=el(brief?"span":"div","ls"),c={box:box,label:label,name:name,brief:brief,i:0,on:false,q:[],play:el("button","sbtn"),stop:el("button","sbtn","Stop"),note:el("span","lsn")};
  c.note.setAttribute("role","status");c.stop.setAttribute("aria-label","Stop: "+name);
  c.play.onclick=function(){c.on?pause(c):play(c)};
  c.stop.onclick=function(){stop(c);c.play.focus()};
  w.append(c.play,c.stop,c.note);show(c);
  box.parentElement.addEventListener("toggle",function(e){if(e.target===box.parentElement&&!e.target.open&&cur===c)stop(c)});
  return w;
}
function addListen(d){
  var box=d.querySelector(":scope>.in"),name=d.querySelector("summary").textContent;
  if(!box||box.querySelector(":scope>.ls"))return;
  var h=box.querySelector(":scope>h4.co");
  if(h)h.append(control(box,"Listen",name+", the company",true));
  box.prepend(control(box,"Listen to this lesson",name,false));
}
if(S){if(S.getVoices)S.getVoices();addEventListener("pagehide",function(){hush()})}

/* Finished: a check box at the end of each lesson. It is kept only in the reader's own browser. */
var KEY="ai-training-finished",fin={},tally=null;
try{fin=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
function total(){
  var n=Object.keys(fin).length,first=root.querySelector(".whole>.tr>.lead");
  if(!tally&&first){tally=el("p","lead");tally.setAttribute("role","status");first.parentElement.insertBefore(tally,first.parentElement.querySelector("h3"))}
  if(tally){tally.hidden=!n;tally.textContent=n?"Lessons you have finished: "+n+". This is saved only in this browser.":""}
}
function addFinished(d){
  var box=d.querySelector(":scope>.in"),sum=d.querySelector("summary>span"),id=d.id;
  if(!box||box.querySelector(":scope>.fin"))return;
  var l=el("label","fin"),c=el("input"),tag=el("small","dn","Finished");
  c.type="checkbox";c.checked=!!fin[id];tag.hidden=!c.checked;
  l.append(c," I have finished this lesson");box.append(l);sum.append(tag);
  c.onchange=function(){if(c.checked)fin[id]=1;else delete fin[id];tag.hidden=!c.checked;try{localStorage.setItem(KEY,JSON.stringify(fin))}catch(e){}total()};
}

function setup(from){
  from.querySelectorAll(".cp").forEach(addCopy);
  if(S&&window.SpeechSynthesisUtterance)from.querySelectorAll('details[id^="training-"]').forEach(addListen);
  from.querySelectorAll('details[id^="training-"]').forEach(addFinished);
}
setup(root);total();

/* An earlier day's lessons load from that day's own page when its dropdown opens. The plain links stay if they can't. */
root.querySelectorAll("details.day[data-src]").forEach(function(d){
  d.addEventListener("toggle",function(e){
    if(e.target!==d||!d.open||!d.dataset.src)return;
    var src=d.dataset.src;delete d.dataset.src;
    fetch(src).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){
      var got=new DOMParser().parseFromString(t,"text/html").querySelectorAll('#ai-training details[id^="training-job-"]');
      if(!got.length)throw 0;
      var box=d.querySelector(".in");box.textContent="";
      got.forEach(function(x){if(document.getElementById(x.id))x.removeAttribute("id"),x.dataset.dup=1;box.append(document.importNode(x,true))});
      setup(box);
      box.querySelectorAll("details[data-dup]").forEach(addListen);
    }).catch(function(){d.dataset.src=src});
  });
});
})();
