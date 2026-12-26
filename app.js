/* kwon seokhyeon — portfolio
   Everything the page does: the works feed and the index of projects whose
   images are not in yet (both built from projects.json), the folded
   works / about menu under the name, the CV's English / Korean switch, the
   project view with its two-layer slide viewer, the drawing column and its
   lightbox, and the hash route. */

/* ---------- projects ---------- */
/* projects.json holds what a project is: its code, title, info lines, how many
   photos it has, its drawing sheets, and the order of the feed. */
let PROJECTS = {};

// images/rimowa/01.jpg … images/rimowa/27.jpg
// a project whose photos were reordered under the same file names carries a
// photoVer so browsers take the new picture at that number, not a cached one
function photoList(dir, count, version) {
  const tail = version ? '?v=' + version : '';
  return Array.from({ length: count }, (_, i) =>
    dir + String(i + 1).padStart(2, '0') + '.jpg' + tail);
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
      images: count ? photoList(p.photoDir || 'images/' + slug + '/', count, p.photoVer) : [],
      /* the sheets in the order the file names carry: the Rimowa set runs
         from its intro page through the space program, the mass, the two
         plans and the working model to the exploded rooms */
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
    trackCurrentView();
  });
});

function setPage(p) {
  navBtns.forEach(b => b.classList.toggle('active', b.dataset.page === p));
  worksPage.classList.toggle('hidden', p !== 'works');
  aboutPage.classList.toggle('active', p === 'about');
  /* the CV opens in English every time: the switch is for one look at the
     Korean version, not a setting that follows him around */
  if (p === 'about') setLang('en');
}

/* ---------- the CV, in English or in Korean ---------- */
/* Both versions are written in index.html, the English one first and the
   Korean one kept hidden. The switch only moves which of the two is in the
   page and which of its two words is the black one; the signature above
   them belongs to neither and never changes. */
const langBtns = document.querySelectorAll('.lang-btn');
const langBodies = document.querySelectorAll('.cv-lang-body[data-cv]');

function setLang(lang) {
  langBtns.forEach(btn => {
    const on = btn.dataset.lang === lang;
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  langBodies.forEach(body => {
    body.hidden = body.dataset.cv !== lang;
  });
}

langBtns.forEach(btn => {
  btn.addEventListener('click', () => setLang(btn.dataset.lang));
});

setLang('en');

/* the header stays above the project view, so its height sets where the view starts */
const siteHeader = document.querySelector('header');
function syncHeaderHeight() {
  document.documentElement.style.setProperty('--header-h', siteHeader.offsetHeight + 'px');
}
syncHeaderHeight();
window.addEventListener('resize', syncHeaderHeight);
window.addEventListener('orientationchange', syncHeaderHeight);

/* The window's reserved scrollbar gutter, as a length the CSS can subtract.
   The page reserves it on both edges (scrollbar-gutter in style.css), so the
   page's own text starts that far inside the window, while the fixed masthead
   and the full-window project view are pinned to the window itself. A big
   monitor's 88px margin has to be measured from the window edge, so
   style.css subtracts this value wherever a fixed box has to land on the
   same line as the page's text. */
function syncIcbInset() {
  const inset = document.body.getBoundingClientRect().left;
  document.documentElement.style.setProperty('--icb-inset', Math.round(inset) + 'px');
}
syncIcbInset();
window.addEventListener('resize', syncIcbInset);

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
    preloadAround(0);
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

const drawingToggle = document.getElementById('drawingToggle');
drawingToggle.addEventListener('click', () => {
  const expanded = drawingToggle.getAttribute('aria-expanded') === 'true';
  drawingToggle.setAttribute('aria-expanded', String(!expanded));
});

function renderDrawings(p) {
  const sheets = (p && p.drawings) || [];
  hidePlus();
  dDrawings.textContent = '';
  dDrawings.scrollTop = 0;
  dList = sheets.slice();
  drawingToggle.hidden = !sheets.length;
  drawingToggle.textContent = 'drawings (' + sheets.length + ')';
  drawingToggle.setAttribute('aria-expanded', 'false');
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
  hidePlus();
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
  trackCurrentView();
}

function bindWorkCards() {
  document.querySelectorAll('.work[data-slug]').forEach(el => {
    el.addEventListener('click', () => {
      const slug = el.dataset.slug;
      if (location.hash.replace(/^#\/?/, '') === slug) { openDetail(slug); trackCurrentView(); }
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
// the next three and the two before, on both sides of the loop. Farthest
// first and the current photo last, so the nearest stay warm longest.
const PRELOAD_OFFSETS = [3, 2, -2, 1, -1, 0];
const PRELOAD_KEEP = 12;

function preload(i) {
  if (i < 0 || i >= list.length) return;
  const src = list[i];
  if (gPre.has(src)) {
    // refresh its place in the keep-warm window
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
  while (gPre.size > PRELOAD_KEEP) gPre.delete(gPre.keys().next().value);
}

// keep the photographs on either side of i warm in the background
function preloadAround(i) {
  PRELOAD_OFFSETS.forEach(off => preload(wrap(i + off)));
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
  preloadAround(i);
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

  // take the new number now, not when the picture has finished decoding, so
  // a click during a slow load steps on from this photo instead of asking
  // for the same one again and cancelling the turn
  index = target;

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
  updateControls();
  preloadAround(target);

  const begin = () => {
    if (my !== gTok) return;
    gFront = 1 - gFront;
    gAnimating = true;
    incoming.style.transition = SLIDE;
    outgoing.style.transition = SLIDE;
    requestAnimationFrame(() => {
      if (my !== gTok) return;
      incoming.style.transform = 'translateX(0)';
      outgoing.style.transform = 'translateX(' + (-dir * W) + 'px)';
    });
    gSettling = setTimeout(settleNow, 500);
  };

  // a picture already loaded in the browser starts moving at once; only one
  // that still has to arrive waits for its decode
  if (incoming.complete && incoming.naturalWidth > 0) begin();
  else if (incoming.decode) incoming.decode().then(begin, begin);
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
// a pointer that moves less than this is still a click: the picture stays put
// and the click still turns the page
const DRAG_DEAD = 12;
// past these a drag swallows the click that follows it; a mouse hand moves a
// few pixels even on a click, so it gets a little more room than a finger
const CLICK_SLOP_TOUCH = 20;
const CLICK_SLOP_MOUSE = 24;
let dragStart = null, dragX = 0, dragging = false;
let dragType = 'mouse';

function dragOffset(dx) {
  const d = Math.abs(dx);
  return d > DRAG_DEAD ? dx - Math.sign(dx) * DRAG_DEAD : 0;
}

frame.addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  if (gAnimating) settleNow();
  dragStart = e.clientX;
  dragX = 0;
  dragging = true;
  dragType = e.pointerType || 'mouse';
  suppressClick = false;
  frame.classList.add('dragging');
  try { frame.setPointerCapture(e.pointerId); } catch (err) {}
});

frame.addEventListener('pointermove', e => {
  if (!dragging) return;
  dragX = e.clientX - dragStart;
  const slop = dragType === 'mouse' ? CLICK_SLOP_MOUSE : CLICK_SLOP_TOUCH;
  if (Math.abs(dragX) >= slop) suppressClick = true;
  const el = gLayers[gFront];
  el.style.transition = 'none';
  el.style.transform = 'translateX(' + dragOffset(dragX) + 'px)';
});

function endDrag() {
  if (!dragging) return;
  dragging = false;
  frame.classList.remove('dragging');
  const dx = dragX;
  dragX = 0;
  const off = dragOffset(dx);
  if (dx <= -60) slide(index + 1, 1, off);
  else if (dx >= 60) slide(index - 1, -1, off);
  else springBack(off);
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
    if (detail.classList.contains('open')) { closeDetail(true); trackCurrentView(); }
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
  hidePlus();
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

/* ---------- the `+` that follows the pointer over a drawing ---------- */
/* The drawing column trades the system pointer for a thin `+`, the same
   one-stroke mark the photo frame's arrows are. A sheet is either white paper
   or a dark photograph of a model, so the mark has to read on both: the pixel
   under the pointer is sampled from a small cached canvas copy of the sheet
   and the mark goes near-black on anything light (perceived luminance above
   0.5) and white on anything dark. */
const plusEl = document.getElementById('plusCursor');
const sheetPixels = new Map();      // sheet src -> its small canvas, newest kept
const PIXEL_CACHE = 8;
const PIXEL_MAX = 900;              // the sampling copy's long side, in pixels
let plusOn = false;
let plusRaf = 0;
let plusX = 0;
let plusY = 0;
let plusSheet = null;

// a small canvas copy of one sheet, made once and re-used while it is in reach
function sheetCanvas(img) {
  const key = img.currentSrc || img.src;
  const held = sheetPixels.get(key);
  if (held) {
    sheetPixels.delete(key);      // refresh its place in the small cache
    sheetPixels.set(key, held);
    return held;
  }
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return null;      // not decoded yet
  const scale = Math.min(1, PIXEL_MAX / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  // the sheets are JPEGs, but a PNG may carry transparency: paper first
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  try { ctx.drawImage(img, 0, 0, canvas.width, canvas.height); }
  catch (err) { return null; }
  const entry = { canvas, ctx };
  sheetPixels.set(key, entry);
  while (sheetPixels.size > PIXEL_CACHE) sheetPixels.delete(sheetPixels.keys().next().value);
  return entry;
}

// the RGB right under the pointer, following how the sheet sits in its box
function pixelUnder(img, clientX, clientY) {
  const entry = sheetCanvas(img);
  if (!entry) return null;
  const rect = img.getBoundingClientRect();
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  if (!nw || !nh || !rect.width || !rect.height) return null;
  let boxW = rect.width;
  let boxH = rect.height;
  let offX = 0;
  let offY = 0;
  const fit = getComputedStyle(img).objectFit || 'fill';
  if (fit === 'contain' || fit === 'scale-down') {
    const s = Math.min(rect.width / nw, rect.height / nh);
    boxW = nw * s;
    boxH = nh * s;
    offX = (rect.width - boxW) / 2;
    offY = (rect.height - boxH) / 2;
  } else if (fit === 'cover') {
    const s = Math.max(rect.width / nw, rect.height / nh);
    boxW = nw * s;
    boxH = nh * s;
    offX = (rect.width - boxW) / 2;
    offY = (rect.height - boxH) / 2;
  }
  const u = (clientX - rect.left - offX) / boxW;
  const v = (clientY - rect.top - offY) / boxH;
  if (u < 0 || u > 1 || v < 0 || v > 1) return null;
  const px = Math.min(entry.canvas.width - 1, Math.max(0, Math.floor(u * entry.canvas.width)));
  const py = Math.min(entry.canvas.height - 1, Math.max(0, Math.floor(v * entry.canvas.height)));
  try { return entry.ctx.getImageData(px, py, 1, 1).data; }
  catch (err) { return null; }
}

// near-black on light paper, white on a dark image; black until it can read
function plusColour(img, clientX, clientY) {
  const d = pixelUnder(img, clientX, clientY);
  if (!d) return 'rgba(0, 0, 0, 0.9)';
  const L = (0.299 * d[0] + 0.587 * d[1] + 0.114 * d[2]) / 255;
  return L > 0.5 ? 'rgba(0, 0, 0, 0.9)' : '#ffffff';
}

function placePlus() {
  plusEl.style.transform = 'translate3d(' + plusX + 'px,' + plusY + 'px,0)';
  if (plusSheet) plusEl.style.color = plusColour(plusSheet, plusX, plusY);
  if (!plusOn) { plusOn = true; plusEl.classList.add('on'); }
}

/* out of the way the moment the pointer leaves a sheet, the column scrolls
   under it, the window loses the pointer, a sheet is enlarged, or the project
   closes */
function hidePlus() {
  if (plusRaf) { cancelAnimationFrame(plusRaf); plusRaf = 0; }
  plusSheet = null;
  plusOn = false;
  plusEl.classList.remove('on');
}

dDrawings.addEventListener('pointermove', e => {
  if (!finePointer.matches) return;
  const img = e.target.closest('img.sheet');
  if (!img) { hidePlus(); return; }
  plusSheet = img;
  plusX = e.clientX;
  plusY = e.clientY;
  if (plusRaf) return;
  plusRaf = requestAnimationFrame(() => {
    plusRaf = 0;
    if (plusSheet) placePlus();
  });
});
dDrawings.addEventListener('pointerleave', hidePlus);
dDrawings.addEventListener('scroll', hidePlus, { passive: true });
window.addEventListener('blur', hidePlus);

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

/* ---------- analytics: a page_view for each view the page moves to ---------- */
/* gtag('config', 'G-P2RVY5YY0W') in index.html already sends the page_view of
   the landing view (hash included), so only the views reached afterwards are
   sent from here: a project opened from its hash, the CV, and the works list
   they return to. The last path sent is kept, so one move that fires both
   popstate and hashchange, or a tab pressed while already open, is sent once. */
let lastViewPath = null;
let analyticsStarted = false;

/* The same exclusion index.html applies to the landing view: ?ignore_ga=1
   sets the stored ga_ignore=1 switch, ?ignore_ga=0 clears it, and a stored
   ga_ignore=1, a ?me=1 URL or an automated browser (navigator.webdriver) keeps
   the visit out of GA4. */
function gaExcludedNow() {
  let excluded = false;
  try {
    const params = new URLSearchParams(window.location.search);
    const ignore = params.get('ignore_ga');
    if (ignore === '1') {
      try { localStorage.setItem('ga_ignore', '1'); } catch (_) {}
      excluded = true;
    } else if (ignore === '0') {
      try { localStorage.removeItem('ga_ignore'); } catch (_) {}
    }
    if (!excluded) {
      let stored = null;
      try { stored = localStorage.getItem('ga_ignore'); } catch (_) {}
      if (stored === '1') excluded = true;
    }
    if (params.get('me') === '1') excluded = true;
    if (navigator.webdriver === true) excluded = true;
  } catch (_) {}
  if (excluded) window['ga-disable-G-P2RVY5YY0W'] = true;
  return excluded;
}

function currentView() {
  if (detail.classList.contains('open') && currentSlug && PROJECTS[currentSlug]) {
    const p = PROJECTS[currentSlug];
    return {
      path: window.location.pathname + '#' + currentSlug,
      title: (p.title || 'work') + ' — seokhyeon kwon',
      location: window.location.href
    };
  }
  if (aboutPage.classList.contains('active')) {
    return {
      path: window.location.pathname + '#about',
      title: 'seokhyeon kwon — about',
      location: window.location.href.split('#')[0] + '#about'
    };
  }
  return {
    path: window.location.pathname,
    title: document.title,
    location: window.location.href.split('#')[0]
  };
}

function trackCurrentView() {
  if (!analyticsStarted) return;
  const view = currentView();
  if (view.path === lastViewPath) return;
  lastViewPath = view.path;
  if (gaExcludedNow()) return;
  if (typeof window.gtag !== 'function') return;
  window.gtag('event', 'page_view', {
    page_title: view.title,
    page_location: view.location,
    page_path: view.path
  });
}

/* ---------- start: read projects.json, build the page, take the route ---------- */
/* The feed and the project view are built from the file, so the page is held
   back for the moment the read takes: no flash of an empty list, and an
   address such as #rimowa opens straight onto its project. */
async function boot() {
  document.body.style.opacity = '0';
  try {
    const res = await fetch('projects.json?v=20261226a', { cache: 'no-cache' });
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
    /* gtag('config') counts the landing page as the bare path — it drops the
       hash — so only a landing that opened a project straight from its
       address (…/#rimowa) is sent here. A landing on the works list is
       already counted and remembered, so the first move is the first sent. */
    if (!analyticsStarted) {
      analyticsStarted = true;
      lastViewPath = window.location.pathname;
      trackCurrentView();
    }
  }
}
boot();
