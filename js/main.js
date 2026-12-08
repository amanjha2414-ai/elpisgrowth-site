/* Elpis Growth — interactions */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var $ = function (id) { return document.getElementById(id); };
  var each = function (sel, fn) { document.querySelectorAll(sel).forEach(fn); };

  /* ---------- Nav: shrink on scroll ---------- */
  var navWrap = $('nav');
  var onScroll = function () { navWrap.classList.toggle('is-scrolled', window.scrollY > 24); };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var links = $('nav-links');
  var setMenu = function (open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    links.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  links.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && links.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (links.classList.contains('is-open') && !e.target.closest('.nav')) setMenu(false);
  });

  /* ---------- Reveal on scroll (staggered; hero items in sequence on load) ---------- */
  each('[data-stagger]', function (group) {
    group.querySelectorAll('[data-reveal]').forEach(function (el, i) { el.style.setProperty('--delay', (i * 0.09).toFixed(2) + 's'); });
  });
  each('.hero [data-reveal]', function (el, i) { el.style.setProperty('--delay', (0.1 + i * 0.12).toFixed(2) + 's'); });

  if (reduceMotion || !hasIO) {
    each('[data-reveal]', function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    each('[data-reveal]', function (el) { io.observe(el); });
  }

  /* ---------- FAQ accordion ---------- */
  each('.acc-btn', function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      btn.closest('.acc-item').classList.toggle('is-open', open);
    });
  });

  /* ---------- Footer year ---------- */
  each('[data-year]', function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Mobile sticky CTA: visible past the hero, hidden near booking/footer ---------- */
  var mcta = $('m-cta'), hero = document.querySelector('.hero'), book = $('book'), footer = document.querySelector('.footer');
  if (hasIO && mcta && hero && book && footer) {
    var pastHero = false, atEnd = new Set();
    var updateCta = function () { mcta.classList.toggle('is-visible', pastHero && !atEnd.size); };
    new IntersectionObserver(function (entries) {
      pastHero = !entries[0].isIntersecting;
      updateCta();
    }, { threshold: 0.15 }).observe(hero);
    var endIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { atEnd[e.isIntersecting ? 'add' : 'delete'](e.target); });
      updateCta();
    });
    endIO.observe(book);
    endIO.observe(footer);
  }

  /* ---------- Calendly: load only when the booking section is near, show fallback if it fails ---------- */
  var calWrap = $('cal-wrap'), calWidget = $('calendly'), fallback = $('cal-fallback');
  if (!calWrap || !calWidget || !fallback) return;
  // A present iframe is never covered: Calendly shows its own loader inside it.
  var showFallback = function () {
    if (calWidget.querySelector('iframe')) return;
    fallback.hidden = false;
    calWrap.classList.add('has-cal');
  };
  var watchIframe = function () {
    var frame = calWidget.querySelector('iframe');
    if (frame) {
      fallback.hidden = true;
      frame.addEventListener('load', function () { calWrap.classList.add('has-cal'); }, { once: true });
    }
    return !!frame;
  };
  var started = false;
  var loadCalendly = function () {
    if (started) return;
    started = true;
    if ('MutationObserver' in window) {
      var mo = new MutationObserver(function () { if (watchIframe()) mo.disconnect(); });
      mo.observe(calWidget, { childList: true, subtree: true });
    }
    var s = document.createElement('script');
    s.src = 'https://assets.calendly.com/assets/external/widget.js';
    s.async = true;
    s.onerror = showFallback; // blocked by an extension or offline
    document.head.appendChild(s);
    setTimeout(showFallback, 10000);
  };
  if (hasIO) {
    var calIO = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { calIO.disconnect(); loadCalendly(); }
    }, { rootMargin: '1200px 0px' });
    calIO.observe(calWidget);
  } else {
    loadCalendly();
  }
  // Someone heading for the booking section: start loading before they get there.
  each('a[href="#book"]', function (a) {
    a.addEventListener('pointerdown', loadCalendly, { once: true });
    a.addEventListener('focus', loadCalendly, { once: true });
  });
})();
