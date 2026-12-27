(() => {
  const projects = window.portfolioProjects;
  const grid = document.querySelector('#portfolio-grid');
  const listing = document.querySelector('#portfolio-view');
  const projectView = document.querySelector('#project-view');
  const projectNavigation = document.querySelector('.project-navigation');
  const previousProjectLink = projectNavigation.querySelector('.project-step-previous');
  const nextProjectLink = projectNavigation.querySelector('.project-step-next');
  const contactView = document.querySelector('#contact-view');
  const aboutView = document.querySelector('#about-view');
  let aboutReturnHash = '#home';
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
    hoverVideo.remove();
  }
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  function preview(project, card) {
    if (!canHover.matches) return;
    stopPreview();
    activeCard = card;
    if (!project.backgroundVideo && project.youtubeId && !motion.matches && location.protocol !== 'file:') {
      previewTimer = setTimeout(() => {
        if (activeCard !== card || document.body.dataset.view !== 'cases') return;
        youtubePreview = youtubeFrame(project, true);
        youtubePreview.className = 'case-youtube-preview';
        card.append(youtubePreview);
      }, 220);
      return;
    }
    if (!project.backgroundVideo || motion.matches) return;
    if (hoverVideo.getAttribute('src') !== project.backgroundVideo) hoverVideo.src = project.backgroundVideo;
    hoverVideo.currentTime = 0;
    card.append(hoverVideo);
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
    if (index > 1 && window.matchMedia('(max-width: 640px)').matches) image.loading = 'lazy';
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
    const mobile = window.innerWidth <= 1100;
    if (project.video && (!mobile || !motion.matches)) {
      const video = document.createElement('video');
      video.defaultMuted = true;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.autoplay = !motion.matches;
      video.controls = false;
      video.preload = 'metadata';
      video.setAttribute('aria-label', project.title + ' — teaser');

      if (mobile) {
        // Keep native play controls out of view until playback actually starts.
        const cover = document.createElement('img');
        cover.src = project.image;
        cover.alt = project.title;
        media.append(cover);
        const useLoop = () => {
          if (!media.contains(video) || projectView.inert) return;
          video.remove();
          video.pause();
          if (motion.matches) return;
          cover.addEventListener('error', () => { cover.src = project.image; }, { once: true });
          cover.src = project.video.replace(/\.mp4$/, '.webp?v=720p2');
        };
        video.addEventListener('error', useLoop, { once: true });
        video.addEventListener('playing', () => { video.style.opacity = '1'; });
        // Some mobile browsers defer play() instead of rejecting it.
        setTimeout(() => {
          if (video.paused && !video.currentTime && !document.hidden) useLoop();
        }, 1800);
        video.src = project.video;
        media.append(video);
        video.play().catch(useLoop);
      } else {
        video.poster = project.image;
        video.src = project.video;
        media.append(video);
        if (!motion.matches) video.play().catch(() => {});
      }
    } else {
      const image = document.createElement('img');
      image.src = project.image;
      image.alt = project.title;
      media.append(image);
    }
    if (project.youtubeId) {
      const source = document.createElement('a');
      source.className = 'youtube-source';
      source.href = 'https://www.youtube.com/watch?v=' + project.youtubeId;
      source.textContent = 'Watch now ↗';
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      media.append(source);
    }
    document.querySelector('#project-title').textContent = project.title;
    const lead = document.querySelector('#project-lead');
    lead.replaceChildren();
    const leadWords = project.lead.trim().split(/\s+/).filter(Boolean);
    const split = Math.ceil(leadWords.length / 2);
    for (const words of [leadWords.slice(0, split), leadWords.slice(split)]) {
      if (!words.length) continue;
      const line = document.createElement('span');
      line.className = 'project-lead-line';
      line.textContent = words.join(' ');
      lead.append(line);
    }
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
  let slideAnimation = null;
  let requestedSlide = null;

  function stepProject(direction) {
    const current = projects.findIndex((entry) => entry.id === projectView.dataset.project);
    if (current < 0 || projects.length < 2) return;
    const target = projects[(current + direction + projects.length) % projects.length];
    const hash = `#project/${target.id}`;
    requestedSlide = { hash, direction };
    window.location.hash = hash;
  }

  let swipe = null;
  panel.addEventListener('touchstart', (event) => {
    swipe = null;
    if (event.touches.length !== 1 || window.innerWidth > 1100 ||
        projectView.inert || projectNavigation.inert || event.target.closest('a, button')) return;
    const { clientX: x, clientY: y } = event.touches[0];
    // Leave edge gestures to the browser.
    if (x > 24 && x < window.innerWidth - 24) swipe = { x, y, route: routeVersion };
  }, { passive: true });
  panel.addEventListener('touchcancel', () => { swipe = null; });
  panel.addEventListener('touchend', (event) => {
    const start = swipe;
    swipe = null;
    if (!start || event.touches.length || start.route !== routeVersion ||
        projectView.inert || projectNavigation.inert || document.querySelector('.navigation.is-open, dialog[open]')) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    stepProject(dx < 0 ? 1 : -1);
  }, { passive: true });
  [[previousProjectLink, -1], [nextProjectLink, 1]].forEach(([link, direction]) => {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      requestedSlide = { hash: link.hash, direction };
    });
  });
  async function route() {
    stopSmoothScroll();
    const version = ++routeVersion;
    slideAnimation?.cancel();
    projectView.classList.remove('is-switching');
    projectNavigation.inert = false;
    const hash = window.location.hash;
    const project = projects.find((entry) => hash === `#project/${entry.id}`);
    const view = project ? 'project' : hash === '#about' ? 'about' : hash === '#contact' ? 'contact' : hash === '#cases' || hash.startsWith('#project/') ? 'cases' : 'home';
    if (view === 'about' && lastView !== 'about') {
      aboutReturnHash = lastView === 'project' ? `#project/${projectView.dataset.project}` : lastView === 'contact' ? '#contact' : lastView === 'cases' ? '#cases' : '#home';
    }
    if (view === 'contact' && lastView !== 'contact') {
      contactReturnHash = lastView === 'project' ? `#project/${projectView.dataset.project}` : lastView === 'cases' ? '#cases' : '#home';
    }
    const outgoingView = lastView === 'project' ? projectView : lastView === 'contact' ? contactView : lastView === 'about' ? aboutView : null;
    const currentIndex = projects.findIndex((entry) => entry.id === projectView.dataset.project);
    const slideProject = lastView === 'project' && project && project.id !== projectView.dataset.project && !motion.matches;
    const slideDirection = requestedSlide?.hash === hash ? requestedSlide.direction : projects.indexOf(project) > currentIndex ? 1 : -1;
    requestedSlide = null;
    const shell = projectView.querySelector('.project-shell');
    if (slideProject) {
      setMenuOpen(false);
      media.querySelector('video')?.pause();
      projectView.classList.add('is-switching');
      projectView.inert = true;
      projectNavigation.inert = true;
      slideAnimation = shell.animate([
        { transform: 'translateX(0)' },
        { transform: `translateX(${-slideDirection * 100}vw)` }
      ], { duration: 420, easing: 'cubic-bezier(.55, 0, .85, .4)', fill: 'forwards' });
      await slideAnimation.finished.catch(() => {});
      if (version !== routeVersion) return;
    } else if (outgoingView && !motion.matches) {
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
    aboutView.classList.remove('is-closing');
    aboutView.inert = false;
    const previousProject = projectView.dataset.project;
    if (lastView === 'cases') galleryScroll = window.scrollY;
    stopPreview();
    media.querySelector('video')?.pause();
    media.replaceChildren();
    resetGridMotion();
    setMenuOpen(false);
    document.body.dataset.view = view;
    aboutView.hidden = view !== 'about';
    const aboutLink = document.querySelector('.menu-link[href="#about"]');
    if (view === 'about') aboutLink.setAttribute('aria-current', 'page');
    else aboutLink.removeAttribute('aria-current');
    listing.hidden = view !== 'cases';
    projectView.hidden = view !== 'project';
    if (view !== 'project') projectView.classList.remove('has-slid');
    projectNavigation.hidden = view !== 'project';
    const projectIndex = projects.indexOf(project);
    if (view === 'project') {
      const counter = projectNavigation.querySelector('.project-counter');
      counter.textContent = `${projectIndex + 1}/${projects.length}`;
      counter.setAttribute('aria-label', `Project ${projectIndex + 1} of ${projects.length}`);
    }
    [[previousProjectLink, projects[(projectIndex - 1 + projects.length) % projects.length], 'Previous'], [nextProjectLink, projects[(projectIndex + 1) % projects.length], 'Next']].forEach(([link, target, direction]) => {
      link.hidden = view !== 'project' || !target;
      if (target && view === 'project') {
        link.href = `#project/${target.id}`;
        link.setAttribute('aria-label', `${direction} project: ${target.title}`);
      } else link.removeAttribute('href');
    });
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
    if (view === 'about') {
      document.title = 'About — César Reynaux — Audiovisual Strategist';
      window.scrollTo(0, 0);
      if (!firstRoute) aboutView.querySelector('.about-panel').focus({ preventScroll: true });
    } else if (view === 'contact') {
      document.title = 'Contact — César Reynaux — Audiovisual Strategist';
      contactView.querySelector('.contact-panel').scrollTop = 0;
      window.scrollTo(0, 0);
      if (!firstRoute) document.querySelector('#contact-title').focus({ preventScroll: true });
    } else if (project) {
      projectView.dataset.project = project.id;
      renderProject(project);
      document.title = `${project.title} — César Reynaux — Audiovisual Strategist`;
      window.scrollTo(0, 0);
      if (!firstRoute) document.querySelector('#project-title').focus({ preventScroll: true });
    } else if (view === 'cases') {
      document.title = 'Cases — César Reynaux — Audiovisual Strategist';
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
      document.title = 'César Reynaux — Audiovisual Strategist';
      window.scrollTo(0, 0);
    }
    lastView = view;
    firstRoute = false;
    if (slideProject) {
      slideAnimation.cancel();
      slideAnimation = shell.animate([
        { transform: `translateX(${slideDirection * 100}vw)` },
        { transform: 'translateX(0)' }
      ], { duration: 520, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'both' });
      await slideAnimation.finished.catch(() => {});
      if (version !== routeVersion) return;
      slideAnimation.cancel();
      slideAnimation = null;
      projectView.classList.add('has-slid');
      projectView.classList.remove('is-switching');
      projectNavigation.inert = false;
    }
  }
  [projectView, contactView].forEach((overlay) => {
    let startedOutsidePanel = false;
    overlay.addEventListener('pointerdown', (event) => {
      if (overlay === contactView && !window.matchMedia('(max-width: 1100px)').matches) return;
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
    if (document.body.dataset.view === 'about') window.location.hash = aboutReturnHash;
  });
  window.addEventListener('hashchange', route);
  route();
})();
