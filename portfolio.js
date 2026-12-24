(() => {
  const projects = window.portfolioProjects;
  const grid = document.querySelector('#portfolio-grid');
  const listing = document.querySelector('#portfolio-view');
  const projectView = document.querySelector('#project-view');
  const contactView = document.querySelector('#contact-view');
  let contactReturnHash = '#home';
  const media = document.querySelector('#project-media');
  const panel = document.querySelector('.project-panel');
  const hoverVideo = document.querySelector('.case-video');
  const homeVideo = document.querySelector('.home-video');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scrollFrame = null;
  let scrollTarget = null;
  function stopSmoothScroll() {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = null;
    scrollTarget = null;
  }
  panel.addEventListener('wheel', (event) => {
    if (motion.matches || event.ctrlKey || event.shiftKey || projectView.inert || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const maximum = Math.max(0, panel.scrollHeight - panel.clientHeight);
    if (!maximum) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? panel.clientHeight : 1;
    scrollTarget = Math.max(0, Math.min(maximum, (scrollTarget ?? panel.scrollTop) + event.deltaY * unit));
    if (scrollFrame !== null) return;
    let previousTime = performance.now();
    const tick = (now) => {
      const elapsed = Math.min(64, now - previousTime);
      previousTime = now;
      scrollTarget = Math.min(scrollTarget, Math.max(0, panel.scrollHeight - panel.clientHeight));
      const distance = scrollTarget - panel.scrollTop;
      if (Math.abs(distance) < 1) {
        panel.scrollTop = scrollTarget;
        stopSmoothScroll();
        return;
      }
      const step = Math.min(Math.abs(distance), Math.max(1, Math.abs(distance) * (1 - Math.exp(-elapsed / 90))));
      panel.scrollTop += Math.sign(distance) * step;
      scrollFrame = requestAnimationFrame(tick);
    };
    scrollFrame = requestAnimationFrame(tick);
  }, { passive: false });
  panel.addEventListener('pointerdown', stopSmoothScroll);
  panel.addEventListener('touchstart', stopSmoothScroll, { passive: true });
  panel.addEventListener('keydown', stopSmoothScroll);
  motion.addEventListener('change', stopSmoothScroll);
  let activeCard = null;
  let galleryScroll = 0;
  let lastView = null;
  let firstRoute = true;
  let movementFrame;
  let pointerX = 0;
  let pointerY = 0;
  function resetGridMotion() {
    cancelAnimationFrame(movementFrame);
    movementFrame = null;
    grid.style.removeProperty('--parallax-x');
    grid.style.removeProperty('--parallax-y');
  }
  document.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || motion.matches || document.body.dataset.view !== 'cases') return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (movementFrame) return;
    movementFrame = requestAnimationFrame(() => {
      movementFrame = null;
      const x = Math.max(-1, Math.min(1, pointerX / window.innerWidth * 2 - 1));
      const y = Math.max(-1, Math.min(1, pointerY / window.innerHeight * 2 - 1));
      grid.style.setProperty('--parallax-x', `${x * 12}px`);
      grid.style.setProperty('--parallax-y', `${y * 8}px`);
    });
  });
  document.documentElement.addEventListener('pointerleave', resetGridMotion);
  window.addEventListener('blur', resetGridMotion);
  window.addEventListener('resize', resetGridMotion);

  let previewTimer;
  let youtubePreview = null;
  function youtubeFrame(project, isPreview = false) {
    const frame = document.createElement('iframe');
    const params = new URLSearchParams({ playsinline: '1', rel: '0' });
    if (isPreview) {
      const start = project.previewStart || 0;
      Object.entries({ autoplay: '1', mute: '1', controls: '0', disablekb: '1', loop: '1', playlist: project.youtubeId, start: String(start), end: String(start + (project.previewDuration || 6)) }).forEach(([key, value]) => params.set(key, value));
      frame.tabIndex = -1;
      frame.setAttribute('aria-hidden', 'true');
    }
    frame.src = 'https://www.youtube-nocookie.com/embed/' + project.youtubeId + '?' + params;
    frame.title = project.title + (isPreview ? ' — preview' : ' — video');
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allowFullscreen = !isPreview;
    return frame;
  }
  function stopPreview() {
    clearTimeout(previewTimer);
    youtubePreview?.remove();
    youtubePreview = null;
    activeCard = null;
    hoverVideo.pause();
    hoverVideo.hidden = true;
  }
  function preview(project, card) {
    stopPreview();
    activeCard = card;
    if (project.youtubeId && !motion.matches) {
      previewTimer = setTimeout(() => {
        if (activeCard !== card || document.body.dataset.view !== 'cases') return;
        youtubePreview = youtubeFrame(project, true);
        youtubePreview.className = 'case-youtube-preview';
        document.querySelector('.home-background').append(youtubePreview);
      }, 220);
      return;
    }
    if (!project.backgroundVideo || motion.matches) return;
    if (hoverVideo.getAttribute('src') !== project.backgroundVideo) hoverVideo.src = project.backgroundVideo;
    hoverVideo.currentTime = 0;
    hoverVideo.hidden = false;
    hoverVideo.play().catch(() => { hoverVideo.hidden = true; });
  }
  hoverVideo.addEventListener('error', () => { hoverVideo.hidden = true; });
  motion.addEventListener('change', () => {
    if (motion.matches) { stopPreview(); resetGridMotion(); }
  });

  projects.forEach((project, index) => {
    const card = document.createElement('a');
    card.className = 'project-card';
    card.style.setProperty('--card-order', index);
    card.style.setProperty('--depth-x', [.55, 1.15, .75, 1.3, .9, .6, 1.05][index % 7]);
    card.style.setProperty('--depth-y', [1.1, .6, 1.25, .8, .55, 1.15, .85][index % 7]);
    card.style.setProperty('--motion-duration', `${480 + (index % 4) * 110}ms`);
    card.href = `#project/${project.id}`;
    card.setAttribute('aria-label', `Open ${project.title}`);
    card.dataset.project = project.id;
    const image = document.createElement('img');
    image.src = project.image;
    image.alt = '';
    image.width = 442;
    image.height = 241;
    image.decoding = 'async';
    const title = document.createElement('span');
    title.className = 'card-title';
    title.textContent = project.title;
    card.append(image, title);
    card.addEventListener('pointerenter', () => preview(project, card));
    card.addEventListener('pointerleave', () => { if (activeCard === card) stopPreview(); });
    card.addEventListener('focus', () => preview(project, card));
    card.addEventListener('blur', () => { if (activeCard === card) stopPreview(); });
    grid.append(card);
  });

  function renderProject(project) {
    stopSmoothScroll();
    panel.scrollTop = 0;
    media.replaceChildren();
    media.classList.toggle('has-youtube', Boolean(project.youtubeId));
    const element = project.youtubeId ? youtubeFrame(project) : document.createElement(project.video ? 'video' : 'img');
    if (project.youtubeId) {
      // Use the original hosted player; no video downloads are required.
    } else if (project.video) {
      element.src = project.video;
      element.poster = project.image;
      element.controls = true;
      element.playsInline = true;
      element.preload = 'metadata';
    } else {
      element.src = project.image;
      element.alt = project.title;
    }
    media.append(element);
    media.querySelector('.youtube-source')?.remove();
    if (project.youtubeId) {
      const source = document.createElement('a');
      source.className = 'youtube-source';
      source.href = 'https://www.youtube.com/watch?v=' + project.youtubeId;
      source.textContent = 'Watch on YouTube ↗';
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      media.append(source);
    }
    document.querySelector('#project-title').textContent = project.title;
    const lead = document.querySelector('#project-lead');
    lead.textContent = project.lead;
    lead.hidden = !project.lead;
    const description = document.querySelector('#project-description');
    description.replaceChildren();
    (project.paragraphs.length ? project.paragraphs : ['Project description coming soon.']).forEach((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      description.append(p);
    });
  }

  let routeVersion = 0;
  async function route() {
    stopSmoothScroll();
    const version = ++routeVersion;
    const hash = window.location.hash;
    const project = projects.find((entry) => hash === `#project/${entry.id}`);
    const view = project ? 'project' : hash === '#contact' ? 'contact' : hash === '#cases' || hash.startsWith('#project/') ? 'cases' : 'home';
    if (view === 'contact' && lastView !== 'contact') {
      contactReturnHash = lastView === 'project' ? `#project/${projectView.dataset.project}` : lastView === 'cases' ? '#cases' : '#home';
    }
    const outgoingView = lastView === 'project' ? projectView : lastView === 'contact' ? contactView : null;
    if (outgoingView && !motion.matches) {
      media.querySelector('video')?.pause();
      outgoingView.classList.add('is-closing');
      outgoingView.inert = true;
      await new Promise((resolve) => setTimeout(resolve, 480));
      if (version !== routeVersion) return;
    }
    projectView.classList.remove('is-closing');
    projectView.inert = false;
    contactView.classList.remove('is-closing');
    contactView.inert = false;
    const previousProject = projectView.dataset.project;
    if (lastView === 'cases') galleryScroll = window.scrollY;
    stopPreview();
    media.replaceChildren();
    resetGridMotion();
    media.querySelector('video')?.pause();
    setMenuOpen(false);
    document.body.dataset.view = view;
    listing.hidden = view !== 'cases';
    projectView.hidden = view !== 'project';
    contactView.hidden = view !== 'contact';
    const contactLink = document.querySelector('.menu-link[href="#contact"]');
    if (view === 'contact') contactLink.setAttribute('aria-current', 'page');
    else contactLink.removeAttribute('aria-current');
    if (view === 'cases' || view === 'project') cases.querySelector('a').setAttribute('aria-current', 'page');
    else cases.querySelector('a').removeAttribute('aria-current');
    if (view !== 'home') {
      homeVideo.pause();
      document.body.classList.add('internal-visited');
      document.dispatchEvent(new Event('skip-intro'));
    } else if (!document.body.classList.contains('video-loading') && !motion.matches) {
      homeVideo.play().catch(() => {});
    }
    if (view === 'contact') {
      document.title = 'Contact — CCC';
      contactView.querySelector('.contact-panel').scrollTop = 0;
      window.scrollTo(0, 0);
      if (!firstRoute) document.querySelector('#contact-title').focus({ preventScroll: true });
    } else if (project) {
      projectView.dataset.project = project.id;
      renderProject(project);
      document.title = `${project.title} — CCC`;
      window.scrollTo(0, 0);
      if (!firstRoute) document.querySelector('#project-title').focus({ preventScroll: true });
    } else if (view === 'cases') {
      document.title = 'Cases — CCC';
      window.scrollTo(0, lastView === 'project' ? galleryScroll : 0);
      if (!firstRoute) {
        const target = lastView === 'project' ? grid.querySelector(`[data-project="${previousProject}"]`) : document.querySelector('#portfolio-title');
        if (lastView === 'project' && target) {
          target.classList.add('is-restored-focus');
          target.addEventListener('blur', () => target.classList.remove('is-restored-focus'), { once: true });
        }
        target?.focus({ preventScroll: true });
      }
    } else {
      document.title = 'CCC — Portfolio';
      window.scrollTo(0, 0);
    }
    lastView = view;
    firstRoute = false;
  }
  [projectView].forEach((overlay) => {
    let startedOutsidePanel = false;
    overlay.addEventListener('pointerdown', (event) => {
      startedOutsidePanel = event.button === 0 && !event.target.closest('.project-panel, .project-close');
    });
    overlay.addEventListener('click', (event) => {
      if (startedOutsidePanel && !event.target.closest('.project-panel, .project-close')) window.location.hash = overlay === contactView ? contactReturnHash : 'cases';
      startedOutsidePanel = false;
    });
    overlay.addEventListener('pointercancel', () => { startedOutsidePanel = false; });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (document.body.dataset.view === 'project') window.location.hash = 'cases';
    if (document.body.dataset.view === 'contact') window.location.hash = contactReturnHash;
  });
  window.addEventListener('hashchange', route);
  route();
})();
