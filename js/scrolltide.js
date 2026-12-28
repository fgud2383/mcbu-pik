/* ==========================================================================
   MCBÜ PİK — Scrolltide Tarzı Kaydırma Odaklı Sinematik Hareket Motoru (60fps)
   Tek requestAnimationFrame döngüsü, çok katmanlı paralaks, kendini çizen
   SVG rota yolu (self-drawing path) ve scroll-progress senkronizasyonu.
   ========================================================================== */

(function (global) {
  const reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function initScrolltide() {
    const landing = document.getElementById('landing-screen');
    if (!landing) return;

    const progressBar = document.getElementById('st-progress-bar');
    const routePath = document.getElementById('st-route-path');
    const routeDot = document.getElementById('st-route-dot');
    const routeSection = document.getElementById('takimlar');
    const parallaxEls = Array.from(landing.querySelectorAll('[data-st-parallax]'));
    const galleryImgs = Array.from(landing.querySelectorAll('.team-gallery-tile img'));
    const revealEls = Array.from(landing.querySelectorAll('.landing-card, .landing-team-card, .landing-sec-head, .landing-app-banner'));

    // 1. Self-drawing SVG path hazırlığı
    let pathLen = 0;
    if (routePath && typeof routePath.getTotalLength === 'function') {
      pathLen = routePath.getTotalLength();
      routePath.style.strokeDasharray = `${pathLen}`;
      routePath.style.strokeDashoffset = `${pathLen}`;
    }

    // 2. Bölüm açılış (staggered reveal) gözlemcisi
    if (!reducedMotion && 'IntersectionObserver' in global) {
      revealEls.forEach((el, idx) => {
        el.classList.add('st-reveal');
        el.style.setProperty('--st-delay', `${(idx % 3) * 75}ms`);
      });
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('st-in');
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
      );
      revealEls.forEach((el) => io.observe(el));
    }

    if (reducedMotion) {
      if (routePath) routePath.style.strokeDashoffset = '0';
      return;
    }

    // 3. Tek rAF döngüsü ile akıcı (lerp) scroll-driven animasyonlar
    let targetY = global.scrollY || 0;
    let smoothY = targetY;
    let rafId = null;

    function tick() {
      rafId = null;
      if (landing.classList.contains('hidden')) {
        if (progressBar) progressBar.style.transform = 'scaleX(0)';
        return;
      }

      smoothY = lerp(smoothY, targetY, 0.14);
      if (Math.abs(targetY - smoothY) < 0.25) smoothY = targetY;

      const vh = global.innerHeight || 800;
      const docH = Math.max(1, document.documentElement.scrollHeight - vh);
      const docProgress = clamp(smoothY / docH, 0, 1);

      // Üst ince ilerleme çubuğu
      if (progressBar) {
        progressBar.style.transform = `scaleX(${docProgress.toFixed(4)})`;
      }

      // Çok katmanlı Hero & Bölüm paralaksı (masaüstünde tam derinlik, mobilde hafif)
      const isMobile = global.innerWidth < 768;
      const damp = isMobile ? 0.35 : 1;

      parallaxEls.forEach((el) => {
        const speed = parseFloat(el.getAttribute('data-st-parallax')) || 0;
        const rect = el.getBoundingClientRect();
        const centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
        const shift = clamp(centerOffset * speed * 60 * damp, -48, 48);
        el.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0)`;
      });

      // Takım galeri fotoğrafları için kutu içi yumuşak paralaks
      galleryImgs.forEach((img) => {
        const rect = img.getBoundingClientRect();
        if (rect.bottom < -60 || rect.top > vh + 60) return;
        const p = clamp((rect.top + rect.height * 0.5) / vh, 0, 1);
        const y = (p - 0.5) * 18 * damp;
        img.style.transform = `scale(1.08) translate3d(0, ${y.toFixed(2)}px, 0)`;
      });

      // Kendini çizen SVG rota yolu (Takımlar bölümü boyunca 0 -> 1 çizilir)
      if (routePath && routeSection && pathLen > 0) {
        const r = routeSection.getBoundingClientRect();
        const start = vh * 0.82;
        const total = Math.max(1, r.height + vh * 0.25);
        const rp = clamp((start - r.top) / total, 0, 1);
        routePath.style.strokeDashoffset = `${(pathLen * (1 - rp)).toFixed(2)}`;
        if (routeDot && typeof routePath.getPointAtLength === 'function') {
          const pt = routePath.getPointAtLength(pathLen * rp);
          routeDot.setAttribute('cx', pt.x.toFixed(1));
          routeDot.setAttribute('cy', pt.y.toFixed(1));
          routeDot.style.opacity = rp > 0.01 && rp < 0.995 ? '1' : '0';
        }
      }

      if (Math.abs(targetY - smoothY) >= 0.25) {
        rafId = global.requestAnimationFrame(tick);
      }
    }

    function schedule() {
      targetY = global.scrollY || 0;
      if (!rafId) rafId = global.requestAnimationFrame(tick);
    }

    global.addEventListener('scroll', schedule, { passive: true });
    global.addEventListener('resize', schedule, { passive: true });
    schedule();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScrolltide);
  } else {
    initScrolltide();
  }
})(window);
