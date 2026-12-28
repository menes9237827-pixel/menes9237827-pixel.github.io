/* 문진강원 — 카드 슬라이드(캐러셀) 동작 · 의존성 없음 (2026-12-28)
   HTML의 [data-carousel] 요소마다 하나씩 붙습니다.
   손가락·트랙패드 넘김은 브라우저 가로 스크롤 + scroll-snap 에 그대로 맡기고,
   여기서는 좌우 단추 · 점 표시 · "1 / 5 · 대문" 표시 · 키보드(← → Home End)만 잇습니다. */
(function () {
  'use strict';

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function setup(root) {
    var track = root.querySelector('.cc-track');
    if (!track) return;
    var slides = Array.prototype.slice.call(track.querySelectorAll('.cc-slide'));
    var total = slides.length;
    if (total < 2) return;

    var prevBtn = root.querySelector('.cc-prev');
    var nextBtn = root.querySelector('.cc-next');
    var dots = Array.prototype.slice.call(root.querySelectorAll('.cc-dot'));
    var countEl = root.querySelector('.cc-count');
    var labelEl = root.querySelector('.cc-label');
    var reduceMotion = false;
    try {
      reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}

    var current = 0;
    var pending = null;      /* 단추·점으로 넘겨 목표한 장 — 미끄러지는 동안 표시가 흔들리지 않게 */
    var pendingTimer = 0;
    var rafId = 0;
    var resizeRaf = 0;

    function labelOf(i) {
      return slides[i].getAttribute('data-label') || '';
    }

    function paint(i) {
      current = i;
      if (prevBtn) prevBtn.disabled = (i === 0);
      if (nextBtn) nextBtn.disabled = (i === total - 1);
      for (var k = 0; k < dots.length; k++) {
        var on = (k === i);
        dots[k].classList.toggle('is-active', on);
        if (on) dots[k].setAttribute('aria-current', 'true');
        else dots[k].removeAttribute('aria-current');
      }
      if (countEl) countEl.textContent = (i + 1) + ' / ' + total;
      var lb = labelOf(i);
      if (labelEl) {
        labelEl.textContent = lb;
        labelEl.hidden = !lb;
      }
    }

    function width() {
      return track.clientWidth || 1;
    }

    function indexAtScroll() {
      return clamp(Math.round(track.scrollLeft / width()), 0, total - 1);
    }

    function scrollToSlide(i, smooth) {
      var left = i * width();
      if (!smooth) {
        /* 화면 폭이 바뀌었을 때: 움직임 없이 제자리로 */
        var prev = track.style.scrollBehavior;
        track.style.scrollBehavior = 'auto';
        track.scrollLeft = left;
        track.style.scrollBehavior = prev;
        return;
      }
      if (typeof track.scrollTo === 'function') {
        try {
          track.scrollTo({ left: left, behavior: 'smooth' });
          return;
        } catch (e) { /* 아주 오래된 브라우저: 아래로 */ }
      }
      track.scrollLeft = left;
    }

    function sync() {
      var i = indexAtScroll();
      if (pending !== null) {
        if (i !== pending) return;  /* 아직 미끄러지는 중 */
        pending = null;
        window.clearTimeout(pendingTimer);
      }
      if (i !== current) paint(i);
    }

    function goTo(i) {
      i = clamp(i, 0, total - 1);
      pending = i;
      paint(i);
      scrollToSlide(i, !reduceMotion);
      window.clearTimeout(pendingTimer);
      pendingTimer = window.setTimeout(function () {
        pending = null;
        sync();
      }, 700);
    }

    function baseIndex() {
      return pending !== null ? pending : current;
    }

    track.addEventListener('scroll', function () {
      if (rafId) return;
      rafId = window.requestAnimationFrame(function () {
        rafId = 0;
        sync();
      });
    }, { passive: true });

    if (prevBtn) prevBtn.addEventListener('click', function () { goTo(baseIndex() - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goTo(baseIndex() + 1); });

    dots.forEach(function (dot, k) {
      dot.addEventListener('click', function () { goTo(k); });
    });

    root.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var base = baseIndex();
      if (e.key === 'ArrowLeft') {
        if (base > 0) { e.preventDefault(); goTo(base - 1); }
      } else if (e.key === 'ArrowRight') {
        if (base < total - 1) { e.preventDefault(); goTo(base + 1); }
      } else if (e.key === 'Home') {
        e.preventDefault();
        goTo(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goTo(total - 1);
      }
    });

    window.addEventListener('resize', function () {
      if (resizeRaf) return;
      resizeRaf = window.requestAnimationFrame(function () {
        resizeRaf = 0;
        pending = null;
        window.clearTimeout(pendingTimer);
        scrollToSlide(current, false);
      });
    });

    paint(0);
  }

  function boot() {
    var roots = document.querySelectorAll('[data-carousel]');
    for (var i = 0; i < roots.length; i++) setup(roots[i]);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
