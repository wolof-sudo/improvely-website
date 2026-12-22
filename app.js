// improvely.app – small enhancements on top of plain HTML (the page works without them).
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------------------------------------------------------------- areas
{
  const icon = (d) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const areas = [
    ['Schritte', 'Schritte und aktive Kalorien, heute und die letzten Tage.', ['Apple Health', 'Health Connect'], 'blue',
      icon('<path d="M4 20l3-8 4 3 3-6 6 11"/>')],
    ['Schlaf', 'Wie lange und wie regelmässig du schläfst, als Score von 0 bis 100.', ['Deine Uhr', 'Von dir eingetragen'], 'violet',
      icon('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>')],
    ['Training', 'Sätze mit Gewicht und Wiederholungen, dazu Puls und Dauer.', ['Von dir eingetragen', 'Apple Health', 'Health Connect'], 'orange',
      icon('<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>')],
    ['Essen', 'Kalorien und Makros pro Mahlzeit, Rest bis zum Tagesziel.', ['Von dir eingetragen'], 'green',
      icon('<path d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4"/>')],
    ['Wasser', 'Gläser pro Tag in einer Flasche, die sich mit dem Handy bewegt.', ['Von dir eingetragen'], 'water',
      icon('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>')],
    ['Gewicht', 'Dein Verlauf über Wochen und Monate, mit Ziel.', ['Waage via Health', 'Von dir eingetragen'], 'teal',
      icon('<path d="M5 20h14l-2-12H7z"/><path d="M12 8V5M9 5h6"/>')],
    ['Gewohnheiten', 'Was du heute abgehakt hast, deine Serie und dein Rekord.', ['Von dir abgehakt'], 'teal',
      icon('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12l2.5 2.5 4.5-5"/>')],
    ['Fokus', 'Saubere Tage, Drang-Momente mit Auslöser und eine Atempause.', ['Von dir eingetragen'], 'violet',
      icon('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>')],
  ];
  const box = document.getElementById('areas');
  if (box) {
    box.innerHTML = areas
      .map(
        ([name, text, chips, tone, svg]) =>
          `<article class="area" style="--tone:var(--${tone});--tint:var(--${tone}-tint)"><span class="dot">${svg}</span><h3>${esc(name)}</h3><p>${esc(text)}</p><p class="src">${chips.map(esc).join(', ')}</p></article>`,
      )
      .join('');
  }
}

// ---------------------------------------------------------------- a day with improvely
// Pinned camera ride: scrolling through the (six screens tall) section moves the phones sideways.
{
  const pin = document.getElementById('tag');
  const slides = [...document.querySelectorAll('#rail .slide')];
  const N = slides.length;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const copy = document.getElementById('storyCopy');
  const time = document.getElementById('storyTime');
  const title = document.getElementById('storyTitle');
  const text = document.getElementById('storyText');
  const prev = document.getElementById('prev');
  const next = document.getElementById('next');
  const progress = document.getElementById('progress');

  if (pin && N) {
    progress.innerHTML = slides
      .map((s, i) => `<button type="button" data-go="${i}" aria-label="${esc(s.dataset.time)} ${esc(s.dataset.title)}"><span></span></button>`)
      .join('');
    const bars = [...progress.children];
    let cur = -1;
    let pos = 0;
    let target = 0;
    let raf = 0;

    // Scroll distance inside the section -> position 0..N-1
    const range = () => {
      const r = pin.getBoundingClientRect();
      return { top: r.top + scrollY, len: Math.max(1, pin.offsetHeight - innerHeight) };
    };
    const fromScroll = () => {
      const { top, len } = range();
      return Math.max(0, Math.min(N - 1, ((scrollY - top) / len) * (N - 1)));
    };
    const go = (i) => {
      i = Math.max(0, Math.min(N - 1, i));
      anchor = i;
      snapping = true;
      const { top, len } = range();
      scrollTo({ top: top + (len * i) / (N - 1), behavior: reduce ? 'auto' : 'smooth' });
    };
    const setActive = (i) => {
      if (i === cur) return;
      cur = i;
      const s = slides[i];
      slides.forEach((el, j) => el.classList.toggle('active', j === i));
      bars.forEach((b, j) => {
        b.classList.toggle('done', j < i);
        if (j === i) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
      });
      pin.style.setProperty('--accent', s.style.getPropertyValue('--accent'));
      time.textContent = s.dataset.time;
      title.textContent = s.dataset.title;
      text.textContent = s.dataset.text;
      copy.classList.remove('swap');
      void copy.offsetWidth;
      copy.classList.add('swap');
      prev.disabled = i === 0;
      next.disabled = i === N - 1;
    };
    const layout = () => {
      const w = slides[0].offsetWidth;
      slides.forEach((s, i) => {
        const d = i - pos;
        const a = Math.abs(d);
        const k = Math.min(a, 3);
        const x = d * w * 0.82 - Math.sign(d) * Math.min(a, 2.5) * w * 0.1;
        s.style.setProperty('--tx', `${x.toFixed(1)}px`);
        s.style.setProperty('--sc', (1 - Math.min(k, 1.5) * 0.2).toFixed(3));
        s.style.setProperty('--ry', reduce ? '0deg' : `${(Math.max(-1, Math.min(1, d)) * -30).toFixed(1)}deg`);
        s.style.setProperty('--bl', reduce ? '0px' : `${(Math.max(0, Math.min(k, 2) - 0.6) * 3.4).toFixed(2)}px`);
        s.style.setProperty('--op', Math.max(0, 1 - Math.max(0, k - 0.9) * 0.5).toFixed(2));
        s.style.zIndex = String(10 - Math.round(a * 2));
      });
      // Hysteresis: switch only once the next phone is clearly in front.
      if (cur < 0 || Math.abs(pos - cur) > 0.6) setActive(Math.round(pos));
    };
    // Ease towards the scroll position so it feels like a camera move.
    const loop = () => {
      pos += (target - pos) * (reduce ? 1 : 0.16);
      if (Math.abs(target - pos) < 0.002) pos = target;
      layout();
      raf = pos === target ? 0 : requestAnimationFrame(loop);
    };
    // Snap: once scrolling stops inside the ride, glide on to the next phone in the direction
    // you scrolled (already after a small nudge), or back if you barely moved.
    let anchor = 0; // phone the ride last rested on
    let snapping = false;
    let idle = 0;
    let touching = false;
    const NUDGE = 0.12;
    const settle = () => {
      const { top, len } = range();
      // Outside the ride: remember which end you are at, so coming back in snaps the right way.
      if (scrollY < top - 2) {
        anchor = 0;
        return;
      }
      if (scrollY > top + len + 2) {
        anchor = N - 1;
        return;
      }
      const p = fromScroll();
      let to = Math.round(p);
      if (p - anchor > NUDGE) to = Math.min(N - 1, Math.max(to, Math.ceil(p)));
      else if (anchor - p > NUDGE) to = Math.max(0, Math.min(to, Math.floor(p)));
      else to = anchor;
      anchor = to;
      const y = top + (len * to) / (N - 1);
      if (Math.abs(scrollY - y) < 2) return;
      snapping = true;
      scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    };
    const scheduleSettle = () => {
      clearTimeout(idle);
      if (touching) return;
      idle = setTimeout(() => {
        if (snapping) {
          snapping = false; // our own glide ended
          return;
        }
        settle();
      }, 140);
    };
    addEventListener('touchstart', () => {
      touching = true;
      snapping = false;
      clearTimeout(idle);
    }, { passive: true });
    addEventListener('touchend', () => {
      touching = false;
      scheduleSettle();
    }, { passive: true });
    addEventListener('wheel', () => {
      snapping = false;
    }, { passive: true });

    const onScroll = () => {
      target = fromScroll();
      if (!raf) raf = requestAnimationFrame(loop);
      scheduleSettle();
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    prev.addEventListener('click', () => go(cur - 1));
    next.addEventListener('click', () => go(cur + 1));
    progress.addEventListener('click', (e) => {
      const b = e.target.closest('[data-go]');
      if (b) go(Number(b.dataset.go));
    });
    const rail = document.getElementById('rail');
    rail.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(cur + 1);
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(cur - 1);
      }
    });
    rail.addEventListener('click', (e) => {
      const s = e.target.closest('.slide');
      if (s && !s.classList.contains('active')) go(Number(s.dataset.i));
    });
    target = pos = fromScroll();
    anchor = Math.round(pos);
    layout();
  }
}

// ---------------------------------------------------------------- leaderboard
// Live from the app. Only people who switched on "Show me on improvely.app" appear.
{
  const API = 'https://v0-improvely.vercel.app/api/public/leaderboard';
  const list = document.getElementById('board');
  const note = document.getElementById('boardNote');
  const tabs = [...document.querySelectorAll('.board-tabs button')];
  const cache = {};
  let seq = 0;

  const ghosts = () => {
    list.innerHTML = '<li class="ghost"></li>'.repeat(3);
    list.setAttribute('aria-busy', 'true');
  };
  const initial = (name) => esc((String(name).trim()[0] || '?').toUpperCase());
  const render = (data) => {
    list.setAttribute('aria-busy', 'false');
    list.innerHTML = data.entries.length
      ? data.entries
          .map(
            (e) =>
              `<li><span class="rank">${Number(e.rank)}</span><span class="avatar" aria-hidden="true">${initial(e.name)}</span><span class="who">${esc(e.name)}</span><span class="pts">${Number(e.score).toLocaleString('de-CH')}<small>Pkt.</small></span></li>`,
          )
          .join('')
      : '<li class="msg">Noch niemand in diesem Zeitraum. In der App unter Settings → Leaderboard „Show me on improvely.app“ einschalten, dann stehst du hier.</li>';
    const t = new Date(data.updatedAt);
    note.textContent = Number.isNaN(t.getTime())
      ? ''
      : `Stand ${t.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' })} Uhr, wird alle paar Minuten aktualisiert.`;
  };
  const load = async (period) => {
    const mine = ++seq;
    if (cache[period]) return render(cache[period]);
    ghosts();
    try {
      const res = await fetch(`${API}?period=${period}`, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      cache[period] = data;
      if (mine === seq) render(data);
    } catch {
      if (mine !== seq) return;
      list.setAttribute('aria-busy', 'false');
      list.innerHTML = '<li class="msg">Die Rangliste ist gerade nicht erreichbar. Versuch es in ein paar Minuten nochmal.</li>';
      note.textContent = '';
    }
  };
  // Der Abschnitt erscheint erst, wenn diesen Monat jemand Punkte hat.
  const reveal = async () => {
    try {
      const res = await fetch(`${API}?period=monthly`, { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const data = await res.json();
      if (!data.entries.length) return;
      cache.monthly = data;
      document.querySelectorAll('[data-board]').forEach((el) => { el.hidden = false; });
    } catch { /* bleibt ausgeblendet */ }
  };
  if (list) {
    reveal();
    tabs.forEach((b) =>
      b.addEventListener('click', () => {
        tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === b)));
        load(b.dataset.period);
      }),
    );
    load('weekly');
  }
}
