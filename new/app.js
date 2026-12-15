/* kwon seokhyeon — portfolio
   Everything the page does: the works feed and the index of projects whose
   images are not in yet (both built from projects.json), the folded
   works / about menu under the name, the project view with its two-layer
   slide viewer, the drawing column and its lightbox, and the hash route. */

/* ---------- projects ---------- */
/* projects.json holds what a project is: its code, title, info lines, how many
   photos it has, its drawing sheets, and the order of the feed. */
let PROJECTS = {};

// images/rimowa/01.jpg … images/rimowa/27.jpg
function photoList(dir, count) {
  return Array.from({ length: count }, (_, i) =>
    dir + String(i + 1).padStart(2, '0') + '.jpg');
}

function buildProjects(data) {
  const map = {};
  const src = data.projects || {};
  Object.keys(src).forEach(slug => {
    const p = src[slug];
    const count = p.photoCount || 0;
    map[slug] = {
      code: p.code || '',
      title: p.title || '',
      meta: p.meta || [],
      images: count ? photoList(p.photoDir || 'images/' + slug + '/', count) : [],
      /* the sheets read top to bottom as the building is entered: the B1F
         plan first, then the 1F plan, then the isometric diagram */
      drawings: p.drawings || []
    };
  });
  return map;
}

/* ---------- the works feed and the index beneath it ---------- */
function renderWorks(data) {
  const feed = document.getElementById('worksFeed');
  feed.textContent = '';

  (data.works || []).forEach(slug => {
    const p = PROJECTS[slug];
    if (!p) return;
    const card = document.createElement('section');
    card.className = 'work';
    card.dataset.slug = slug;

    const media = document.createElement('div');
    media.className = 'work-media natural';
    const im = document.createElement('img');
    im.src = p.images[0];
    im.alt = p.title + ' — 01';
    media.appendChild(im);

    const cap = document.createElement('div');
    cap.className = 'work-cap';
    const title = document.createElement('span');
    title.className = 'work-title';
    title.textContent = p.title;
    cap.appendChild(title);

    card.appendChild(media);
    card.appendChild(cap);
    feed.appendChild(card);
  });

  const rows = data.index || [];
  if (!rows.length) return;
  const index = document.createElement('div');
  index.className = 'index';
  rows.forEach(row => {
    const line = document.createElement('div');
    line.className = 'index-row';
    [['index-year', row.year], ['index-title', row.title], ['index-note', row.note]]
      .forEach(pair => {
        const cell = document.createElement('span');
        cell.className = pair[0];
        cell.textContent = pair[1];
        line.appendChild(cell);
      });
    index.appendChild(line);
  });
  feed.appendChild(index);
}


/* ---------- works / about, folded under the name ---------- */
const navBtns = document.querySelectorAll('.nav-btn');
const navMenu = document.getElementById('navMenu');
const siteName = document.getElementById('siteName');
const worksPage = document.getElementById('page-works');
const aboutPage = document.getElementById('page-about');

function setMenu(open) {
  navMenu.classList.toggle('open', open);
  siteName.classList.toggle('open', open);
  siteName.setAttribute('aria-expanded', open ? 'true' : 'false');
}

// the name only opens the menu; `works` is the way back to the list
siteName.addEventListener('click', e => {
  e.stopPropagation();
  setMenu(!navMenu.classList.contains('open'));
});

// a click anywhere else closes it again
document.addEventListener('click', e => {
  if (!navMenu.classList.contains('open')) return;
  if (e.target.closest('.topbar')) return;
  setMenu(false);
});

navBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    setMenu(false);
    if (detail.classList.contains('open')) closeDetail(true);
    setPage(btn.dataset.page);
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
});

function setPage(p) {
  navBtns.forEach(b => b.classList.toggle('active', b.dataset.page === p));
  worksPage.classList.toggle('hidden', p !== 'works');
  aboutPage.classList.toggle('active', p === 'about');
}

/* the header stays above the project view, so its height sets where the view starts */
const siteHeader = document.querySelector('header');
function syncHeaderHeight() {
  document.documentElement.style.setProperty('--header-h', siteHeader.offsetHeight + 'px');
}
syncHeaderHeight();
window.addEventListener('resize', syncHeaderHeight);
window.addEventListener('orientationchange', syncHeaderHeight);

/* ---------- detail view + hash route ---------- */
const detail = document.getElementById('detail');
const gallery = document.getElementById('gallery');
const frame = document.getElementById('gFrame');
const gLayers = [document.getElementById('gImgA'), document.getElementById('gImgB')];
const gPrev = document.getElementById('gPrev');
const gNext = document.getElementById('gNext');
const gZonePrev = document.getElementById('gZonePrev');
const gZoneNext = document.getElementById('gZoneNext');

let currentSlug = null;
let index = 0;
let list = [];
let savedScroll = 0;

function openDetail(slug) {
  const p = PROJECTS[slug];
  if (!p) return;
  closeLightbox();
  setMenu(false);
  currentSlug = slug;
  setPage('works');
  document.getElementById('dTitle').textContent = p.title;
  const meta = document.getElementById('dMeta');
  meta.textContent = '';
  (p.meta || []).forEach(line => {
    const row = document.createElement('span');
    row.textContent = line;
    meta.appendChild(row);
  });

  if (p.images && p.images.length) {
    list = p.images;
    gallery.hidden = false;
    index = 0;
    preload(0);
    preload(1);
    showInstant(0);
  } else {
    list = [];
    gallery.hidden = true;
    gLayers.forEach(el => { el.removeAttribute('src'); el.classList.remove('on'); });
  }

  renderDrawings(p);

  if (!detail.classList.contains('open')) savedScroll = window.scrollY || 0;
  window.scrollTo(0, 0);
  syncHeaderHeight();
  detail.classList.add('open');
  document.body.classList.add('locked');
  document.body.classList.add('detail-open');
  detail.scrollTop = 0;
}

/* the drawing column beside the frame: the sheets stack top to bottom and
   scroll inside their own fixed-height box, so the page never moves */
const dDrawings = document.getElementById('dDrawings');

function renderDrawings(p) {
  const sheets = (p && p.drawings) || [];
  dDrawings.textContent = '';
  dDrawings.scrollTop = 0;
  dList = sheets.slice();
  document.querySelector('.detail-layout').classList.toggle('bare', !sheets.length);
  if (!sheets.length) {
    dDrawings.classList.remove('on');
    return;
  }
  sheets.forEach((src, i) => {
    const im = document.createElement('img');
    im.className = 'sheet';
    im.src = src;
    im.alt = (p.title || 'drawing') + ' — drawing ' + (i + 1) + ' of ' + sheets.length;
    im.draggable = false;
    dDrawings.appendChild(im);
  });
  dDrawings.classList.add('on');
}

function closeDetail(updateHash) {
  closeLightbox();
  detail.classList.remove('open');
  document.body.classList.remove('locked');
  document.body.classList.remove('detail-open');
  currentSlug = null;
  if (updateHash !== false && location.hash) {
    history.pushState(null, '', location.pathname + location.search);
  }
  window.scrollTo(0, savedScroll);
}

function route() {
  const slug = (location.hash || '').replace(/^#\/?/, '');
  if (slug && PROJECTS[slug]) openDetail(slug);
  else if (detail.classList.contains('open')) closeDetail(false);
}

function bindWorkCards() {
  document.querySelectorAll('.work[data-slug]').forEach(el => {
    el.addEventListener('click', () => {
      const slug = el.dataset.slug;
      if (location.hash.replace(/^#\/?/, '') === slug) openDetail(slug);
      else location.hash = slug;
    });
  });
}

window.addEventListener('hashchange', route);
window.addEventListener('popstate', route);

/* ---------- fixed-frame slide viewer ---------- */
// two stacked layers inside one fixed box: the next picture slides in from
// the side (never a fade), and the < > arrows above the frame never move
let gFront = 0;      // which layer is on top
let gTok = 0;        // drops a slide whose picture is still decoding
let gSettling = null;
let gAnimating = false;
const gPre = new Map();
const SLIDE = 'transform 480ms cubic-bezier(.22,.61,.36,1)';

function preload(i) {
  if (i < 0 || i >= list.length) return;
  const src = list[i];
  if (gPre.has(src)) {
    // refresh its place in the small keep-warm window
    const held = gPre.get(src);
    gPre.delete(src);
    gPre.set(src, held);
    return;
  }
  const im = new Image();
  im.src = src;
  // decode now, so turning to it starts the slide at once
  if (im.decode) im.decode().catch(() => {});
  gPre.set(src, im);
  while (gPre.size > 4) gPre.delete(gPre.keys().next().value);
}

function frameW() { return frame.clientWidth || 600; }

function resetLayer(el) {
  el.style.transition = 'none';
  el.style.transform = 'translateX(0)';
}

// stop anything in flight and leave the current picture at rest
function settleNow() {
  if (gSettling) { clearTimeout(gSettling); gSettling = null; }
  gAnimating = false;
  const back = gLayers[1 - gFront];
  back.classList.remove('on');
  back.alt = '';
  resetLayer(back);
  resetLayer(gLayers[gFront]);
}

function updateControls() {
  // the viewer loops, so both directions always turn the page
  gPrev.disabled = false;
  gNext.disabled = false;
}

function caption(i) {
  const p = PROJECTS[currentSlug];
  const title = (p && p.title) || '';
  return title + ' — image ' + (i + 1) + ' of ' + list.length;
}

// put picture i on screen with no movement at all
function showInstant(i) {
  i = Math.max(0, Math.min(list.length - 1, i));
  index = i;
  const my = ++gTok;
  settleNow();
  const el = gLayers[gFront];
  el.classList.remove('on');
  el.src = list[i];
  el.alt = caption(i);
  resetLayer(el);
  updateControls();
  preload(wrap(i + 1));
  preload(wrap(i - 1));
  const apply = () => { if (my === gTok) el.classList.add('on'); };
  if (el.decode) el.decode().then(apply, apply);
  else if (el.complete) apply();
  else el.onload = apply;
}

// wrap a photo number around the loop, so 1 steps back to the last and the
// last steps on to 1
function wrap(i) {
  const n = list.length;
  if (!n) return 0;
  return ((i % n) + n) % n;
}

// turn to picture i: the old one leaves as the new one arrives, one
// horizontal move of the frame's width, at full opacity throughout
function slide(i, dir, fromOffset) {
  if (!list.length) return;
  const target = wrap(i);
  if (target === index && !gAnimating) { springBack(fromOffset); return; }
  settleNow();

  const my = ++gTok;
  const outgoing = gLayers[gFront];
  const incoming = gLayers[1 - gFront];
  const W = frameW();
  const off = fromOffset || 0;

  incoming.src = list[target];
  incoming.alt = caption(target);
  incoming.classList.add('on');
  incoming.style.transition = 'none';
  incoming.style.transform = 'translateX(' + (off + dir * W) + 'px)';
  outgoing.style.transition = 'none';
  outgoing.style.transform = 'translateX(' + off + 'px)';
  void incoming.offsetWidth;

  const begin = () => {
    if (my !== gTok) return;
    index = target;
    gFront = 1 - gFront;
    gAnimating = true;
    updateControls();
    preload(wrap(target + 1));
    preload(wrap(target - 1));
    incoming.style.transition = SLIDE;
    outgoing.style.transition = SLIDE;
    requestAnimationFrame(() => {
      if (my !== gTok) return;
      incoming.style.transform = 'translateX(0)';
      outgoing.style.transform = 'translateX(' + (-dir * W) + 'px)';
    });
    gSettling = setTimeout(settleNow, 500);
  };

  if (incoming.decode) incoming.decode().then(begin, begin);
  else if (incoming.complete) begin();
  else incoming.onload = begin;
}

// let go of a drag that did not turn the page
function springBack(fromOffset) {
  if (!fromOffset) return;
  const el = gLayers[gFront];
  el.style.transition = 'transform 220ms cubic-bezier(.22,.61,.36,1)';
  el.style.transform = 'translateX(0)';
  gSettling = setTimeout(settleNow, 240);
}

gPrev.addEventListener('click', e => { e.stopPropagation(); slide(index - 1, -1); });
gNext.addEventListener('click', e => { e.stopPropagation(); slide(index + 1, 1); });

/* read the frame as a book: its left half turns back, its right half forward.
   The two halves exist for the cursor; the tap is read on the frame itself
   so pointer capture during a drag cannot swallow it. */
let suppressClick = false;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

frame.addEventListener('click', e => {
  if (suppressClick) { suppressClick = false; return; }
  if (e.target.closest('button')) return;
  if (!finePointer.matches) return;
  const rect = frame.getBoundingClientRect();
  const x = e.clientX - rect.left;
  if (x < 0 || x > rect.width) return;
  if (x < rect.width / 2) slide(index - 1, -1);
  else slide(index + 1, 1);
});

/* drag / swipe */
let dragStart = null, dragX = 0, dragging = false;

frame.addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  if (gAnimating) settleNow();
  dragStart = e.clientX;
  dragX = 0;
  dragging = true;
  suppressClick = false;
  frame.classList.add('dragging');
  try { frame.setPointerCapture(e.pointerId); } catch (err) {}
});

frame.addEventListener('pointermove', e => {
  if (!dragging) return;
  dragX = e.clientX - dragStart;
  if (Math.abs(dragX) > 8) suppressClick = true;
  const el = gLayers[gFront];
  el.style.transition = 'none';
  el.style.transform = 'translateX(' + dragX + 'px)';
});

function endDrag() {
  if (!dragging) return;
  dragging = false;
  frame.classList.remove('dragging');
  const dx = dragX;
  dragX = 0;
  if (dx <= -60) slide(index + 1, 1, dx);
  else if (dx >= 60) slide(index - 1, -1, dx);
  else springBack(dx);
  // the click that follows a drag is not a page turn; a drag that ends
  // without one must not swallow the next real click either
  if (suppressClick) setTimeout(() => { suppressClick = false; }, 300);
}
frame.addEventListener('pointerup', endDrag);
frame.addEventListener('pointercancel', endDrag);

/* horizontal trackpad / shift-wheel */
let wheelLock = 0;
frame.addEventListener('wheel', e => {
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // vertical = page scroll
  e.preventDefault();
  const now = Date.now();
  if (now - wheelLock < 350 || Math.abs(e.deltaX) < 6) return;
  wheelLock = now;
  const dir = e.deltaX > 0 ? 1 : -1;
  slide(index + dir, dir);
}, { passive: false });

/* keyboard: Escape leaves whichever layer is on top; while a drawing is
   enlarged the arrows walk the sheets instead of the photographs */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (navMenu.classList.contains('open')) { setMenu(false); return; }
    if (lightbox.classList.contains('open')) { closeLightbox(); return; }
    if (detail.classList.contains('open')) closeDetail(true);
    return;
  }
  if (lightbox.classList.contains('open')) {
    if (e.key === 'ArrowRight') { e.preventDefault(); showDrawing(dIndex + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); showDrawing(dIndex - 1); }
    return;
  }
  if (!detail.classList.contains('open')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); slide(index + 1, 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); slide(index - 1, -1); }
});

/* ---------- a drawing, enlarged ---------- */
const lightbox = document.getElementById('lightbox');
const lbImg = document.getElementById('lbImg');
let dList = [];   // the open project's drawings, in the column's order
let dIndex = 0;

function showDrawing(i) {
  if (!dList.length) return;
  dIndex = Math.max(0, Math.min(dList.length - 1, i));
  lbImg.src = dList[dIndex];
  const p = PROJECTS[currentSlug];
  lbImg.alt = ((p && p.title) || 'Drawing') + ' — drawing ' + (dIndex + 1) + ' of ' + dList.length;
  lightbox.classList.add('open');
  lightbox.setAttribute('aria-hidden', 'false');
}

function closeLightbox() {
  if (!lightbox.classList.contains('open')) return;
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
  lbImg.removeAttribute('src');
}

dDrawings.addEventListener('click', e => {
  const sheet = e.target.closest('img.sheet');
  if (!sheet) return;
  showDrawing(Array.prototype.indexOf.call(dDrawings.children, sheet));
});

// the softened backdrop takes the click; the sheet itself never does
lightbox.addEventListener('click', e => {
  if (e.target === lbImg) return;
  closeLightbox();
});

/* ---------- start: read projects.json, build the page, take the route ---------- */
/* The feed and the project view are built from the file, so the page is held
   back for the moment the read takes: no flash of an empty list, and an
   address such as #rimowa opens straight onto its project. */
async function boot() {
  document.body.style.opacity = '0';
  try {
    const res = await fetch('projects.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('projects.json — HTTP ' + res.status);
    const data = await res.json();
    PROJECTS = buildProjects(data);
    renderWorks(data);
    bindWorkCards();
    route();
  } catch (err) {
    console.error('could not build the page from projects.json:', err);
  } finally {
    document.body.style.opacity = '';
  }
}
boot();
