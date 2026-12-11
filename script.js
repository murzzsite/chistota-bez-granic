const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/QXXECZPUJ7';

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- hero: фото «до» стирается и открывает «после» ---------- */
  const canvas = $('#grime'), stage = $('#stage'), tag = $('#wipeTag'), btn = $('#wipeBtn');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const before = new Image();
  let last = null, cleared = false, touched = false, anim = 0;

  const paint = () => {
    if (!before.naturalWidth) return;
    const r = stage.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * d);
    canvas.height = Math.round(r.height * d);
    ctx.globalCompositeOperation = 'source-over';
    if (cleared) return;
    const k = Math.max(canvas.width / before.naturalWidth, canvas.height / before.naturalHeight);
    const w = before.naturalWidth * k, h = before.naturalHeight * k;
    ctx.drawImage(before, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  };
  const stroke = (a, b) => {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineWidth = canvas.width * .2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x + .1, b.y + .1);
    ctx.stroke();
  };
  const setState = done => {
    cleared = done;
    tag.textContent = done ? 'После' : 'До';
    btn.textContent = done ? 'Вернуть как было' : 'Протереть всё';
  };
  const check = () => {
    const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let total = 0, empty = 0;
    for (let i = 3; i < px.length; i += 4 * 97) { total++; if (px[i] < 40) empty++; }
    if (empty / total > .6) { ctx.clearRect(0, 0, canvas.width, canvas.height); setState(true); }
  };
  const point = e => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height };
  };
  const stopDemo = () => { cancelAnimationFrame(anim); touched = true; };
  canvas.addEventListener('pointerdown', e => { stopDemo(); last = point(e); stroke(last, last); });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' && !last) return;
    stopDemo();
    const p = point(e);
    stroke(last || p, p);
    last = p;
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => canvas.addEventListener(n, () => { if (last) check(); last = null; }));

  /* змейка сверху вниз, как проход сгоном */
  const pathAt = (t, rows) => {
    const s = t * rows, i = Math.min(rows - 1, Math.floor(s)), f = s - i;
    const x = i % 2 ? 1 - f : f;
    return { x: x * canvas.width, y: (i + .35 + f * .3) / rows * canvas.height };
  };
  const sweep = (rows, upto, ms, done) => {
    cancelAnimationFrame(anim);
    let t0, prev = pathAt(0, rows), prevT = 0;
    const frame = now => {
      t0 = t0 || now;
      const t = Math.min(1, (now - t0) / ms) * upto;
      for (let u = prevT; u < t; u += .01) { const p = pathAt(u, rows); stroke(prev, p); prev = p; }
      prevT = t;
      if (t < upto) anim = requestAnimationFrame(frame); else if (done) done();
    };
    anim = requestAnimationFrame(frame);
  };
  btn.addEventListener('click', () => {
    stopDemo();
    if (cleared) { setState(false); paint(); return; }
    const finish = () => { ctx.clearRect(0, 0, canvas.width, canvas.height); setState(true); };
    if (reduce) finish(); else sweep(6, 1, 900, finish);
  });
  before.onload = () => {
    paint();
    if (!reduce) setTimeout(() => { if (!touched) sweep(5, .36, 1300); }, 700);
  };
  before.src = 'img/room-before.jpg';
  let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; paint(); } });

  /* ---------- пары до/после: граница едет за прокруткой ---------- */
  const pairs = $$('[data-ba]').map(el => ({ el, input: $('input', el), manual: false }));
  const setP = (it, v) => it.el.style.setProperty('--p', v + '%');
  pairs.forEach(it => it.input.addEventListener('input', () => { it.manual = true; setP(it, it.input.value); }));
  let ticking = false;
  const draw = () => {
    ticking = false;
    pairs.forEach(it => {
      if (it.manual) return;
      const r = it.el.getBoundingClientRect();
      // 0 пока фото входит снизу, 1 когда дошло до верхней трети: «после» заезжает справа налево
      const k = Math.max(0, Math.min(1, (innerHeight * .85 - r.top) / (innerHeight * .65)));
      const v = Math.round(90 - k * 80);
      it.input.value = v;
      setP(it, v);
    });
  };
  if (!reduce) {
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(draw); } }, { passive: true });
    draw();
  }

  /* ---------- калькулятор ---------- */
  const calc = $('#calc'), area = $('#area'), roomsOut = $('#rooms');
  let rooms = 0, summary = '';
  const rub = n => n.toLocaleString('ru-RU') + ' ₽';
  const line = (name, val) => {
    const li = document.createElement('li');
    [name, val].forEach(t => { const s = document.createElement('span'); s.textContent = t; li.append(s); });
    return li;
  };
  const count = () => {
    const rate = +$('input[name="rate"]:checked', calc).value, a = +area.value;
    const kind = rate === 250 ? 'Генеральная уборка' : 'Уборка после ремонта';
    const extras = $$('.extras input:checked', calc).map(i => i.value);
    const total = a * rate + rooms * 2000;
    $('#areaOut').textContent = a + '\u00a0м²';
    roomsOut.textContent = rooms;
    $('#sum').textContent = 'от ' + rub(total);
    const lines = [line(kind + ', ' + a + '\u00a0м²', 'от ' + rub(a * rate))];
    if (rooms) lines.push(line('Потолки, комнат: ' + rooms, 'от ' + rub(rooms * 2000)));
    if (extras.includes('холодильник (бесплатно)')) lines.push(line('Холодильник', '0 ₽'));
    $('#lines').replaceChildren(...lines);
    const paid = extras.filter(x => !x.startsWith('холодильник'));
    $('#extraNote').textContent = paid.length ? 'Сверх этой суммы посчитаем: ' + paid.join(', ') + '.' : '';
    summary = kind + ', ' + a + '\u00a0м²' + (rooms ? ', потолки в комнатах: ' + rooms : '') + (extras.length ? ', ещё: ' + extras.join(', ') : '') + '. Расчёт на сайте: от ' + rub(total) + '.';
  };
  calc.addEventListener('input', count);
  calc.addEventListener('change', count);
  calc.addEventListener('submit', e => e.preventDefault());
  $$('[data-step]', calc).forEach(b => b.addEventListener('click', () => {
    rooms = Math.max(0, Math.min(10, rooms + +b.dataset.step));
    count();
  }));
  count();
  $('#toForm').addEventListener('click', () => {
    $('#msg').value = summary;
    $('select[name="topic"]').selectedIndex = $('input[name="rate"]:checked', calc).value === '300' ? 2 : 1;
  });

  /* ---------- шаблон сообщения ---------- */
  $('#copyTpl').addEventListener('click', async e => {
    const b = e.currentTarget;
    try {
      await navigator.clipboard.writeText($('#tpl').textContent);
      b.textContent = 'Скопировано';
    } catch (err) {
      getSelection().selectAllChildren($('#tpl'));
      b.textContent = 'Текст выделен, скопируйте его';
    }
  });

  /* ---------- cookie ---------- */
  const cookie = $('#cookie');
  let seen = false;
  try { seen = !!localStorage.getItem('cookieOk'); } catch (e) {}
  cookie.hidden = seen;
  $('#cookieOk').addEventListener('click', () => {
    cookie.hidden = true;
    try { localStorage.setItem('cookieOk', '1'); } catch (e) {}
  });

  /* ---------- форма ---------- */
  const form = $('#leadForm'), note = $('#formNote');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const send = form.querySelector('button[type="submit"]');
    const data = Object.fromEntries(new FormData(form));
    if (data._gotcha) return;
    if (!data.name.trim() || !data.phone.trim()) { note.textContent = 'Укажите имя и телефон или ник в Telegram.'; return; }
    if (!form.consent.checked) { note.textContent = 'Отметьте согласие на обработку данных.'; return; }
    delete data.consent;
    send.disabled = true;
    send.textContent = 'Отправляем…';
    note.textContent = '';
    try {
      const r = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      form.reset();
      note.textContent = 'Заявка отправлена, скоро свяжемся.';
    } catch (err) {
      note.textContent = 'Заявка не отправилась. Позвоните 8 914 570-12-68 или напишите @nenyaklining.';
    } finally {
      send.disabled = false;
      send.textContent = 'Отправить заявку';
    }
  });
})();
