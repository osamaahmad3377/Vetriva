// Vetriva Animal Hospital: site interactions

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Header: turns solid and slimmer after scrolling, slides away while scrolling down and comes
// back as soon as the visitor scrolls up. It stays put while a menu is open or a link in it has
// keyboard focus. A thin teal bar along its bottom edge shows how far down the page you are.
const header = document.querySelector('.header');
const HIDE_AFTER = 160; // px from the top before the header may hide
const DELTA = 6;        // ignore tiny scroll jitters
let lastY = window.scrollY;
const headerBusy = () => header.querySelector('.nav.is-open, .has-mega.is-open, :focus-visible') !== null;
const onScroll = () => {
  const y = Math.max(0, window.scrollY);
  header.classList.toggle('is-scrolled', y > 20);

  const diff = y - lastY;
  if (y < HIDE_AFTER || headerBusy()) {
    header.classList.remove('is-hidden');
  } else if (diff > DELTA) {
    header.classList.add('is-hidden');
  } else if (diff < -DELTA) {
    header.classList.remove('is-hidden');
  }
  if (Math.abs(diff) > DELTA || y < HIDE_AFTER) lastY = y;

  const max = document.documentElement.scrollHeight - window.innerHeight;
  header.style.setProperty('--progress', max > 0 ? (y / max).toFixed(4) : 0);
};
onScroll();
let headerQueued = false;   // do the work at most once per frame, however often scroll fires
const queueHeader = () => {
  if (headerQueued) return;
  headerQueued = true;
  requestAnimationFrame(() => { headerQueued = false; onScroll(); });
};
window.addEventListener('scroll', queueHeader, { passive: true });
window.addEventListener('resize', queueHeader, { passive: true });
// Keyboard users tabbing into the header always get it back
header.addEventListener('focusin', () => header.classList.remove('is-hidden'));

// Mobile menu
const toggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');
const setMenu = (open) => {
  nav.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

// Mega menu (Services): open on hover (with a short grace period so they don't
// flicker) or keyboard focus on desktop, and with the chevron button inside the mobile menu
const desktopNav = window.matchMedia('(min-width: 921px)');
const megaMenus = [...document.querySelectorAll('.has-mega')].map((item) => {
  const button = item.querySelector('.mega-toggle');
  let timer;
  const set = (open) => {
    clearTimeout(timer);
    item.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
  };
  return { item, set, later: () => { timer = setTimeout(() => set(false), 180); } };
});
megaMenus.forEach(({ item, set, later }) => {
  const others = () => megaMenus.forEach((m) => { if (m.item !== item) m.set(false); });
  item.addEventListener('mouseenter', () => { if (desktopNav.matches) { others(); set(true); } });
  item.addEventListener('mouseleave', () => { if (desktopNav.matches) later(); });
  item.addEventListener('focusin', () => { if (desktopNav.matches) { others(); set(true); } });
  item.addEventListener('focusout', (e) => {
    if (desktopNav.matches && !item.contains(e.relatedTarget)) set(false);
  });
  item.querySelector('.mega-toggle').addEventListener('click', () => set(!item.classList.contains('is-open')));
  item.querySelectorAll('.mega a').forEach((a) => a.addEventListener('click', () => {
    set(false);
    a.blur();
  }));
});
const closeMegas = () => megaMenus.forEach((m) => m.set(false));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMegas(); });
desktopNav.addEventListener('change', closeMegas);

// Hero highlight card: rotates through a few services
const slides = [...document.querySelectorAll('.hero__feature')];
const dots = [...document.querySelectorAll('.hero__dots button')];
let current = 0;
let timer;
const showSlide = (i) => {
  current = (i + slides.length) % slides.length;
  slides.forEach((s, n) => {
    s.classList.toggle('is-active', n === current);
    s.setAttribute('aria-hidden', String(n !== current));
  });
  dots.forEach((d, n) => {
    d.classList.toggle('is-active', n === current);
    d.setAttribute('aria-selected', String(n === current));
  });
};
const startSlider = () => {
  if (reduceMotion) return;
  clearInterval(timer);
  timer = setInterval(() => showSlide(current + 1), 5000);
};
dots.forEach((d, n) => d.addEventListener('click', () => { showSlide(n); startSlider(); }));
const heroCopy = document.querySelector('.hero__copy');
if (heroCopy && slides.length) {
  heroCopy.addEventListener('mouseenter', () => clearInterval(timer));
  heroCopy.addEventListener('mouseleave', startSlider);
  startSlider();
}

// Hero: the doodles, cards and badges around the dogs drift gently with the mouse, each by its
// own data-depth (in px), for a sense of depth. Only on devices with a real pointer.
const heroSection = document.querySelector('.hero');
const parallaxItems = heroSection ? [...heroSection.querySelectorAll('[data-depth]')] : [];
if (parallaxItems.length && !reduceMotion && window.matchMedia('(pointer: fine)').matches) {
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let raf = 0;
  const tick = () => {
    x += (targetX - x) * 0.08;
    y += (targetY - y) * 0.08;
    parallaxItems.forEach((el) => {
      const d = Number(el.dataset.depth);
      el.style.translate = `${(-x * d).toFixed(2)}px ${(-y * d).toFixed(2)}px`;
    });
    raf = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.001 ? requestAnimationFrame(tick) : 0;
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(tick); };
  heroSection.addEventListener('pointermove', (e) => {
    const r = heroSection.getBoundingClientRect();
    targetX = (e.clientX - r.left) / r.width - 0.5;
    targetY = (e.clientY - r.top) / r.height - 0.5;
    queue();
  }, { passive: true });
  heroSection.addEventListener('pointerleave', () => { targetX = 0; targetY = 0; queue(); });
}

// Mission banner: pets drift at different speeds while scrolling, for a sense of depth
const mission = document.querySelector('.mission__stage');
if (mission && !reduceMotion) {
  const layers = [...mission.querySelectorAll('[data-depth]')];
  let visible = false;
  let queued = false;
  const update = () => {
    queued = false;
    const r = mission.getBoundingClientRect();
    // -1 when the stage enters at the bottom of the screen, 1 when it leaves at the top
    const progress = 1 - (r.top + r.height) / ((window.innerHeight + r.height) / 2);
    layers.forEach((el) => {
      el.style.setProperty('--py', `${(-progress * el.dataset.depth * 70).toFixed(1)}px`);
    });
  };
  const onMissionScroll = () => {
    if (visible && !queued) { queued = true; requestAnimationFrame(update); }
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) update();
  }).observe(mission);
  window.addEventListener('scroll', onMissionScroll, { passive: true });
  window.addEventListener('resize', onMissionScroll);
}

// Reveal on scroll
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  reveals.forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 70}ms`;
    io.observe(el);
  });
} else {
  reveals.forEach((el) => el.classList.add('is-visible'));
}

// Highlight the nav link for the section in view
const links = [...nav.querySelectorAll(':scope > a[href^="#"], .nav__link:not(.nav__link--plain)')];
const sections = links
  .map((a) => a.getAttribute('href'))
  .filter((href) => href.startsWith('#'))   // other pages link back to index.html#...
  .map((href) => document.querySelector(href))
  .filter(Boolean);
if ('IntersectionObserver' in window) {
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${entry.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => spy.observe(s));
}

// Accordion: keep one item open at a time
const accordionItems = document.querySelectorAll('#accordion details');
accordionItems.forEach((item) => {
  item.addEventListener('toggle', () => {
    if (!item.open) return;
    accordionItems.forEach((other) => { if (other !== item) other.open = false; });
  });
});


// Gallery page: Photos / Videos filter, and a lightbox that shows one item at a time
// (arrow keys or buttons to move, Esc or the backdrop to close). Without JS the tiles are plain links.
const galleryGrid = document.querySelector('.gallery');
if (galleryGrid) {
  const items = [...galleryGrid.querySelectorAll('.g-item')];
  const tabs = [...document.querySelectorAll('.g-tab')];
  tabs.forEach((tab) => tab.addEventListener('click', () => {
    const f = tab.dataset.filter;
    tabs.forEach((t) => { t.classList.toggle('is-active', t === tab); t.setAttribute('aria-pressed', String(t === tab)); });
    items.forEach((el) => {
      const type = el.dataset.type === 'image' ? 'image' : 'video';
      el.classList.toggle('is-hidden', f !== 'all' && f !== type);
    });
  }));

  const btn = (cls, label, path) => `<button type="button" class="lightbox__btn ${cls}" aria-label="${label}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`;
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Gallery viewer');
  box.innerHTML = `${btn('lightbox__close', 'Close', 'M6 6l12 12M18 6 6 18')}
    ${btn('lightbox__prev', 'Previous', 'm15 18-6-6 6-6')}${btn('lightbox__next', 'Next', 'm9 18 6-6-6-6')}
    <figure class="lightbox__stage"><div class="lightbox__media"></div><figcaption class="lightbox__cap"></figcaption></figure>`;
  document.body.appendChild(box);
  const media = box.querySelector('.lightbox__media');
  const cap = box.querySelector('.lightbox__cap');
  let list = [];
  let at = 0;
  let opener = null;

  const show = (i) => {
    at = (i + list.length) % list.length;
    const el = list[at];
    const c = el.dataset.caption || '';
    if (el.dataset.type === 'image') {
      media.innerHTML = `<img src="${el.getAttribute('href')}" alt="${c.replace(/"/g, '&quot;')}">`;
    } else if (el.dataset.type === 'video') {
      media.innerHTML = `<video src="${el.getAttribute('href')}" controls autoplay playsinline></video>`;
    } else {
      media.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${el.dataset.id}?autoplay=1&rel=0" title="${c.replace(/"/g, '&quot;')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    }
    cap.textContent = c;
    const many = list.length > 1;
    box.querySelector('.lightbox__prev').hidden = !many;
    box.querySelector('.lightbox__next').hidden = !many;
  };
  const open = (el) => {
    list = items.filter((x) => !x.classList.contains('is-hidden'));
    opener = el;
    show(list.indexOf(el));
    box.classList.add('is-open');
    document.documentElement.classList.add('no-scroll');
    box.querySelector('.lightbox__close').focus();
  };
  const close = () => {
    box.classList.remove('is-open');
    document.documentElement.classList.remove('no-scroll');
    media.innerHTML = '';   // stops any video that is playing
    if (opener) opener.focus();
  };

  items.forEach((el) => el.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;   // let "open in new tab" work
    e.preventDefault();
    open(el);
  }));
  box.querySelector('.lightbox__close').addEventListener('click', close);
  box.querySelector('.lightbox__prev').addEventListener('click', () => show(at - 1));
  box.querySelector('.lightbox__next').addEventListener('click', () => show(at + 1));
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  document.addEventListener('keydown', (e) => {
    if (!box.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft' && list.length > 1) show(at - 1);
    else if (e.key === 'ArrowRight' && list.length > 1) show(at + 1);
    else if (e.key === 'Tab') {   // keep keyboard focus inside the viewer
      const f = [...box.querySelectorAll('button:not([hidden]), video, iframe')];
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}

// Smooth scrolling for mouse wheels: each wheel notch glides instead of jumping.
// Trackpads, touch screens, keyboard, scrollbar and links keep the browser's own scrolling,
// which is already smooth (smoothing them twice is what makes a page feel laggy).
(() => {
  const fine = window.matchMedia('(pointer: fine)').matches;
  if (!fine || reduceMotion) return;

  const TAU = 85;   // ms: how quickly the glide settles (higher = floatier)
  let current = window.scrollY;
  let target = current;
  let running = false;
  let lastT = 0;

  // trackpads send many small, precise deltas; a wheel sends notches
  const isTrackpad = (e) => (e.wheelDeltaY ? e.wheelDeltaY === -3 * e.deltaY : e.deltaMode === 0);

  // true when the wheel is over a box that can still scroll in that direction itself
  const insideScroller = (e) => {
    for (const el of e.composedPath()) {
      if (el === document.body || el === document.documentElement || !(el instanceof Element)) break;
      if (el.scrollHeight <= el.clientHeight) continue;
      const oy = getComputedStyle(el).overflowY;
      if (oy !== 'auto' && oy !== 'scroll') continue;
      if (e.deltaY < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
    }
    return false;
  };

  const step = (t) => {
    const dt = lastT ? Math.min(t - lastT, 50) : 16;
    lastT = t;
    current += (target - current) * (1 - Math.exp(-dt / TAU));   // same feel at 60 Hz and 120 Hz
    if (Math.abs(target - current) < 0.5) current = target;
    window.scrollTo({ top: current, behavior: 'instant' });
    if (current !== target) requestAnimationFrame(step);
    else { running = false; lastT = 0; }
  };

  window.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.defaultPrevented || isTrackpad(e)) return;   // pinch-zoom, trackpad: native
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (nav.classList.contains('is-open') || document.documentElement.classList.contains('no-scroll') || insideScroller(e)) return;
    e.preventDefault();
    if (!running) current = target = window.scrollY;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    target = Math.max(0, Math.min(max, target + e.deltaY * unit));
    if (!running) { running = true; requestAnimationFrame(step); }
  }, { passive: false });

  // any other kind of scroll (keys, scrollbar, links, trackpad) resets the glide to the real position
  window.addEventListener('scroll', () => { if (!running) current = target = window.scrollY; }, { passive: true });
})();

// Hero: pause its looping animations while it is off screen, so they cost nothing while scrolling
if (heroSection && 'IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    heroSection.classList.toggle('is-paused', !entry.isIntersecting);
  }).observe(heroSection);
}

// Paw-print trail: small teal paw steps appear behind the mouse as it moves, then fade away.
// Left and right steps alternate and point the way the mouse is heading. Mouse users only.
(() => {
  const fine = window.matchMedia('(pointer: fine)').matches;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fine || calm || !Element.prototype.animate) return;

  const STRIDE = 44;   // px the mouse travels between two steps
  const SIDE = 7;      // how far each step sits left/right of the path
  const POOL = 16;
  const svg = '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="5.5" cy="9.5" rx="2" ry="2.6" transform="rotate(-20 5.5 9.5)"/><ellipse cx="9.6" cy="5" rx="2" ry="2.7"/><ellipse cx="14.4" cy="5" rx="2" ry="2.7"/><ellipse cx="18.5" cy="9.5" rx="2" ry="2.6" transform="rotate(20 18.5 9.5)"/><path d="M12 11c-3 0-6.2 4-6.2 6.6 0 1.8 1.4 2.6 3 2.6 1.3 0 2.1-.7 3.2-.7s1.9.7 3.2.7c1.6 0 3-.8 3-2.6C18.2 15 15 11 12 11z"/></svg>';

  const steps = Array.from({ length: POOL }, () => {
    const el = document.createElement('span');
    el.className = 'paw-step';
    el.innerHTML = svg;
    document.body.appendChild(el);
    return el;
  });

  let next = 0;
  let left = true;
  let last = null;

  const drop = (x, y, angle) => {
    const el = steps[next];
    next = (next + 1) % POOL;
    const rad = angle * Math.PI / 180;
    const off = left ? -SIDE : SIDE;   // sideways, at right angles to the direction of travel
    left = !left;
    const px = x + Math.cos(rad) * off - 10;
    const py = y + Math.sin(rad) * off - 10;
    el.style.transform = `translate(${px}px, ${py}px) rotate(${angle}deg)`;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      [
        { opacity: 0, scale: 0.4 },
        { opacity: 0.7, scale: 1, offset: 0.12 },
        { opacity: 0.5, scale: 1, offset: 0.5 },
        { opacity: 0, scale: 0.85 },
      ],
      { duration: 1100, easing: 'ease-out' }
    );
  };

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (!last) { last = { x: e.clientX, y: e.clientY }; return; }
    const dx = e.clientX - last.x;
    const dy = e.clientY - last.y;
    if (Math.hypot(dx, dy) < STRIDE) return;
    // the paw's toes point "up" in the icon, so turn it 90° from the direction of travel
    drop(e.clientX, e.clientY, Math.atan2(dy, dx) * 180 / Math.PI + 90);
    last = { x: e.clientX, y: e.clientY };
  }, { passive: true });

  document.addEventListener('pointerleave', () => { last = null; });
})();

document.getElementById('year').textContent = new Date().getFullYear();
