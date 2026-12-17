/* Sorpresas posteriores al conteo: todo permanece en este navegador. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const cfg = window.NAVIDAD;
  const app = window.NAVIDAD_APP;
  const music = window.NAVIDAD_MUSIC;
  const ready = () => !window.NAVIDAD_GATE?.locked;
  const reduced = () => app.isReduced() || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { app.toast('No se pudo guardar en este navegador.'); return false; } };
  const download = (canvas, name) => { const link = document.createElement('a'); link.href = canvas.toDataURL('image/png'); link.download = name; link.click(); };
  const palette = ['#f1d99b', '#f0a6ab', '#b8dfe0', '#d8c9f4'];

  // Adornos: se guardan como altura y ángulo sobre la copa para seguir el giro.
  let ornaments = read('navidad-ornaments-v1', []);
  if (!Array.isArray(ornaments)) ornaments = [];
  ornaments = ornaments.slice(0, 24).filter(o => Number.isFinite(o.h) && Number.isFinite(o.a) && typeof o.icon === 'string' && typeof o.label === 'string');
  const ornamentCanvas = $('#ornamentCanvas'), oc = ornamentCanvas.getContext('2d');
  let selectedIcon = (cfg.ornamentIcons || ['⭐','❤️','❄️','🔔','🎀'])[0], placing = false;
  const choices = $('#ornamentChoices');
  (cfg.ornamentIcons || ['⭐','❤️','❄️','🔔','🎀']).slice(0, 5).forEach(icon => {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = icon;
    button.setAttribute('aria-label', `Adorno ${icon}`);
    button.setAttribute('aria-pressed', String(icon === selectedIcon));
    button.onclick = () => { selectedIcon = icon; choices.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button))); };
    choices.append(button);
  });
  $('#ornamentButton').onclick = () => { if (ready()) $('#ornamentDialog').showModal(); };
  $('#placeOrnament').onclick = () => { if (!ready()) return; placing = true; $('#ornamentDialog').close(); app.toast('Toca una rama del árbol para colgar el adorno.'); };
  $('#clearOrnaments').onclick = () => { ornaments = []; save('navidad-ornaments-v1', ornaments); app.toast('Adornos retirados.'); };
  let ornamentLoop = false;
  function drawOrnaments() {
    if (app.getScene() === 'arbol' && ready()) {
      const {yaw,width:w,height:h} = app.getTreeView(), d = Math.min(devicePixelRatio || 1, 1.5);
      if (w && h && (ornamentCanvas.width !== Math.round(w*d) || ornamentCanvas.height !== Math.round(h*d))) {
        ornamentCanvas.width = Math.round(w*d); ornamentCanvas.height = Math.round(h*d);
      }
      oc.setTransform(d,0,0,d,0,0); oc.clearRect(0,0,w,h);
      const treeHeight = h * (innerWidth <= 620 ? .49 : .59), base = h * (innerWidth <= 620 ? .52 : .64);
      for (const o of ornaments) {
        const a = o.a + yaw, r = (1-o.h)*treeHeight*.31;
        const x = w*.5 + Math.cos(a)*r, y = base-o.h*treeHeight + Math.sin(a)*treeHeight*.07;
        const front = Math.sin(a) > -.35;
        oc.globalAlpha = front ? 1 : .48;
        oc.font = `${innerWidth <= 620 ? 22 : 29}px sans-serif`; oc.textAlign = 'center';
        oc.shadowColor = '#ffe7a0'; oc.shadowBlur = front ? 15 : 4; oc.fillText(o.icon,x,y);
        oc.shadowBlur = 0; oc.fillStyle = '#fff2d0'; oc.font = 'bold 11px sans-serif'; oc.fillText(o.label,x,y+16);
      }
      oc.globalAlpha = 1;
    }
    if (app.getScene() === 'arbol' && ready()) requestAnimationFrame(drawOrnaments);
    else ornamentLoop = false;
  }
  function startOrnaments() { if (!ornamentLoop && ready() && app.getScene() === 'arbol') { ornamentLoop = true; requestAnimationFrame(drawOrnaments); } }
  window.addEventListener('navidad:scene', startOrnaments);
  startOrnaments();

  // Un toque en la copa produce una nota; sostener la estrella crea deseos fugaces.
  const tree = $('#treeCanvas'), indicator = $('#starHoldIndicator');
  let starTimer = 0, chargeFrame = 0, holdPointer = null, start = null;
  const inStar = (x,y) => { const r=tree.getBoundingClientRect(), h=r.height, top=h*(innerWidth<=620?.52-.49:.64-.59)-8; return Math.abs(x-r.left-r.width/2)<44 && Math.abs(y-r.top-top)<48; };
  function wishRain() {
    if (!ready() || app.getScene() !== 'arbol') return;
    const wishes = cfg.starWishes || [];
    if (!wishes.length) return;
    app.toast(wishes[Math.floor(Math.random()*wishes.length)]);
    if (reduced()) return;
    const stage = $('#treeStage');
    for (let i=0;i<12;i++) {
      const star = document.createElement('span'); star.className = 'wish-meteor';
      star.textContent = i % 3 ? '✧' : wishes[i % wishes.length];
      star.style.left = `${5+(i*37)%85}%`; star.style.top = `${(i*17)%40}%`;
      star.style.animationDelay = `${i*.12}s`; stage.append(star);
      setTimeout(() => star.remove(), 3300);
    }
  }
  function cancelStar() { clearTimeout(starTimer); cancelAnimationFrame(chargeFrame); starTimer = 0; holdPointer = null; indicator.classList.remove('holding'); }
  tree.addEventListener('pointerdown', e => {
    if (!ready() || app.getScene() !== 'arbol' || !inStar(e.clientX,e.clientY)) return;
    e.stopImmediatePropagation(); e.preventDefault(); holdPointer = e.pointerId; start = [e.clientX,e.clientY];
    indicator.classList.add('holding');
    if (!reduced()) {
      const began=performance.now();
      const charge=now=>{indicator.style.background=`conic-gradient(#ffe09c ${Math.min(100,(now-began)/25)}%, transparent 0)`;chargeFrame=requestAnimationFrame(charge);};
      chargeFrame=requestAnimationFrame(charge);
    } else indicator.style.background='conic-gradient(#ffe09c 100%,transparent 0)';
    starTimer = setTimeout(() => { wishRain(); cancelStar(); }, 2500);
  }, true);
  tree.addEventListener('pointermove', e => { if (e.pointerId === holdPointer && start && Math.hypot(e.clientX-start[0],e.clientY-start[1])>24) cancelStar(); }, true);
  ['pointerup','pointercancel','pointerleave'].forEach(type => tree.addEventListener(type, e => { if (e.pointerId === holdPointer) { e.stopImmediatePropagation(); cancelStar(); } }, true));
  $('#starWishButton').onclick = () => { if (ready()) wishRain(); };
  tree.addEventListener('click', e => {
    if (!ready() || app.getScene() !== 'arbol' || inStar(e.clientX,e.clientY)) return;
    const r=tree.getBoundingClientRect(), x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
    const top=innerWidth<=620?.03:.05, bottom=innerWidth<=620?.52:.64;
    if (y<top || y>bottom || Math.abs(x-.5)>(bottom-y)*.65) return;
    if (placing) {
      ornaments.push({icon:selectedIcon,label:$('#ornamentLabel').value.trim().slice(0,12),h:Math.max(.13,Math.min(.87,(bottom-y)/(bottom-top))),a:Math.acos(Math.max(-1,Math.min(1,(x-.5)/Math.max(.05,(bottom-y)*.45))))-(app.getTreeView().yaw||0)});
      ornaments=ornaments.slice(-24); save('navidad-ornaments-v1',ornaments); placing=false; app.toast('Tu adorno ya brilla en el árbol.');
    } else music.playBell(['C5','E5','G5','B5','D6'][Math.min(4,Math.floor(x*5))]).catch(()=>{});
  });
  let lightShow = false;
  $('#lightShowButton').onclick = () => { if (!ready()) return; lightShow=!lightShow; $('#lightShowButton').setAttribute('aria-pressed',String(lightShow)); $('#lightShowButton').textContent=lightShow?'Detener espectáculo':'Espectáculo de luces'; if(lightShow&&!music.playing) app.toast('Activa la música para que las luces sigan su ritmo.'); };

  // Mantener dos segundos, o doble activación del teclado/ratón.
  const grants = new Set(), holdTimers = new Map(), lastKeys = new Map();
  cfg.gifts.slice(0,20).forEach((gift,i) => {
    if (gift.tipoApertura !== 'mantener') return;
    const button = $(`#treeGifts .present[data-gift="${i}"]`); if (!button) return;
    button.title = 'Mantén presionado 2 segundos o haz doble clic';
    button.classList.add('hold-present');
    const clear = () => { clearTimeout(holdTimers.get(i)); holdTimers.delete(i); button.classList.remove('holding'); };
    button.addEventListener('pointerdown', e => { if(!ready() || app.getOpened().includes(i)) return; clear(); button.classList.add('holding'); holdTimers.set(i,setTimeout(()=>{ clear(); grants.add(i); button.click(); },2000)); });
    ['pointerup','pointercancel','pointerleave'].forEach(type => button.addEventListener(type,clear));
    button.addEventListener('dblclick', e => { if(!ready())return; e.preventDefault(); clear(); grants.add(i); button.click(); });
  });

  // La escarcha está sobre la foto; también hay una salida accesible.
  const dialog = $('#giftDialog'), art = dialog.querySelector('.gift-art-wrap');
  let frostCanvas = null, revealButton = null;
  function removeFrost() { frostCanvas?.remove(); revealButton?.remove(); frostCanvas=null; revealButton=null; dialog.classList.remove('frosted-gift'); $('#continueGift').disabled=false; }
  dialog.addEventListener('close',removeFrost);
  window.addEventListener('navidad:gift-shown', e => {
    removeFrost(); if (!ready() || e.detail.isPath || cfg.gifts[e.detail.index]?.tipoApertura !== 'escarcha') return;
    dialog.classList.add('frosted-gift'); $('#continueGift').disabled=true;
    const c=document.createElement('canvas'); c.className='frost-canvas'; c.setAttribute('aria-label','Frota la escarcha para revelar la foto');
    const w=Math.max(250,Math.round(art.clientWidth)),h=Math.max(200,Math.round(art.clientHeight)); c.width=w;c.height=h;
    const ctx=c.getContext('2d'), gradient=ctx.createLinearGradient(0,0,w,h);
    gradient.addColorStop(0,'#cee6e9');gradient.addColorStop(.5,'#8cb5c0');gradient.addColorStop(1,'#dce9e5');ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
    for(let i=0;i<90;i++){ctx.fillStyle=i%3?'#ffffff88':'#ffffffcc';ctx.font=`${10+i%4*4}px serif`;ctx.fillText('✧',(i*89)%w,(i*137)%h);}
    art.append(c);frostCanvas=c;
    const button=document.createElement('button');button.type='button';button.className='frost-skip';button.textContent='Revelar foto sin frotar';art.append(button);revealButton=button;
    const reveal=()=>{removeFrost();app.toast('Un recuerdo hermoso apareció bajo la escarcha.');}; button.onclick=reveal;
    let drawing=false,distance=0,previous=null;
    const scratch=e=>{if(!drawing)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*w/r.width,y=(e.clientY-r.top)*h/r.height;ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.arc(x,y,Math.max(28,w*.085),0,Math.PI*2);ctx.fill();if(previous)distance+=Math.hypot(x-previous[0],y-previous[1]);previous=[x,y];if(distance>Math.min(1100,w*h/95))reveal();};
    c.onpointerdown=e=>{drawing=true;previous=null;c.setPointerCapture(e.pointerId);scratch(e);};c.onpointermove=scratch;c.onpointerup=c.onpointercancel=()=>{drawing=false;previous=null;};
  });

  // Línea del tiempo: solo recuerdos ya descubiertos; fechas ausentes conservan el orden de los regalos.
  function memoryDate(gift,i){
    const value=gift.fecha||'';
    if(/^\d{4}$/.test(value))return value;
    if(/^\d{4}-\d{2}(-\d{2})?$/.test(value)){
      const parts=value.split('-').map(Number),date=new Date(Date.UTC(parts[0],parts[1]-1,parts[2]||1));
      return new Intl.DateTimeFormat('es-EC',{timeZone:'UTC',year:'numeric',month:'long',...(parts.length===3?{day:'numeric'}:{})}).format(date);
    }
    return gift.fechaTexto||`Recuerdo ${i+1}`;
  }
  $('#timelineButton').onclick=()=>{
    if(!ready())return;
    const list=$('#timelineList');list.replaceChildren();
    const items=app.getOpened().map(i=>({i,gift:cfg.gifts[i]})).sort((a,b)=>{
      const da=Date.parse(a.gift.fecha),db=Date.parse(b.gift.fecha);
      return (Number.isFinite(da)?da:Infinity)-(Number.isFinite(db)?db:Infinity)||a.i-b.i;
    });
    if(!items.length){const li=document.createElement('li');li.textContent='Abre un regalo para empezar nuestra historia.';list.append(li);}
    items.forEach(({i,gift})=>{
      const li=document.createElement('li'),image=document.createElement('img'),button=document.createElement('button');
      li.className='timeline-entry';
      image.src=gift.image;
      image.alt=gift.alt||gift.title;
      image.loading='lazy';
      button.type='button';
      button.textContent=`${memoryDate(gift,i)} · ${gift.lugar||'Un momento nuestro'} — ${gift.title}`;
      button.onclick=()=>{$('#timelineDialog').close();app.viewGift(i);};
      li.append(image,button);
      list.append(li);
    });
    $('#timelineDialog').showModal();
  };

  // Frasco de vales: tres favoritos como máximo. El movimiento del dispositivo es opcional.
  const vouchers=cfg.jarVouchers||[];let drawn=-1, saved=read('navidad-vouchers-v1',[]),motionEnabled=false,lastShake=0;
  if(!Array.isArray(saved)) saved=[];saved=saved.filter(n=>Number.isInteger(n)&&n>=0&&n<vouchers.length).slice(0,3);
  function voucherCard(indices,filename){const c=document.createElement('canvas');c.width=900;c.height=300+indices.length*235;const x=c.getContext('2d');x.fillStyle='#09201f';x.fillRect(0,0,c.width,c.height);x.strokeStyle='#ddbd79';x.lineWidth=5;x.strokeRect(30,30,c.width-60,c.height-60);x.textAlign='center';x.fillStyle='#f1d99b';x.font='36px Georgia';x.fillText('✧ VALES DE NAVIDAD ✧',450,110);indices.forEach((n,j)=>{x.fillStyle='#183b35';x.fillRect(80,155+j*235,740,192);x.strokeStyle='#dfc58e';x.strokeRect(80,155+j*235,740,192);x.fillStyle='#f5ede1';x.font='30px Georgia';wrapCanvasText(x,vouchers[n],450,225+j*235,650,40);});download(c,filename);}
  function wrapCanvasText(ctx,text,x,y,max,line){let row='';for(const word of text.split(' ')){const next=row?row+' '+word:word;if(ctx.measureText(next).width>max){ctx.fillText(row,x,y);y+=line;row=word;}else row=next;}ctx.fillText(row,x,y);}
  function renderSaved(){const box=$('#voucherFavorites');box.replaceChildren();const label=document.createElement('span');label.textContent=`Favoritos ${saved.length}/3: `;box.append(label);saved.forEach(n=>{const row=document.createElement('span');row.className='voucher-row';const b=document.createElement('button');b.type='button';b.textContent=`${vouchers[n]} ↓`;b.title='Descargar este vale';b.onclick=()=>voucherCard([n],`vale-navideno-${n+1}.png`);const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label',`Quitar vale ${n+1} de favoritos`);remove.onclick=()=>{saved=saved.filter(v=>v!==n);save('navidad-vouchers-v1',saved);renderSaved();$('#saveVoucher').disabled=saved.includes(drawn);};row.append(b,remove);box.append(row);});$('#downloadSavedVouchers').disabled=!saved.length;}
  renderSaved();
  function drawVoucher(){if(!ready()||!vouchers.length)return;let next=Math.floor(Math.random()*vouchers.length);if(vouchers.length>1&&next===drawn)next=(next+1)%vouchers.length;drawn=next;$('#drawnVoucher').textContent=vouchers[drawn];$('#saveVoucher').disabled=saved.includes(drawn);if(!reduced()){const jar=$('#voucherJar');jar.classList.remove('shaken');void jar.offsetWidth;jar.classList.add('shaken');}}
  $('#jarButton').onclick=()=>{if(ready())$('#jarDialog').showModal();};$('#voucherJar').onclick=drawVoucher;
  $('#saveVoucher').onclick=()=>{if(drawn<0||saved.includes(drawn))return;if(saved.length>=3){app.toast('Puedes guardar hasta tres vales favoritos.');return;}saved.push(drawn);save('navidad-vouchers-v1',saved);renderSaved();$('#saveVoucher').disabled=true;};
  $('#downloadSavedVouchers').onclick=()=>{if(saved.length)voucherCard(saved,'mis-vales-navidenos.png');};
  $('#enableJarMotion').onclick=async()=>{if(!('DeviceMotionEvent' in window)){app.toast('En este dispositivo puedes tocar el frasco.');return;}try{if(typeof DeviceMotionEvent.requestPermission==='function'&&await DeviceMotionEvent.requestPermission()!=='granted')throw Error('Permiso denegado');motionEnabled=true;$('#enableJarMotion').textContent='Agitar teléfono: activado';}catch{app.toast('Puedes seguir tocando el frasco.');}};
  window.addEventListener('devicemotion',e=>{if(!motionEnabled||!$('#jarDialog').open||reduced())return;const a=e.accelerationIncludingGravity;if(!a)return;const strength=Math.hypot(a.x||0,a.y||0,a.z||0);if(strength>22&&Date.now()-lastShake>1600){lastShake=Date.now();drawVoucher();}},{passive:true});

  // Constelación vertical descargable: unir estrellas con toques o usar favoritos.
  const c=$('#constellationCanvas'),cx=c.getContext('2d');const initialStars=Array.from({length:18},(_,i)=>({x:90+(i*229)%550,y:205+(i*317)%850}));let stars=initialStars.map(s=>({...s})),links=[],favoriteCount=0;
  function constellation(){const w=c.width,h=c.height;const g=cx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#030b19');g.addColorStop(1,'#123a39');cx.fillStyle=g;cx.fillRect(0,0,w,h);cx.strokeStyle='#d7b978';cx.lineWidth=3;cx.strokeRect(26,26,w-52,h-52);cx.textAlign='center';cx.fillStyle='#efd29a';cx.font='39px Georgia';cx.fillText(cfg.constellation?.title||'Nuestra constelación',w/2,105);cx.font='26px Georgia';cx.fillText(cfg.constellation?.initials||'♡',w/2,154);cx.strokeStyle='#e2cd9caa';cx.lineWidth=2;links.forEach(([a,b])=>{cx.beginPath();cx.moveTo(stars[a].x,stars[a].y);cx.lineTo(stars[b].x,stars[b].y);cx.stroke();});stars.forEach((s,i)=>{cx.shadowColor='#fff0ba';cx.shadowBlur=18;cx.fillStyle=palette[i%palette.length];cx.beginPath();cx.arc(s.x,s.y,5+(i%3),0,Math.PI*2);cx.fill();});cx.shadowBlur=0;cx.font='24px Georgia';cx.fillStyle='#e9dfcd';cx.fillText(favoriteCount?`${favoriteCount} recuerdos favoritos iluminan este corazón`:'Para recordar que siempre brillamos juntos ♡',w/2,1180);}
  c.addEventListener('pointerup',e=>{if(!ready())return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*c.width/r.width,y=(e.clientY-r.top)*c.height/r.height;let best=-1,d=Infinity;stars.forEach((s,i)=>{const v=Math.hypot(s.x-x,s.y-y);if(v<d){best=i;d=v;}});if(d>70)return;if(!links.length)links.push([best,best]);else{const previous=links[links.length-1][1];links.push([previous,best]);}constellation();});
  $('#constellationButton').onclick=()=>{if(!ready())return;constellation();$('#constellationDialog').showModal();};
  $('#autoConstellation').onclick=()=>{const favorites=app.getFavorites();favoriteCount=favorites.length;const n=Math.min(18,Math.max(10,favorites.length+10));stars=initialStars.map(s=>({...s}));for(let i=0;i<n;i++){const t=2*Math.PI*i/n;stars[i]={x:360+240*Math.sin(t)**3,y:600-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*13};}links=Array.from({length:n-1},(_,i)=>[i,i+1]);links.push([n-1,0]);constellation();app.toast(favorites.length?`Incluí ${favorites.length} recuerdos favoritos en esta forma.`:'Marca recuerdos ♡ para personalizarla aún más.');};
  $('#resetConstellation').onclick=()=>{links=[];favoriteCount=0;stars=initialStars.map(s=>({...s}));constellation();};$('#downloadConstellation').onclick=()=>download(c,'nuestra-constelacion.png');

  // Cápsula local. IndexedDB conserva el audio binario; la carta se sella en localStorage.
  const capsuleKey='navidad-capsule-2027-v1';let recorded=null,recorder=null,stream=null,recordTimer=0,playbackUrl=null;
  function database(){return new Promise((resolve,reject)=>{const req=indexedDB.open('navidad-capsule-audio',1);req.onupgradeneeded=()=>req.result.createObjectStore('recordings');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
  async function storeAudio(blob){const db=await database();return new Promise((resolve,reject)=>{const tx=db.transaction('recordings','readwrite');tx.objectStore('recordings').put(blob,'2027');tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error);};});}
  async function loadAudio(){const db=await database();return new Promise((resolve,reject)=>{const tx=db.transaction('recordings','readonly'),req=tx.objectStore('recordings').get('2027');req.onsuccess=()=>{db.close();resolve(req.result);};req.onerror=()=>{db.close();reject(req.error);};});}
  function stopRecording(){clearTimeout(recordTimer);if(recorder?.state==='recording')recorder.stop();stream?.getTracks().forEach(t=>t.stop());stream=null;$('#stopCapsule').hidden=true;$('#recordCapsule').hidden=false;}
  $('#recordCapsule').onclick=async()=>{if(!ready())return;if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){$('#recordingStatus').textContent='Tu navegador permite guardar la carta escrita.';return;}try{stream=await navigator.mediaDevices.getUserMedia({audio:true});const chunks=[];recorder=new MediaRecorder(stream);recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=()=>{recorded=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});$('#recordingStatus').textContent='Voz grabada. Puedes sellar la cápsula.';};recorder.start();$('#recordCapsule').hidden=true;$('#stopCapsule').hidden=false;$('#recordingStatus').textContent='Grabando… se detendrá a los 30 segundos.';recordTimer=setTimeout(stopRecording,30000);}catch{$('#recordingStatus').textContent='No se concedió acceso al micrófono. Puedes guardar solo la carta.';}};
  $('#stopCapsule').onclick=stopRecording;$('#capsuleDialog').addEventListener('close',()=>{if(recorder?.state==='recording')stopRecording();});
  async function showCapsule(){const sealed=read(capsuleKey,null),openAt=Date.parse(cfg.timeCapsule?.openAt||'2027-12-25T00:00:00-05:00');$('#capsuleEditor').hidden=!!sealed;$('#capsuleSealed').hidden=!sealed;if(!sealed)return;const unlocked=Date.now()>=openAt;$('#capsuleSealedText').textContent=unlocked?'La cápsula ya puede abrirse. ♡':'Sellada para el 25 de diciembre de 2027. Guárdala en este dispositivo hasta entonces.';$('#capsuleContents').hidden=!unlocked;if(!unlocked)return;$('#capsuleOpenLetter').textContent=sealed.text;try{const blob=await loadAudio();if(blob){if(playbackUrl)URL.revokeObjectURL(playbackUrl);playbackUrl=URL.createObjectURL(blob);$('#capsulePlayback').src=playbackUrl;$('#capsulePlayback').hidden=false;}}catch{}}
  $('#capsuleButton').onclick=()=>{if(!ready())return;showCapsule();$('#capsuleDialog').showModal();};
  $('#sealCapsule').onclick=async()=>{if(!ready())return;const text=$('#capsuleLetter').value.trim();if(!text&&!recorded){app.toast('Escribe una carta o graba tu voz antes de sellar.');return;}if(recorder?.state==='recording'){app.toast('Detén la grabación antes de sellar.');return;}if(recorded){try{await storeAudio(recorded);}catch{app.toast('El audio no pudo guardarse. Escribe una carta para sellarla.');if(!text)return;}}if(!save(capsuleKey,{text,sealedAt:Date.now()}))return;$('#capsuleSealed').classList.add('just-sealed');showCapsule();};

  window.NAVIDAD_EXTRAS={
    canOpenHold(i,event){if(!ready())return false;if(grants.delete(i))return true;if(event.detail===0){const now=Date.now(),before=lastKeys.get(i)||0;lastKeys.set(i,now);if(now-before<1100){lastKeys.delete(i);return true;}}app.toast('Mantén este regalo 2 segundos o haz doble clic.');return false;},
    lightPulse(){return ready()&&lightShow&&!reduced()&&app.getScene()==='arbol'?music.getLevel():0;}
  };
})();
