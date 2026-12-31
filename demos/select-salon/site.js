// Select The Salon · mock behaviour
(() => {
  const doc = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // Service tabs
  const tablist = document.querySelector('[role=tablist]');
  const tabs = tablist ? [...tablist.querySelectorAll('[role=tab]')] : [];
  const bar = tablist?.querySelector('.tab-bar');
  function moveBar() {
    const tab = tabs.find(t => t.getAttribute('aria-selected') === 'true');
    if (!tab || !bar) return;
    bar.style.setProperty('--x', tab.offsetLeft + 'px');
    bar.style.setProperty('--w', tab.offsetWidth + 'px');
  }
  function select(tab, focus) {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      panel.hidden = !on;
      panel.classList.toggle('is-in', on);
    });
    moveBar();
    if (focus) tab.focus();
  }
  if (tabs.length) {
    tabs.forEach(t => {
      document.getElementById(t.getAttribute('aria-controls')).hidden = t.getAttribute('aria-selected') !== 'true';
      t.addEventListener('click', () => select(t));
    });
    tablist.addEventListener('keydown', e => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      const next = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(tabs[next], true);
    });
    addEventListener('resize', moveBar);
    document.fonts?.ready.then(moveBar);
    moveBar();
  }

  // Review bar: wireframe or mock, kept when moving between variations
  const viewButtons = [...document.querySelectorAll('[data-set-view]')];
  const keepLinks = [...document.querySelectorAll('[data-keep-view]')];
  function setView(view) {
    doc.dataset.view = view;
    viewButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setView === view)));
    keepLinks.forEach(a => { a.search = view === 'wire' ? '?view=wire' : ''; });
    const url = new URL(location.href);
    if (view === 'wire') url.searchParams.set('view', 'wire');
    else url.searchParams.delete('view');
    history.replaceState(null, '', url);
    moveBar();
  }
  viewButtons.forEach(b => b.addEventListener('click', () => setView(b.dataset.setView)));

  // Logo: segments lock into place on load, the footer lockup when reached
  if (!calm.matches) {
    document.querySelectorAll('.assemble-on-load').forEach(el => el.classList.add('assemble'));
    const later = [...document.querySelectorAll('.assemble-on-view')];
    if (later.length && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (!e.isIntersecting) return;
          e.target.classList.remove('pre');
          e.target.classList.add('assemble');
          io.unobserve(e.target);
        });
      }, { threshold: 0.35 });
      later.forEach(el => { el.classList.add('pre'); io.observe(el); });
    }
  }

  // Scroll reveal, once per element
  const reveals = [...document.querySelectorAll('[data-reveal]')];
  if (doc.classList.contains('reveal') && 'IntersectionObserver' in window) {
    const ro = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        ro.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(el => ro.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-in'));
  }

  // Nav floats over the hero, then turns solid
  const topBar = document.querySelector('[data-top]');
  const heroEl = document.querySelector('.hero');
  if (topBar && heroEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => topBar.classList.toggle('is-over-hero', e.isIntersecting),
      { rootMargin: '-81px 0px 0px 0px' }).observe(heroEl);
  }

  // Hero word: one quick pass through the services, back to Colour, under five seconds.
  // Replays when the hero comes back into view. Reduced motion keeps Colour still.
  const rotor = document.querySelector('.word-rotor');
  if (rotor && !calm.matches && rotor.animate) {
    const words = rotor.dataset.words.split(',');
    const hold = 820;
    let timer = null, running = false;
    const swap = word => {
      const out = rotor.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-0.14em)' }],
        { duration: 150, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
      out.onfinish = () => {
        rotor.textContent = word;
        out.cancel();
        rotor.animate([{ opacity: 0, transform: 'translateY(0.18em)' }, { opacity: 1, transform: 'none' }],
          { duration: 230, easing: 'cubic-bezier(.2,0,0,1)' });
      };
    };
    const play = () => {
      if (running) return;
      running = true;
      let i = 0;
      const next = () => {
        i += 1;
        swap(words[i % words.length]);
        if (i < words.length) timer = setTimeout(next, hold);
        else running = false;
      };
      timer = setTimeout(next, 1100);
    };
    const stop = () => { clearTimeout(timer); running = false; rotor.getAnimations().forEach(a => a.cancel()); rotor.textContent = words[0]; };
    if (heroEl && 'IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop()), { threshold: 0.6 }).observe(heroEl);
    } else play();
  }

  // Links that open a menu tab, such as Men in the FAQ
  document.querySelectorAll('[data-open-tab]').forEach(a => a.addEventListener('click', () => {
    const tab = document.getElementById(a.dataset.openTab);
    if (tab) select(tab, false);
  }));

  // Request form: every Book, Reserve and Select button leads here
  const bookEl = document.getElementById('book');
  const addSelect = document.getElementById('f-service');
  const stylistSelect = document.getElementById('f-stylist');
  const pickedList = document.getElementById('picked');
  const pickedEmpty = document.getElementById('picked-empty');
  const svcError = document.getElementById('svc-error');
  const picked = [];
  const X = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  function renderPicked() {
    pickedList.replaceChildren(...picked.map(name => {
      const li = document.createElement('li');
      const label = document.createElement('span');
      label.textContent = name;
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.innerHTML = X;
      rm.setAttribute('aria-label', 'Remove ' + name);
      rm.addEventListener('click', () => {
        const i = picked.indexOf(name);
        picked.splice(i, 1);
        renderPicked();
        (pickedList.querySelectorAll('button')[Math.min(i, picked.length - 1)] || addSelect).focus();
      });
      li.append(label, rm);
      return li;
    }));
    pickedEmpty.hidden = picked.length > 0;
    document.querySelectorAll('[data-pick]').forEach(b => {
      const on = picked.includes(b.dataset.pick);
      b.setAttribute('aria-pressed', String(on));
      b.textContent = on ? 'Added' : 'Select';
      const [tab, name] = b.dataset.pick.split(' · ');
      b.setAttribute('aria-label', (on ? 'Added: ' : 'Select ') + name + ', ' + tab.toLowerCase());
    });
    if (picked.length) { svcError.hidden = true; addSelect.closest('.services-field').classList.remove('is-invalid'); }
  }
  function addService(name) {
    if (name && !picked.includes(name)) { picked.push(name); renderPicked(); }
  }
  addSelect?.addEventListener('change', () => { addService(addSelect.value); addSelect.value = ''; });
  function goToForm(focusEl) {
    bookEl?.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    setTimeout(() => (focusEl || document.getElementById('f-name'))?.focus({ preventScroll: true }), calm.matches ? 0 : 500);
  }
  document.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => { addService(b.dataset.pick); goToForm(); }));
  document.querySelectorAll('a[href="#book"]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    if (a.dataset.bookStylist && stylistSelect) stylistSelect.value = a.dataset.bookStylist;
    addService(a.dataset.bookService);
    history.replaceState(null, '', '#book');
    goToForm();
  }));
  if (pickedList) renderPicked();

  // Request form: write the request into a WhatsApp message to the salon
  const bookForm = document.getElementById('book-form');
  // No past dates in the day picker (local date, not UTC)
  const dayInput = document.getElementById('f-day');
  if (dayInput) { const t = new Date(); dayInput.min = new Date(t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
  bookForm?.addEventListener('submit', e => {
    e.preventDefault();
    if (!picked.length) {
      svcError.hidden = false;
      addSelect.closest('.services-field').classList.add('is-invalid');
      addSelect.focus();
      return;
    }
    const d = new FormData(bookForm);
    const day = d.get('day') ? new Date(d.get('day') + 'T12:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
    const stylist = d.get('stylist') !== 'No preference' && 'Hairstylist: ' + d.get('stylist');
    const services = picked.length === 1 ? 'Service: ' + picked[0] : 'Services:\n' + picked.map(p => '• ' + p).join('\n');
    const text = ['Hi, I’d like to book an appointment.', 'Name: ' + d.get('name'), services, stylist, day && 'Day: ' + day, 'Time: ' + d.get('time')].filter(Boolean).join('\n');
    window.open('https://wa.me/917888111449?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });

  // Open now and the clock, in Nashik time, from the posted hours (10:30 AM to 8 PM daily)
  const statusEls = [...document.querySelectorAll('[data-status]')];
  const clockEls = [...document.querySelectorAll('[data-clock]')];
  function nashikNow() {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const h = +parts.find(p => p.type === 'hour').value;
    const m = +parts.find(p => p.type === 'minute').value;
    return { h, m, t: h * 60 + m };
  }
  function tick() {
    const { h, m, t } = nashikNow();
    const open = t >= 630 && t < 1200;
    const later = t >= 1200;
    statusEls.forEach(el => {
      el.dataset.open = String(open);
      const kind = el.dataset.status;
      if (kind === 'led') el.textContent = open ? 'open' : 'closed';
      else if (kind === 'short') el.textContent = open ? 'Open now · closes 8 PM' : later ? 'Closed · opens 10:30 AM tomorrow' : 'Closed · opens 10:30 AM';
      else el.textContent = open ? 'Open now' : 'Closed now';   // the hours sit right above
    });
    document.querySelectorAll('.led').forEach(el => { el.dataset.open = String(open); });
    clockEls.forEach(el => { el.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); });
  }
  if (statusEls.length || clockEls.length) { tick(); setInterval(tick, 30000); }
  if ('IntersectionObserver' in window) {
    const so = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-seen', e.isIntersecting)), { threshold: 1 });
    statusEls.forEach(el => so.observe(el));
  }

  setView(doc.dataset.view === 'wire' ? 'wire' : 'mock');
})();
