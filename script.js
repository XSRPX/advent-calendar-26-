(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;
  const INTRO_MS = 3000; // сколько длится начальный экран

  /* ---------- Заставка: логотип в центре, через 3 секунды уезжает наверх ---------- */
  const logo = document.querySelector('.logo');
  const placeLogo = () => {
    if (!body.classList.contains('is-intro')) return;
    // Меряем логотип на его конечном месте (без сдвига) и считаем, как поставить его в центр экрана
    const prev = logo.style.transform;
    logo.style.transform = 'none';
    const r = logo.getBoundingClientRect();
    logo.style.transform = prev;
    const vw = window.innerWidth, vh = window.innerHeight;
    const target = Math.min(vw * (vw < 640 ? 0.84 : 0.52), 750);
    body.style.setProperty('--intro-s', (target / r.width).toFixed(4));
    body.style.setProperty('--intro-y', `${(vh / 2 - (r.top + r.height / 2)).toFixed(1)}px`);
  };
  placeLogo();
  window.addEventListener('resize', placeLogo);
  requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('is-ready')));

  let snowStop = () => {};
  setTimeout(() => {
    if (preview) return;
    body.classList.add('is-cards');
    // следующий кадр, чтобы переход transform успел включиться
    requestAnimationFrame(() => body.classList.remove('is-intro'));
    window.dispatchEvent(new Event('advent:cards'));
    // карточки становятся активными, когда закончили появляться
    setTimeout(() => body.classList.add('is-live'), reduceMotion ? 0 : 1700);
    setTimeout(() => snowStop(), 2200);
  }, reduceMotion ? 800 : INTRO_MS);

  /* ---------- Снег: размытые светящиеся снежинки, падают медленно ---------- */
  const canvas = document.querySelector('.snow');
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, flakes = [], running = true, last = performance.now();

    // Одна заготовка мягкого светящегося пятна, дальше рисуем её в разных размерах
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const sctx = sprite.getContext('2d');
    const g = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(240,247,255,.85)');
    g.addColorStop(0.45, 'rgba(170,205,255,.28)');
    g.addColorStop(1, 'rgba(120,170,255,0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 64, 64);

    const makeFlake = (anywhere) => {
      const depth = Math.random();                 // 0 — далеко, 1 — близко
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -40,
        size: 18 + depth * 28,                     // диаметр пятна вместе с размытием
        speed: 9 + depth * 16,                     // пикселей в секунду
        sway: 6 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + depth * 0.65,
        tw: 0.4 + Math.random() * 0.8,             // скорость мерцания
      };
    };
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(46, Math.max(16, (w * h) / 42000)));
      flakes = Array.from({ length: count }, () => makeFlake(true));
    };
    const tick = (now) => {
      if (!running) return;
      requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (document.hidden) return;
      ctx.clearRect(0, 0, w, h);
      const t = now / 1000;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speed * dt;
        if (f.y > h + 40) flakes[i] = makeFlake(false);
        const x = f.x + Math.sin(t * 0.35 + f.phase) * f.sway;
        ctx.globalAlpha = f.alpha * (0.75 + 0.25 * Math.sin(t * f.tw + f.phase));
        ctx.drawImage(sprite, x - f.size / 2, f.y - f.size / 2, f.size, f.size);
      }
    };
    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(tick);
    snowStop = () => { running = false; ctx.clearRect(0, 0, w, h); };
  }

  /* ---------- 3D-наклон карточек за курсором ---------- */
  const MAX_TILT = 16; // градусов
  document.querySelectorAll('.card').forEach((card) => {
    let frame = 0;
    const move = (e) => {
      if (reduceMotion || !body.classList.contains('is-live')) return;
      const r = card.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        card.style.setProperty('--ry', `${(x - 0.5) * 2 * MAX_TILT}deg`);
        card.style.setProperty('--rx', `${(0.5 - y) * 2 * MAX_TILT}deg`);
        card.style.setProperty('--mx', `${x * 100}%`);
        card.style.setProperty('--my', `${y * 100}%`);
        card.style.setProperty('--px', `${(x - 0.5) * 10}px`);
        card.style.setProperty('--py', `${(y - 0.5) * 10}px`);
      });
      card.classList.add('is-active');
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      card.classList.remove('is-active');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    };
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerdown', move);
    card.addEventListener('pointerleave', reset);
    card.addEventListener('pointercancel', reset);
    card.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') reset(); });
  });

  /* ---------- Доступ к карточкам по датам ---------- */
  // Карточка открывается, когда наступило её число декабря (по часам устройства).
  const YEAR = 2026, MONTH = 11; // декабрь
  let preview = false;
  const isOpen = (day) => preview || new Date() >= new Date(YEAR, MONTH, day);
  async function checkPreview() {
    const key = new URLSearchParams(location.search).get('preview') ||
      new URLSearchParams(location.hash.slice(1)).get('preview');
    preview = false;
    refreshDays();
    if (!/^[a-f0-9]{48}$/.test(key) || !window.crypto?.subtle) return;
    const bytes = new TextEncoder().encode(key);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    preview = hex === '332eed850f5523b9337354b73d479c4f32c48eec8d7975bee3a5cd486da52539';
    refreshDays();
    if (preview) {
      document.title = 'Предпросмотр · Все 5 карточек открыты';
      body.classList.remove('is-intro');
      body.classList.add('is-ready', 'is-cards', 'is-live');
      snowStop();
      showToast('Предпросмотр · Все 5 карточек открыты', true, 2400);
    }
  }
  const days = [...document.querySelectorAll('.day')];
  const refreshDays = () => days.forEach((d) => d.classList.toggle('is-open', isOpen(+d.dataset.day)));
  checkPreview();
  window.addEventListener('hashchange', () => location.reload());
  setInterval(refreshDays, 60000); // если страница открыта в полночь

  /* ---------- Алерт под карточками ---------- */
  const toast = document.getElementById('toast');
  let toastTimer = 0;
  const showToast = (text, gold, ms = 3200) => {
    toast.textContent = text;
    toast.classList.toggle('toast--gold', !!gold);
    toast.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-shown'), ms);
  };
  const hideToast = () => { clearTimeout(toastTimer); toast.classList.remove('is-shown'); };
  const MSG_WAIT = 'Не торопись! Всему своё время! ⏳';
  const MSG_OPEN = 'Можешь открывать подарок 🎁';

  /* ---------- Наполнение карточек ---------- */
  // Чтобы наполнить другой день, добавьте его сюда по образцу. У дней без записи показывается заглушка.
  const CONTENT = {
    5: {
      title: 'Merry\nChristmas',
      gifts: [
        { img: 'assets/img/day5/kindle.webp', label: 'kindle' },
        { img: 'assets/img/day5/date.webp', label: 'date' },
      ],
      postcard: 'assets/img/day5/postcard.webp',
      ratio: '694 / 937',
    },
    12: {
      title: 'Merry\nChristmas',
      gifts: [
        { img: 'assets/img/day12/spa.webp', label: 'SPA' },
        { img: 'assets/img/day12/dinner.webp', label: 'DINNER' },
      ],
      postcard: 'assets/img/day12/postcard.webp',
      ratio: '2 / 3',
    },
    // Подарки для этих дней появятся позже: пока gifts пустой, на их месте заглушка
    19: {
      title: 'Merry\nChristmas',
      gifts: [
        { img: 'assets/img/day19/date.jpg', label: 'Date' },
        { img: 'assets/img/day19/skates.jpg', label: 'Ice skating' },
      ],
      bonus: '+ Fish dinner',
      postcard: 'assets/img/day19/postcard.webp',
      ratio: '2 / 3',
    },
    26: {
      title: 'Merry\nChristmas',
      gifts: [
        { img: 'assets/img/day26/cruise.webp', label: 'Dinner Cruise' },
        { img: 'assets/img/day26/museum.webp', label: 'Museum Walk' },
      ],
      postcard: 'assets/img/day26/postcard.webp',
      ratio: '2 / 3',
    },
    31: { title: 'Happy\nNew Year!', finale: true, gifts: [], postcard: 'assets/img/day31/postcard.webp', ratio: '2 / 3' },
  };

  /* ---------- Модалка: карточка разворачивается в центр ---------- */
  const modal = document.getElementById('modal');
  const mWrap = modal.querySelector('.modal__wrap');
  const mCard = modal.querySelector('.modal__card');
  const mBack = modal.querySelector('.modal__back');
  const mFrontFig = modal.querySelector('.modal__front .fig');
  const mFig = modal.querySelector('.modal__fig');
  const mDate = modal.querySelector('.modal__date');
  const mTitle = modal.querySelector('.gift-view__title');
  const mGifts = modal.querySelector('.gift-view__gifts');
  const mPeek = modal.querySelector('.gift-view__peek');
  const mPostcard = modal.querySelector('.postcard');
  const mConfetti = modal.querySelector('.confetti');
  let opened = null;
  let hasPostcard = false;

  // Преобразование, которое ставит большую карточку модалки ровно на место маленькой, лицом к зрителю
  const fromCard = (card) => {
    const c = card.getBoundingClientRect();
    const w = mWrap.getBoundingClientRect();
    const dx = c.left + c.width / 2 - (w.left + w.width / 2);
    const dy = c.top + c.height / 2 - (w.top + w.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${c.width / w.width}) rotateY(-180deg)`;
  };

  /* Открытка. В закрытом виде совпадает с выглядывающим краем. Открытие в два плавных шага:
     1) выезжает вверх из-под нижнего края карточки (нижняя часть остаётся «в кармане»),
     2) слегка увеличивается и ложится по центру поверх карточки. */
  let postcardOpen = false;
  let postcardAnim = null;
  const postcardFrames = () => {
    const w = mWrap.getBoundingClientRect();
    const pk = mPeek.getBoundingClientRect();
    const fullW = mPostcard.offsetWidth, fullH = mPostcard.offsetHeight;
    const s0 = pk.width / fullW;                       // масштаб в «кармане»
    const x0 = w.width / 2 - fullW / 2, y0 = w.height / 2 - fullH / 2; // угол открытки в открытом виде
    const dx = pk.left - w.left - x0, dy = pk.top - w.top - y0;
    const pocket = w.height * 0.985;                   // линия кармана: чуть выше нижнего края карточки
    const scaledH = fullH * s0;
    const hidden0 = Math.max(0, 1 - (pocket - (pk.top - w.top)) / scaledH) * 100;
    const rise = Math.max(0, pk.top - w.top + scaledH - pocket); // на сколько поднять, чтобы вышла целиком
    return [
      { offset: 0, transform: `translate(${dx}px, ${dy}px) scale(${s0})`, clipPath: `inset(0 0 ${hidden0.toFixed(2)}% 0)`,
        boxShadow: '0 0 0 rgba(0, 5, 30, 0)', easing: 'cubic-bezier(.45, .05, .55, .95)' },
      { offset: 0.6, transform: `translate(${dx}px, ${dy - rise}px) scale(${s0})`, clipPath: 'inset(0 0 0% 0)',
        boxShadow: '0 12px 30px rgba(0, 5, 30, .35)', easing: 'cubic-bezier(.3, .2, .2, 1)' },
      { offset: 1, transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0 0 0% 0)',
        boxShadow: '0 30px 70px rgba(0, 5, 30, .65)' },
    ];
  };
  const openPostcard = () => {
    if (!opened || !hasPostcard || postcardOpen) return;
    postcardOpen = true;
    if (postcardAnim) postcardAnim.cancel();
    const frames = postcardFrames();
    modal.classList.add('is-postcard');
    postcardAnim = mPostcard.animate(frames, { duration: reduceMotion ? 1 : 1250, fill: 'both' });
  };
  const closePostcard = (instant) => {
    if (!postcardOpen) return;
    postcardOpen = false;
    const anim = postcardAnim;
    const done = () => { if (!postcardOpen) { modal.classList.remove('is-postcard'); if (anim) anim.cancel(); } };
    if (instant || reduceMotion || !anim) { done(); return; }
    anim.onfinish = done;
    anim.playbackRate = 1.25;   // обратно чуть быстрее
    anim.reverse();
  };

  /* Золотое конфетти: вылетает из-за плиток подарков, живёт 3 секунды */
  let confettiRun = 0;
  const confetti = () => {
    const run = ++confettiRun;
    const ctx = mConfetti.getContext('2d');
    const W = mBack.offsetWidth, H = mBack.offsetHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    mConfetti.width = W * dpr; mConfetti.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduceMotion) return;
    const u = W / 100; // единица размера: 1% ширины карточки
    const COLORS = ['#ffe9a8', '#f7cf6b', '#e9b949', '#fff6d6', '#d9a23a', '#ffdf8a'];
    const cy = H * 0.45;
    const parts = [];
    const emit = (cx, n) => {
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
        const sp = (26 + Math.random() * 46) * u;
        parts.push({
          x: cx + (Math.random() - 0.5) * 14 * u, y: cy + (Math.random() - 0.5) * 18 * u,
          vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 12 * u,
          size: (0.9 + Math.random() * 1.5) * u,
          rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 9,
          flip: Math.random() * 6.28, vf: 4 + Math.random() * 7,
          shape: Math.random() < 0.2 ? 2 : Math.random() < 0.5 ? 1 : 0, // прямоугольник, кружок, звёздочка
          color: COLORS[(Math.random() * COLORS.length) | 0],
          born: 0,
        });
      }
    };
    const DURATION = 3000;
    const start = performance.now();
    let last = start, bursts = 0;
    const star = (r) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rr = i % 2 ? r * 0.38 : r, a = (i * Math.PI) / 4;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
    };
    const tick = (now) => {
      if (run !== confettiRun) return;
      const t = now - start, dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      // три волны в первую секунду, слева и справа от подарков
      while (bursts < 3 && t >= bursts * 380) {
        emit(W * 0.31, 26); emit(W * 0.69, 26); emit(W * 0.5, 12);
        bursts++;
      }
      ctx.clearRect(0, 0, W, H);
      const fade = t > DURATION - 900 ? Math.max(0, (DURATION - t) / 900) : 1;
      for (const p of parts) {
        p.vy += 55 * u * dt;                 // гравитация
        p.vx *= 1 - 1.4 * dt; p.vy *= 1 - 0.9 * dt; // сопротивление воздуха
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.rot += p.vr * dt; p.flip += p.vf * dt;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 0) { ctx.scale(1, Math.cos(p.flip)); ctx.fillRect(-p.size, -p.size * 0.55, p.size * 2, p.size * 1.1); }
        else if (p.shape === 1) { ctx.scale(Math.cos(p.flip), 1); ctx.beginPath(); ctx.arc(0, 0, p.size * 0.7, 0, 6.3); ctx.fill(); }
        else { ctx.shadowColor = '#ffe9a8'; ctx.shadowBlur = p.size * 2; star(p.size * 1.3); }
        ctx.restore();
      }
      if (t < DURATION) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, W, H);
    };
    requestAnimationFrame(tick);
  };

  const fillContent = (dayEl, fig) => {
    const data = CONTENT[+dayEl.dataset.day];
    modal.classList.toggle('modal--stub', !data);
    hasPostcard = !!(data && data.postcard);
    mFig.src = fig.src;
    mDate.textContent = `${dayEl.dataset.day} декабря`;
    mTitle.textContent = data ? data.title : `${dayEl.dataset.day} декабря`;
    mGifts.textContent = '';
    modal.querySelector('.gift-view__bonus').textContent = data?.bonus || '';
    if (!data) return;
    const soon = !data.finale && !data.gifts.length;
    modal.classList.toggle('modal--finale', !!data.finale);
    modal.querySelector('.gift-view').classList.toggle('gift-view--soon', soon);
    if (soon) modal.querySelector('.gift-view__soon img').src = fig.src;
    mPostcard.style.setProperty('--pc-ratio', data.ratio || '694 / 937');
    data.gifts.forEach((g, i) => {
      const li = document.createElement('li');
      li.className = 'gift';
      li.style.setProperty('--g', i);
      const img = document.createElement('img');
      img.src = g.img; img.alt = ''; img.draggable = false;
      const cap = document.createElement('span');
      cap.textContent = g.label;
      li.append(img, cap);
      mGifts.append(li);
    });
    mPeek.hidden = !hasPostcard;
    modal.querySelector('.gift-view__hint').hidden = !hasPostcard;
    if (hasPostcard) mPeek.querySelectorAll('img').forEach((im) => { im.src = data.postcard; });
    if (hasPostcard) mPostcard.src = data.postcard;
  };

  const openCard = (dayEl) => {
    if (opened) return;
    const card = dayEl.querySelector('.card');
    const fig = card.querySelector('.fig');
    opened = card;
    hideToast();
    modal.classList.toggle('modal--gold', dayEl.classList.contains('day--gold'));
    mFrontFig.src = fig.src;
    mFrontFig.className = fig.className;
    fillContent(dayEl, fig);
    card.classList.remove('is-active');
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
    mCard.style.transition = 'none';
    mCard.style.transform = fromCard(card);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    card.classList.add('is-hidden');
    mCard.getBoundingClientRect(); // зафиксировать стартовое положение
    mCard.style.transition = reduceMotion ? 'none' : '';
    mCard.style.transform = 'none';
    modal.querySelector('.modal__close').focus({ preventScroll: true });
    if ((CONTENT[+dayEl.dataset.day] || {gifts: []}).gifts.length) setTimeout(() => { if (opened === card) confetti(); }, reduceMotion ? 0 : 600);
  };
  const closeCard = () => {
    if (!opened) return;
    const card = opened;
    confettiRun++;
    closePostcard(true);
    modal.classList.remove('is-open');
    modal.classList.add('is-closing');
    modal.setAttribute('aria-hidden', 'true');
    mCard.style.transform = fromCard(card);
    setTimeout(() => {
      modal.classList.remove('is-closing');
      card.classList.remove('is-hidden');
      card.focus({ preventScroll: true });
      opened = null;
    }, reduceMotion ? 0 : 950);
  };

  // Пока открытка открыта, любое нажатие (по ней или мимо) только закрывает её
  modal.addEventListener('click', (e) => {
    if (postcardOpen) { e.stopPropagation(); closePostcard(); return; }
    if (e.target.closest('[data-postcard]')) { openPostcard(); return; }
    if (e.target.closest('[data-close]')) closeCard();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (postcardOpen) closePostcard(); else closeCard();
  });
  // Свайп вверх по раскрытой карточке открывает открытку
  let swipeY = null;
  mBack.addEventListener('pointerdown', (e) => { swipeY = e.pointerType === 'mouse' ? null : e.clientY; });
  mBack.addEventListener('pointermove', (e) => {
    if (swipeY !== null && swipeY - e.clientY > 36) { swipeY = null; openPostcard(); }
  });
  mBack.addEventListener('pointerup', () => { swipeY = null; });
  mBack.addEventListener('pointercancel', () => { swipeY = null; });
  window.addEventListener('resize', () => closePostcard(true));

  /* ---------- Нажатие на карточку ---------- */
  days.forEach((dayEl) => {
    const card = dayEl.querySelector('.card');
    const activate = () => {
      if (!document.body.classList.contains('is-live') || opened) return;
      if (isOpen(+dayEl.dataset.day)) { openCard(dayEl); return; }
      card.classList.remove('is-denied');
      void card.offsetWidth; // перезапуск анимации при повторном нажатии
      card.classList.add('is-denied');
      showToast(MSG_WAIT, false);
    };
    card.addEventListener('click', activate);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
    });
    card.addEventListener('animationend', (e) => { if (e.animationName === 'denied') card.classList.remove('is-denied'); });
    // Подсказка при наведении на доступную карточку
    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' && body.classList.contains('is-live') && !opened && isOpen(+dayEl.dataset.day)) showToast(MSG_OPEN, true, 60000);
    });
    card.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && toast.textContent === MSG_OPEN) hideToast();
    });
  });
  // После заставки один раз подсказываем, что есть доступная карточка
  window.addEventListener('advent:cards', () => {
    if (!preview && days.some((d) => isOpen(+d.dataset.day))) setTimeout(() => showToast(MSG_OPEN, true, 4500), 1800);
  });

  /* ---------- Музыка ---------- */
  const audio = document.getElementById('music');
  const btn = document.getElementById('soundBtn');
  const KEY = 'advent-sound';
  let wanted = true;
  try { wanted = localStorage.getItem(KEY) !== 'off'; } catch (_) {}
  let available = true;

  const render = () => {
    const playing = !audio.paused;
    btn.setAttribute('aria-pressed', String(playing));
    btn.setAttribute('aria-label', playing ? 'Выключить музыку' : 'Включить музыку');
  };
  const save = () => { try { localStorage.setItem(KEY, wanted ? 'on' : 'off'); } catch (_) {} };

  const play = () => {
    if (!available) return Promise.resolve();
    audio.volume = 0;
    return audio.play().then(() => {
      let v = 0; // мягкое нарастание громкости
      const fade = setInterval(() => {
        v = Math.min(0.6, v + 0.05);
        audio.volume = v;
        if (v >= 0.6) clearInterval(fade);
      }, 80);
    }).catch(() => {}).finally(render);
  };

  audio.addEventListener('play', render);
  audio.addEventListener('pause', render);
  audio.addEventListener('error', () => {
    available = false;
    btn.title = 'Музыка пока не подключена';
    render();
  });

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (audio.paused) { wanted = true; save(); play(); }
    else { wanted = false; save(); audio.pause(); }
  });

  // Музыка включена по умолчанию: пробуем запустить сразу при заходе.
  // Если браузер не разрешил звук без действия пользователя, стартуем на первое касание, клик или клавишу.
  if (wanted) { audio.preload = 'auto'; play(); }

  const events = ['pointerdown', 'keydown', 'touchstart'];
  const firstGesture = (e) => {
    if (e.target && e.target.closest && e.target.closest('#soundBtn')) return;
    events.forEach((ev) => window.removeEventListener(ev, firstGesture, true));
    if (wanted && audio.paused) play();
  };
  events.forEach((ev) => window.addEventListener(ev, firstGesture, true));
  render();
})();
