/* Elpis Growth: interactions, ported from design/redesign-06.html.
   html[data-motion-ready] is set by the inline head script (so hidden-until-revealed content never flashes). */
(function () {
  'use strict';

  var root = document.documentElement;
  var each = function (sel, fn) { document.querySelectorAll(sel).forEach(fn); };

  /* ---------- Mobile menu ---------- */
  var menuButton = document.getElementById('menuToggle'), navLinks = document.getElementById('navLinks');
  var setMenu = function (open) {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    navLinks.classList.toggle('open', open);
  };
  if (menuButton && navLinks) {
    menuButton.addEventListener('click', function () { setMenu(menuButton.getAttribute('aria-expanded') !== 'true'); });
    navLinks.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) { setMenu(false); menuButton.focus(); }
    });
  }

  /* ---------- FAQ ---------- */
  each('.faq-question', function (button) {
    button.addEventListener('click', function () {
      var open = button.closest('.faq-item').classList.toggle('open');
      button.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- Footer year ---------- */
  each('[data-year]', function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Scroll animations: each runs once, then stops watching ---------- */
  var targets = document.querySelectorAll('[data-reveal], [data-animate]');
  var setCountFinal = function (el) { var c = el.querySelector('[data-count]'); if (c) c.textContent = c.dataset.count + '+'; };
  var countUp = function (el) {
    var c = el.querySelector('[data-count]');
    if (!c) return;
    var target = Number(c.dataset.count), duration = 1050, start;
    c.textContent = '0';
    var frame = function (now) {
      if (start === undefined) start = now;
      var p = Math.min(1, (now - start) / duration), eased = 1 - Math.pow(1 - p, 3);
      c.textContent = String(Math.round(target * eased)) + (p === 1 ? '+' : '');
      if (p < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  if (root.dataset.motionReady === 'true') {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.dataset.visible = 'true';
        observer.unobserve(el);
        if (el.dataset.animate === 'count') countUp(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (el) { observer.observe(el); });
  } else {
    targets.forEach(function (el) { el.dataset.visible = 'true'; if (el.dataset.animate === 'count') setCountFinal(el); });
  }
})();
