/* Shared viewer for the seven-place Edinburgh map. The image and PDF work without scripts. */
(function () {
  'use strict';
  var section = document.getElementById('map-edinburgh-neighbourhood');
  if (!section || typeof HTMLDialogElement === 'undefined') return;
  var original = section.querySelector('img');
  var pdf = section.querySelector('a[href$=".pdf"]');
  var dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'Edinburgh street map and distances from the Douglas home');
  dialog.style.cssText = 'position:fixed;inset:0;margin:auto;border:0;padding:0;width:100%;height:100%;max-height:100%;max-width:100%;background:#102e49;color:white;overflow:hidden;';
  var host = document.createElement('div');
  host.style.cssText='display:block;height:100%;width:100%;margin:0;padding:0';
  dialog.appendChild(host);
  var root = host.attachShadow({mode:'open'});
  root.innerHTML = '<style>'+
    '.viewer{display:flex;flex-direction:column;height:100%;background:#102e49;font:700 17px/1.2 system-ui,sans-serif}'+
    'nav{display:flex;justify-content:center;align-items:center;gap:9px;padding:7px 4px;flex-wrap:wrap}'+
    'button,a{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:44px;height:42px;font:inherit;background:white;color:#102e49;border:0;border-radius:5px;cursor:pointer;padding:0 13px;text-decoration:none}'+
    'button:focus-visible,a:focus-visible{outline:3px solid #fed379;outline-offset:2px}button:disabled{opacity:.55;cursor:default}'+
    '.zoom{font-size:25px}.pan{flex:1;overflow:auto;overscroll-behavior:contain;min-height:0}'+
    'img{display:block;margin:auto;height:auto;cursor:zoom-in;background:white}'+
    '@media(max-width:430px){button,a{padding:0 9px}nav{gap:5px;font-size:16px}}'+
    '</style><div class="viewer"><nav aria-label="Map controls"><button class="zoom" aria-label="Zoom out">−</button><button class="zoom" aria-label="Zoom in">+</button><button>Fit</button><a target="_blank" rel="noopener">PDF</a><button aria-label="Close map">Close</button></nav><div class="pan" tabindex="0"></div></div>';
  root.querySelector('a').href=pdf.href;
  var pan=root.querySelector('.pan'), image=original.cloneNode(true), buttons=root.querySelectorAll('button');
  pan.appendChild(image);
  document.body.appendChild(dialog);
  var factor=1, overflow='';
  function scale(next, x, y){
    var old=image.getBoundingClientRect(), view=pan.getBoundingClientRect();
    var fit=Math.min(pan.clientWidth,pan.clientHeight*2226/2880);
    if (!fit) return;
    factor=Math.max(1, Math.min(6,next));
    image.style.width=Math.floor(fit*factor)+'px';
    image.style.cursor=factor===1?'zoom-in':'zoom-out';
    buttons[0].disabled=factor<=1;
    buttons[1].disabled=factor>=6;
    if(factor===1){pan.scrollTop=0;pan.scrollLeft=0;return;}
    if(x==null){x=view.left+view.width/2;y=view.top+view.height/2;}
    var fresh=image.getBoundingClientRect();
    pan.scrollLeft+=(x-old.left)*fresh.width/old.width+fresh.left-x;
    pan.scrollTop+=(y-old.top)*fresh.height/old.height+fresh.top-y;
  }
  function show(){
    if(dialog.open) return;
    overflow=document.documentElement.style.overflow;
    dialog.showModal();
    document.documentElement.style.overflow='hidden';
    scale(1);
    buttons[1].focus({preventScroll:true});
  }
  buttons[0].onclick=function(){scale(factor/1.5)};
  buttons[1].onclick=function(){scale(factor*1.5)};
  buttons[2].onclick=function(){scale(1)};
  buttons[3].onclick=function(){dialog.close()};
  image.onclick=function(e){scale(factor===1?(innerWidth<700?3:2):1,e.clientX,e.clientY)};
  window.addEventListener('resize',function(){if(dialog.open) scale(1)});
  dialog.addEventListener('close',function(){
    document.documentElement.style.overflow=overflow;
    var u=new URL(location.href);
    if(u.searchParams.get('map')==='full'){
      u.searchParams.delete('map');history.replaceState(null,'',u.href);
      section.scrollIntoView({block:'start'});
    }
  });
  section.querySelectorAll('.edinburgh-open').forEach(function(link){
    link.addEventListener('click',function(e){
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();show();
    });
  });
  if(new URLSearchParams(location.search).get('map')==='full')show();
})();
