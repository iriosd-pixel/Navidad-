(() => {
  'use strict';

  const gate = document.getElementById('christmasGate');
  const config = window.NAVIDAD || {};
  const releaseAt = Date.parse(config.unlockAt);
  const phrase = document.getElementById('countdownPhrase');
  const countdownMessages = Array.isArray(config.countdownMessages) ? config.countdownMessages : [];
  const dailyWish = document.getElementById('gateDailyWish');
  const dailyWishes = Array.isArray(config.dailyWishes) ? config.dailyWishes : [];
  const starsField = document.getElementById('gateStars');
  const snowField = document.getElementById('gateSnow');
  const treesField = document.getElementById('gateTrees');
  const interactionEffects = document.getElementById('interactionEffects');
  const interactionAnnouncement = document.getElementById('interactionAnnouncement');
  const interactionPhrases = Array.isArray(config.interactionPhrases) ? config.interactionPhrases : [];
  let countdownTimer = null;
  let phraseTimer = null;
  const fields = {
    days: document.getElementById('countDays'),
    hours: document.getElementById('countHours'),
    minutes: document.getElementById('countMinutes'),
    seconds: document.getElementById('countSeconds')
  };
  const giftField = document.querySelector('.countdown-gifts');

  if (!gate || !phrase || !dailyWish || Object.values(fields).some(field => !field) || !giftField || !starsField || !snowField || !treesField || !interactionEffects || !interactionAnnouncement) {
    throw new Error('No se pudo inicializar la portada navideña: faltan elementos requeridos.');
  }

  function showInteraction(event, source) {
    const bounds = source.getBoundingClientRect();
    const x = event.detail === 0 ? bounds.left + bounds.width / 2 : event.clientX;
    const y = event.detail === 0 ? bounds.top + bounds.height / 2 : event.clientY;
    const phrases = interactionPhrases.length ? interactionPhrases : ['Que la magia de esta noche te acompañe.'];
    const message = phrases[Math.floor(Math.random() * phrases.length)];
    const sparkle = document.createElement('span');
    const floatingPhrase = document.createElement('span');

    sparkle.className = 'interaction-sparkle';
    sparkle.textContent = '✧';
    sparkle.style.left = `${x}px`;
    sparkle.style.top = `${y}px`;
    floatingPhrase.className = 'floating-phrase';
    floatingPhrase.textContent = message;
    floatingPhrase.style.left = `${x}px`;
    floatingPhrase.style.top = `${y}px`;
    interactionEffects.append(sparkle, floatingPhrase);
    window.NAVIDAD_MUSIC?.chime();
    window.dispatchEvent(new CustomEvent('navidad:gate-touch'));
    source.classList.remove('sparkle');
    void source.offsetWidth;
    source.classList.add('sparkle');
    window.clearTimeout(source.interactionTimer);
    source.interactionTimer = window.setTimeout(() => source.classList.remove('sparkle'), 800);
    interactionAnnouncement.textContent = '';
    window.setTimeout(() => {
      interactionAnnouncement.textContent = message;
    }, 20);
    window.setTimeout(() => sparkle.remove(), 1000);
    window.setTimeout(() => floatingPhrase.remove(), 2800);
  }

  window.showNavidadInteraction = showInteraction;

  function addNightSky() {
    for (let i = 0; i < 75; i++) {
      const star = document.createElement('span');
      star.className = 'gate-star-dot';
      star.style.left = `${(i * 47 + 3) % 100}%`;
      star.style.top = `${(i * 61 + 5) % 78}%`;
      star.style.setProperty('--star-size', `${1 + i % 3}px`);
      star.style.setProperty('--twinkle-duration', `${2.2 + i % 5 * 0.7}s`);
      star.style.setProperty('--twinkle-delay', `${-i % 7}s`);
      starsField.append(star);
    }

    for (let i = 0; i < 48; i++) {
      const interactive = i % 6 === 0;
      const flake = document.createElement(interactive ? 'button' : 'span');
      flake.className = `gate-snowflake${interactive ? ' interactive' : ''}`;
      flake.textContent = interactive ? '❄' : i % 4 === 0 ? '✦' : '·';
      if (interactive) {
        flake.type = 'button';
        flake.setAttribute('aria-label', 'Tocar el copo para ver un destello y una frase');
        flake.addEventListener('click', event => showInteraction(event, flake));
      } else {
        flake.setAttribute('aria-hidden', 'true');
      }
      flake.style.left = `${(i * 43 + 7) % 100}%`;
      flake.style.setProperty('--snow-size', `${8 + i % 5 * 3}px`);
      flake.style.setProperty('--snow-duration', `${9 + i % 8 * 2}s`);
      flake.style.setProperty('--snow-delay', `${-i * 1.3}s`);
      flake.style.setProperty('--snow-drift', `${i % 2 ? 35 : -28}px`);
      snowField.append(flake);
    }
  }

  function addGrowingTrees() {
    const trees = [
      { left: 3, width: 120, height: 190, delay: 0.2, tone: 'far' },
      { left: 19, width: 90, height: 145, delay: 0.45, tone: 'near' },
      { left: 39, width: 74, height: 118, delay: 0.7, tone: 'far' },
      { left: 68, width: 105, height: 166, delay: 0.35, tone: 'near' },
      { left: 84, width: 125, height: 205, delay: 0.1, tone: 'far' }
    ];
    const treeArt = '<svg aria-hidden="true" viewBox="0 0 100 150" xmlns="http://www.w3.org/2000/svg"><path d="M50 5 36 29h8L28 50h10L20 74h12L10 101h19l-7-12h56l-7-12h19L68 74h12L62 50h10L56 29h8L50 5Z" fill="currentColor"/><path d="M50 18 33 49h10L25 75h14L19 101h62L61 75h14L57 49h10L50 18Z" fill="#ffffff" opacity=".09"/><path d="M50 112v24" stroke="#725239" stroke-width="9"/><path d="M34 55q16 12 32 0M26 80q24 15 48 0M19 104q31 14 62 0" fill="none" stroke="#e1c58a" stroke-width="2.5" opacity=".8"/><g fill="#f3d48f"><circle cx="40" cy="48" r="2.5"/><circle cx="58" cy="64" r="2.5"/><circle cx="38" cy="79" r="2.5"/><circle cx="65" cy="91" r="2.5"/><circle cx="43" cy="102" r="2.5"/></g><path d="m50 0 2.8 6.1 6.6.7-4.9 4.5 1.3 6.5-5.8-3.3-5.8 3.3 1.3-6.5-4.9-4.5 6.6-.7Z" fill="#f5d992"/></svg>';

    trees.forEach((tree, treeIndex) => {
      const element = document.createElement('span');
      element.className = `gate-tree ${tree.tone}`;
      element.style.left = `${tree.left}%`;
      element.style.width = `${tree.width}px`;
      element.style.height = `${tree.height}px`;
      element.style.setProperty('--tree-delay', `${tree.delay}s`);
      element.innerHTML = treeArt;
      element.querySelectorAll('g circle').forEach((lamp, index) => {
        lamp.classList.add('gate-lamp');
        lamp.style.setProperty('--lamp-delay', `${(-treeIndex * .31 - index * .47).toFixed(2)}s`);
        lamp.style.setProperty('--lamp-duration', `${(1.6 + (treeIndex + index) % 4 * .4).toFixed(2)}s`);
        lamp.style.fill = ['#ffe4a5', '#f6a6ad', '#bce7e4'][index % 3];
      });
      const present = document.createElement('button');
      present.type = 'button';
      present.className = 'gate-tree-gift';
      present.textContent = '🎁';
      present.setAttribute('aria-label', 'Tocar el regalo bajo el árbol para ver un destello');
      present.addEventListener('click', event => showInteraction(event, present));
      element.append(present);
      treesField.append(element);
    });
  }

  function addFallingGifts() {
    for (let i = 0; i < 14; i++) {
      const gift = document.createElement('button');
      gift.type = 'button';
      gift.className = 'countdown-gift';
      gift.textContent = '🎁';
      gift.setAttribute('aria-label', 'Tocar el regalo para ver un destello');
      gift.style.left = `${(i * 37 + 8) % 96}%`;
      gift.style.setProperty('--gift-duration', `${13 + (i % 5) * 2}s`);
      gift.style.setProperty('--gift-delay', `${-i * 1.8}s`);
      gift.style.setProperty('--gift-size', `${18 + (i % 4) * 7}px`);
      gift.addEventListener('click', event => showInteraction(event, gift));
      giftField.append(gift);
    }
  }

  function showDailyWish() {
    if (!dailyWishes.length) return;
    const ecuadorDay = new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const dayNumber = Math.floor(Date.parse(`${ecuadorDay}T00:00:00Z`) / 86400000);
    dailyWish.textContent = dailyWishes[((dayNumber % dailyWishes.length) + dailyWishes.length) % dailyWishes.length];
  }

  function preloadUpcomingImages() {
    if (navigator.connection && navigator.connection.saveData) return;
    const images = [
      ...(config.path || []).slice(1, 5).map(gift => gift.image),
      ...(config.gifts || []).slice(0, 2).map(gift => gift.image)
    ].filter((src, index, sources) => src && sources.indexOf(src) === index);
    let index = 0;

    function loadNext() {
      if (index >= images.length) return;
      const image = new Image();
      image.decoding = 'async';
      if ('fetchPriority' in image) image.fetchPriority = 'low';
      image.onload = image.onerror = () => {
        index++;
        window.setTimeout(loadNext, 180);
      };
      image.src = images[index];
    }

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(loadNext, { timeout: 3500 });
    } else {
      window.setTimeout(loadNext, 1800);
    }
  }

  function unlock() {
    window.clearInterval(countdownTimer);
    window.clearInterval(phraseTimer);
    window.NAVIDAD_GATE.locked = false;
    window.NAVIDAD_GATE.justUnlocked = true;
    window.dispatchEvent(new CustomEvent('navidad:unlocked'));
    document.body.classList.remove('christmas-locked');
    gate.hidden = true;
    if (window.location.hash !== '#inicio') {
      window.location.hash = 'inicio';
    }
  }

  function updateCountdown() {
    const remaining = releaseAt - Date.now();
    if (remaining <= 0) {
      unlock();
      return;
    }

    const totalSeconds = Math.floor(remaining / 1000);
    fields.days.textContent = String(Math.floor(totalSeconds / 86400)).padStart(2, '0');
    fields.hours.textContent = String(Math.floor(totalSeconds % 86400 / 3600)).padStart(2, '0');
    fields.minutes.textContent = String(Math.floor(totalSeconds % 3600 / 60)).padStart(2, '0');
    fields.seconds.textContent = String(totalSeconds % 60).padStart(2, '0');
  }

  function rotatePhrase() {
    if (!countdownMessages.length) return;
    let index = 0;
    phrase.textContent = countdownMessages[index];
    phraseTimer = window.setInterval(() => {
      index = (index + 1) % countdownMessages.length;
      phrase.textContent = countdownMessages[index];
    }, 7000);
  }

  addNightSky();
  addGrowingTrees();
  addFallingGifts();

  if (!Number.isFinite(releaseAt)) {
    phrase.textContent = 'No se pudo cargar la fecha de apertura. Revisa unlockAt en config.js.';
    console.error('NAVIDAD.unlockAt debe ser una fecha válida, por ejemplo 2026-12-25T00:00:00-05:00.');
    return;
  }

  window.NAVIDAD_GATE = { locked: Date.now() < releaseAt };
  if (!window.NAVIDAD_GATE.locked) {
    unlock();
    return;
  }

  updateCountdown();
  rotatePhrase();
  showDailyWish();
  preloadUpcomingImages();
  countdownTimer = window.setInterval(updateCountdown, 1000);
})();
