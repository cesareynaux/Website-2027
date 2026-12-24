const cases = document.querySelector('.cases');
document.addEventListener('pointerdown', (event) => {
  if (!cases.contains(event.target)) cases.classList.remove('is-open');
});
const dialog = document.querySelector('dialog');
const navigation = document.querySelector('.navigation');
const menuToggle = document.querySelector('.menu-toggle');
const menu = document.querySelector('.menu');
function setMenuOpen(open) {
  navigation.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menu.inert = !open;
  if (!open) cases.classList.remove('is-open');
}
menuToggle.addEventListener('click', () => setMenuOpen(!navigation.classList.contains('is-open')));
document.addEventListener('pointerdown', (event) => {
  if (!navigation.contains(event.target)) setMenuOpen(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
    setMenuOpen(false);
    menuToggle.focus();
  }
});
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && dialog.open && !navigation.classList.contains('is-open')) dialog.close(); });

document.querySelectorAll('[data-section]').forEach((button) => {
  button.addEventListener('click', () => {
    dialog.querySelector('h1').textContent = button.getAttribute('aria-label') || button.textContent;
    setMenuOpen(false);
    dialog.show();
  });
});
dialog.addEventListener('close', () => setMenuOpen(false));
document.querySelector('.menu-backdrop').addEventListener('click', () => setMenuOpen(false));
window.addEventListener('hashchange', () => dialog.close());
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });

// Character Offset: cycle letters, then resolve from left to right.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('.menu-link').forEach((button, menuIndex) => {
  const label = button.textContent.trim();
  button.setAttribute('aria-label', label);
  const characters = [...label.toUpperCase()].map((letter) => {
    const slot = document.createElement('span');
    slot.className = 'character-slot';
    slot.setAttribute('aria-hidden', 'true');
    const original = document.createElement('span');
    original.className = 'character-original';
    original.textContent = letter === ' ' ? '\u00a0' : letter;
    const animated = document.createElement('span');
    animated.className = 'character-animated';
    animated.textContent = original.textContent;
    slot.append(original, animated);
    return { slot, animated, letter };
  });
  button.replaceChildren(...characters.map(({ slot }) => slot));
  let frame;
  const restore = () => {
    cancelAnimationFrame(frame);
    characters.forEach(({ animated, letter }) => {
      animated.textContent = letter === ' ' ? '\u00a0' : letter;
    });
  };
  const animate = (delay = 0) => {
    restore();
    if (reducedMotion.matches) return;
    const start = performance.now() + delay;
    const duration = 450;
    const tick = (now) => {
      const elapsed = now - start;
      if (elapsed < 0) { frame = requestAnimationFrame(tick); return; }
      characters.forEach(({ animated, letter }, index) => {
        if (letter === ' ') return;
        const progress = Math.min(1, Math.max(0, (elapsed - index * 20) / (duration - (characters.length - 1) * 20)));
        const offset = Math.ceil(16 * (1 - progress) ** 2);
        animated.textContent = String.fromCharCode(65 + (letter.charCodeAt(0) - 65 + offset) % 26);
      });
      if (elapsed < duration) frame = requestAnimationFrame(tick);
      else restore();
    };
    frame = requestAnimationFrame(tick);
  };
  reducedMotion.addEventListener('change', restore);
  menuToggle.addEventListener('click', () => {
    if (navigation.classList.contains('is-open')) animate(menuIndex * 50);
    else restore();
  });
});

const intro = document.querySelector('.loading-intro');
const backgroundVideo = document.querySelector('.home-video');
backgroundVideo.muted = true;
const mobileLayout = window.matchMedia('(max-width: 1100px)');
backgroundVideo.poster = mobileLayout.matches ? 'assets/home-mobile.jpg' : 'assets/wallpaper01.png';
if (!mobileLayout.matches) backgroundVideo.preload = 'auto';
backgroundVideo.addEventListener('error', () => { backgroundVideo.hidden = true; });
backgroundVideo.addEventListener('canplay', () => {
  if (introFinished && !reducedMotion.matches && (!document.body.dataset.view || document.body.dataset.view === 'home')) backgroundVideo.play().catch(() => {});
});
const loadingImage = intro.querySelector('img');
const frameDuration = (2 / 24) * 1000;
const repetitions = 2;
let sequenceFrame;
let introFinished = false;
function finishIntro() {
  if (introFinished) return;
  introFinished = true;
  cancelAnimationFrame(sequenceFrame);
  intro.classList.add('is-finished');
  document.body.classList.remove('video-loading');
  menuToggle.disabled = false;
  if (!reducedMotion.matches && (!document.body.dataset.view || document.body.dataset.view === 'home')) backgroundVideo.play().catch(() => {});
  document.dispatchEvent(new Event('intro-ready'));
}
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) { backgroundVideo.pause(); finishIntro(); }
  else if (introFinished && document.body.dataset.view === 'home') backgroundVideo.play().catch(() => {});
});
if (reducedMotion.matches) backgroundVideo.pause();
document.addEventListener('skip-intro', finishIntro);
if (reducedMotion.matches) finishIntro();
else {
  // Decode all original PNGs before starting so loading cannot interrupt the sequence.
  const frames = Array.from({ length: 11 }, (_, index) => {
    const image = new Image();
    image.src = `assets/loading/frame-${index}.png`;
    return image;
  });
  const wallpaper = new Image();
  wallpaper.src = backgroundVideo.poster;
  Promise.all([...frames.map((image) => image.decode()), wallpaper.decode()]).then(() => {
    if (introFinished) return;
    let start;
    let previousIndex = -1;
    const tick = (now) => {
      if (introFinished) return;
      start ??= now;
      const index = Math.floor((now - start) / frameDuration);
      if (index >= frames.length * repetitions) { finishIntro(); return; }
      if (index !== previousIndex) {
        loadingImage.src = frames[index % frames.length].src;
        previousIndex = index;
      }
      sequenceFrame = requestAnimationFrame(tick);
    };
    sequenceFrame = requestAnimationFrame(tick);
  }).catch(finishIntro);
}
