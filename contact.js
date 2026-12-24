// Fill these with the real contact details when they are ready.
window.siteContact = {
  email: 'cesareynaux@gmail.com',
  instagram: 'https://www.instagram.com/cesareynaux/',
  linkedin: 'https://www.linkedin.com/in/cesareynaux/',
  youtube: 'https://www.youtube.com/channel/UC39AuNtn1TUhpCw-_S9PR5w'
};

(() => {
  const details = window.siteContact;
  const email = document.querySelector('#contact-email');
  const copy = document.querySelector('#contact-copy');
  const status = document.querySelector('#contact-status');
  if (details.email) {
    email.textContent = details.email;
    email.href = `mailto:${details.email}`;
    email.removeAttribute('aria-disabled');
    document.querySelector('[data-home-email]').href = email.href;
    copy.disabled = false;
  }
  document.querySelectorAll('[data-social]').forEach((link) => {
    const url = details[link.dataset.social];
    if (!url || !/^https:\/\//i.test(url)) return;
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.removeAttribute('aria-disabled');
  });
  let statusTimer;
  copy.addEventListener('click', async () => {
    if (!details.email) return;
    clearTimeout(statusTimer);
    try {
      await navigator.clipboard.writeText(details.email);
      status.textContent = 'Email copied.';
    } catch {
      status.textContent = 'Could not copy. Please use the email link.';
    }
    animateStatus();
    statusTimer = setTimeout(() => { status.textContent = ''; }, 2500);
  });

  const content = document.querySelector('.contact-content');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const targets = [...content.querySelectorAll('.contact-eyebrow, #contact-title, .contact-introduction, .contact-email, .contact-copy, .contact-socials a')];
  const groups = [];
  let frame;
  function prepareText(element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      if (/[a-z]/i.test(walker.currentNode.textContent)) nodes.push(walker.currentNode);
    }
    return nodes.map((node) => {
      const text = node.textContent;
      const wrapper = document.createElement('span');
      wrapper.className = 'contact-offset-text';
      const original = document.createElement('span');
      original.className = 'contact-offset-original';
      original.textContent = text;
      const animated = document.createElement('span');
      animated.className = 'contact-offset-animated';
      animated.setAttribute('aria-hidden', 'true');
      animated.textContent = text;
      wrapper.append(original, animated);
      node.replaceWith(wrapper);
      return { animated, text };
    });
  }
  targets.forEach((element) => groups.push(prepareText(element)));
  function restoreText() {
    cancelAnimationFrame(frame);
    groups.flat().forEach(({ animated, text }) => { animated.textContent = text; });
  }
  function offsetText(text, elapsed) {
    const duration = 450;
    const stagger = Math.min(20, 200 / Math.max(1, text.length - 1));
    return [...text].map((letter, index) => {
      if (!/[a-z]/i.test(letter)) return letter;
      const progress = Math.min(1, Math.max(0, (elapsed - index * stagger) / (duration - (text.length - 1) * stagger)));
      const offset = Math.ceil(16 * (1 - progress) ** 2);
      const base = letter === letter.toLowerCase() ? 97 : 65;
      return String.fromCharCode(base + (letter.charCodeAt(0) - base + offset) % 26);
    }).join('');
  }
  function animateText() {
    restoreText();
    if (motion.matches) return;
    const start = performance.now();
    const tick = (now) => {
      groups.forEach((records, groupIndex) => {
        const elapsed = now - start - groupIndex * 50;
        if (elapsed < 0) return;
        records.forEach(({ animated, text }) => { animated.textContent = offsetText(text, elapsed); });
      });
      if (now - start < 450 + (groups.length - 1) * 50) frame = requestAnimationFrame(tick);
      else restoreText();
    };
    frame = requestAnimationFrame(tick);
  }
  // Status messages use the same effect without changing the live region's real text.
  let statusFrame;
  function animateStatus() {
    cancelAnimationFrame(statusFrame);
    if (motion.matches || !status.textContent) return;
    const records = prepareText(status);
    const start = performance.now();
    const tick = (now) => {
      records.forEach(({ animated, text }) => { animated.textContent = offsetText(text, now - start); });
      if (now - start < 450) statusFrame = requestAnimationFrame(tick);
      else records.forEach(({ animated, text }) => { animated.textContent = text; });
    };
    statusFrame = requestAnimationFrame(tick);
  }
  content.addEventListener('animationstart', (event) => {
    if (event.target === content && event.animationName === 'enter') animateText();
  });
  motion.addEventListener('change', () => {
    restoreText();
    cancelAnimationFrame(statusFrame);
    status.querySelectorAll('.contact-offset-animated').forEach((span) => { span.textContent = span.previousElementSibling.textContent; });
  });
  window.addEventListener('hashchange', () => {
    if (window.location.hash !== '#contact') { restoreText(); cancelAnimationFrame(statusFrame); }
  });
})();