/* ============================================================
   ССК «ХАСКИ» — ИНТЕРАКТИВНЫЕ ЭФФЕКТЫ (fx.js)
   1) 21st Spotlight Grid (#43938) — плавный световой факел на сетке точек
   2) Aceternity Card Spotlight — блик за курсором на карточках и Bento
   3) Motion (motion.dev) — плавный blur-fade и стаггер при появлении
   4) anime.js v4 — плавный счётчик цифр (Magic UI NumberTicker)
   5) Сжатие плавающей шапки при скролле + магнитные CTA-кнопки
   Все эффекты отключаются при prefers-reduced-motion и в режиме
   для слабовидящих (data-reading-mode="on").
   ============================================================ */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;

  var rmQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  var finePointer = window.matchMedia
    ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
    : false;

  function motionOff() {
    return root.dataset.readingMode === 'on' || rmQuery.matches;
  }

  /* ---------- 1. Плавающая шапка при прокрутке ---------- */
  var scrollTicking = false;
  function syncScrollHeader() {
    scrollTicking = false;
    body.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  window.addEventListener('scroll', function () {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(syncScrollHeader);
    }
  }, { passive: true });
  syncScrollHeader();

  /* ---------- 2. 21st Spotlight Grid (#43938) ---------- */
  function initSpotlightGrids() {
    if (!finePointer || motionOff()) return;
    var LERP = 0.15;
    var OPACITY_LERP = 0.12;

    document.querySelectorAll('[data-spotlight-grid]').forEach(function (section) {
      var grid = section.querySelector('.spotlight-grid__grid');
      if (!grid) return;

      var tx = 0, ty = 0, cx = 0, cy = 0, to = 0, co = 0;
      var raf = null;

      function tick() {
        if (motionOff()) {
          grid.style.setProperty('--spotlight-grid-o', '0');
          raf = null;
          return;
        }
        cx += (tx - cx) * LERP;
        cy += (ty - cy) * LERP;
        co += (to - co) * OPACITY_LERP;
        grid.style.setProperty('--spotlight-grid-x', cx.toFixed(1) + 'px');
        grid.style.setProperty('--spotlight-grid-y', cy.toFixed(1) + 'px');
        grid.style.setProperty('--spotlight-grid-o', co.toFixed(3));
        var settled =
          Math.abs(tx - cx) < 0.5 &&
          Math.abs(ty - cy) < 0.5 &&
          Math.abs(to - co) < 0.008 &&
          to === 0;
        raf = settled ? null : requestAnimationFrame(tick);
      }

      function start() {
        if (raf === null) raf = requestAnimationFrame(tick);
      }

      section.addEventListener('pointermove', function (e) {
        if (motionOff()) return;
        var r = section.getBoundingClientRect();
        var x = e.clientX - r.left;
        var y = e.clientY - r.top;
        if (x < 0 || y < 0 || x > r.width || y > r.height) {
          to = 0;
        } else {
          if (co < 0.01) {
            cx = x;
            cy = y;
          }
          tx = x;
          ty = y;
          to = 1;
        }
        start();
      }, { passive: true });

      section.addEventListener('pointerleave', function () {
        to = 0;
        start();
      }, { passive: true });
    });
  }

  /* ---------- 3. Aceternity Spotlight на карточках ---------- */
  function initCardSpotlights() {
    if (!finePointer) return;
    var selector = '.card, .bento-card, .spotlight-card, .fcard__panel';
    document.addEventListener('pointermove', function (e) {
      if (motionOff()) return;
      var card = e.target.closest && e.target.closest(selector);
      if (!card) return;
      var rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - rect.left).toFixed(1) + 'px');
      card.style.setProperty('--my', (e.clientY - rect.top).toFixed(1) + 'px');
    }, { passive: true });
  }

  /* ---------- 4. Магнитные CTA-кнопки (Motion) ---------- */
  function initMagneticButtons() {
    if (!finePointer || motionOff()) return;
    var M = window.Motion;
    document.querySelectorAll('.btn--shimmer').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        if (motionOff()) return;
        var rect = btn.getBoundingClientRect();
        var dx = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
        var dy = ((e.clientY - rect.top) / rect.height - 0.5) * 6;
        btn.style.transform = 'translate3d(' + dx.toFixed(1) + 'px, ' + (dy - 2).toFixed(1) + 'px, 0)';
      }, { passive: true });

      btn.addEventListener('pointerleave', function () {
        if (M && typeof M.animate === 'function' && !motionOff()) {
          M.animate(btn, { transform: 'translate3d(0px, 0px, 0px)' }, { duration: 0.35, easing: [0.22, 1, 0.36, 1] });
        } else {
          btn.style.transform = '';
        }
      }, { passive: true });
    });
  }

  /* ---------- 5. Motion inView стаггер для карточек и списков ---------- */
  function initMotionReveals() {
    var M = window.Motion;
    if (!M || typeof M.inView !== 'function' || typeof M.animate !== 'function' || motionOff()) return;

    var groups = document.querySelectorAll('.bento-grid, .cards, .stats, .priorities-grid, .leaders-grid, .events');
    groups.forEach(function (group) {
      var items = Array.prototype.slice.call(group.children).filter(function (el) {
        return el.nodeType === 1;
      });
      if (!items.length) return;

      M.inView(group, function () {
        if (motionOff()) return;
        items.forEach(function (el, idx) {
          var delay = Math.min(idx * 0.055, 0.35);
          M.animate(
            el,
            { opacity: [0.2, 1], transform: ['translateY(18px) scale(0.985)', 'translateY(0px) scale(1)'] },
            { duration: 0.52, delay: delay, easing: [0.22, 1, 0.36, 1] }
          );
        });
      }, { amount: 0.12 });
    });
  }

  /* ---------- 6. anime.js v4 NumberTicker для счётчиков ---------- */
  function initAnimeCounters() {
    var A = window.anime;
    if (!A || typeof A.animate !== 'function' || motionOff()) return;

    var nodes = document.querySelectorAll('[data-counter]');
    if (!nodes.length) return;

    function animateNode(el) {
      if (el.dataset.animeCounted) return;
      el.dataset.animeCounted = '1';
      var target = parseInt(el.getAttribute('data-counter'), 10);
      if (isNaN(target)) return;
      var suffix = el.getAttribute('data-suffix') || '';
      var state = { val: 0 };
      A.animate(state, {
        val: target,
        duration: 1250,
        ease: 'outExpo',
        onUpdate: function () {
          if (motionOff()) {
            el.textContent = target + suffix;
            return;
          }
          el.textContent = Math.round(state.val) + suffix;
        },
        onComplete: function () {
          el.textContent = target + suffix;
        }
      });
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            animateNode(en.target);
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.3 });
      nodes.forEach(function (n) { io.observe(n); });
    } else {
      nodes.forEach(animateNode);
    }
  }

  /* Очистка стилей при переключении режима для слабовидящих */
  document.addEventListener('husky:reading-mode', function () {
    if (root.dataset.readingMode === 'on') {
      document.querySelectorAll('.btn--shimmer').forEach(function (btn) {
        btn.style.transform = '';
      });
      document.querySelectorAll('[data-counter]').forEach(function (el) {
        var target = el.getAttribute('data-counter');
        var suffix = el.getAttribute('data-suffix') || '';
        if (target !== null) el.textContent = target + suffix;
      });
    }
  });

  initSpotlightGrids();
  initCardSpotlights();
  initMagneticButtons();
  initMotionReveals();
  initAnimeCounters();
})();
