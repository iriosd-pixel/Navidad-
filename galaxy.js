/* Galaxia de recuerdos: Canvas y controles nativos, sin dependencias externas. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const config = window.NAVIDAD || {};
  const settings = config.galaxy || {};
  const dialog = $('#galaxyDialog');
  const memoryDialog = $('#galaxyMemoryDialog');
  const canvas = $('#galaxyCanvas');
  if (!dialog || !memoryDialog || !canvas) return;
  const ctx = canvas.getContext('2d');
  const layer = $('#galaxyPhotoLayer');
  const portal = $('#galaxyPortal');
  const world = $('#galaxyWorld');
  const music = window.NAVIDAD_MUSIC;
  const images = (config.gifts || []).map(gift => gift.image).filter(path => /\.(webp|jpe?g|png|avif)(\?|$)/i.test(path || ''));
  const gifts = (config.gifts || []).slice(0, 20);
  const entries = gifts.map((gift, index) => ({
    gift, index,
    image: gift.galaxyPhoto || (/\.(webp|jpe?g|png|avif)(\?|$)/i.test(gift.image || '') ? gift.image : images[index % images.length] || gift.image)
  }));
  const count = Math.max(0, Math.min(12, Number(settings.echoCount) || 0));
  const orbit = entries.concat(entries.slice(0, count));
  const revealDuration = 8600;
  let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('reduced-motion');
  let width = 1, height = 1, ratio = 1, radius = 1, yaw = .2, targetYaw = .2, tilt = .34, targetTilt = .34, zoom = 1, targetZoom = 1;
  let frame = 0, lastFrame = 0, generation = 0, dragging = false, pointerX = 0, pointerY = 0, selectedButton = null, phraseTimer = 0;
  const pointers = new Map();
  let pinchDistance = 0, nextMeteor = 0, meteor = null, revealStart = -revealDuration;
  let seed = 5749;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const dust = [];
  const heart = [];
  // Canvas 2D: cap mobile work rather than attempting 20,000 animated arcs per frame.
  const pointsCount = innerWidth < 700 ? 5200 : 16000;
  for (let i = 0; i < pointsCount; i++) {
    const r = .035 + Math.sqrt(random()) * .965;
    const arm = i % 4;
    const angle = arm * Math.PI / 2 + r * 6.8 + (random() - .5) * (.12 + r * .36);
    const color = r < .27 ? ['#fff7de','#ffe6ab','#fffaf3'][i%3] : r < .63 ? ['#f0c2dc','#eac5ea','#f5dfc2'][i%3] : ['#bd8bd4','#a2a3e0','#e7a2d7'][i%3];
    dust.push({x: Math.cos(angle) * r, z: Math.sin(angle) * r, y: (random() - .5) * .045, r, size: .28 + random() * .58, color});
  }
  for (let i = 0; i < (innerWidth < 700 ? 360 : 700); i++) {
    const t = random() * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3 / 18;
    const y = (13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t)) / 18;
    const inner = random() < .32 ? .5 + random() * .45 : 1;
    heart.push({x: x * inner + (random()-.5)*.035, y: y * inner + (random()-.5)*.035, z: (random()-.5)*.13, size: .7 + random()*1.5, color: i % 3 ? '#f492dc' : '#b57cf1', phase: random()*6.28});
  }
  const farStars = Array.from({length: 170}, () => ({x: random(), y: random(), r: .25 + random()*.85, phase: random()*6.28}));
  const buttons = orbit.map((entry, i) => {
    const button = document.createElement('button');
    const img = document.createElement('img');
    const caption = document.createElement('span');
    button.type = 'button'; button.className = 'galaxy-photo';
    if (i % 3 === 0) button.classList.add('planet-ring');
    button.setAttribute('aria-label', 'Abrir recuerdo ' + (entry.index + 1) + ': ' + entry.gift.title);
    img.src = entry.image; img.alt = ''; img.loading = 'lazy';
    caption.textContent = entry.gift.galaxyCaption || (settings.captions || [])[entry.index] || entry.gift.title;
    button.append(img, caption);
    button.addEventListener('click', () => showMemory(entry, button));
    layer.append(button);
    return button;
  });
  const phrases = (settings.phrases || ['TE AMO']).filter(Boolean);
  const labels = phrases.slice(0, 4).map(text => {
    const span = document.createElement('span');
    span.className = 'galaxy-orbit-phrase';
    span.textContent = text;
    layer.append(span);
    return span;
  });
  const skip = document.createElement('button');
  skip.type = 'button';skip.className = 'galaxy-skip';skip.textContent = 'Ver recuerdos ahora ✦';
  world.append(skip);
  skip.addEventListener('click', () => {revealStart = performance.now()-revealDuration;draw(performance.now());});
  const positions = orbit.map((_, i) => {
    const echo = i >= entries.length;
    const rank = Math.floor(i / 4), arm = i % 4;
    const r = echo ? .72 + ((rank % 4) / 4) * .38 : .32 + ((rank + .5) / Math.ceil(entries.length / 4)) * .72;
    return {x: Math.cos(arm*Math.PI/2 + r*6.8)*r,
      z: Math.sin(arm*Math.PI/2 + r*6.8)*r,
      y: (echo ? .75 : .55) * Math.sin(i*2.399963229728653)};
  });
  function dateLabel(gift) {
    if (gift.fechaTexto) return gift.fechaTexto;
    if (!gift.fecha) return 'Un instante para guardar';
    if (/^\d{4}$/.test(gift.fecha)) return gift.fecha;
    const parts = gift.fecha.split('-').map(Number);
    const date = new Date(Date.UTC(parts[0], (parts[1] || 1) - 1, parts[2] || 1));
    const options = parts.length === 2 ? {month:'long', year:'numeric', timeZone:'UTC'} : {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'};
    return new Intl.DateTimeFormat('es-EC', options).format(date);
  }
  function showMemory(entry, button) {
    selectedButton = button;
    $('#galaxyMemoryImage').src = entry.image;
    $('#galaxyMemoryImage').alt = entry.gift.alt || 'Fotografía de nuestro recuerdo';
    $('#galaxyMemoryTitle').textContent = entry.gift.title;
    $('#galaxyMemoryDate').textContent = dateLabel(entry.gift) + (entry.gift.lugar ? ' · ' + entry.gift.lugar : '');
    $('#galaxyMemoryMessage').textContent = entry.gift.message;
    memoryDialog.showModal();
  }
  function resize() {
    if (world.hidden) return;
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width); height = Math.max(1, rect.height);
    ratio = Math.min(devicePixelRatio || 1, width < 700 ? 1.25 : 1.6);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    radius = Math.min(width * (width < 700 ? .59 : .6), height * (width < 700 ? .45 : .62));
    draw(performance.now());
  }
  function project(x, z, y = 0) {
    const a = x * Math.cos(yaw) - z * Math.sin(yaw);
    const b = x * Math.sin(yaw) + z * Math.cos(yaw);
    const depth = 2.8 / (2.8 + b * .36);
    return {x: width*.5 + a*radius*zoom*depth, y: height*.55 + (b*tilt + y)*radius*zoom*depth, depth, b};
  }
  function draw(time) {
    if (world.hidden) return;
    const elapsed = reduced ? revealDuration : Math.max(0,time-revealStart);
    const growth = Math.min(1,elapsed/3100);
    skip.hidden = reduced || elapsed >= revealDuration;
    $('#galaxyWhisper').hidden=elapsed<1500;
    ctx.clearRect(0,0,width,height);
    const cx = width*.5, cy = height*.55;
    const nebula = ctx.createRadialGradient(cx,cy,radius*.12,cx,cy,radius*1.6);
    nebula.addColorStop(0,'#c578af23');nebula.addColorStop(.5,'#6e3b9b19');nebula.addColorStop(1,'#1b255a00');
    ctx.fillStyle=nebula;ctx.fillRect(0,0,width,height);
    for (const star of farStars) {
      ctx.globalAlpha = reduced ? .42 : .27 + .2 * Math.sin(time*.001+star.phase)**2;
      ctx.fillStyle = '#e8dff7'; ctx.beginPath(); ctx.arc(star.x*width,star.y*height,star.r,0,Math.PI*2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha=.78;
    for (const p of dust) {
      if (p.r > growth) continue;
      const pos = project(p.x,p.z,p.y);
      ctx.fillStyle=p.color;ctx.fillRect(pos.x,pos.y,Math.max(.5,p.size*pos.depth),Math.max(.5,p.size*pos.depth));
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const coreScale = .2+.8*growth;
    const halo = ctx.createRadialGradient(cx,cy,0,cx,cy,radius*.2*zoom*coreScale);
    halo.addColorStop(0,'#fff1ba');halo.addColorStop(.25,'#da8bcb9c');halo.addColorStop(1,'#da8bcb00');
    ctx.fillStyle=halo;ctx.fillRect(cx-radius*.22*zoom*coreScale,cy-radius*.22*zoom*coreScale,radius*.44*zoom*coreScale,radius*.44*zoom*coreScale);
    ctx.save();ctx.translate(cx,cy);ctx.scale(1,Math.max(.19,tilt));
    ctx.shadowColor='#f7c5df';ctx.shadowBlur=22;ctx.strokeStyle='#f6d9b7';ctx.lineWidth=5;
    ctx.beginPath();ctx.ellipse(0,0,radius*.13*zoom*coreScale,radius*.09*zoom*coreScale,0,0,Math.PI*2);ctx.stroke();
    ctx.shadowBlur=0;ctx.fillStyle='#03030b';ctx.beginPath();ctx.ellipse(0,0,radius*.075*zoom*coreScale,radius*.052*zoom*coreScale,0,0,Math.PI*2);ctx.fill();ctx.restore();
    const pulse = reduced ? 1 : 1 + Math.sin(time*.003)*.045;
    const heartArrival = Math.min(1,Math.max(0,(elapsed-850)/1450));
    const heartSize = Math.min(width*.22,height*.17)*pulse*heartArrival;
    const heartY = cy - Math.min(height*.23,radius*.72);
    ctx.globalCompositeOperation='lighter';
    for (const p of heart) {
      if (!heartArrival) break;
      ctx.globalAlpha=reduced ? .8 : .5+.4*Math.sin(time*.002+p.phase)**2;
      ctx.fillStyle=p.color;
      const hx=cx+p.x*heartSize+p.z*Math.sin(yaw)*heartSize*.3;
      const hy=heartY-p.y*heartSize;
      ctx.beginPath();ctx.arc(hx,hy,p.size,0,Math.PI*2);ctx.fill();
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    // Prioritize near photos. Hide an overlapping photo until rotation separates it.
    const placed=[];
    const candidates=positions.map((p,i)=>({i,pos:project(p.x,p.z,p.y)}))
      .sort((a,b)=>(a.i>=entries.length)-(b.i>=entries.length)||b.pos.b-a.pos.b);
    for (const {i,pos} of candidates) {
      const button=buttons[i];
      const arrival=Math.min(1,Math.max(0,(elapsed-2350-i*170)/620));
      const size=width<700?44:60;
      const inBounds=pos.x>size/2+7&&pos.x<width-size/2-7&&pos.y>Math.max(150,height*.19)&&pos.y<height-(width<700?155:105);
      const nearHeart=Math.abs(pos.x-cx)<Math.min(76,width*.19)&&Math.abs(pos.y-heartY)<Math.min(73,height*.1);
      const overlap=placed.some(p=>Math.abs(pos.x-p.x)<(width<700?94:114)&&Math.abs(pos.y-p.y)<(width<700?85:100));
      button.hidden=!arrival||!inBounds||nearHeart||overlap;
      if(button.hidden)continue;
      placed.push(pos);
      button.style.left=pos.x+'px';button.style.top=pos.y+'px';
      button.style.opacity=String(arrival);
      button.style.transform=`translate(-50%,-50%) scale(${.45+.55*arrival})`;
      button.style.zIndex=String(Math.round(10+pos.b*10));
    }
    labels.forEach((label,i) => {
      const angle=i*Math.PI/2 + .4;
      const pos=project(Math.cos(angle)*.9,Math.sin(angle)*.9,width < 700 ? (i%2 ? -.95 : .95) : (i%2 ? -.7 : .7));
      label.hidden=elapsed<revealDuration||pos.y<135||pos.y>height-125||placed.some(p=>Math.abs(p.x-pos.x)<90&&Math.abs(p.y-pos.y)<58);
      label.style.left=pos.x+'px';label.style.top=pos.y+'px';
    });
    if(meteor){
      const elapsed=(time-meteor.start)/1000;
      if(elapsed>1.1)meteor=null;
      else{const x=meteor.x+elapsed*width*.5,y=meteor.y+elapsed*height*.23;
        const trail=ctx.createLinearGradient(x-90,y-42,x,y);
        trail.addColorStop(0,'#fff0bd00');trail.addColorStop(1,'#fff4d9');
        ctx.globalAlpha=1-elapsed/1.1;ctx.strokeStyle=trail;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-90,y-42);ctx.lineTo(x,y);ctx.stroke();ctx.globalAlpha=1;
      }
    }
  }
  function animate(time) {
    if (!dialog.open || world.hidden || reduced) return;
    if (memoryDialog.open) { frame=requestAnimationFrame(animate); lastFrame=time; return; }
    if (time-lastFrame >= 32) {
      const dt=Math.min(50,time-lastFrame || 16);lastFrame=time;
      if(!dragging)targetYaw+=dt*.000055;
      yaw+=(targetYaw-yaw)*.16;tilt+=(targetTilt-tilt)*.16;zoom+=(targetZoom-zoom)*.16;
      if(time>nextMeteor){meteor={x:width*(.05+random()*.5),y:height*(.16+random()*.25),start:time};nextMeteor=time+6500+random()*8000;}
      draw(time);
    }
    frame=requestAnimationFrame(animate);
  }
  function startAnimation() {cancelAnimationFrame(frame);lastFrame=0;nextMeteor=performance.now()+2300;draw(performance.now());if(!reduced)frame=requestAnimationFrame(animate);}
  function open() {
    if (window.NAVIDAD_GATE?.locked || dialog.open) return;
    generation++; portal.hidden=false;world.hidden=true;portal.classList.remove('departing');
    if (music) {
      track.replaceChildren();
      music.tracks.forEach((item,i)=>track.add(new Option(item.name,String(i))));
      track.value=String(music.index);
      volume.value=String(Math.round(music.volume*100));
      play.textContent=music.playing?'Pausar música':'Reproducir música';
    }
    $('#galaxyPortalTitle').textContent=settings.portalTitle || 'Lo hice pensando en ti';
    $('#galaxyPortalMessage').textContent=settings.portalMessage || 'Una galaxia con nuestros recuerdos te espera.';
    $('#galaxyTitle').textContent=settings.title || 'Nuestra galaxia de recuerdos';
    dialog.showModal();$('#galaxyStart').focus();
  }
  function close() {
    generation++;if(memoryDialog.open)memoryDialog.close();if(dialog.open)dialog.close();
  }
  $('#galaxyStart').addEventListener('click', () => {
    const current=++generation;portal.classList.add('departing');
    setTimeout(() => {
      if (current!==generation || !dialog.open) return;
      portal.hidden=true;world.hidden=false;
      $('#galaxyWhisper').textContent=phrases[0] || 'TE AMO';
      revealStart=performance.now()-(reduced?revealDuration:0);
      resize();startAnimation();canvas.focus({preventScroll:true});
      clearInterval(phraseTimer);
      if (!reduced) {
        let phrase=0;
        phraseTimer=setInterval(()=>{$('#galaxyWhisper').textContent=phrases[++phrase%phrases.length] || 'TE AMO';},4300);
      }
    },reduced?0:850);
  });
  $('#galaxyClose').addEventListener('click', close);
  dialog.addEventListener('close',()=>{generation++;cancelAnimationFrame(frame);clearInterval(phraseTimer);if(memoryDialog.open)memoryDialog.close();});
  $('#galaxyContinue').addEventListener('click',()=>{close();window.dispatchEvent(new Event('navidad:galaxy-continue'));});
  $('#galaxyMemoryClose').addEventListener('click',()=>memoryDialog.close());
  $('#galaxyMemoryDone').addEventListener('click',()=>memoryDialog.close());
  memoryDialog.addEventListener('close',()=>{if(selectedButton?.hidden)canvas.focus({preventScroll:true});else selectedButton?.focus({preventScroll:true});});
  const clampZoom=value=>Math.max(.42,Math.min(2.8,value));
  canvas.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});dragging=true;pointerX=e.clientX;pointerY=e.clientY;canvas.setPointerCapture(e.pointerId);if(pointers.size===2){const [a,b]=[...pointers.values()];pinchDistance=Math.hypot(a.x-b.x,a.y-b.y);}});
  canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const [a,b]=[...pointers.values()],distance=Math.hypot(a.x-b.x,a.y-b.y);if(pinchDistance>0)targetZoom=clampZoom(targetZoom*distance/pinchDistance);pinchDistance=distance;}else{targetYaw+=(e.clientX-pointerX)*.008;targetTilt=Math.max(.18,Math.min(.72,targetTilt+(e.clientY-pointerY)*.003));pointerX=e.clientX;pointerY=e.clientY;}if(reduced){yaw=targetYaw;tilt=targetTilt;zoom=targetZoom;draw(performance.now());}});
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>canvas.addEventListener(type,e=>{pointers.delete(e.pointerId);dragging=pointers.size>0;pinchDistance=0;if(dragging){const p=[...pointers.values()][0];pointerX=p.x;pointerY=p.y;}}));
  canvas.addEventListener('wheel',e=>{e.preventDefault();targetZoom=clampZoom(targetZoom*Math.exp(-e.deltaY*.001));if(reduced){zoom=targetZoom;draw(performance.now());}},{passive:false});
  canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')targetYaw-=.2;if(e.key==='ArrowRight')targetYaw+=.2;if(e.key==='ArrowUp')targetTilt=Math.max(.18,targetTilt-.06);if(e.key==='ArrowDown')targetTilt=Math.min(.72,targetTilt+.06);yaw=targetYaw;tilt=targetTilt;draw(performance.now());});
  $('#galaxyZoomIn').addEventListener('click',()=>{targetZoom=clampZoom(targetZoom*1.25);if(reduced){zoom=targetZoom;draw(performance.now());}});
  $('#galaxyZoomOut').addEventListener('click',()=>{targetZoom=clampZoom(targetZoom/1.25);if(reduced){zoom=targetZoom;draw(performance.now());}});
  addEventListener('resize',resize);
  addEventListener('navidad:motion-change',event=>{reduced=event.detail.reduced;clearInterval(phraseTimer);if(reduced){cancelAnimationFrame(frame);meteor=null;revealStart=performance.now()-revealDuration;yaw=targetYaw;tilt=targetTilt;zoom=targetZoom;draw(performance.now());}else if(dialog.open&&!world.hidden){startAnimation();}});
  const track=$('#galaxyTrack'),play=$('#galaxyPlay'),volume=$('#galaxyVolume');
  if (music) {
    music.tracks.forEach((item,i)=>track.add(new Option(item.name,String(i))));
    track.value=String(music.index);volume.value=String(Math.round(music.volume*100));
    const sync=()=>{track.value=String(music.index);play.textContent=music.playing?'Pausar música':'Reproducir música';};
    track.addEventListener('change',async()=>{try{await music.select(Number(track.value));sync();dispatchEvent(new Event('navidad:music-state'));}catch{play.textContent='Prueba otra canción';}});
    play.addEventListener('click',async()=>{try{if(music.playing)music.pause();else await music.play();sync();dispatchEvent(new Event('navidad:music-state'));}catch{play.textContent='No se pudo reproducir';}});
    volume.addEventListener('input',()=>{music.setVolume(Number(volume.value)/100);const main=$('#volume');if(main){main.value=volume.value;$('#volumeValue').value=volume.value+'%';}});
    dialog.addEventListener('close',sync);
  }
  window.NAVIDAD_GALAXY={open,close,isOpen:()=>dialog.open};
  if (['localhost','127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('etapa')==='galaxia') setTimeout(open,80);
})();
