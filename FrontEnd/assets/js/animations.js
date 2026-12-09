/* ==========================================================================
   UMKM Up - Animations Engine (Clean / Backend-Ready)
   1. Lenis               -> Smooth & light scroll on page + matching smooth scroll on sidebar
   2. GSAP + ScrollTrigger -> Chart bars & progress meters on scroll
   3. Motion One          -> Card entrance & hover interactions
   ========================================================================== */

(function () {
  const SCROLLABLE_CONTAINER_SELECTOR = '.tw, .chat';

  function syncLenisPreventAttr(el, includeTouch = false) {
    if (!el) return false;
    const canScroll = el.scrollHeight > el.clientHeight + 1;
    if (canScroll) {
      el.setAttribute('data-lenis-prevent', '');
      el.setAttribute('data-lenis-prevent-wheel', '');
      if (includeTouch) el.setAttribute('data-lenis-prevent-touch', '');
    } else {
      el.removeAttribute('data-lenis-prevent');
      el.removeAttribute('data-lenis-prevent-wheel');
      if (includeTouch) el.removeAttribute('data-lenis-prevent-touch');
    }
    return canScroll;
  }

  function createSmoothScrollController(el) {
    let targetScroll = el.scrollTop;
    let currentScroll = el.scrollTop;
    let lastScrollHeight = el.scrollHeight;
    let isAnimating = false;
    let lastWheelTime = 0;
    let lastTime = performance.now();

    function step(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
      targetScroll = Math.max(0, Math.min(maxScroll, targetScroll));

      const diff = targetScroll - currentScroll;
      if (Math.abs(diff) < 0.2) {
        currentScroll = targetScroll;
        el.scrollTop = currentScroll;
        isAnimating = false;
        return;
      }

      const factor = 1 - Math.exp(-10.5 * dt);
      currentScroll += diff * factor;
      el.scrollTop = currentScroll;

      requestAnimationFrame(step);
    }

    function startAnimation() {
      if (!isAnimating) {
        isAnimating = true;
        lastTime = performance.now();
        requestAnimationFrame(step);
      }
    }

    el.addEventListener(
      'scroll',
      () => {
        const recentWheel = performance.now() - lastWheelTime < 250;
        const deltaFromAnimated = Math.abs(el.scrollTop - currentScroll);
        const heightChanged = el.scrollHeight !== lastScrollHeight;
        if (heightChanged) {
          lastScrollHeight = el.scrollHeight;
        }
        if (!isAnimating || heightChanged || (!recentWheel && deltaFromAnimated > 4)) {
          currentScroll = el.scrollTop;
          targetScroll = el.scrollTop;
          isAnimating = false;
        }
      },
      { passive: true }
    );

    return {
      handleWheel(e) {
        const maxScroll = el.scrollHeight - el.clientHeight;
        if (maxScroll <= 1) return false;

        e.preventDefault();
        e.stopPropagation();

        lastWheelTime = performance.now();
        lastScrollHeight = el.scrollHeight;

        let delta = e.deltaY;
        if (e.deltaMode === 1) delta *= 16;
        else if (e.deltaMode === 2) delta *= el.clientHeight;

        if (!isAnimating) {
          currentScroll = el.scrollTop;
          targetScroll = el.scrollTop;
        }

        targetScroll = Math.max(0, Math.min(maxScroll, targetScroll + delta * 1.3));
        startAnimation();
        return true;
      }
    };
  }

  function initSidebarSmoothScroll(sidebarEl) {
    if (!sidebarEl || sidebarEl.dataset.smoothScrollBound) return;
    sidebarEl.dataset.smoothScrollBound = 'true';

    const updatePreventAttr = () => syncLenisPreventAttr(sidebarEl, true);
    updatePreventAttr();
    window.addEventListener('load', updatePreventAttr);
    window.addEventListener('resize', updatePreventAttr);

    const activeNav = sidebarEl.querySelector('.nav-item.active');
    if (activeNav) {
      activeNav.scrollIntoView({ block: 'nearest' });
    }

    const controller = createSmoothScrollController(sidebarEl);

    sidebarEl.addEventListener(
      'wheel',
      (e) => {
        updatePreventAttr();
        controller.handleWheel(e);
      },
      { passive: false }
    );
  }

  function syncContainerLenisAttrs() {
    document.querySelectorAll(SCROLLABLE_CONTAINER_SELECTOR).forEach((el) => syncLenisPreventAttr(el, false));
  }

  function initContainerSmoothScroll() {
    if (document.documentElement.dataset.umkmContainerScrollBound) return;
    document.documentElement.dataset.umkmContainerScrollBound = 'true';

    const controllers = new WeakMap();

    syncContainerLenisAttrs();
    window.addEventListener('load', syncContainerLenisAttrs);
    window.addEventListener('resize', syncContainerLenisAttrs);

    document.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey) return;

        const targetEl = e.target instanceof Element ? e.target : e.target?.parentElement;
        const container = targetEl?.closest?.(SCROLLABLE_CONTAINER_SELECTOR);
        if (!container) return;

        const canScrollY = syncLenisPreventAttr(container, false);
        const canScrollX = container.scrollWidth > container.clientWidth + 1;
        if (!canScrollY && !canScrollX) return;

        // Allow native horizontal scrolling on wide containers without Lenis intercepting
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || (e.shiftKey && e.deltaY !== 0)) {
          if (canScrollX) {
            e.stopPropagation();
          }
          return;
        }

        if (!canScrollY || e.deltaY === 0) return;

        let controller = controllers.get(container);
        if (!controller) {
          controller = createSmoothScrollController(container);
          controllers.set(container, controller);
        }

        controller.handleWheel(e);
      },
      { passive: false }
    );
  }

  window.refreshUMKMAnimations = function () {
    syncContainerLenisAttrs();
    if (typeof gsap === 'undefined') return;
    if (typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
    }

    document.querySelectorAll('.bars').forEach((chart) => {
      const bars = chart.querySelectorAll('.pair-cols i:not([data-animated])');
      if (!bars.length) return;
      const targets = Array.from(bars).map((bar) => bar.style.height || '50%');
      bars.forEach((b) => (b.dataset.animated = '1'));
      gsap.set(bars, { height: '0%' });
      gsap.to(bars, {
        height: (index) => targets[index],
        duration: 0.75,
        stagger: 0.03,
        ease: 'back.out(1.2)',
        scrollTrigger:
          typeof ScrollTrigger !== 'undefined'
            ? {
                trigger: chart,
                start: 'top 90%',
                once: true
              }
            : undefined
      });
    });

    document.querySelectorAll('.meter i:not([data-animated])').forEach((meterBar) => {
      meterBar.dataset.animated = '1';
      const targetW = meterBar.style.width || '50%';
      gsap.set(meterBar, { width: '0%' });
      gsap.to(meterBar, {
        width: targetW,
        duration: 0.85,
        ease: 'power2.out',
        scrollTrigger:
          typeof ScrollTrigger !== 'undefined'
            ? {
                trigger: meterBar,
                start: 'top 92%',
                once: true
              }
            : undefined
      });
    });

    if (typeof ScrollTrigger !== 'undefined') {
      ScrollTrigger.refresh();
    }
  };

  function initLenisAndGSAP() {
    if (typeof gsap === 'undefined') return;
    if (typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
    }

    const sidebarEl = document.getElementById('app-sidebar');
    if (sidebarEl) {
      initSidebarSmoothScroll(sidebarEl);
    }

    if (typeof Lenis !== 'undefined' && !window.umkmLenis) {
      const lenis = new Lenis({
        lerp: 0.14,
        smoothWheel: true,
        wheelMultiplier: 1.3,
        prevent: (node) => {
          if (!node || !node.closest) return false;
          if (node.closest('[data-lenis-prevent]')) return true;
          const container = node.closest(SCROLLABLE_CONTAINER_SELECTOR);
          return Boolean(container && container.scrollHeight > container.clientHeight + 1);
        }
      });
      window.umkmLenis = lenis;

      if (typeof ScrollTrigger !== 'undefined') {
        lenis.on('scroll', ScrollTrigger.update);
      }

      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);

      document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
          const targetId = anchor.getAttribute('href');
          if (targetId && targetId.length > 1) {
            const targetEl = document.querySelector(targetId);
            if (targetEl) {
              e.preventDefault();
              lenis.scrollTo(targetEl, { offset: -80 });
            }
          }
        });
      });
    }

    window.refreshUMKMAnimations();
  }

  window.initMotionAnimations = function () {
    if (window.__umkmMotionDone || !window.MotionLib) return;
    window.__umkmMotionDone = true;

    const { animate, inView } = window.MotionLib;
    const viewportH = window.innerHeight || 800;

    const cards = document.querySelectorAll('.card, .authcard, .msg');
    cards.forEach((card, idx) => {
      const rect = card.getBoundingClientRect();
      const alreadyInView = rect.top < viewportH * 0.94;

      if (alreadyInView) {
        animate(
          card,
          { y: [14, 0], scale: [0.99, 1] },
          {
            duration: 0.38,
            delay: Math.min(idx * 0.035, 0.2),
            easing: [0.22, 1, 0.36, 1]
          }
        );
      } else {
        inView(
          card,
          () => {
            animate(
              card,
              { y: [18, 0], scale: [0.99, 1] },
              { duration: 0.42, easing: [0.22, 1, 0.36, 1] }
            );
          },
          { margin: '0px 0px -24px 0px' }
        );
      }
    });

    document.querySelectorAll('.card:not(.flat)').forEach((card) => {
      card.addEventListener('mouseenter', () => {
        animate(card, { y: -2 }, { duration: 0.16, easing: 'ease-out' });
      });
      card.addEventListener('mouseleave', () => {
        animate(card, { y: 0 }, { duration: 0.16, easing: 'ease-out' });
      });
    });

    document.querySelectorAll('.btn').forEach((btn) => {
      btn.addEventListener('mouseenter', () => {
        animate(btn, { scale: 1.03 }, { duration: 0.16, easing: 'ease-out' });
      });
      btn.addEventListener('mouseleave', () => {
        animate(btn, { scale: 1 }, { duration: 0.16, easing: 'ease-out' });
      });
      btn.addEventListener('mousedown', () => {
        animate(btn, { scale: 0.97 }, { duration: 0.1 });
      });
      btn.addEventListener('mouseup', () => {
        animate(btn, { scale: 1.03 }, { duration: 0.12 });
      });
    });

    document.querySelectorAll('.nav-item:not(.active)').forEach((link) => {
      link.addEventListener('mouseenter', () => {
        animate(link, { x: 4 }, { duration: 0.16, easing: 'ease-out' });
      });
      link.addEventListener('mouseleave', () => {
        animate(link, { x: 0 }, { duration: 0.16, easing: 'ease-out' });
      });
    });

    document.querySelectorAll('.chip, .rate-num').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        animate(el, { y: -2, scale: 1.04 }, { duration: 0.15 });
      });
      el.addEventListener('mouseleave', () => {
        animate(el, { y: 0, scale: 1 }, { duration: 0.15 });
      });
    });
  };

  function boot() {
    initContainerSmoothScroll();
    initLenisAndGSAP();
    if (window.MotionLib) {
      window.initMotionAnimations();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
