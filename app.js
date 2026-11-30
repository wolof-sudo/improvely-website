{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const day = new Date().toISOString().slice(0, 10);
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem('imp-' + day + '-' + k)); return v ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem('imp-' + day + '-' + k, JSON.stringify(v)); } catch (e) {} };
  const bump = el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Quellen-Tabelle
  const rows = [
    ['Schritte', 'Schritte von heute und den letzten Tagen', ['Apple Health', 'Health Connect']],
    ['Kalorien', 'Aktive Kalorien, die dein Gerät gemessen hat', ['Apple Health', 'Health Connect']],
    ['Training', 'Trainings mit Dauer und Puls, oder Sätze mit kg und Wiederholungen', ['Apple Health', 'Health Connect', 'Von dir eingetragen']],
    ['Gewicht', 'Verlauf auf einer echten Zeitachse, ein Punkt pro Messung', ['Waage via Health', 'Von dir eingetragen']],
    ['Essen', 'Kalorien und Makros pro Mahlzeit, Rest bis zum Tagesziel', ['Von dir eingetragen']],
    ['Wasser', 'Gläser pro Tag, gespeichert in deinem Konto', ['Von dir eingetragen']],
    ['Gewohnheiten', 'Was du heute abgehakt hast und deine Serie', ['Von dir abgehakt']],
    ['Fokus', 'Saubere Tage und Drang-Momente mit ihrer Stärke', ['Von dir eingetragen']],
  ];
  $('#rows').innerHTML = rows.map(([a, b, c], ri) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td><td class="src">${c.map(esc).join('<br>')}</td></tr>`).join('');

  const now = new Date();
  $$('[data-date]').forEach(e => e.textContent = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }));
  const clock = () => { const t = new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }); $$('[data-clock]').forEach(e => e.textContent = t); };
  clock(); setInterval(clock, 30000);

  // Ein Tag mit Improvely
  const story = [
    ['07:12', 'Ein Glas nach dem Aufstehen', 'Tipp aufs Plus. Schritte, Kalorien und Trainings kommen aus Apple Health oder Health Connect. Ist nichts verbunden, steht ein Strich.'],
    ['12:30', 'Mittagessen eintragen', 'Name und Kalorien rein, Improvely rechnet zusammen. Dein Tagesziel kommt aus deinen Angaben beim Start, deshalb fehlt es in diesem Beispiel.'],
    ['17:45', 'Training starten', 'Die Stoppuhr läuft wirklich. Sätze trägst du mit kg und Wiederholungen ein. Den Puls siehst du nur, wenn eine Uhr ihn misst.'],
    ['20:30', 'Abhaken, was geklappt hat', 'Die Serie zählt nur Tage, an denen du wirklich abgehakt hast. Kein Bonus, kein Aufrunden.'],
    ['22:10', 'Wenn der Drang kommt', 'Für Gewohnheiten, die du loswerden willst. Halte fest, wie stark es ist. Saubere Tage zählen, nicht gute Vorsätze.'],
    ['23:00', 'Was der Tag wirklich war', 'Die Übersicht zeigt, was du eingetragen hast. Hier ist es genau das, was du eben in die Handys getippt hast.'],
  ];
  const rail = $('#rail'), slides = $$('.slide'), N = slides.length, pin = $('#tag');
  $('#progress').innerHTML = story.map((s, i) => `<button data-go="${i}" aria-label="${s[0]} ${esc(s[1])}"><span></span></button>`).join('');
  let cur = -1, pos = 0, target = 0, raf = 0;
  // Scrollweg im Abschnitt -> Position 0..N-1
  const range = () => { const r = pin.getBoundingClientRect(); return { top: r.top + scrollY, len: pin.offsetHeight - innerHeight }; };
  const fromScroll = () => { const { top, len } = range(); return Math.max(0, Math.min(N - 1, (scrollY - top) / len * (N - 1))); };
  const go = i => { i = Math.max(0, Math.min(N - 1, i)); const { top, len } = range(); scrollTo({ top: top + len * i / (N - 1), behavior: reduce ? 'auto' : 'smooth' }); };
  const setActive = i => {
    if (i === cur) return; cur = i;
    slides.forEach((s, j) => s.classList.toggle('active', j === i));
    $$('#progress button').forEach((b, j) => { b.classList.toggle('done', j < i); if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    $('#storyTime').textContent = story[i][0]; $('#storyTitle').textContent = story[i][1]; $('#storyText').textContent = story[i][2];
    const c = $('#storyCopy'); c.classList.remove('swap'); void c.offsetWidth; c.classList.add('swap');
    $('#prev').disabled = i === 0; $('#next').disabled = i === N - 1;
    if (i === 5) overview();
  };
  const layout = () => {
    const w = slides[0].offsetWidth;
    slides.forEach((s, i) => {
      const d = i - pos, a = Math.abs(d), k = Math.min(a, 3);
      const x = d * w * .82 - Math.sign(d) * Math.min(a, 2.5) * w * .1;
      s.style.setProperty('--tx', x.toFixed(1) + 'px');
      s.style.setProperty('--sc', (1 - Math.min(k, 1.5) * .2).toFixed(3));
      s.style.setProperty('--ry', reduce ? '0deg' : (Math.max(-1, Math.min(1, d)) * -30).toFixed(1) + 'deg');
      s.style.setProperty('--bl', reduce ? '0px' : (Math.max(0, Math.min(k, 2) - .12) * 3.2).toFixed(2) + 'px');
      s.style.setProperty('--op', Math.max(0, 1 - Math.max(0, k - .9) * .5).toFixed(2));
      s.style.zIndex = String(10 - Math.round(a * 2));
    });
    setActive(Math.round(pos));
  };
  // weich nachziehen, damit es sich wie eine Kamerafahrt anfühlt
  const loop = () => { pos += (target - pos) * (reduce ? 1 : .14); if (Math.abs(target - pos) < .001) pos = target; layout(); raf = pos === target ? 0 : requestAnimationFrame(loop); };
  const onScroll = () => { target = fromScroll(); if (!raf) raf = requestAnimationFrame(loop); };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { scale(); onScroll(); });
  const scale = () => { const vw = $('.vw').clientWidth; $$('.app').forEach(a => a.style.setProperty('--k', (vw / 402).toFixed(4))); };
  $('#prev').addEventListener('click', () => go(cur - 1));
  $('#next').addEventListener('click', () => go(cur + 1));
  $('#progress').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });
  rail.addEventListener('keydown', e => { if (e.target !== rail) return; if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } });
  rail.addEventListener('click', e => {
    const t = e.target.closest('[data-go]'); if (t) { go(+t.dataset.go); return; }
    const s = e.target.closest('.slide'); if (s && !s.classList.contains('active')) { e.preventDefault(); e.stopPropagation(); go(+s.dataset.i); }
  }, true);
  $$('.island').forEach(b => b.addEventListener('click', () => { b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap'); setTimeout(() => b.classList.remove('tap'), 350); }));
  // Wasser
  const GOAL = 8; let water = load('water', 0);
  const gl = $('[data-glasses]'); gl.innerHTML = Array.from({ length: GOAL }, () => '<i></i>').join('');
  const rw = b => { $('[data-water]').textContent = water; $('[data-wminus]').disabled = water === 0; [...gl.children].forEach((g, i) => g.classList.toggle('on', i < water)); if (b) bump($('[data-water-v]')); save('water', water); };
  $('[data-wplus]').addEventListener('click', () => { if (water < 40) { water++; rw(true); } });
  $('[data-wminus]').addEventListener('click', () => { if (water > 0) { water--; rw(true); } });
  rw(false);

  // Essen
  let meals = load('meals', []);
  const rm = b => {
    $('#kcal').innerHTML = `${meals.reduce((a, m) => a + m.k, 0)}<small> kcal</small>`; if (b) bump($('#kcal'));
    $('#meals').innerHTML = meals.map((m, i) => `<li><span>${esc(m.n)}</span><span>${m.k} kcal <button type="button" class="pbtn" data-del="${i}" aria-label="${esc(m.n)} entfernen" style="min-width:32px;height:28px;margin-left:6px">×</button></span></li>`).join('');
    save('meals', meals);
  };
  $('#mealForm').addEventListener('submit', e => {
    e.preventDefault();
    const k = parseInt($('#mealKcal').value, 10), n = $('#mealName').value.trim() || 'Meal';
    if (!(k > 0 && k < 5000)) { $('#mealKcal').focus(); return; }
    meals.push({ n, k }); $('#mealName').value = ''; $('#mealKcal').value = ''; rm(true);
  });
  $('#meals').addEventListener('click', e => { const d = e.target.closest('[data-del]'); if (d) { meals.splice(+d.dataset.del, 1); rm(true); } });
  rm(false);

  // Stoppuhr
  let acc = load('sw', 0), t0 = null, tick = null;
  const secs = () => Math.floor((acc + (t0 ? Date.now() - t0 : 0)) / 1000);
  const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const rc = () => { $('#clock').textContent = fmt(secs()); };
  $('#sw').addEventListener('click', () => {
    if (t0) { acc += Date.now() - t0; t0 = null; clearInterval(tick); $('#sw').textContent = 'Start'; save('sw', acc); }
    else { t0 = Date.now(); tick = setInterval(rc, 250); $('#sw').textContent = 'Stop'; }
    rc();
  });
  $('#swReset').addEventListener('click', () => { acc = 0; if (t0) t0 = Date.now(); save('sw', 0); rc(); });
  rc();

  // Gewohnheiten
  const hs = ['Drink 8 glasses', '10 minute walk', 'Read 10 pages'];
  let done = load('habits', [false, false, false]);
  $('#habits').innerHTML = hs.map((h, i) => `<button class="habit" aria-pressed="${!!done[i]}" data-h="${i}"><span class="box" aria-hidden="true"></span>${esc(h)}</button>`).join('');
  const rh = b => { $('#hv').innerHTML = `${done.filter(Boolean).length}<small> / 3</small>`; if (b) bump($('#hv')); save('habits', done); };
  $$('[data-h]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.h; done[i] = !done[i]; b.setAttribute('aria-pressed', done[i]); rh(true); }));
  rh(false);

  // Fokus
  let urges = load('urges', []);
  $('#urge').innerHTML = [1, 2, 3, 4, 5].map(n => `<button data-u="${n}" aria-label="Drang mit Stärke ${n} eintragen">${n}</button>`).join('');
  const ru = b => { $('#uv').textContent = urges.length; if (b) bump($('#uv')); save('urges', urges); };
  $$('[data-u]').forEach(b => b.addEventListener('click', () => { urges.push(+b.dataset.u); ru(true); }));
  ru(false);

  // Übersicht
  function overview() {
    $('[data-o=water]').textContent = water;
    $('[data-o=kcal]').textContent = meals.reduce((a, m) => a + m.k, 0);
    $('[data-o=habits]').textContent = done.filter(Boolean).length;
    const s = secs(); $('[data-o=time]').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  // Scroll-Effekte
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .25 });
  $$('[data-squeeze]').forEach(el => io.observe(el));

  scale(); target = pos = fromScroll(); layout();
}
