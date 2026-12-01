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
          `<article class="card area" style="--tone:var(--${tone});--tint:var(--${tone}-tint)"><span class="dot">${svg}</span><h3>${esc(name)}</h3><p>${esc(text)}</p><div class="chips">${chips.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div></article>`,
      )
      .join('');
  }
}

// ---------------------------------------------------------------- a day with improvely
{
  const items = [...document.querySelectorAll('#moments .moment')];
  const shots = [...document.querySelectorAll('#storyScreen img')];
  let current = 0;
  const show = (i) => {
    current = (i + items.length) % items.length;
    const screen = items[current].dataset.screen;
    items.forEach((li, n) => (n === current ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current')));
    shots.forEach((img) => img.classList.toggle('on', img.dataset.screen === screen));
  };
  // On narrow screens the list sits below the phone: bring the phone back into view.
  const phone = document.querySelector('.story-phone');
  const narrow = matchMedia('(max-width: 860px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  items.forEach((li, n) =>
    li.querySelector('button').addEventListener('click', () => {
      show(n);
      if (narrow.matches && phone && phone.getBoundingClientRect().bottom < 80) {
        phone.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
      }
    }),
  );
  document.getElementById('prev')?.addEventListener('click', () => show(current - 1));
  document.getElementById('next')?.addEventListener('click', () => show(current + 1));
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
  if (list) {
    tabs.forEach((b) =>
      b.addEventListener('click', () => {
        tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === b)));
        load(b.dataset.period);
      }),
    );
    load('weekly');
  }
}
