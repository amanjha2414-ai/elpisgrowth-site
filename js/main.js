/* Elpis Growth: interactions. The page works without this file: the menu links, questions and the
   calculator's starting example are all plain HTML.
   html[data-motion-ready] is set by the inline head script (so hidden-until-revealed content never flashes). */
(function () {
  'use strict';

  var root = document.documentElement;
  var byId = function (id) { return document.getElementById(id); };
  var each = function (sel, fn) { document.querySelectorAll(sel).forEach(fn); };
  var canWatch = 'IntersectionObserver' in window;

  /* ---------- Menu (phones and tablets) ---------- */
  var menuButton = byId('menuToggle'), navLinks = byId('navLinks');
  if (menuButton && navLinks) {
    var setMenu = function (open) {
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      navLinks.classList.toggle('open', open);
    };
    var isOpen = function () { return navLinks.classList.contains('open'); };
    menuButton.addEventListener('click', function () { setMenu(!isOpen()); });
    navLinks.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) { setMenu(false); menuButton.focus(); }
    });
    // Close when the visitor taps or tabs elsewhere, so the open menu never hides what they're using.
    var closeOutside = function (e) { if (isOpen() && !e.target.closest('.nav')) setMenu(false); };
    document.addEventListener('click', closeOutside);
    document.addEventListener('focusin', closeOutside);
  }

  /* ---------- Footer year ---------- */
  each('[data-year]', function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Run your own numbers ---------- */
  var fields = byId('calcFields');
  if (fields) {
    var MEETINGS = 26, YEARS = 5;
    var rate = byId('calcRate'), worth = byId('calcWorth'), live = byId('calcLive'), timer;
    var money = function (n) { return '$' + n.toLocaleString('en-US'); };
    var fill = function (input) {
      // Lines the filled part of the track up with the middle of the round handle (28px wide).
      var p = (input.value - input.min) / (input.max - input.min);
      input.style.setProperty('--fill', 'calc(' + p * 100 + '% + ' + (14 - 28 * p) + 'px)');
    };
    var update = function (announce) {
      var r = Number(rate.value), w = Number(worth.value);
      var clients = Math.floor(MEETINGS * r / 10), year = clients * w, five = year * YEARS;
      byId('calcRateShow').textContent = r;
      byId('calcWorthShow').textContent = money(w);
      rate.setAttribute('aria-valuetext', r + ' out of 10');
      worth.setAttribute('aria-valuetext', money(w));
      byId('calcClients').textContent = clients;
      byId('calcFive').textContent = money(five);
      byId('calcYear').textContent = money(year);
      fill(rate); fill(worth);
      if (!announce) return;
      // Wait for the slider to settle, so screen readers hear one result and not every step.
      clearTimeout(timer);
      timer = setTimeout(function () { live.textContent = clients + ' new clients. ' + money(five) + ' over five years, if they stay. ' + money(year) + ' a year.'; }, 600);
    };
    var onInput = function () { update(true); };
    rate.addEventListener('input', onInput);
    worth.addEventListener('input', onInput);
    fields.hidden = false;
    update(false);
  }

  /* ---------- Booking bar on phones: only between the hero and the closing section ---------- */
  var bar = byId('bookbar');
  if (bar && canWatch) {
    var onScreen = new Set();
    var barWatch = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { onScreen[e.isIntersecting ? 'add' : 'delete'](e.target); });
      bar.hidden = onScreen.size > 0;
    });
    ['home', 'apply', 'footer'].forEach(function (id) { barWatch.observe(byId(id)); });
  }

  /* ---------- Drawings and reveals: each runs once, then stops watching ---------- */
  if (root.dataset.motionReady !== 'true') return; // reduced motion: everything is already shown finished

  // Counts up to the number while step(done, total) is told how far along it is.
  var countUp = function (el, duration, ease, step) {
    var target = Number(el.dataset.count), start;
    el.textContent = '0';
    var frame = function (now) {
      if (start === undefined) start = now;
      var p = Math.min(1, (now - start) / duration), n = Math.floor(target * ease(p) + 1e-6);
      el.textContent = n + (p === 1 ? '+' : '');
      if (step) step(n);
      if (p < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
  var play = {
    count: function (el) { countUp(el.querySelector('[data-count]'), 1050, function (p) { return 1 - Math.pow(1 - p, 3); }); },
    // "26 in 90": one box is inked for every meeting counted, in about 2.5 seconds.
    planner: function (el) {
      var marks = el.querySelectorAll('.mark');
      countUp(el.querySelector('[data-count]'), 2500, function (p) { return p; }, function (n) {
        for (var i = 0; i < n; i++) marks[i].classList.add('on');
      });
    }
  };
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      observer.unobserve(el);
      el.dataset.visible = 'true';
      if (play[el.dataset.animate]) play[el.dataset.animate](el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  each('[data-reveal], [data-animate]', function (el) { observer.observe(el); });
})();
