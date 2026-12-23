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

  /* ---------- Movement: each piece runs once ---------- */
  if (root.dataset.motionReady !== 'true') return; // reduced motion: everything is already shown finished

  // The hero film: every day starts empty, then 26 tables arrive and the count follows them. It plays once,
  // when at least half the picture is on screen. If it can't play, the finished picture is shown instead.
  var scene = document.querySelector('[data-scene]');
  if (scene) {
    // The second at which each table arrives (printed by design/v5/3d/film.py)
    var ARRIVES = [0.4, 0.7, 0.94, 1.12, 1.205, 1.29, 1.375, 1.46, 1.545, 1.63, 1.715, 1.8, 1.885, 1.97, 2.055, 2.14, 2.225, 2.31, 2.395, 2.48, 2.565, 2.65, 2.735, 2.875, 3.095, 3.515];
    var view = scene.querySelector('.scene-view'), count = scene.querySelector('[data-count]');
    var total = Number(count.dataset.count), film = document.createElement('video'), begun = false, playing = false, done = false;
    var finish = function () {
      if (done) return;
      done = true;
      film.pause();
      count.textContent = total + '+';
      count.style.visibility = '';
      scene.dataset.still = 'true';                 // the sharp still appears under the film...
      film.classList.add('off');                    // ...and the film fades away over it
      setTimeout(function () { film.remove(); }, 700);
    };
    if (navigator.connection && navigator.connection.saveData) finish();
    else {
      count.style.visibility = 'hidden';            // no "0": the number appears with the first table
      film.muted = true; film.playsInline = true; film.preload = 'auto'; film.tabIndex = -1;
      film.setAttribute('aria-hidden', 'true');
      film.src = matchMedia('(max-width:960px)').matches ? scene.dataset.band : scene.dataset.wide;
      var follow = function () {
        if (done) return;
        var n = 0;
        while (n < total && film.currentTime >= ARRIVES[n] + 0.12) n++;
        if (n) { count.style.visibility = ''; count.textContent = n + (n === total ? '+' : ''); }
        requestAnimationFrame(follow);
      };
      film.addEventListener('playing', function () { if (!playing && !done) { playing = true; film.classList.remove('off'); follow(); } });
      film.addEventListener('ended', finish);
      film.addEventListener('error', finish);
      var begin = function () {
        if (begun) return;
        begun = true;
        film.classList.add('off');
        view.appendChild(film);
        var p = film.play();
        if (p) p.catch(finish);
        setTimeout(function () { if (!playing) finish(); }, 4000);
        setTimeout(finish, 14000);
      };
      var sceneWatch = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { sceneWatch.disconnect(); begin(); } }, { threshold: 0.5 });
      sceneWatch.observe(view);
    }
  }
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      observer.unobserve(el);
      el.dataset.visible = 'true';
    });
  }, { threshold: 0.35 });
  each('[data-light], [data-line]', function (el) { observer.observe(el); });
  window.elpisReady = true; // tells the head script that everything above ran
})();
