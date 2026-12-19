/* The article always shows the original map. Load a detail only when requested. */
(function () {
  'use strict';
  const section = document.querySelector('#map-edinburgh-neighbourhood');
  if (!section || typeof HTMLDialogElement === 'undefined') return;
  const original = section.querySelector('img');
  const base = new URL('.', original.src);
  const booklet = section.querySelector('a[href$=".pdf"]').href;
  const views = [
    ['main', 'Main map · All seven places', original.src, 2226, 2880, original.alt],
    ['birth', 'Laurence’s birthplace', 'edinburgh-birthplace-c209c70.png', 2420, 1870,
      'Tollcross, 1907–1911. Agnes stayed at 118 Lauriston Place before Laurence’s birth at 79 Lauriston Place. He lived at 16 Lochrin Place in the 1911 census.'],
    ['church', 'Church and school', 'edinburgh-church-school-6382a61.png', 2420, 1870,
      'The Douglas home, Bruntsfield United Free Church at 68–70 Leamington Terrace and Bruntsfield Primary School at 12 Montpelier. Family attendance is unconfirmed.'],
    ['agnes', 'Agnes’s addresses', 'edinburgh-agnes-9d85710.png', 2420, 1870,
      'Agnes at Lauriston Home in June 1907, West House in August 1911 and 9 Stewart Terrace in May 1912. These records identify individual dates.'],
    ['drive', 'Driving route', 'edinburgh-drive-105742f.svg', 1440, 1120,
      'Suggested drive from the Douglas home to the two Lauriston Place sites, the church, the school, the Royal Edinburgh Hospital entrance and the McKenzie address. The roads are listed alongside the map.']
  ];

  const picker = document.createElement('select');
  picker.setAttribute('aria-label', 'Edinburgh maps and driving route');
  picker.title = 'Choose a map or the driving route';
  for (const [id, title] of views) picker.add(new Option(title, id));
  const inline = document.createElement('div');
  inline.className = 'edinburgh-picker';
  inline.append(picker);
  section.prepend(inline);

  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'Edinburgh street maps and driving route');
  dialog.style.cssText = 'position:fixed;inset:0;margin:auto;border:0;padding:0;width:100%;height:100%;max-height:100%;max-width:100%;background:#102e49;color:white;overflow:hidden';
  const host = document.createElement('div');
  host.style.cssText = 'display:block;height:100%;width:100%;margin:0;padding:0';
  dialog.append(host);
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `
    <style>
      *{box-sizing:border-box}
      [hidden]{display:none!important}
      .viewer{display:flex;flex-direction:column;height:100%;background:#102e49;font:700 17px/1.2 system-ui,sans-serif}
      nav,.tools{display:flex;justify-content:center;align-items:center;gap:8px}
      nav{padding:7px;flex-wrap:wrap}
      select,button,nav a{font:inherit;cursor:pointer;background:white;color:#102e49;border:0;border-radius:5px;height:43px;padding:0 12px}
      select{max-width:100%;text-overflow:ellipsis}
      button,nav a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;text-decoration:none}
      :focus-visible{outline:3px solid #ffc649;outline-offset:2px}
      button:disabled{opacity:.55;cursor:default}
      .zoom{font-size:25px}
      .content{display:flex;min-height:0;flex:1}
      .pan{flex:1;min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain}
      img{display:block;margin:auto;height:auto;cursor:zoom-in;background:white}
      aside{align-self:stretch;overflow:auto;background:white;width:clamp(360px,33vw,500px);padding:20px 22px 24px;color:#162e45;font:400 17px/1.45 system-ui,sans-serif}
      h2{font-size:25px;line-height:1.15;margin:0 0 6px}
      p{margin:5px 0 10px}
      aside a{color:#064f96;text-underline-offset:3px;font-weight:700}
      .go{display:block;background:#104d85;text-align:center;color:white;padding:10px 8px;border-radius:5px;margin:12px 0 17px;text-decoration:none}
      .go:hover{background:#123456}
      ol{padding:0;list-style:none;margin:0}
      li{position:relative;border-top:1px solid #bac9d4;padding:12px 0 12px 38px}
      li p{margin:4px 0}
      .n{position:absolute;top:12px;left:0;border-radius:50%;background:#112f4d;color:white;line-height:29px;width:29px;text-align:center;font-weight:700}
      strong{display:block;font-size:18px;line-height:1.33}
      .address{font-weight:650;color:#37536a}
      .note{font-size:15px;color:#475d70}
      @media(max-width:800px){
        .content.route{display:block;overflow:auto;background:white}
        .route .pan{width:100%;height:auto;max-height:65vh;background:#102e49}
        aside{width:100%;padding:16px 20px;overflow:visible}
      }
      @media(max-width:680px){
        nav{gap:6px;font-size:16px;padding:5px}
        nav select{width:min(100%,360px);height:40px}
        button,nav a{padding:0 9px}
        .tools{gap:6px}
      }
      @media(max-height:480px) and (min-width:570px){nav select{width:265px}nav{font-size:15px}}
    </style>
    <div class="viewer">
      <nav aria-label="Map controls"><div class="tools">
        <button type="button" class="zoom" aria-label="Zoom out">−</button>
        <button type="button" class="zoom" aria-label="Zoom in">+</button>
        <button type="button">Fit</button>
        <a class="file" target="_blank" rel="noopener" title="Open all four maps as a PDF">PDF</a>
        <button type="button" aria-label="Close map">Close</button>
      </div></nav>
      <div class="content">
        <div class="pan" tabindex="0"></div>
        <aside hidden aria-label="Driving directions" tabindex="0">
          <h2>Seven places in six stops</h2>
          <p><b>About 3.9 miles · 19 minutes</b><br>Driving time excludes stops.</p>
          <a class="go" target="_blank" rel="noopener">Open route in Google Maps ↗</a>
          <ol></ol>
          <p class="note">This suggested drive follows modern streets. Google Maps estimates for each leg and the full trip are rounded separately. Traffic and access can change.</p>
          <p class="note">The family’s attendance at the church and school is unconfirmed.</p>
          <p class="note"><a href="https://era.ed.ac.uk/server/api/core/bitstreams/998a9d3e-67bb-4e9b-a173-df32b2b22d41/content#page=157" target="_blank" rel="noopener">Lauriston Home and the hospital in 1907</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">Street data</a></p>
        </aside>
      </div>
    </div>`;

  const trip = [
    ['Douglas family home', '16 Lochrin Place', 'Start at Laurence’s home in the 1911 census.'],
    ['Lauriston Home and maternity hospital', '118 and 79 Lauriston Place',
      'Turn left onto Home Street, then right onto Lauriston Place. Agnes stayed at No. 118. Laurence was born across the street at No. 79.', '0.2 mi', '2 min'],
    ['Bruntsfield United Free Church', '68–70 Leamington Terrace',
      'Return along Lauriston Place. Follow Home Street and the A702 south, then turn right onto Leamington Terrace.', '0.6 mi', '4 min'],
    ['Bruntsfield Primary School', '12 Montpelier',
      'Return to Bruntsfield Place and turn right. Turn right onto Bruntsfield Avenue, then right onto Montpelier.', '0.3 mi', '2 min'],
    ['West House', 'Royal Edinburgh Hospital',
      'Go back along Montpelier. Turn left onto Bruntsfield Avenue, right onto Bruntsfield Place and right onto Colinton Road. Turn left onto Tipperlinn Road. The route ends this leg at the hospital entrance. West House was inside the grounds.', '0.8 mi', '4 min'],
    ['McKenzie address', '9 Stewart Terrace',
      'Return along Tipperlinn Road. Turn right onto Colinton Road, then left onto Merchiston Avenue and left onto Polwarth Gardens. Take the second exit onto Polwarth Crescent. Continue onto Yeaman Place. Turn left onto Dundee Street, right onto Henderson Terrace, left onto Gorgie Road and left onto Stewart Terrace.', '1.8 mi', '9 min']
  ];
  const stops = ['16 Lochrin Place','118 Lauriston Place','68 Leamington Terrace','12 Montpelier',
    'Royal Edinburgh Hospital, Morningside Place','9 Stewart Terrace'].map(s => s + ', Edinburgh, UK');
  function directions(a) {
    const url = new URL('https://www.google.com/maps/dir/');
    const q = url.searchParams;
    q.set('api','1');
    q.set('origin',a[0]);
    q.set('destination',a[a.length-1]);
    if (a.length>2) q.set('waypoints',a.slice(1,-1).join('|'));
    q.set('travelmode','driving');
    return url.href;
  }
  const go = root.querySelector('.go');
  go.href = directions(stops);
  const list = root.querySelector('ol');
  trip.forEach(([name,address,roads,miles,time],i) => {
    const row = document.createElement('li');
    row.innerHTML = `<span class="n">${i+1}</span><strong>${name}</strong><div class="address">${address}</div><p>${roads}</p>`;
    if (i) {
      const link = document.createElement('a');
      link.href = directions(stops.slice(i-1,i+1));
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = `Drive ${i} → ${i+1} · ${miles} · ${time} ↗`;
      row.append(link);
    }
    list.append(row);
  });

  const menu = picker.cloneNode(true);
  const prompt = new Option("Maps and driving route", "choose", true, true);
  prompt.disabled = true;
  prompt.hidden = true;
  picker.add(prompt,0);
  picker.value = "choose";
  root.querySelector('nav').prepend(menu);
  const buttons = root.querySelectorAll('button');
  const pan = root.querySelector('.pan');
  const content = root.querySelector('.content');
  const aside = root.querySelector('aside');
  const file = root.querySelector('.file');
  const image = new Image();
  pan.append(image);
  document.body.append(dialog);
  let factor = 1, ratio = 1, overflow = '';
  function scale(next,x,y) {
    const old = image.getBoundingClientRect(), view = pan.getBoundingClientRect();
    const mobileRoute = !aside.hidden && window.matchMedia('(max-width:800px)').matches;
    const fit = Math.min(pan.clientWidth,(mobileRoute ? innerHeight * .65 : pan.clientHeight) * ratio);
    if (!fit) return;
    factor = Math.max(1, Math.min(6,next));
    image.style.width = Math.floor(fit*factor)+'px';
    image.style.cursor = factor===1 ? 'zoom-in' : 'zoom-out';
    buttons[0].disabled = factor<=1;
    buttons[1].disabled = factor>=6;
    if (factor===1 || !old.width || !old.height) {
      pan.scrollTop=0; pan.scrollLeft=0;
      return;
    }
    if (x==null) {x=view.left+view.width/2; y=view.top+view.height/2;}
    const fresh = image.getBoundingClientRect();
    pan.scrollLeft += (x-old.left)*fresh.width/old.width + fresh.left-x;
    pan.scrollTop += (y-old.top)*fresh.height/old.height + fresh.top-y;
  }
  function show(id) {
    const item = views.find(v => v[0]===id) || views[0];
    const [key,title,src,width,height,alt] = item;
    const driving = key==='drive';
    menu.value = key;
    aside.hidden = !driving;
    content.classList.toggle('route',driving);
    file.href = driving ? go.href : booklet+'#page='+(views.indexOf(item)+1);
    file.textContent = driving ? 'Drive ↗' : 'PDF';
    file.title = driving ? 'Open the route in Google Maps' : 'Open the four-map PDF at this map';
    ratio = width/height;
    image.width = width;
    image.height = height;
    image.alt = alt;
    image.src = new URL(src,base).href;
    if (!dialog.open) {
      overflow=document.documentElement.style.overflow;
      dialog.showModal();
      document.documentElement.style.overflow='hidden';
      menu.focus({preventScroll:true});
    }
    content.scrollTop=0;
    aside.scrollTop=0;
    scale(1);
  }
  buttons[0].onclick=()=>scale(factor/1.5);
  buttons[1].onclick=()=>scale(factor*1.5);
  buttons[2].onclick=()=>scale(1);
  buttons[3].onclick=()=>dialog.close();
  image.onclick=e=>scale(factor===1 ? (innerWidth<700?3:2) : 1,e.clientX,e.clientY);
  menu.onchange=()=>show(menu.value);
  picker.onchange=()=>{const chosen=picker.value;picker.value='choose';show(chosen)};
  window.addEventListener('resize',()=>{if (dialog.open) scale(1)});
  dialog.addEventListener('close',()=>{
    document.documentElement.style.overflow=overflow;
    const u=new URL(location.href);
    if (u.searchParams.get('map')==='full') {
      u.searchParams.delete('map');
      u.searchParams.delete('view');
      history.replaceState(null,'',u.href);
      section.scrollIntoView({block:'start'});
    }
  });
  section.querySelectorAll('.edinburgh-open').forEach(link=>{
    link.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      show('main');
    });
  });
  const query=new URLSearchParams(location.search);
  if(query.get('map')==='full') show(query.get('view'));
})();
