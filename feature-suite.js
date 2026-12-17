(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const cfg = window.NAVIDAD || {};
  const app = window.NAVIDAD_APP;
  const dialog = $('#featureDialog');
  if (!dialog || !app) return;

  const unlocked = () => !window.NAVIDAD_GATE?.locked;
  const ready = () => unlocked() && app.getScene() === 'final';
  const toast = message => app.toast(message);
  const publicUrl = String(cfg.publicUrl || 'https://iriosd-pixel.github.io/Navidad-/').replace(/[?&#].*$/, '');
  const storage = {
    read(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
    },
    write(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { toast('No se pudo guardar la preferencia en este navegador.'); return false; }
    }
  };

  function downloadCanvas(canvas, name) {
    canvas.toBlob(blob => {
      if (!blob) { toast('No se pudo crear el archivo.'); return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  }

  function openGift(gift, index, place) {
    if (!gift) return;
    const giftDialog = $('#giftDialog');
    $('#giftTitle').textContent = gift.title;
    $('#giftMessage').textContent = place?.message || gift.message;
    $('#giftImage').src = gift.image;
    $('#giftImage').alt = gift.alt || gift.title;
    $('.gift-art-wrap').classList.toggle('personal-photo', /\.(webp|jpe?g|png|avif)(\?|$)/i.test(gift.image || ''));
    $('#giftNumber').textContent = place ? place.date : `RECUERDO ${String(index + 1).padStart(2, '0')} / 20`;
    $('#giftEyebrow').textContent = place ? place.title : `PARA ${cfg.recipient.toUpperCase()} · REGALO ${String(index + 1).padStart(2, '0')}`;
    $('#continueGift').firstChild.textContent = 'Guardar en mi corazón ';
    giftDialog.showModal();
  }

  function activatePanel(name) {
    $$('[data-feature-panel]').forEach(button => {
      const active = button.dataset.featurePanel === name;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    $$('[data-feature-content]').forEach(panel => { panel.hidden = panel.id !== name; });
  }
  $$('[data-feature-panel]').forEach(button => button.addEventListener('click', () => activatePanel(button.dataset.featurePanel)));

  $('#openFeatureSuite').addEventListener('click', () => {
    if (!ready()) return;
    activatePanel('sharePanel');
    dialog.showModal();
  });

  const urlText = $('#publicUrlText');
  urlText.textContent = publicUrl;
  async function copyText(text, success) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(text);
      toast(success);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const copied = document.execCommand('copy');
      area.remove();
      toast(copied ? success : 'No se pudo copiar. Copia el enlace manualmente.');
    }
  }
  $('#copyPublicUrl').addEventListener('click', () => copyText(publicUrl, 'Enlace público copiado.'));
  $('#nativeShare').addEventListener('click', async () => {
    const shareData = { title: cfg.finalTitle || 'Una Navidad contigo', text: 'Preparé una sorpresa para ti.', url: publicUrl };
    try {
      if (!navigator.share) throw new Error('native share unavailable');
      await navigator.share(shareData);
    } catch (error) {
      if (error?.name !== 'AbortError') copyText(publicUrl, 'El menú de compartir no está disponible. Enlace copiado.');
    }
  });
  $('#shareWhatsApp').addEventListener('click', () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(`Una sorpresa para ti: ${publicUrl}`)}`, '_blank', 'noopener');
  });
  $('#shareMessenger').addEventListener('click', () => {
    copyText(publicUrl, 'Enlace copiado. Pégalo en Messenger.');
    window.open('https://www.messenger.com/new', '_blank', 'noopener');
  });
  $('#shareFinalCard').addEventListener('click', () => $('#downloadCard').click());

  function makeQrCanvas(download = false) {
    const canvas = download ? document.createElement('canvas') : $('#qrCanvas');
    if (!window.qrcode) { toast('No se pudo cargar el generador de QR.'); return null; }
    const qr = window.qrcode(0, 'M');
    qr.addData(publicUrl);
    qr.make();
    const size = qr.getModuleCount();
    const cell = download ? 18 : 9;
    const margin = download ? 8 : 4;
    const qrSize = (size + margin * 2) * cell;
    canvas.width = download ? 1200 : qrSize;
    canvas.height = download ? 1200 : qrSize;
    const context = canvas.getContext('2d');
    context.fillStyle = '#f9f1dc';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const offset = download ? (canvas.width - qrSize) / 2 : 0;
    context.fillStyle = '#0b171b';
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        if (qr.isDark(row, col)) context.fillRect(offset + (col + margin) * cell, offset + (row + margin) * cell, cell, cell);
      }
    }
    if (download) {
      context.fillStyle = '#1b322f';
      context.textAlign = 'center';
      context.font = 'bold 48px Georgia, serif';
      context.fillText('Una Navidad contigo', 600, 70);
      context.font = '24px Arial, sans-serif';
      context.fillText(publicUrl, 600, 1135);
    }
    return canvas;
  }
  function renderQr() {
    const canvas = makeQrCanvas(false);
    if (!canvas) return;
  }
  renderQr();
  $('#downloadQr').addEventListener('click', () => {
    const canvas = makeQrCanvas(true);
    if (canvas) downloadCanvas(canvas, 'codigo-qr-navidad.png');
  });

  function ecuadorDayNumber() {
    const ecuadorDate = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);
    return Math.floor(Date.parse(`${ecuadorDate}T00:00:00Z`) / 86400000);
  }
  const dailyMessages = Array.isArray(cfg.dailyMessages) ? cfg.dailyMessages : [];
  $('#dailyMessage').textContent = dailyMessages.length ? dailyMessages[((ecuadorDayNumber() % dailyMessages.length) + dailyMessages.length) % dailyMessages.length] : 'Hoy es un buen día para recordar cuánto te quiero.';

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('navidad-feature-suite', 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('audio')) db.createObjectStore('audio', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('album')) db.createObjectStore('album', { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function saveRecord(storeName, record) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      transaction.objectStore(storeName).put(record);
      transaction.oncomplete = () => { db.close(); resolve(); };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
    });
  }
  async function readRecord(storeName, id) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const request = transaction.objectStore(storeName).get(id);
      request.onsuccess = () => { db.close(); resolve(request.result); };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  }
  async function readAll(storeName) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const request = transaction.objectStore(storeName).getAll();
      request.onsuccess = () => { db.close(); resolve(request.result || []); };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  }
  async function deleteRecord(storeName, id) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      transaction.objectStore(storeName).delete(id);
      transaction.oncomplete = () => { db.close(); resolve(); };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
    });
  }

  const openWhen = Array.isArray(cfg.openWhen) ? cfg.openWhen : [];
  const openWhenSelect = $('#openWhenSelect');
  openWhen.forEach(item => openWhenSelect.add(new Option(item.title, item.id)));
  let audioUrl = '';
  async function loadPersonalAudio() {
    const id = openWhenSelect.value;
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = '';
    const player = $('#personalAudioPlayer');
    player.hidden = true;
    try {
      const record = await readRecord('audio', id);
      if (!record?.blob) return;
      audioUrl = URL.createObjectURL(record.blob);
      player.src = audioUrl;
      player.hidden = false;
    } catch {
      toast('No se pudo leer el audio guardado.');
    }
  }
  function renderOpenWhen() {
    const item = openWhen.find(entry => entry.id === openWhenSelect.value);
    $('#openWhenMessage').textContent = item?.message || '';
    loadPersonalAudio();
  }
  openWhenSelect.addEventListener('change', renderOpenWhen);
  $('#savePersonalAudio').addEventListener('click', async () => {
    const file = $('#personalAudio').files[0];
    if (!file) { toast('Elige primero un archivo de audio.'); return; }
    try {
      await saveRecord('audio', { id: openWhenSelect.value, blob: file, name: file.name });
      toast('Audio guardado solo en este navegador.');
      loadPersonalAudio();
    } catch {
      toast('No se pudo guardar el audio en este navegador.');
    }
  });
  $('#personalAudioVolume').addEventListener('input', event => {
    $('#personalAudioPlayer').volume = Number(event.target.value) / 100;
  });
  if (openWhen.length) renderOpenWhen();

  const specialLetter = cfg.specialLetter || {};
  $('#specialLetterTitle').textContent = specialLetter.title || 'Una carta especial';
  let specialTimer = 0;
  function updateSpecialLetter() {
    const openAt = Date.parse(specialLetter.openAt);
    const countdown = $('#specialLetterCountdown');
    const message = $('#specialLetterMessage');
    if (!Number.isFinite(openAt)) {
      countdown.textContent = 'La fecha de apertura no está configurada.';
      message.textContent = specialLetter.sealedText || '';
      return;
    }
    const remaining = openAt - Date.now();
    if (remaining <= 0) {
      clearInterval(specialTimer);
      countdown.textContent = 'La carta ya está abierta.';
      message.textContent = specialLetter.message || '';
      return;
    }
    const seconds = Math.floor(remaining / 1000);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor(seconds % 86400 / 3600);
    const minutes = Math.floor(seconds % 3600 / 60);
    const secs = seconds % 60;
    countdown.textContent = `Falta ${days} días, ${hours} horas, ${minutes} minutos y ${secs} segundos.`;
    message.textContent = specialLetter.sealedText || 'El contenido aparecerá cuando llegue la fecha.';
  }
  updateSpecialLetter();
  specialTimer = setInterval(updateSpecialLetter, 1000);

  const gifts = Array.isArray(cfg.gifts) ? cfg.gifts : [];
  let photoObserver = null;
  function dayGiftIndex() {
    if (!gifts.length) return -1;
    return ((ecuadorDayNumber() % gifts.length) + gifts.length) % gifts.length;
  }
  function renderMemoryOfDay() {
    const index = dayGiftIndex();
    const gift = gifts[index];
    const container = $('#memoryOfDay');
    container.replaceChildren();
    if (!gift) return;
    const image = document.createElement('img');
    image.src = gift.image;
    image.alt = gift.alt || gift.title;
    image.className = 'photo-reveal';
    const copy = document.createElement('div');
    const title = document.createElement('h4');
    title.textContent = gift.title;
    const message = document.createElement('p');
    message.textContent = gift.message;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'outline-button';
    button.textContent = 'Ver este recuerdo';
    button.addEventListener('click', () => openGift(gift, index));
    copy.append(title, message, button);
    container.append(image, copy);
    observePhotos();
  }
  renderMemoryOfDay();

  const places = Array.isArray(cfg.places) ? cfg.places : [];
  const map = $('#placeMap');
  places.forEach(place => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'place-pin';
    button.style.left = `${place.x}%`;
    button.style.top = `${place.y}%`;
    button.textContent = '✦';
    button.setAttribute('aria-label', `Ver ${place.title}`);
    button.addEventListener('click', () => openGift(gifts[place.giftIndex], place.giftIndex, place));
    map.append(button);
  });

  const albumGrid = $('#personalAlbumGrid');
  const albumUrls = [];
  function clearAlbumUrls() {
    albumUrls.forEach(url => URL.revokeObjectURL(url));
    albumUrls.length = 0;
  }
  async function renderPersonalAlbum() {
    clearAlbumUrls();
    albumGrid.replaceChildren();
    let records = [];
    try { records = await readAll('album'); } catch { toast('No se pudo leer el álbum personal.'); return; }
    records.sort((a, b) => b.createdAt - a.createdAt).slice(0, 24).forEach(record => {
      const url = URL.createObjectURL(record.blob);
      albumUrls.push(url);
      const item = document.createElement('figure');
      const image = document.createElement('img');
      image.src = url;
      image.alt = record.name || 'Foto personal';
      image.className = 'photo-reveal';
      const caption = document.createElement('figcaption');
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Eliminar';
      remove.addEventListener('click', async () => {
        try { await deleteRecord('album', record.id); renderPersonalAlbum(); } catch { toast('No se pudo eliminar la foto.'); }
      });
      caption.append(remove);
      item.append(image, caption);
      albumGrid.append(item);
    });
    observePhotos();
  }
  $('#personalAlbumInput').addEventListener('change', async event => {
    const files = [...event.target.files].filter(file => file.type.startsWith('image/')).slice(0, 24);
    if (!files.length) return;
    try {
      for (const file of files) {
        await saveRecord('album', { id: `${Date.now()}-${crypto.randomUUID ? crypto.randomUUID() : Math.random()}`, blob: file, name: file.name, createdAt: Date.now() });
      }
      event.target.value = '';
      renderPersonalAlbum();
      toast('Fotos guardadas solo en este navegador.');
    } catch {
      toast('No se pudieron guardar todas las fotos.');
    }
  });
  renderPersonalAlbum();

  const quizQuestions = Array.isArray(cfg.quizQuestions) ? cfg.quizQuestions : [];
  let quizIndex = 0, quizScore = 0;
  function renderQuiz() {
    const root = $('#quizGame');
    root.replaceChildren();
    if (!quizQuestions.length) { root.textContent = 'No hay preguntas configuradas.'; return; }
    if (quizIndex >= quizQuestions.length) {
      const result = document.createElement('p');
      result.textContent = `Resultado: ${quizScore} de ${quizQuestions.length}.`;
      root.append(result);
      return;
    }
    const item = quizQuestions[quizIndex];
    const question = document.createElement('p');
    question.textContent = item.question;
    root.append(question);
    item.choices.forEach((choice, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'outline-button';
      button.textContent = choice;
      button.addEventListener('click', () => {
        if (index === item.answer) quizScore++;
        quizIndex++;
        renderQuiz();
      });
      root.append(button);
    });
  }
  $('#quizRestart').addEventListener('click', () => { quizIndex = 0; quizScore = 0; renderQuiz(); });
  renderQuiz();

  const pairItems = Array.isArray(cfg.pairGame) ? cfg.pairGame : [];
  let selectedPrompt = null, matchedPairs = new Set();
  function renderPairGame() {
    const root = $('#pairGame');
    root.replaceChildren();
    const prompts = document.createElement('div');
    const answers = document.createElement('div');
    prompts.className = answers.className = 'pair-column';
    pairItems.forEach((item, index) => {
      const prompt = document.createElement('button');
      prompt.type = 'button';
      prompt.className = 'outline-button';
      prompt.textContent = item.prompt;
      prompt.disabled = matchedPairs.has(index);
      prompt.addEventListener('click', () => { selectedPrompt = index; $('#pairStatus').textContent = 'Ahora elige su recuerdo.'; });
      prompts.append(prompt);
    });
    const shuffled = pairItems.map((_, index) => index).sort(() => Math.random() - .5);
    shuffled.forEach(index => {
      const answer = document.createElement('button');
      answer.type = 'button';
      answer.className = 'outline-button';
      answer.textContent = gifts[pairItems[index].giftIndex]?.title || `Recuerdo ${index + 1}`;
      answer.disabled = matchedPairs.has(index);
      answer.addEventListener('click', () => {
        if (selectedPrompt === null) { $('#pairStatus').textContent = 'Elige primero una pregunta.'; return; }
        if (selectedPrompt === index) {
          matchedPairs.add(index);
          $('#pairStatus').textContent = '¡Pareja correcta!';
          if (matchedPairs.size === pairItems.length) $('#pairStatus').textContent = '¡Completaste todas las parejas!';
          renderPairGame();
        } else {
          $('#pairStatus').textContent = 'No es esa pareja. Inténtalo otra vez.';
        }
      });
      answers.append(answer);
    });
    root.append(prompts, answers);
  }
  renderPairGame();

  const hiddenStar = $('#hiddenStar');
  const findStarButton = $('#findStarButton');
  function revealHiddenStar() {
    if (!unlocked() || app.getScene() !== 'arbol') return;
    document.body.append(hiddenStar);
    hiddenStar.hidden = false;
    hiddenStar.style.left = `${12 + Math.random() * 76}%`;
    hiddenStar.style.top = `${12 + Math.random() * 76}%`;
    hiddenStar.focus({ preventScroll: true });
  }
  findStarButton.addEventListener('click', revealHiddenStar);
  hiddenStar.addEventListener('click', () => {
    hiddenStar.hidden = true;
    $('#treeStage').append(hiddenStar);
    toast('Encontraste la estrella escondida.');
    app.burstAt(innerWidth / 2, innerHeight / 2);
  });
  $('#startHiddenStar').addEventListener('click', () => {
    dialog.close();
    location.hash = 'arbol';
    setTimeout(() => findStarButton.click(), 350);
  });

  let puzzlePhotoUrl = '';
  $('#puzzlePhotoInput').addEventListener('change', event => {
    const file = event.target.files[0];
    if (!file) return;
    if (puzzlePhotoUrl) URL.revokeObjectURL(puzzlePhotoUrl);
    puzzlePhotoUrl = URL.createObjectURL(file);
  });
  $('#openPersonalPuzzle').addEventListener('click', () => {
    if (!puzzlePhotoUrl) { toast('Elige una foto personal antes de abrir el rompecabezas.'); return; }
    if (!window.NAVIDAD_PUZZLE?.openPersonal) { toast('El rompecabezas no está disponible.'); return; }
    dialog.close();
    window.NAVIDAD_PUZZLE.openPersonal(puzzlePhotoUrl);
  });

  const themeSelect = $('#themeSelect');
  const themes = Array.isArray(cfg.themes) ? cfg.themes : [];
  themes.forEach(theme => themeSelect.add(new Option(theme.name, theme.id)));
  const appearance = storage.read('navidad-appearance-v1', { theme: 'navidad', background: '#050c14' });
  function applyAppearance() {
    const theme = themes.find(item => item.id === appearance.theme) || themes[0];
    if (!theme) return;
    document.body.dataset.theme = theme.id;
    document.documentElement.style.setProperty('--night', appearance.background || theme.background);
    document.documentElement.style.setProperty('--gold', theme.accent);
    document.documentElement.style.setProperty('--green', theme.green);
    themeSelect.value = theme.id;
    $('#customBackground').value = appearance.background || theme.background;
  }
  themeSelect.addEventListener('change', () => {
    appearance.theme = themeSelect.value;
    const theme = themes.find(item => item.id === appearance.theme);
    appearance.background = theme?.background || appearance.background;
    storage.write('navidad-appearance-v1', appearance);
    applyAppearance();
  });
  $('#customBackground').addEventListener('input', event => {
    appearance.background = event.target.value;
    document.documentElement.style.setProperty('--night', appearance.background);
    storage.write('navidad-appearance-v1', appearance);
  });
  $('#resetAppearance').addEventListener('click', () => {
    appearance.theme = 'navidad';
    appearance.background = themes[0]?.background || '#050c14';
    storage.write('navidad-appearance-v1', appearance);
    applyAppearance();
  });
  applyAppearance();

  const specialMode = cfg.specialMode || {};
  $('#specialModeTitle').textContent = specialMode.title || 'Modo especial';
  $('#specialModeMessage').textContent = specialMode.message || '';
  const specialModeEnabled = storage.read('navidad-special-mode-v1', false);
  function applySpecialMode(enabled) {
    document.body.classList.toggle('special-mode', enabled);
    document.documentElement.style.setProperty('--special-accent', specialMode.accent || '#f2a8aa');
    $('#toggleSpecialMode').textContent = enabled ? 'Desactivar modo especial' : 'Activar modo especial';
    $('#toggleSpecialMode').setAttribute('aria-pressed', String(enabled));
  }
  applySpecialMode(specialModeEnabled);
  $('#toggleSpecialMode').addEventListener('click', () => {
    const enabled = !document.body.classList.contains('special-mode');
    storage.write('navidad-special-mode-v1', enabled);
    applySpecialMode(enabled);
  });

  function nextAnniversaryDate() {
    const parsed = Date.parse(cfg.anniversary?.date);
    if (!Number.isFinite(parsed)) return null;
    let date = new Date(parsed);
    const now = Date.now();
    if (date.getTime() <= now) date = new Date(date.getFullYear() + 1, date.getMonth(), date.getDate(), date.getHours(), date.getMinutes());
    return date;
  }
  let reminderTimer = 0;
  function scheduleAnniversaryReminder() {
    clearTimeout(reminderTimer);
    const date = nextAnniversaryDate();
    if (!date) { $('#anniversaryReminderStatus').textContent = 'La fecha no está configurada.'; return; }
    const remaining = date.getTime() - Date.now();
    const delay = Math.min(remaining, 2147483647);
    reminderTimer = setTimeout(() => {
      if (remaining > 2147483647) scheduleAnniversaryReminder();
      else {
        const title = cfg.anniversary?.title || 'Aniversario';
        const message = cfg.anniversary?.message || 'Hoy es una fecha especial.';
        if (Notification.permission === 'granted') new Notification(title, { body: message });
        $('#anniversaryReminderStatus').textContent = 'Recordatorio mostrado mientras esta pestaña estaba abierta.';
      }
    }, delay);
    $('#anniversaryReminderStatus').textContent = 'Recordatorio local activado solo mientras esta pestaña siga abierta.';
  }
  $('#anniversaryReminder').addEventListener('click', async () => {
    if (!('Notification' in window)) { $('#anniversaryReminderStatus').textContent = 'Este navegador no admite recordatorios locales.'; return; }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') { $('#anniversaryReminderStatus').textContent = 'El permiso fue denegado. Puedes seguir usando la página normalmente.'; return; }
      scheduleAnniversaryReminder();
    } catch {
      $('#anniversaryReminderStatus').textContent = 'No se pudo solicitar permiso en este navegador.';
    }
  });

  function observePhotos() {
    if (app.isReduced()) return;
    if (!photoObserver) photoObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('photo-visible');
          photoObserver.unobserve(entry.target);
        }
      });
    }, { threshold: .15 });
    $$('.photo-reveal:not(.photo-visible)').forEach(image => photoObserver.observe(image));
  }
  window.addEventListener('navidad:motion-change', () => {
    if (app.isReduced()) $$('.photo-reveal').forEach(image => image.classList.add('photo-visible'));
  });
  observePhotos();
})();
