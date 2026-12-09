// Static-page logic: fills in your name, builds the filterable work grid and lightbox.
import { ARTIST, ARTWORKS, APPAREL, SCREENS } from './artworks.js';
import { makePlaceholder, makeGarment } from './placeholder.js';

document.querySelectorAll('[data-artist="name"]').forEach((el) => (el.textContent = ARTIST.name));
document.querySelectorAll('[data-artist="tagline"]').forEach((el) => (el.textContent = ARTIST.tagline));
document.title = `${ARTIST.name} — Portfolio`;
document.getElementById('year').textContent = new Date().getFullYear();

const grid = document.getElementById('work-grid');
const lightbox = document.getElementById('lightbox');
const isVideo = (src) => /\.(mp4|webm|mov)$/i.test(src || '');
const toURL = (canvas, type = 'image/jpeg') => canvas.toDataURL(type, 0.85);

const items = [
  ...ARTWORKS.map((a, i) => ({ ...a, cat: 'art', label: a.medium, fallback: () => toURL(makePlaceholder(i)) })),
  ...APPAREL.map((a, i) => ({ ...a, idx: i, cat: 'apparel', label: a.medium, fallback: () => toURL(makeGarment(a, i), 'image/png') })),
  ...SCREENS.map((a, i) => ({ ...a, cat: 'digital', label: a.medium, fallback: () => toURL(makePlaceholder(60 + i)) })),
];

for (const item of items) {
  const el = document.createElement('button');
  el.className = `work-item is-${item.cat}`;
  el.type = 'button';
  el.dataset.cat = item.cat;

  let media;
  if (isVideo(item.src)) {
    media = document.createElement('video');
    Object.assign(media, { src: item.src, muted: true, loop: true, autoplay: true, playsInline: true });
  } else {
    media = document.createElement('img');
    // Apparel `src` is the print graphic, so the grid shows the garment mockup instead.
    // Code sketches can't be an <img>: they show their `cover` still instead.
    const still = /\.js$/i.test(item.src || '') ? item.cover : item.src;
    media.src = item.cat === 'apparel' || !still ? item.fallback() : still;
    media.alt = item.title;
    media.loading = 'lazy';
    media.onerror = () => { media.onerror = null; media.src = item.fallback(); };
    if (item.cat === 'apparel' && item.src) {
      const print = new Image();
      print.onload = () => { media.src = toURL(makeGarment(item, item.idx, print), 'image/png'); };
      print.src = item.src;
    }
  }

  const meta = document.createElement('span');
  meta.className = 'work-meta';
  meta.innerHTML = '<strong></strong><em></em>';
  meta.querySelector('strong').textContent = item.title;
  meta.querySelector('em').textContent = { art: 'Art', apparel: 'Apparel', digital: 'Digital' }[item.cat];

  el.append(media, meta);
  el.addEventListener('click', () => openLightbox(item, media));
  grid.append(el);
}

// Filters
// Category cards act as shortcuts to the matching filter
document.querySelectorAll('[data-cat-filter]').forEach((card) => {
  card.addEventListener('click', () => {
    document.querySelector(`.filters button[data-filter="${card.dataset.catFilter}"]`)?.click();
    document.getElementById('work-grid').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

document.querySelectorAll('.filters button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filters button').forEach((b) => b.setAttribute('aria-pressed', b === btn));
    const f = btn.dataset.filter;
    grid.querySelectorAll('.work-item').forEach((el) => { el.hidden = f !== 'all' && el.dataset.cat !== f; });
  });
});

function openLightbox(item, media) {
  const img = lightbox.querySelector('img');
  const video = lightbox.querySelector('video');
  const vid = media.tagName === 'VIDEO';
  img.hidden = vid;
  video.hidden = !vid;
  if (vid) { video.src = media.src; video.play().catch(() => {}); }
  else { img.src = media.src; img.alt = item.title; }
  lightbox.querySelector('h3').textContent = item.title;
  lightbox.querySelector('.meta').textContent = [item.year, item.label].filter(Boolean).join(' · ');
  lightbox.querySelector('p').textContent = item.description || '';
  lightbox.showModal();
}
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox || e.target.closest('.close')) lightbox.close();
});
lightbox.addEventListener('close', () => lightbox.querySelector('video').pause());

// The About Polaroid swings from its tape when clicked (alternating directions)
const polaroid = document.querySelector('.polaroid');
let swingLeft = false;
polaroid?.addEventListener('click', () => {
  polaroid.classList.remove('swing', 'swing-left');
  void polaroid.offsetWidth; // restart the animation
  polaroid.classList.add('swing');
  polaroid.classList.toggle('swing-left', (swingLeft = !swingLeft));
});
polaroid?.addEventListener('animationend', () => polaroid.classList.remove('swing', 'swing-left'));
