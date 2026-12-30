(() => {
  "use strict";
  const $ = id=>document.getElementById(id);
  const all = JSON.parse($("catalog").textContent);
  const byID = new Map(all.map(item=>[item.id,item]));
  const photos = all.filter(img=>!["Records","Maps"].includes(img.group));
  let filtered=photos, visible=8;
  const grid=[...$("photo-grid").children];
  function updateGrid() {
    const showing = new Set(filtered.slice(0,visible).map(x=>x.id));
    for(const li of grid) li.hidden = !showing.has(li.querySelector("a[data-id]").dataset.id);
    $("shown").textContent = showing.size+" of "+filtered.length+" photographs";
    $("more").hidden = filtered.length <= visible;
  }
  document.querySelectorAll("[data-filter]").forEach(btn=>btn.onclick=()=>{
    document.querySelectorAll("[data-filter]").forEach(other=>other.setAttribute("aria-pressed",String(other===btn)));
    filtered=photos.filter(item=>btn.dataset.filter==="All" || btn.dataset.filter===item.group);
    visible=8; updateGrid();
  });
  $("more").onclick=()=>{
    const next=filtered[visible];
    visible+=8; updateGrid();
    if(next) document.querySelector('#photo-grid [data-id="'+next.id+'"]').focus();
  };
  updateGrid();
  document.querySelectorAll("[data-year]").forEach(btn=>btn.onclick=()=>{
    const item=byID.get(btn.dataset.year);
    const link=$("mapfig").querySelector(".view"), image=link.querySelector("img");
    document.querySelectorAll("[data-year]").forEach(other=>other.setAttribute("aria-pressed",String(btn===other)));
    link.href=item.href; link.dataset.id=item.id; link.setAttribute("aria-label","Enlarge "+item.date+" map");
    image.src=item.file;image.alt=item.title+", "+item.date;
    $("mapnote").textContent=item.note;$("mapcredit").textContent=item.credit;$("maplink").href=item.href;
  });
  const d=$("viewer"), pan=$("pan"), big=$("big");
  let pool=[], index=0, z=1, item, ticket=0, drag=null, moved=false;
  function size(reset, x, y) {
    if(!item||!d.open)return;
    const w=pan.clientWidth,h=pan.clientHeight;
    const nx=big.offsetWidth>0?(pan.scrollLeft+(x??w/2))/big.offsetWidth:.5;
    const ny=big.offsetHeight>0?(pan.scrollTop+(y??h/2))/big.offsetHeight:.5;
    const scale=Math.min(w/item.w,h/item.h)*z;
    big.style.width=Math.floor(item.w*scale)+"px";
    big.style.height=Math.floor(item.h*scale)+"px";
    pan.scrollLeft=reset?0:(big.offsetWidth*nx-(x??w/2));
    pan.scrollTop=reset?0:(big.offsetHeight*ny-(y??h/2));
    $("zout").disabled=z<=1;$("zin").disabled=z>=5;
    $("reset").textContent=z===1?"Fit":Math.round(z*100)+"%";
    pan.classList.toggle("enlarged",z>1);
  }
  function zoom(factor){z=Math.min(5,Math.max(1,z*factor));size(z===1)}
  function show(change){
    index=(index+change+pool.length)%pool.length; item=pool[index]; z=1; moved=false;
    const turn=++ticket;
    const label=item.group==="Maps"?"Map":item.group==="Records"?"Record":"Photo";
    $("position").textContent=label+" "+(index+1)+" / "+pool.length;
    $("viewTitle").textContent=item.title+" · "+item.date;
    $("viewNote").textContent=item.note;$("credit").textContent=item.credit;
    $("origin").href=item.href;
    $("description").scrollTop=0;big.src=item.file;big.alt=item.alt;
    if(!d.open)d.showModal();
    size(true);requestAnimationFrame(()=>size(true));
    if(item.large){
      const full=new Image(); full.referrerPolicy="no-referrer";
      full.onload=()=>{if(turn===ticket&&d.open)big.src=full.src;};
      full.src=item.large;
    }
  }
  document.addEventListener("click",ev=>{
    const a=ev.target.closest("a[data-id]");
    if(!a || !d.showModal || ev.defaultPrevented||ev.shiftKey||ev.metaKey||ev.ctrlKey||ev.altKey)return;
    const selected=byID.get(a.dataset.id);if(!selected)return;
    ev.preventDefault(); pool=["Maps","Records"].includes(selected.group)?all.filter(i=>i.group===selected.group):a.closest("#photo-grid")?filtered:photos;
    index=pool.indexOf(selected);show(0);
  });
  $("close").onclick=()=>d.close();d.addEventListener("close",()=>{ticket++;big.removeAttribute("src");});
  $("prev").onclick=()=>show(-1);$("nextbtn").onclick=()=>show(1);
  $("reset").onclick=()=>zoom(0);$("zin").onclick=()=>zoom(1.5);$("zout").onclick=()=>zoom(1/1.5);
  d.addEventListener("keydown",e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==="ArrowLeft")show(-1);else if(e.key==="ArrowRight")show(1);
    else if(e.key==="+"||e.key==="=")zoom(1.5);else if(e.key==="-")zoom(1/1.5);else if(e.key==="0")zoom(0);else return;
    e.preventDefault();
  });
  big.onclick=e=>{
    if(moved){moved=false;return}
    if(z>1){zoom(0);return}
    const rect=big.getBoundingClientRect(),rx=(e.clientX-rect.left)/rect.width,ry=(e.clientY-rect.top)/rect.height;
    z=2.5;size(false);pan.scrollLeft=rx*big.offsetWidth-pan.clientWidth/2;pan.scrollTop=ry*big.offsetHeight-pan.clientHeight/2;
  };
  big.onpointerdown=e=>{
    moved=false;if(z===1||e.pointerType==="touch"||e.button!==0)return;
    drag=[e.clientX,e.clientY,pan.scrollLeft,pan.scrollTop];big.setPointerCapture(e.pointerId);pan.classList.add("dragging");
  };
  big.onpointermove=e=>{
    if(!drag)return;const dx=drag[0]-e.clientX, dy=drag[1]-e.clientY;
    if(Math.abs(dx)+Math.abs(dy)>3)moved=true;
    if(moved){pan.scrollLeft=drag[2]+dx;pan.scrollTop=drag[3]+dy}
  };
  big.onlostpointercapture=()=>{drag=null;pan.classList.remove("dragging")};
  window.addEventListener("resize",()=>size(true));
  const heads=[...document.querySelectorAll(".bar nav a")], starts=heads.map(a=>document.querySelector(a.hash));
  let queued=false;
  function track(){
    queued=false;
    if(d.open)return;
    $("progress").style.width=Math.min(100,window.scrollY*100/Math.max(1,document.body.scrollHeight-innerHeight))+"%";
    let current=0;
    starts.forEach((s,i)=>{if(s.getBoundingClientRect().top<innerHeight*.35)current=i});
    heads.forEach((a,i)=>a.classList.toggle("active",i===current));
  }
  window.addEventListener("scroll",()=>{if(!queued){queued=true;requestAnimationFrame(track)}},{passive:true});track();
})();
