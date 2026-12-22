/**
 * Portfolio Interaction Engine
 * Handles sticky navbar scroll state, IntersectionObserver scroll-spy,
 * mobile drawer, and Tech Stack marquee auto-scroll + drag.
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Navbar Scroll Background (rAF-throttled passive listener) & Scroll Spy (IntersectionObserver)
  const navWrap = document.querySelector('.floating-nav-wrap');
  const navLinks = document.querySelectorAll('.nav-links .nav-item');
  const trackedSections = document.querySelectorAll('section[id]');

  function updateNavScrollState() {
    if (navWrap) {
      navWrap.classList.toggle('scrolled', window.scrollY > 20);
    }
  }

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(() => {
        updateNavScrollState();
        scrollTicking = false;
      });
    }
  }, { passive: true });
  updateNavScrollState();

  function setActiveNav(sectionId) {
    navLinks.forEach((link) => {
      const isMatch = link.getAttribute('href') === `#${sectionId}`;
      link.classList.toggle('active', isMatch);
    });
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const href = link.getAttribute('href') || '';
      if (href.startsWith('#')) {
        setActiveNav(href.slice(1));
      }
    });
  });

  if ('IntersectionObserver' in window && trackedSections.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveNav(entry.target.id);
        }
      });
    }, {
      rootMargin: '-35% 0px -45% 0px',
      threshold: 0
    });

    trackedSections.forEach((section) => sectionObserver.observe(section));
  }

  // 2. Mobile Drawer Navigation
  const menuBtn = document.getElementById('menuBtn');
  const closeDrawerBtn = document.getElementById('closeDrawerBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const drawerLinks = document.querySelectorAll('.mobile-nav-links a');

  function setDrawerOpen(isOpen) {
    if (!mobileDrawer) return;
    mobileDrawer.classList.toggle('open', isOpen);
    mobileDrawer.setAttribute('aria-hidden', String(!isOpen));
    if (menuBtn) menuBtn.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  if (menuBtn && mobileDrawer) {
    menuBtn.addEventListener('click', () => setDrawerOpen(true));
    if (closeDrawerBtn) {
      closeDrawerBtn.addEventListener('click', () => setDrawerOpen(false));
    }
    drawerLinks.forEach((link) => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mobileDrawer.classList.contains('open')) {
        setDrawerOpen(false);
      }
    });
  }

  // 3. Tech Stack Marquee: Cached-width 60fps Auto-Scroll + Mouse/Touch Drag
  const marqueeViewport = document.querySelector('.marquee-viewport');
  const marqueeTrack = document.querySelector('.marquee-track');

  if (marqueeViewport && marqueeTrack) {
    marqueeTrack.style.animation = 'none';

    let halfWidth = marqueeTrack.scrollWidth / 2;
    let offsetX = 0;
    let isHovered = false;
    let isDragging = false;
    let isInView = true;
    let startX = 0;
    let dragStartOffset = 0;
    let lastTime = performance.now();
    const speedPxPerSec = 52;

    function updateHalfWidth() {
      halfWidth = marqueeTrack.scrollWidth / 2;
      offsetX = wrapOffset(offsetX);
    }

    function wrapOffset(x) {
      if (!halfWidth) return x;
      let wrapped = x % halfWidth;
      if (wrapped > 0) wrapped -= halfWidth;
      return wrapped;
    }

    window.addEventListener('resize', updateHalfWidth, { passive: true });

    if ('IntersectionObserver' in window) {
      const marqueeObserver = new IntersectionObserver((entries) => {
        isInView = entries[0].isIntersecting;
        if (isInView) {
          lastTime = performance.now();
        }
      }, { threshold: 0 });
      marqueeObserver.observe(marqueeViewport);
    }

    function tick(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (isInView && !isHovered && !isDragging) {
        offsetX = wrapOffset(offsetX - speedPxPerSec * dt);
        marqueeTrack.style.transform = `translate3d(${offsetX}px, 0, 0)`;
      }

      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);

    marqueeViewport.addEventListener('mouseenter', () => {
      isHovered = true;
    });

    marqueeViewport.addEventListener('mouseleave', () => {
      isHovered = false;
    });

    marqueeViewport.addEventListener('pointerdown', (e) => {
      isDragging = true;
      startX = e.clientX;
      dragStartOffset = offsetX;
      marqueeViewport.classList.add('is-dragging');
      marqueeViewport.setPointerCapture(e.pointerId);
    });

    marqueeViewport.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const deltaX = e.clientX - startX;
      offsetX = wrapOffset(dragStartOffset + deltaX);
      marqueeTrack.style.transform = `translate3d(${offsetX}px, 0, 0)`;
    });

    function endDrag(e) {
      if (!isDragging) return;
      isDragging = false;
      marqueeViewport.classList.remove('is-dragging');
      if (e && marqueeViewport.hasPointerCapture(e.pointerId)) {
        marqueeViewport.releasePointerCapture(e.pointerId);
      }
    }

    marqueeViewport.addEventListener('pointerup', endDrag);
    marqueeViewport.addEventListener('pointercancel', endDrag);
  }

  // 4. Project Detail Slide-Over Drawer
  const projectItems = document.querySelectorAll('.project-item');
  const drawer = document.getElementById('projectDrawer');
  const drawerBackdrop = document.getElementById('projectDrawerBackdrop');
  const drawerCloseBtn = document.getElementById('projectDrawerClose');
  const drawerCaption = document.getElementById('drawerCaption');
  const drawerTitle = document.getElementById('drawerTitle');
  const drawerContent = document.getElementById('drawerContent');
  const drawerFooter = drawer ? drawer.querySelector('.project-drawer-footer') : null;
  const drawerLiveBtn = document.getElementById('drawerLiveBtn');
  const drawerGithubBtn = document.getElementById('drawerGithubBtn');
  let lastTrigger = null;

  function openProjectDrawer(item, trigger) {
    if (!drawer || !drawerBackdrop) return;
    const source = item.querySelector('.project-detail-source');
    if (source) {
      const captionEl = source.querySelector('.detail-caption');
      const titleEl = source.querySelector('.detail-title');
      const paragraphsEl = source.querySelector('.detail-paragraphs');
      const liveLinkEl = source.querySelector('.detail-live-link');
      const githubLinkEl = source.querySelector('.detail-github-link');

      if (drawerCaption) drawerCaption.textContent = captionEl ? captionEl.textContent : 'PERSONAL PROJECT';
      if (drawerTitle) drawerTitle.textContent = titleEl ? titleEl.textContent : '';
      if (drawerContent) drawerContent.innerHTML = paragraphsEl ? paragraphsEl.innerHTML : '';

      const liveHref = liveLinkEl ? liveLinkEl.getAttribute('href') : '';
      const githubHref = githubLinkEl ? githubLinkEl.getAttribute('href') : '';

      if (drawerLiveBtn) {
        drawerLiveBtn.style.display = liveHref ? '' : 'none';
        if (liveHref) drawerLiveBtn.setAttribute('href', liveHref);
      }

      if (drawerGithubBtn) {
        drawerGithubBtn.style.display = githubHref ? '' : 'none';
        if (githubHref) drawerGithubBtn.setAttribute('href', githubHref);
      }

      if (drawerFooter) {
        drawerFooter.style.display = (liveHref || githubHref) ? '' : 'none';
      }
    }

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
      if (navWrap) navWrap.style.paddingRight = `${scrollbarWidth}px`;
    }

    lastTrigger = trigger || null;
    if (lastTrigger) lastTrigger.setAttribute('aria-expanded', 'true');
    drawerBackdrop.classList.add('is-open');
    drawerBackdrop.setAttribute('aria-hidden', 'false');
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (drawerCloseBtn) drawerCloseBtn.focus({ preventScroll: true });
  }

  function closeProjectDrawer() {
    if (!drawer || !drawerBackdrop || !drawer.classList.contains('is-open')) return;
    drawerBackdrop.classList.remove('is-open');
    drawerBackdrop.setAttribute('aria-hidden', 'true');
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    if (navWrap) navWrap.style.paddingRight = '';
    if (lastTrigger) {
      lastTrigger.setAttribute('aria-expanded', 'false');
      lastTrigger.focus({ preventScroll: true });
      lastTrigger = null;
    }
  }

  projectItems.forEach((item) => {
    const header = item.querySelector('.project-header');
    if (header) {
      header.addEventListener('click', () => openProjectDrawer(item, header));
      header.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProjectDrawer(item, header);
        }
      });
    }
  });

  if (drawerCloseBtn) {
    drawerCloseBtn.addEventListener('click', closeProjectDrawer);
  }
  if (drawerBackdrop) {
    drawerBackdrop.addEventListener('click', closeProjectDrawer);
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && drawer && drawer.classList.contains('is-open')) {
      closeProjectDrawer();
    }
  });
});
