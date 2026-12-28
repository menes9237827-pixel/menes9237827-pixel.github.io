/* 문진강원 — 카드 슬라이드(캐러셀) 동작 · 의존성 없음 (2026-12-28 · 크게 보기 안 넘기기 2026-12-29)
   HTML의 [data-carousel] 요소마다 하나씩 붙습니다.
   손가락·트랙패드 넘김은 브라우저 가로 스크롤 + scroll-snap 에 그대로 맡기고,
   여기서는 좌우 단추 · 점 표시 · "1 / 5 · 대문" 표시 · 키보드(← → Home End)만 잇습니다.
   크게 보기(guide-zoom.js · #guide-lb)가 열려 있을 때도 좌우 단추 · 점과 같은 손가락 넘김 ·
   키보드(← →) · "1 / N" 표시로 장을 넘기며, 닫을 때 아래 캐러셀도 같은 장에 서 있습니다. */
(function () {
  'use strict';

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  /* ---------- 크게 보기(라이트박스) 안에서 장 넘기기 ---------- */
  var lb = document.getElementById('guide-lb');
  var lbImg = lb ? lb.querySelector('img') : null;
  var lbPrev = null;
  var lbNext = null;
  var lbCount = null;
  var lbLabel = null;
  var lbState = { api: null, index: 0 };   /* api: { slides, goTo } — 지금 열린 캐러셀 */
  var lbSwipedAt = 0;
  var lbReady = false;

  function lbTotal() {
    return lbState.api ? lbState.api.slides.length : 0;
  }

  function lbPaint(syncCarousel) {
    if (!lbState.api || !lbImg) return;
    var slides = lbState.api.slides;
    var i = lbState.index;
    var img = slides[i].querySelector('img');
    if (img) {
      var src = img.currentSrc || img.src;
      if (src && lbImg.src !== src) lbImg.src = src;
      lbImg.alt = img.alt || '';
    }
    if (lbPrev) lbPrev.disabled = (i === 0);
    if (lbNext) lbNext.disabled = (i === slides.length - 1);
    if (lbCount) lbCount.textContent = (i + 1) + ' / ' + slides.length;
    if (lbLabel) {
      var label = slides[i].getAttribute('data-label') || '';
      lbLabel.textContent = label;
      lbLabel.hidden = !label;
    }
    if (syncCarousel) lbState.api.goTo(i);
  }

  function lbSet(i) {
    if (!lbState.api) return;
    i = clamp(i, 0, lbTotal() - 1);
    if (i === lbState.index) return;
    lbState.index = i;
    lbPaint(true);
  }

  function lbGo(delta) {
    if (!lbState.api) return;
    lbSet(lbState.index + delta);
  }

  function lbInit() {
    if (!lb || !lbImg || lbReady) return;
    lbReady = true;

    var chevron = function (d) {
      return '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    };

    lbPrev = document.createElement('button');
    lbPrev.type = 'button';
    lbPrev.className = 'glb-nav glb-prev';
    lbPrev.setAttribute('aria-label', '이전 장');
    lbPrev.innerHTML = chevron('M14.5 5.5 8 12l6.5 6.5');

    lbNext = document.createElement('button');
    lbNext.type = 'button';
    lbNext.className = 'glb-nav glb-next';
    lbNext.setAttribute('aria-label', '다음 장');
    lbNext.innerHTML = chevron('M9.5 5.5 16 12l-6.5 6.5');

    var status = document.createElement('p');
    status.className = 'glb-status';
    status.setAttribute('aria-live', 'polite');
    lbCount = document.createElement('span');
    lbCount.className = 'glb-count';
    var sep = document.createElement('span');
    sep.className = 'glb-sep';
    sep.setAttribute('aria-hidden', 'true');
    sep.textContent = '·';
    lbLabel = document.createElement('span');
    lbLabel.className = 'glb-label';
    status.appendChild(lbCount);
    status.appendChild(sep);
    status.appendChild(lbLabel);

    lb.appendChild(lbPrev);
    lb.appendChild(lbNext);
    lb.appendChild(status);

    /* 단추·표시를 눌러도 guide-zoom.js 의 "어디든 누르면 닫기"가 걸리지 않게 */
    lbPrev.addEventListener('click', function (e) { e.stopPropagation(); lbGo(-1); });
    lbNext.addEventListener('click', function (e) { e.stopPropagation(); lbGo(1); });
    status.addEventListener('click', function (e) { e.stopPropagation(); });

    /* 손가락으로 옆으로 넘기기 — 왼쪽으로 밀면 다음 장, 오른쪽으로 밀면 이전 장 */
    var startX = 0, startY = 0, tracking = false;
    lb.addEventListener('touchstart', function (e) {
      if (!lbState.api || e.touches.length !== 1) { tracking = false; return; }
      tracking = true;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (!tracking || !lbState.api) return;
      tracking = false;
      var t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      var dx = t.clientX - startX;
      var dy = t.clientY - startY;
      if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        lbSwipedAt = Date.now();
        lbGo(dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    /* 넘긴 손가락 뒤에 따라오는 click 이 라이트박스를 닫아 버리지 않게 */
    lb.addEventListener('click', function (e) {
      if (lbSwipedAt && Date.now() - lbSwipedAt < 450) {
        lbSwipedAt = 0;
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);

    /* 키보드 ← → (Escape 닫기는 guide-zoom.js 가 맡는다) */
    document.addEventListener('keydown', function (e) {
      if (!lbState.api || !lb.classList.contains('open')) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft') {
        if (lbState.index > 0) { e.preventDefault(); lbGo(-1); }
      } else if (e.key === 'ArrowRight') {
        if (lbState.index < lbTotal() - 1) { e.preventDefault(); lbGo(1); }
      } else if (e.key === 'Home') {
        e.preventDefault();
        lbSet(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        lbSet(lbTotal() - 1);
      }
    });

    /* 닫히면(guide-zoom.js 가 open 클래스를 뺌) 넘기기 상태를 놓아 준다 */
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (!lb.classList.contains('open')) {
          var api = lbState.api;
          var idx = lbState.index;
          lbState.api = null;
          lbSwipedAt = 0;
          if (lb.classList.contains('has-carousel')) lb.classList.remove('has-carousel');
          if (api) {
            /* guide-zoom.js 는 닫을 때 처음 누른 단추(opener)로 초점을 돌려보내는데,
               그 단추가 다른 장에 있으면 아래 캐러셀이 그 장으로 되돌아가 버린다.
               마지막으로 보던 장에 세우고 초점도 그 장의 단추로 옮긴다. */
            api.goTo(idx);
            var btn = api.slides[idx] && api.slides[idx].querySelector('.guide-open');
            if (btn && btn.focus) {
              try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); }
            }
          }
        }
      }).observe(lb, { attributes: true, attributeFilter: ['class'] });
    }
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
      var lb2 = labelOf(i);
      if (labelEl) {
        labelEl.textContent = lb2;
        labelEl.hidden = !lb2;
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

    /* 크게 보기(guide-zoom.js)로 열릴 때 이 캐러셀의 장 번호를 기억해 둔다 */
    if (lb && lbImg) {
      lbInit();
      Array.prototype.forEach.call(track.querySelectorAll('.cc-slide .guide-open'), function (btn) {
        btn.addEventListener('click', function () {
          var fig = btn.closest ? btn.closest('.cc-slide') : null;
          var idx = slides.indexOf(fig);
          if (idx < 0) return;
          lbState.api = { slides: slides, goTo: goTo };
          lbState.index = idx;
          lb.classList.add('has-carousel');
          lbPaint(false);
        });
      });
    }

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
