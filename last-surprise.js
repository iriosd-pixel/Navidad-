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
    draw(performance.now());
  }

  // Puntos reproducibles: espirales de luces en forma de abeto y una estrella.
  const lights = Array.from({length: 630}, (_, i) => {
    const height = (i * .61803398875) % 1;
    const angle = i * 2.3999632297;
    const radius = (1 - height) * Math.sqrt((i * .754877666) % 1);
    return {height, angle, radius, hue: i % 17 === 0 ? '#e8818d' : i % 7 === 0 ? '#a9fff0' : '#f9dfa2', phase: (i * 1.733) % 6.283};
  });
  function draw(time) {
    if (!context || reveal.hidden) return;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const cx = width * .5, top = height * .13, base = height * .83;
    context.clearRect(0, 0, width, height);
    const glow = context.createRadialGradient(cx, height * .51, 5, cx, height * .51, width * .48);
    glow.addColorStop(0, '#397e7060'); glow.addColorStop(1, '#07152100');
    context.fillStyle = glow; context.fillRect(0, 0, width, height);
    context.fillStyle = '#f5eee5';
    context.beginPath(); context.ellipse(cx, base + height * .028, width * .33, height * .042, 0, 0, Math.PI * 2); context.fill();
    const revealAmount = reduced() ? 1 : Math.min(1, (time - started) / 2200);
    context.globalCompositeOperation = 'lighter';
    for (const light of lights) {
      if (light.height < 1 - revealAmount) continue;
      const ring = light.angle + (reduced() ? 0 : time * .00013);
      const x = cx + Math.cos(ring) * light.radius * width * .38;
      const y = base - light.height * (base - top) + Math.sin(ring) * light.radius * height * .024;
      const alpha = reduced() ? .82 : .46 + .44 * (Math.sin(time * .003 + light.phase) + 1) / 2;
      context.globalAlpha = alpha;
      context.shadowBlur = 11; context.shadowColor = light.hue; context.fillStyle = light.hue;
      context.beginPath(); context.arc(x, y, 1.1 + (light.phase % 2), 0, Math.PI * 2); context.fill();
    }
    context.globalAlpha = 1; context.shadowBlur = 23; context.shadowColor = '#ffdf9b';
    context.fillStyle = '#ffe2a0'; context.font = `bold ${Math.max(28, width * .065)}px Georgia, serif`;
    context.textAlign = 'center'; context.fillText('✦', cx, top + 7);
    context.shadowBlur = 0; context.globalCompositeOperation = 'source-over';
    if (!reduced() && dialog.open) frame = requestAnimationFrame(draw);
  }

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
