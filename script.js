(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- VHS-шум: маленький canvas, растянутый на экран ---------- */
  const canvas = document.querySelector('.vhs__noise');
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, img = null, last = 0;
    const resize = () => {
      w = canvas.width = Math.ceil(window.innerWidth / 3);
      h = canvas.height = Math.ceil(window.innerHeight / 3);
      img = ctx.createImageData(w, h);
    };
    const draw = (t) => {
      requestAnimationFrame(draw);
      if (document.hidden || t - last < 70) return; // ~14 кадров в секунду, как плёнка
      last = t;
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.random() * 255;
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(draw);
  }

  /* ---------- 3D-наклон карточек за курсором ---------- */
  const MAX_TILT = 14; // градусов
  document.querySelectorAll('.card').forEach((card) => {
    let frame = 0;
    const move = (e) => {
      if (reduceMotion) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;   // 0..1
      const y = (e.clientY - r.top) / r.height;   // 0..1
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        card.style.setProperty('--ry', `${(x - 0.5) * 2 * MAX_TILT}deg`);
        card.style.setProperty('--rx', `${(0.5 - y) * 2 * MAX_TILT}deg`);
        card.style.setProperty('--mx', `${x * 100}%`);
        card.style.setProperty('--my', `${y * 100}%`);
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
    btn.classList.toggle('is-hint', !playing && wanted && available);
  };
  const save = () => { try { localStorage.setItem(KEY, wanted ? 'on' : 'off'); } catch (_) {} };

  const play = () => {
    if (!available) return Promise.resolve();
    audio.volume = 0;
    return audio.play().then(() => {
      // мягкое нарастание громкости
      let v = 0;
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

  // Браузеры не дают включить звук сами: стартуем на первое касание/клик/клавишу.
  const firstGesture = (e) => {
    if (e.target && e.target.closest && e.target.closest('#soundBtn')) return; // кнопка сама разберётся
    ['pointerdown', 'keydown', 'touchstart'].forEach((ev) =>
      window.removeEventListener(ev, firstGesture, true));
    if (wanted && audio.paused) play();
  };
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) =>
    window.addEventListener(ev, firstGesture, true));

  // Вдруг браузер разрешит автозапуск (например, сайт уже открывали) — пробуем сразу.
  if (wanted) { audio.preload = 'auto'; audio.play().then(() => { audio.volume = 0.6; }).catch(() => {}).finally(render); }
  render();
})();
