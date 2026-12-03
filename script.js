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
    body.classList.add('is-cards');
    // следующий кадр, чтобы переход transform успел включиться
    requestAnimationFrame(() => body.classList.remove('is-intro'));
    window.dispatchEvent(new Event('advent:cards'));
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
      if (reduceMotion) return;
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
  // Для проверки можно подставить дату в адрес: ?date=2026-12-19
  const YEAR = 2026, MONTH = 11; // декабрь
  const today = () => {
    const m = /[?&]date=(\d{4})-(\d{1,2})-(\d{1,2})/.exec(location.search);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
  };
  const isOpen = (day) => today() >= new Date(YEAR, MONTH, day);
  const days = [...document.querySelectorAll('.day')];
  const refreshDays = () => days.forEach((d) => d.classList.toggle('is-open', isOpen(+d.dataset.day)));
  refreshDays();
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
  const MSG_OPEN = 'Можешь открывать карточку 🎁';

  /* ---------- Модалка: карточка разворачивается в центр ---------- */
  const modal = document.getElementById('modal');
  const mCard = modal.querySelector('.modal__card');
  const mFrontFig = modal.querySelector('.modal__front .fig');
  const mFig = modal.querySelector('.modal__fig');
  const mTitle = modal.querySelector('.modal__title');
  let opened = null;

  // Преобразование, которое ставит большую карточку модалки ровно на место маленькой, лицом к зрителю
  const fromCard = (card) => {
    const c = card.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const w = mCard.offsetWidth;
    const dx = c.left + c.width / 2 - vw / 2;
    const dy = c.top + c.height / 2 - vh / 2;
    return `translate(${dx}px, ${dy}px) scale(${c.width / w}) rotateY(-180deg)`;
  };
  const openCard = (dayEl) => {
    if (opened) return;
    const card = dayEl.querySelector('.card');
    const fig = card.querySelector('.fig');
    opened = card;
    hideToast();
    modal.classList.toggle('modal--gold', dayEl.classList.contains('day--gold'));
    mFrontFig.src = mFig.src = fig.src;
    mFrontFig.className = fig.className;
    mTitle.textContent = `${dayEl.dataset.day} декабря`;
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
  };
  const closeCard = () => {
    if (!opened) return;
    const card = opened;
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
  modal.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeCard(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCard(); });

  /* ---------- Нажатие на карточку ---------- */
  days.forEach((dayEl) => {
    const card = dayEl.querySelector('.card');
    const activate = () => {
      if (!document.body.classList.contains('is-cards') || opened) return;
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
      if (e.pointerType === 'mouse' && !opened && isOpen(+dayEl.dataset.day)) showToast(MSG_OPEN, true, 60000);
    });
    card.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && toast.textContent === MSG_OPEN) hideToast();
    });
  });
  // После заставки один раз подсказываем, что есть доступная карточка
  window.addEventListener('advent:cards', () => {
    if (days.some((d) => isOpen(+d.dataset.day))) setTimeout(() => showToast(MSG_OPEN, true, 4500), 1800);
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
