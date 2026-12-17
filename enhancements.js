/* Juegos de espera y recuerdos finales. Sin dependencias externas. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const config = window.NAVIDAD;
  const app = window.NAVIDAD_APP;
  const reduced = () => app.isReduced() || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toast = message => {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('visible');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('visible'), 4200);
  };
  const closeButtons = document.querySelectorAll('dialog [data-close]');
  closeButtons.forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
  const dialogOpeners = new WeakMap();
  document.addEventListener('click', event => {
    const opener = event.target instanceof Element ? event.target.closest('button, a[href], input') : null;
    if (!opener) return;
    queueMicrotask(() => {
      document.querySelectorAll('dialog[open]').forEach(dialog => {
        if (!dialogOpeners.has(dialog)) dialogOpeners.set(dialog, opener);
      });
    });
  }, true);
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('close', () => {
      const opener = dialogOpeners.get(dialog);
      dialogOpeners.delete(dialog);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    });
  });

  // La portada original conserva sus estrellas, nieve, regalos y contador.
  let touches = 0;
  try { touches = Math.max(0, Number(sessionStorage.getItem('navidad-touches')) || 0); } catch {}
  const counter = $('#touchCounter');
  const updateTouches = () => { counter.textContent = `✦ ${touches} destellos`; };
  updateTouches();
  window.addEventListener('navidad:gate-touch', () => {
    if (!window.NAVIDAD_GATE?.locked) return;
    touches++;
    updateTouches();
    try { sessionStorage.setItem('navidad-touches', touches); } catch {}
    const phrase = config.touchMilestones?.[touches];
    if (phrase) {
      $('#wishTitle').textContent = `${touches} destellos para ti`;
      $('#wishText').textContent = phrase;
      $('#wishDialog').showModal();
    }
  });
  $('#oracleButton').addEventListener('click', () => {
    const wishes = config.oracleWishes || config.dailyWishes || [];
    const day = Math.floor((Date.now() - 5 * 3600000) / 86400000);
    $('#wishTitle').textContent = 'Un deseo navideño de hoy';
    $('#wishText').textContent = wishes[((day % wishes.length) + wishes.length) % wishes.length] || 'Que hoy te encuentre una sonrisa.';
    $('#wishDialog').showModal();
  });

  // Puzzle deslizante: se mezcla con movimientos válidos desde la solución.
  const board = $('#puzzleBoard');
  let puzzleImage = 'assets/regalo-01.svg';
  let tiles = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  const neighbors = index => [index - 3, index + 3, index % 3 ? index - 1 : -1, index % 3 < 2 ? index + 1 : -1].filter(n => n >= 0 && n < 9);
  function renderPuzzle() {
    board.replaceChildren();
    tiles.forEach((number, index) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = number ? 'puzzle-tile' : 'puzzle-empty';
      tile.setAttribute('aria-label', number ? `Mover pieza ${number}` : 'Espacio vacío');
      if (number) {
        const original = number - 1;
        tile.style.backgroundImage = `url("${puzzleImage}")`;
        tile.style.backgroundPosition = `${(original % 3) * 50}% ${Math.floor(original / 3) * 50}%`;
        tile.addEventListener('click', () => {
          const blank = tiles.indexOf(0);
          if (!neighbors(blank).includes(index)) return;
          [tiles[blank], tiles[index]] = [tiles[index], tiles[blank]];
          renderPuzzle();
          if (tiles.every((n, i) => n === (i + 1) % 9)) {
            $('#puzzleStatus').textContent = config.puzzleMessage || '¡Lo lograste!';
            app.burstAt(innerWidth / 2, innerHeight / 2);
          }
        });
      } else tile.disabled = true;
      board.append(tile);
    });
  }
  function shufflePuzzle() {
    tiles = [1, 2, 3, 4, 5, 6, 7, 8, 0];
    let previous = -1;
    for (let i = 0; i < 55; i++) {
      const blank = tiles.indexOf(0);
      const choices = neighbors(blank).filter(n => n !== previous);
      const next = choices[Math.floor(Math.random() * choices.length)];
      [tiles[blank], tiles[next]] = [tiles[next], tiles[blank]];
      previous = blank;
    }
    $('#puzzleStatus').textContent = 'Busca la pieza que puede moverse al espacio vacío.';
    renderPuzzle();
  }
  $('#puzzleButton').addEventListener('click', () => { shufflePuzzle(); $('#puzzleDialog').showModal(); });
  $('#puzzleShuffle').addEventListener('click', shufflePuzzle);
  window.NAVIDAD_PUZZLE = {
    openPersonal(src) {
      puzzleImage = src;
      shufflePuzzle();
      $('#puzzleDialog').showModal();
    }
  };

  // Fuegos artificiales: el canvas no captura toques y se apaga al terminar.
  const fireworks = $('#fireworksCanvas');
  const fx = fireworks.getContext('2d');
  let rockets = [], animation = 0;
  function showFireworks() {
    $('#fireworksAgain').hidden = false;
    if (reduced()) { toast('¡Feliz Navidad! La sorpresa ya está abierta ✧'); return; }
    cancelAnimationFrame(animation);
    fireworks.width = Math.round(innerWidth * Math.min(devicePixelRatio || 1, 2));
    fireworks.height = Math.round(innerHeight * Math.min(devicePixelRatio || 1, 2));
    fireworks.style.display = 'block';
    fx.setTransform(fireworks.width / innerWidth, 0, 0, fireworks.height / innerHeight, 0, 0);
    const start = performance.now();
    rockets = [];
    function frame(now) {
      if (reduced()) { fx.clearRect(0, 0, innerWidth, innerHeight); fireworks.style.display = 'none'; return; }
      fx.clearRect(0, 0, innerWidth, innerHeight);
      const elapsed = now - start;
      if (elapsed < 3600 && Math.random() < .2) {
        const x = innerWidth * (.18 + Math.random() * .64), y = innerHeight * (.13 + Math.random() * .48);
        for (let i = 0; i < 36; i++) {
          const angle = i * Math.PI * 2 / 36, speed = 38 + Math.random() * 115;
          rockets.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, color: i % 4 ? '#f7d38c' : '#e67477' });
        }
      }
      for (const p of rockets) {
        p.x += p.vx / 60; p.y += p.vy / 60; p.vy += .35; p.life -= .012;
        fx.globalAlpha = Math.max(0, p.life);
        fx.fillStyle = p.color;
        fx.beginPath(); fx.arc(p.x, p.y, 2.2, 0, Math.PI * 2); fx.fill();
      }
      fx.globalAlpha = 1;
      rockets = rockets.filter(p => p.life > 0);
      if (elapsed < 6000 || rockets.length) animation = requestAnimationFrame(frame);
      else { fx.clearRect(0, 0, innerWidth, innerHeight); fireworks.style.display = 'none'; }
    }
    animation = requestAnimationFrame(frame);
  }
  window.addEventListener('navidad:unlocked', showFireworks);
  if (window.NAVIDAD_GATE && !window.NAVIDAD_GATE.locked) {
    $('#fireworksAgain').hidden = false;
    let fireworksSeen = false;
    let storageUnavailable = false;
    try {
      fireworksSeen = sessionStorage.getItem('navidad-fireworks-seen') === '1';
    } catch (error) {
      storageUnavailable = true;
      console.warn('No se pudo leer el estado de los fuegos artificiales.', error);
    }
    if (window.NAVIDAD_GATE.justUnlocked && !fireworksSeen) showFireworks();
    try {
      sessionStorage.setItem('navidad-fireworks-seen', '1');
    } catch (error) {
      storageUnavailable = true;
      console.warn('No se pudo guardar el estado de los fuegos artificiales.', error);
    }
    if (storageUnavailable) toast('La experiencia continúa, pero este navegador no puede guardar el estado de la sesión.');
  }
  $('#fireworksAgain').addEventListener('click', showFireworks);

  // Recuerdos flotantes: únicamente fotos de regalos que ya se abrieron.
  const floating = $('#floatingMemories');
  let floatingOn = false;
  function renderMemories() {
    floating.replaceChildren();
    if (!floatingOn) return;
    const photos = app.getOpened().filter(i => /\.(webp|png|jpe?g)$/i.test(config.gifts[i].image)).slice(-8);
    photos.forEach((i, n) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'memory-bubble';
      button.style.left = `${8 + n % 4 * 28}%`;
      button.style.top = `${15 + Math.floor(n / 4) * 31 + n % 2 * 8}%`;
      button.style.setProperty('--delay', `${n * -.75}s`);
      button.setAttribute('aria-label', `Abrir recuerdo ${i + 1}: ${config.gifts[i].title}`);
      const img = document.createElement('img'); img.src = config.gifts[i].image; img.alt = '';
      button.append(img); button.addEventListener('click', () => app.viewGift(i)); floating.append(button);
    });
  }
  $('#memoriesButton').addEventListener('click', () => {
    floatingOn = !floatingOn;
    floating.hidden = !floatingOn;
    $('#memoriesButton').setAttribute('aria-pressed', String(floatingOn));
    renderMemories();
    if (floatingOn && !floating.childElementCount) toast('Abre un regalo con foto para verlo aquí.');
  });
  window.addEventListener('navidad:gift-opened', event => {
    renderMemories();
    const count = event.detail.count;
    const message = config.milestoneMessages?.[count];
    if (message) {
      toast(message);
      app.burstAt(innerWidth / 2, innerHeight / 2);
    }
  });
  const stars = ['dorada', 'plateada', 'corazón'];
  let starMode = 0;
  $('#starButton').addEventListener('click', () => {
    starMode = (starMode + 1) % stars.length;
    window.NAVIDAD_STAR_MODE = starMode;
    $('#starButton').textContent = `Estrella: ${stars[starMode]}`;
  });
  $('#shakeSnowButton').addEventListener('click', () => {
    app.shakeSnow();
    if (reduced()) toast('Una nevada suave para ti ❄');
  });

  // Álbum navegable con avance opcional.
  const album = $('#albumDialog');
  let albumIndex = 0, albumTimer = 0, auto = true;
  function showSlide() {
    const gift = config.gifts[albumIndex];
    $('#albumImage').classList.remove('slide-in');
    void $('#albumImage').offsetWidth;
    $('#albumImage').src = gift.image;
    $('#albumImage').classList.add('slide-in');
    $('#albumImage').alt = gift.alt || gift.title;
    $('#albumCount').textContent = `RECUERDO ${albumIndex + 1} / 20`;
    $('#albumTitle').textContent = gift.title;
    $('#albumMessage').textContent = gift.message;
  }
  function scheduleSlide() {
    clearInterval(albumTimer);
    if (auto && album.open && !reduced()) albumTimer = setInterval(() => { albumIndex = (albumIndex + 1) % 20; showSlide(); }, 5200);
    $('#albumPlay').textContent = auto && !reduced() ? 'Pausar' : 'Reproducir';
  }
  $('#openAlbum').addEventListener('click', () => { albumIndex = 0; auto = !reduced(); showSlide(); album.showModal(); scheduleSlide(); });
  $('#albumPrev').addEventListener('click', () => { albumIndex = (albumIndex + 19) % 20; showSlide(); scheduleSlide(); });
  $('#albumNext').addEventListener('click', () => { albumIndex = (albumIndex + 1) % 20; showSlide(); scheduleSlide(); });
  $('#albumPlay').addEventListener('click', () => { auto = !auto; scheduleSlide(); });
  album.addEventListener('close', () => clearInterval(albumTimer));
  window.addEventListener('navidad:motion-change', () => { if (album.open) scheduleSlide(); });

  // Postales descargables dibujadas en el navegador; no se envía la respuesta a ningún servidor.
  function makeCard(title, subtitle) {
    const canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 1500;
    const ctx = canvas.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 1200, 1500);
    bg.addColorStop(0, '#071a25'); bg.addColorStop(1, '#194236');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 1200, 1500);
    ctx.strokeStyle = '#dfc58c'; ctx.lineWidth = 8; ctx.strokeRect(38, 38, 1124, 1424);
    ctx.strokeStyle = '#dfc58c88'; ctx.lineWidth = 2; ctx.strokeRect(52, 52, 1096, 1396);
    ctx.fillStyle = '#f3dfae'; ctx.textAlign = 'center';
    ctx.font = '60px Georgia'; ctx.fillText('✧  FELIZ NAVIDAD  ✧', 600, 145);
    ctx.font = '48px Georgia'; ctx.fillText(title, 600, 225);
    ctx.font = '24px Georgia'; ctx.fillText(subtitle, 600, 272);
    return { canvas, ctx };
  }
  function lines(ctx, text, x, y, width, height, maxLines = 12) {
    const words = String(text).split(/\s+/); let line = '', count = 0;
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > width && line) {
        ctx.fillText(line, x, y + count++ * height); line = word;
        if (count >= maxLines) return;
      } else line = next;
    }
    if (line && count < maxLines) ctx.fillText(line, x, y + count * height);
  }
  function download(canvas, name) {
    const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = name;
    document.body.append(a); a.click(); a.remove();
  }
  const loadImage = src => new Promise(resolve => {
    const img = new Image(); img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = src;
  });
  $('#downloadCollage').addEventListener('click', async () => {
    const favoritePhotos = app.getFavorites().filter(i => /\.(webp|png|jpe?g)$/i.test(config.gifts[i].image));
    const allPhotos = config.gifts.map((g, i) => i).filter(i => /\.(webp|png|jpe?g)$/i.test(config.gifts[i].image));
    const indices = [...new Set([...favoritePhotos, ...allPhotos])].slice(0, 4);
    const { canvas, ctx } = makeCard('Nuestros recuerdos', 'Una postal para guardar este instante');
    const images = await Promise.all(indices.map(i => loadImage(config.gifts[i].image)));
    images.forEach((img, n) => {
      const x = 95 + n % 2 * 515, y = 330 + Math.floor(n / 2) * 440;
      ctx.fillStyle = '#f7f0de'; ctx.fillRect(x - 9, y - 9, 486, 406);
      ctx.fillStyle = '#16332d'; ctx.fillRect(x, y, 468, 343);
      if (img) { const scale = Math.min(468 / img.width, 343 / img.height); ctx.drawImage(img, x + (468 - img.width * scale) / 2, y + (343 - img.height * scale) / 2, img.width * scale, img.height * scale); }
      ctx.fillStyle = '#35413b'; ctx.font = '21px Georgia'; ctx.fillText(config.gifts[indices[n]].title, x + 234, y + 377);
    });
    ctx.fillStyle = '#f3dfae'; ctx.font = '30px Georgia';
    ctx.fillText(new Intl.DateTimeFormat('es-EC',{dateStyle:'long',timeZone:'America/Guayaquil'}).format(new Date()), 600, 1285);
    ctx.fillText(config.signature, 600, 1350);
    download(canvas, 'postal-navidad-contigo.png');
  });
  $('#downloadVoucher').addEventListener('click', () => {
    const v = config.voucher || {};
    const { canvas, ctx } = makeCard(v.title || 'Vale navideño', 'UN REGALO PARA COMPARTIR');
    ctx.fillStyle = '#f9e6c0'; ctx.font = '88px Georgia'; ctx.fillText('♡', 600, 610);
    ctx.font = '37px Georgia'; lines(ctx, v.detail || 'Un momento juntos.', 600, 750, 890, 60, 7);
    ctx.font = '29px Georgia'; ctx.fillText(v.signature || config.signature, 600, 1330);
    download(canvas, 'vale-navideno.png');
  });
  $('#openResponse').addEventListener('click', () => $('#responseDialog').showModal());
  $('#downloadResponse').addEventListener('click', () => {
    const response = $('#responseText').value.trim();
    if (!response) { toast('Escribe tu deseo antes de descargarlo.'); $('#responseText').focus(); return; }
    const { canvas, ctx } = makeCard('Mi deseo de Navidad', 'Una respuesta de corazón');
    ctx.fillStyle = '#f9e6c0'; ctx.font = '40px Georgia';
    lines(ctx, response, 600, 450, 940, 64, 13);
    ctx.font = '27px Georgia'; ctx.fillText('Con cariño ✧', 600, 1340);
    download(canvas, 'mi-deseo-navideno.png');
  });
})();
