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

  // 4. Expandable Project Accordion (Single-open behavior)
  const projectItems = document.querySelectorAll('.project-item');

  function setProjectOpen(item, isOpen) {
    item.classList.toggle('is-open', isOpen);
    const header = item.querySelector('.project-header');
    const toggleBtn = item.querySelector('.project-toggle-btn');
    if (header) header.setAttribute('aria-expanded', String(isOpen));
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(isOpen));
  }

  projectItems.forEach((item) => {
    const header = item.querySelector('.project-header');
    const closeBtn = item.querySelector('.project-close-btn');
    const actionLinks = item.querySelectorAll('.project-link-btn');

    actionLinks.forEach((link) => {
      link.addEventListener('click', (e) => e.stopPropagation());
    });

    function toggleThisProject() {
      const willOpen = !item.classList.contains('is-open');
      projectItems.forEach((other) => {
        if (other !== item) setProjectOpen(other, false);
      });
      setProjectOpen(item, willOpen);
    }

    if (header) {
      header.addEventListener('click', toggleThisProject);
      header.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleThisProject();
        }
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setProjectOpen(item, false);
      });
    }
  });
});
