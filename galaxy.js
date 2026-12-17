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
  const orbit = entries.concat(innerWidth < 700 ? [] : entries.slice(0, count));
  let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('reduced-motion');
  let width = 1, height = 1, ratio = 1, radius = 1, yaw = .2, tilt = .34, zoom = 1;
  let frame = 0, lastFrame = 0, generation = 0, dragging = false, pointerX = 0, pointerY = 0, selectedButton = null, phraseTimer = 0;
  let seed = 5749;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const dust = [];
  const heart = [];
  const pointsCount = innerWidth < 700 ? 1000 : 2300;
  for (let i = 0; i < pointsCount; i++) {
    const r = .08 + Math.sqrt(random()) * .92;
    const arm = i % 4;
    const angle = arm * Math.PI / 2 + r * 5.3 + (random() - .5) * (.2 + r * .5);
    dust.push({x: Math.cos(angle) * r, z: Math.sin(angle) * r, y: (random() - .5) * .075, size: .55 + random() * 1.8, color: ['#eab7e1','#f7d9af','#fff4ed','#b5a5eb','#d67eb5'][i % 5], phase: random() * 6.28});
  }
  for (let i = 0; i < (innerWidth < 700 ? 360 : 700); i++) {
    const t = random() * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3 / 18;
    const y = (13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t)) / 18;
    const inner = random() < .32 ? .5 + random() * .45 : 1;
    heart.push({x: x * inner + (random()-.5)*.035, y: y * inner + (random()-.5)*.035, z: (random()-.5)*.13, size: .7 + random()*1.5, color: i % 3 ? '#f492dc' : '#b57cf1', phase: random()*6.28});
  }
  const farStars = Array.from({length: 85}, () => ({x: random(), y: random(), r: .3 + random()*1.2, phase: random()*6.28}));
  const buttons = orbit.map((entry, i) => {
    const button = document.createElement('button');
    const img = document.createElement('img');
    button.type = 'button'; button.className = 'galaxy-photo';
    button.setAttribute('aria-label', 'Abrir recuerdo ' + (entry.index + 1) + ': ' + entry.gift.title);
    img.src = entry.image; img.alt = ''; img.loading = 'lazy';
    button.append(img);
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
    radius = Math.min(width * (width < 700 ? .4 : .52), height * .38);
    draw(performance.now());
  }
  function project(x, z, y = 0) {
    const a = x * Math.cos(yaw) - z * Math.sin(yaw);
    const b = x * Math.sin(yaw) + z * Math.cos(yaw);
    const depth = 2.8 / (2.8 + b * .36);
    return {x: width*.5 + a*radius*zoom*depth, y: height*.53 + (b*tilt + y)*radius*zoom*depth, depth, b};
  }
  function draw(time) {
    if (world.hidden) return;
    ctx.clearRect(0,0,width,height);
    for (const star of farStars) {
      ctx.globalAlpha = reduced ? .42 : .27 + .2 * Math.sin(time*.001+star.phase)**2;
      ctx.fillStyle = '#e8dff7'; ctx.beginPath(); ctx.arc(star.x*width,star.y*height,star.r,0,Math.PI*2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const p of dust) {
      const pos = project(p.x,p.z,p.y);
      ctx.globalAlpha = reduced ? .65 : .47 + .35*Math.sin(time*.0014+p.phase)**2;
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(pos.x,pos.y,p.size*pos.depth,0,Math.PI*2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const cx = width*.5, cy = height*.53;
    const halo = ctx.createRadialGradient(cx,cy,0,cx,cy,radius*.2*zoom);
    halo.addColorStop(0,'#fff1ba');halo.addColorStop(.25,'#da8bcb9c');halo.addColorStop(1,'#da8bcb00');
    ctx.fillStyle=halo;ctx.fillRect(cx-radius*.22*zoom,cy-radius*.22*zoom,radius*.44*zoom,radius*.44*zoom);
    ctx.save();ctx.translate(cx,cy);ctx.scale(1,Math.max(.19,tilt));
    ctx.shadowColor='#f7c5df';ctx.shadowBlur=22;ctx.strokeStyle='#f6d9b7';ctx.lineWidth=5;
    ctx.beginPath();ctx.ellipse(0,0,radius*.13*zoom,radius*.09*zoom,0,0,Math.PI*2);ctx.stroke();
    ctx.shadowBlur=0;ctx.fillStyle='#03030b';ctx.beginPath();ctx.ellipse(0,0,radius*.075*zoom,radius*.052*zoom,0,0,Math.PI*2);ctx.fill();ctx.restore();
    const pulse = reduced ? 1 : 1 + Math.sin(time*.003)*.045;
    const heartSize = Math.min(width*.22,height*.17)*pulse;
    const heartY = cy - Math.min(height*.23,radius*.72);
    ctx.globalCompositeOperation='lighter';
    for (const p of heart) {
      ctx.globalAlpha=reduced ? .8 : .5+.4*Math.sin(time*.002+p.phase)**2;
      ctx.fillStyle=p.color;
      const hx=cx+p.x*heartSize+p.z*Math.sin(yaw)*heartSize*.3;
      const hy=heartY-p.y*heartSize;
      ctx.beginPath();ctx.arc(hx,hy,p.size,0,Math.PI*2);ctx.fill();
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    orbit.forEach((entry,i) => {
      const r=.37 + ((i*7)%17)/31;
      const angle=(i%4)*Math.PI/2 + r*5.3 + Math.floor(i/4)*.3;
      const lift=width < 700 ? Math.sin(i*1.37)*.45 : Math.sin(i*1.37)*.17;
      const pos=project(Math.cos(angle)*r,Math.sin(angle)*r,lift);
      const scale=(.78 + pos.depth*.22)*(i>=entries.length ? .75 : 1);
      const button=buttons[i];
      button.hidden=width < 700 && pos.b < -.12;
      button.style.left=pos.x+'px';button.style.top=pos.y+'px';
      button.style.transform='translate(-50%,-50%) scale('+scale+')';
      button.style.opacity=String(pos.b < -.25 ? .68 : 1);
      button.style.zIndex=String(Math.round(10+pos.b*10));
    });
    labels.forEach((label,i) => {
      const angle=i*Math.PI/2 + .4;
      const pos=project(Math.cos(angle)*.84,Math.sin(angle)*.84,width < 700 ? (i%2 ? -.72 : .72) : (i%2 ? -.28 : .28));
      label.hidden=width < 700 && i > 1;
      label.style.left=pos.x+'px';label.style.top=pos.y+'px';
    });
  }
  function animate(time) {
    if (!dialog.open || world.hidden || reduced) return;
    if (memoryDialog.open) { frame=requestAnimationFrame(animate); lastFrame=time; return; }
    if (time-lastFrame >= 32) {
      const dt=Math.min(50,time-lastFrame || 16);lastFrame=time;
      if (!dragging && !memoryDialog.open) yaw += dt*.000075;
      draw(time);
    }
    frame=requestAnimationFrame(animate);
  }
  function startAnimation() {cancelAnimationFrame(frame);lastFrame=0;draw(performance.now());if(!reduced)frame=requestAnimationFrame(animate);}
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
  canvas.addEventListener('pointerdown',e=>{dragging=true;pointerX=e.clientX;pointerY=e.clientY;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-pointerX,dy=e.clientY-pointerY;yaw+=dx*.008;tilt=Math.max(.18,Math.min(.72,tilt+dy*.003));pointerX=e.clientX;pointerY=e.clientY;if(reduced)draw(performance.now());});
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>canvas.addEventListener(type,()=>{dragging=false;}));
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.65,Math.min(1.55,zoom-e.deltaY*.001));if(reduced)draw(performance.now());},{passive:false});
  canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')yaw-=.2;if(e.key==='ArrowRight')yaw+=.2;if(e.key==='ArrowUp')tilt=Math.max(.18,tilt-.06);if(e.key==='ArrowDown')tilt=Math.min(.72,tilt+.06);draw(performance.now());});
  $('#galaxyZoomIn').addEventListener('click',()=>{zoom=Math.min(1.55,zoom+.13);draw(performance.now());});
  $('#galaxyZoomOut').addEventListener('click',()=>{zoom=Math.max(.65,zoom-.13);draw(performance.now());});
  addEventListener('resize',resize);
  addEventListener('navidad:motion-change',event=>{reduced=event.detail.reduced;clearInterval(phraseTimer);if(reduced){cancelAnimationFrame(frame);draw(performance.now());}else if(dialog.open&&!world.hidden){startAnimation();}});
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
