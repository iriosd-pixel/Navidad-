/* Una escena adicional después de los veinte recuerdos y la dedicatoria. */
(() => {
  'use strict';
  const config = window.NAVIDAD?.lastSurprise || {};
  const app = window.NAVIDAD_APP;
  const music = window.NAVIDAD_MUSIC;
  const dialog = document.querySelector('#lastSurpriseDialog');
  if (!app || !music || !dialog) return;

  const button = document.querySelector('#openLastSurprise');
  const gift = document.querySelector('#lastSurpriseGift');
  const stage = document.querySelector('#lastSurpriseGiftStage');
  const reveal = document.querySelector('#lastSurpriseReveal');
  const heart = document.querySelector('#lastSurpriseHeart');
  const heartGrid = document.querySelector('#lastHeartGrid');
  const memories = (window.NAVIDAD?.gifts || []).slice(0, 20);
  const photoIndices = memories.map((memory, index) => /\.(webp|png|jpe?g|avif)(\?|$)/i.test(memory.image || '') ? index : -1).filter(index => index >= 0);
  if (!photoIndices.length) photoIndices.push(...memories.keys());
  const trackSelect = document.querySelector('#lastSurpriseTrack');
  const playButton = document.querySelector('#lastSurprisePlay');
  const volume = document.querySelector('#lastSurpriseVolume');
  const canvas = document.querySelector('#lastSurpriseCanvas');
  const context = canvas.getContext('2d');
  const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let started = 0;
  let opening = false;
  let openingTimer = 0;
  let lastFocus = null;
  const defaultIndex = Number.isInteger(config.trackIndex) && config.trackIndex >= 0 && config.trackIndex < music.tracks.length ? config.trackIndex : 0;
  const reduced = () => app.isReduced() || reduceQuery.matches;
  const available = () => !window.NAVIDAD_GATE?.locked && app.getOpened().length === 20 && app.getScene() === 'final';

  document.querySelector('#lastSurprisePrompt').textContent = config.prompt || 'Ábrelo, es para ti ♡';
  document.querySelector('#lastSurpriseTitle').textContent = config.title || 'Otra luz para nuestra historia';
  document.querySelector('#lastSurpriseMessage').textContent = config.message || 'Feliz Navidad, mi amor.';
  function populateTracks() {
    trackSelect.replaceChildren();
    music.tracks.forEach((track, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = track.name;
      trackSelect.append(option);
    });
  }
  populateTracks();
  trackSelect.value = String(defaultIndex);

  function syncPlayer() {
    playButton.textContent = music.playing && music.index === +trackSelect.value ? 'Pausar canción' : 'Reproducir desde el inicio';
    volume.value = String(Math.round(music.volume * 100));
    document.querySelector('#lastSurpriseVolumeValue').value = volume.value + '%';
  }
  window.addEventListener('navidad:music-state', syncPlayer);

  // Veinte recuerdos forman el corazón; algunas fotos se repiten en el borde.
  const heartCells = [
    [2,1],[3,1],[5,1],[6,1],
    [1,2],[2,2],[3,2],[4,2],[5,2],[6,2],[7,2],
    [1,3],[2,3],[3,3],[4,3],[5,3],[6,3],[7,3],
    [2,4],[3,4],[4,4],[5,4],[6,4],
    [3,5],[4,5],[5,5],[4,6]
  ];
  let memoryIndex = 0;
  heartCells.forEach(([column, row], cellIndex) => {
    const index = photoIndices[cellIndex % photoIndices.length];
    const memory = memories[index];
    if (!memory) return;
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'last-heart-tile';
    tile.style.gridColumn = String(column);
    tile.style.gridRow = String(row);
    tile.dataset.memory = String(index);
    tile.setAttribute('aria-label', `Ver recuerdo ${index + 1}: ${memory.title}`);
    const img = document.createElement('img');
    img.src = memory.image;
    img.alt = '';
    img.loading = 'lazy';
    tile.append(img);
    tile.addEventListener('click', () => showMemory(index));
    heartGrid.append(tile);
  });
  function showMemory(index) {
    if (!memories.length) return;
    memoryIndex = (index + memories.length) % memories.length;
    const item = memories[memoryIndex];
    const image = document.querySelector('#lastHeartImage');
    image.src = item.image;
    image.alt = item.alt || item.title;
    document.querySelector('#lastHeartCount').textContent = `RECUERDO ${memoryIndex + 1} / ${memories.length}`;
    document.querySelector('#lastHeartMemoryTitle').textContent = item.title;
    document.querySelector('#lastHeartMessage').textContent = item.message;
    heartGrid.querySelectorAll('button').forEach(tile => {
      tile.setAttribute('aria-pressed', String(+tile.dataset.memory === memoryIndex));
    });
  }
  showMemory(0);
  document.querySelector('#showPhotoHeart').addEventListener('click', () => {
    if (!available()) return;
    cancelAnimationFrame(frame);
    reveal.hidden = true;
    heart.hidden = false;
    showMemory(memoryIndex);
    heart.scrollTop = 0;
    heartGrid.querySelector('button')?.focus({preventScroll: true});
  });
  document.querySelector('#lastHeartPrev').addEventListener('click', () => showMemory(memoryIndex - 1));
  document.querySelector('#lastHeartNext').addEventListener('click', () => showMemory(memoryIndex + 1));
  document.querySelector('#lastHeartBack').addEventListener('click', () => {
    heart.hidden = true;
    reveal.hidden = false;
    started = performance.now() - 3000;
    resizeCanvas();
    document.querySelector('#showPhotoHeart').focus();
  });
  document.querySelector('#lastHeartAlbum').addEventListener('click', () => {
    dialog.close();
    document.querySelector('#openAlbum').click();
  });

  async function restartTrack(index) {
    try {
      // select() reinicia la pista o el primer segmento, incluso si ya sonaba.
      music.pause();
      await music.select(index);
      await music.play();
    } catch {
      app.toast('No se pudo reproducir esta pista. Elige otra canción.');
    }
    document.querySelector('#trackSelect').value = String(music.index);
    document.querySelector('#playMusic').textContent = music.playing ? 'Pausar música' : 'Reproducir música';
    document.querySelector('.sound-dot').classList.toggle('on', music.playing);
    syncPlayer();
  }

  function resizeCanvas() {
    if (!context || reveal.hidden) return;
    cancelAnimationFrame(frame);
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(bounds.width * ratio);
    canvas.height = Math.round(bounds.height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    previousTime = 0;
    lastPaint = 0;
    draw(performance.now());
  }

  // Un abeto tridimensional completo: hojas por capas, guirnaldas y luces
  // distribuidas alrededor del cono para que cada ángulo conserve volumen.
  let seed = 871;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const treePoints = [];
  let yaw = .34, tilt = .10, dragging = false, dragX = 0, dragY = 0, previousTime = 0, lastPaint = 0;
  for (let i = 0; i < 1900; i++) {
    const y = random(), angle = random() * Math.PI * 2;
    const branch = .83 + .17 * (1 - (y * 9) % 1);
    const radius = (1 - y) * .43 * branch * (.72 + random() * .28);
    treePoints.push({x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, y, kind: 'leaf', size: 1.5 + random() * 1.8, phase: random() * 6.28, color: random()});
  }
  for (let i = 0; i < 850; i++) {
    const y = .025 + random() * .94, angle = random() * Math.PI * 2;
    const radius = (1 - y) * (.39 + random() * .04);
    treePoints.push({x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, y, kind: 'light', size: 1.4 + random() * 1.9, phase: random() * 6.28, color: random()});
  }
  for (let i = 0; i < 310; i++) {
    const y = i / 310, angle = y * Math.PI * 2 * 5.5;
    const radius = (1 - y) * .445;
    treePoints.push({x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, y, kind: 'garland', size: 1.7, phase: 0, color: 0});
  }
  for (let i = 0; i < 75; i++) {
    const y = .05 + random() * .83, angle = random() * Math.PI * 2;
    const radius = (1 - y) * .45;
    treePoints.push({x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, y, kind: 'bauble', size: 3 + random() * 2, phase: 0, color: random()});
  }
  function draw(time) {
    if (!context || reveal.hidden) return;
    if (!reduced() && time - lastPaint < 30) { frame = requestAnimationFrame(draw); return; }
    lastPaint = time;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const cx = width * .5, base = height * .87;
    const treeHeight = Math.min(height * .72, width * 1.12);
    const progress = reduced() ? 1 : Math.min(1, (time - started) / 2400);
    if (!reduced() && !dragging) yaw += Math.min(35, time - (previousTime || time)) * .00018;
    previousTime = time;
    context.clearRect(0, 0, width, height);
    const glow = context.createRadialGradient(cx, base - treeHeight * .48, 3, cx, base - treeHeight * .48, treeHeight * .65);
    glow.addColorStop(0, '#42786236'); glow.addColorStop(1, '#07152100');
    context.fillStyle = glow; context.fillRect(0, 0, width, height);
    context.fillStyle = '#a8c5be65';
    context.beginPath(); context.ellipse(cx, base + 10, treeHeight * .39, 15, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#67513d'; context.fillRect(cx - 6, base - 11, 12, 20);
    const cos = Math.cos(yaw), sin = Math.sin(yaw), visible = [];
    for (const point of treePoints) {
      if (point.y > progress) continue;
      const x = point.x * cos - point.z * sin;
      const z = point.x * sin + point.z * cos;
      const perspective = 3.2 / (3.2 + z);
      visible.push({point, z, perspective, x: cx + x * treeHeight * perspective, y: base - point.y * treeHeight + z * treeHeight * (.15 + tilt)});
    }
    visible.sort((a, b) => b.z - a.z);
    for (const dot of visible) {
      const {point} = dot, r = point.size * dot.perspective;
      context.globalAlpha = 1;
      context.shadowBlur = 0;
      if (point.kind === 'leaf') {
        context.fillStyle = point.color > .7 ? '#47926f' : point.color > .28 ? '#286249' : '#143d32';
        context.globalAlpha = .72;
        context.beginPath(); context.ellipse(dot.x, dot.y, r * .9, r * 1.8, -.38, 0, Math.PI * 2); context.fill();
      } else if (point.kind === 'garland') {
        context.fillStyle = '#e6bc79'; context.globalAlpha = .75;
        context.beginPath(); context.arc(dot.x, dot.y, r, 0, Math.PI * 2); context.fill();
      } else if (point.kind === 'bauble') {
        context.fillStyle = point.color > .65 ? '#cf6975' : point.color > .3 ? '#e5c188' : '#9ed6cc';
        context.shadowColor = context.fillStyle; context.shadowBlur = 6;
        context.beginPath(); context.arc(dot.x, dot.y, r, 0, Math.PI * 2); context.fill();
      } else {
        const color = point.color > .9 ? '#e58699' : point.color > .74 ? '#b6eff0' : '#ffe1a4';
        context.fillStyle = color; context.shadowColor = color;
        const blink = reduced() ? .84 : .14 + .86 * Math.pow(.5 + .5 * Math.sin(time * .0044 + point.phase), 3);
        context.shadowBlur = reduced() ? 8 : 3 + 13 * blink;
        context.globalAlpha = blink;
        context.beginPath(); context.arc(dot.x, dot.y, r * (reduced() ? 1 : .76 + .4 * blink), 0, Math.PI * 2); context.fill();
      }
    }
    context.globalAlpha = 1; context.shadowColor = '#ffe5a9'; context.shadowBlur = 24;
    context.fillStyle = '#ffe5aa'; context.textAlign = 'center';
    context.font = `bold ${Math.max(28, treeHeight * .065)}px Georgia, serif`;
    context.fillText('✦', cx, base - treeHeight + 8);
    context.shadowBlur = 0;
    if (!reduced() && dialog.open) frame = requestAnimationFrame(draw);
  }
  canvas.addEventListener('pointerdown', event => {
    dragging = true; dragX = event.clientX; dragY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!dragging) return;
    yaw += (event.clientX - dragX) * .012;
    tilt = Math.max(-.25, Math.min(.25, tilt + (event.clientY - dragY) * .002));
    dragX = event.clientX; dragY = event.clientY;
    if (reduced()) draw(performance.now());
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(name, () => { dragging = false; });
  canvas.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') yaw -= .2;
    if (event.key === 'ArrowRight') yaw += .2;
    if (event.key === 'ArrowUp') tilt = Math.max(-.25, tilt - .05);
    if (event.key === 'ArrowDown') tilt = Math.min(.25, tilt + .05);
    if (reduced()) draw(performance.now());
  });

  button.addEventListener('click', () => {
    if (!available()) return;
    lastFocus = document.activeElement;
    clearTimeout(openingTimer);
    cancelAnimationFrame(frame);
    opening = false;
    gift.classList.remove('opening', 'opened');
    stage.hidden = false;
    reveal.hidden = true;
    heart.hidden = true;
    populateTracks(); // Incluye cualquier audio propio cargado después de abrir la página.
    trackSelect.value = String(defaultIndex);
    syncPlayer();
    dialog.showModal();
    gift.focus();
  });
  gift.addEventListener('click', () => {
    if (opening || !available()) return;
    opening = true;
    gift.classList.add('opening');
    const box = gift.getBoundingClientRect();
    restartTrack(+trackSelect.value); // El audio se activa en el toque del usuario.
    openingTimer = setTimeout(() => {
      if (!dialog.open) return;
      gift.classList.add('opened');
      stage.hidden = true;
      reveal.hidden = false;
      started = performance.now();
      resizeCanvas();
      if (!reduced()) {
        app.burstAt(box.left + box.width / 2, box.top + box.height / 2);
      }
      playButton.focus();
    }, reduced() ? 0 : 850);
  });
  trackSelect.addEventListener('change', () => restartTrack(+trackSelect.value));
  playButton.addEventListener('click', () => {
    if (music.playing && music.index === +trackSelect.value) {
      music.pause(); syncPlayer();
      document.querySelector('#playMusic').textContent = 'Reproducir música';
      document.querySelector('.sound-dot').classList.remove('on');
    } else restartTrack(+trackSelect.value);
  });
  volume.addEventListener('input', () => {
    music.setVolume(+volume.value / 100);
    document.querySelector('#volume').value = volume.value;
    document.querySelector('#volumeValue').value = volume.value + '%';
    syncPlayer();
  });
  document.querySelector('#closeLastSurprise').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    clearTimeout(openingTimer);
    cancelAnimationFrame(frame);
    lastFocus?.focus({preventScroll: true});
  });
  window.addEventListener('navidad:scene', event => { if (event.detail.scene !== 'final' && dialog.open) dialog.close(); });
  window.addEventListener('resize', () => { if (dialog.open && !reveal.hidden) resizeCanvas(); });
  reduceQuery.addEventListener('change', () => { if (dialog.open && !reveal.hidden) resizeCanvas(); });
  document.querySelector('#motionButton').addEventListener('click', () => { if (dialog.open && !reveal.hidden) setTimeout(resizeCanvas, 0); });
})();
