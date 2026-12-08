(function() {
  'use strict';

  if (window.__petals) return;
  window.__petals = true;

  const PETAL = 'images/petal.webp';

  const petalImg = new Image();
  petalImg.src = PETAL;

  function createPetalSystem(canvas, container) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    let particles = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let animId = null;
    let lastTime = 0;
    let accumulator = 0;
    let avgDelta = 1 / 60;
    let inViewport = typeof IntersectionObserver === 'undefined';
    let disposed = false;
    let intersectionObserver = null;
    let resizeObserver = null;

    function pause() {
      if (animId !== null) cancelAnimationFrame(animId);
      animId = null;
      lastTime = 0;
      accumulator = 0;
      avgDelta = 1 / 60;
    }

    function syncPlayback() {
      if (disposed || document.hidden || !inViewport) {
        pause();
        return;
      }
      if (animId === null) animId = requestAnimationFrame(tick);
    }

    const speed = 0.5;
    const density = 3;
    const particleSize = 4;
    const rotationSpeed = 5;
    const fadeDuration = 1;

    function getTargetParticleCount() {
      return (window.innerWidth < 810) ? 30 : 60;
    }

    function initParticles(w, h) {
      particles = [];
      const count = getTargetParticleCount();
      const r = 44.94 * speed * density; // ~67.41
      const rotBase = rotationSpeed * 2.25 * Math.PI / 180; // ~0.1963

      for (let i = 0; i < count; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const rot = Math.random() * Math.PI * 2;
        particles.push({
          x: x,
          y: y,
          prevX: x,
          prevY: y,
          vx: (Math.random() - 0.5) * r * 0.08,
          vy: (Math.random() * 0.6 + 0.4) * r,
          vyMax: (Math.random() * 0.35 + 0.85) * r,
          size: Math.random() * particleSize + particleSize,
          rotation: rot,
          prevRotation: rot,
          rotationSpeed: (Math.random() * 0.6 + 0.7) * rotBase,
          fade: Math.random() * Math.max(0.001, fadeDuration),
          windPhase: Math.random() * Math.PI * 2,
          windSpeed: Math.random() * 0.06 + 0.02
        });
      }
    }

    function updatePhysics(w, h, dt) {
      const rBase = 42 * speed * density;
      const a = 21.6 * speed * density;
      const s = 3.6 * speed * density;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.prevX = p.x;
        p.prevY = p.y;
        p.prevRotation = p.rotation;

        const c = Math.sin(p.windPhase) * s;
        p.windPhase += p.windSpeed * dt;
        p.vx += c * dt;
        p.vx *= 0.995;
        p.vy += a * dt;
        p.vy = Math.min(p.vy, p.vyMax);
        p.x += (p.vx + c * 0.08) * dt;
        p.y += p.vy * dt;
        p.rotation += p.rotationSpeed * dt;
        if (p.rotation > Math.PI * 2) p.rotation -= Math.PI * 2;
        p.fade += dt;

        if (p.x < -40) {
          p.x = w + 40;
          p.fade = 0;
        }
        if (p.x > w + 40) {
          p.x = -40;
          p.fade = 0;
        }
        if (p.y > h + 40) {
          p.y = -40;
          p.x = Math.random() * w;
          p.vy = (Math.random() * 0.6 + 0.4) * rBase;
          p.vyMax = (Math.random() * 0.35 + 0.85) * rBase;
          p.vx = (Math.random() - 0.5) * rBase * 0.08;
          p.fade = 0;
          p.windPhase = Math.random() * Math.PI * 2;
        }
      }
    }

    function render(w, h, subStep) {
      ctx.clearRect(0, 0, w, h);
      const imgReady = petalImg.complete && petalImg.naturalWidth > 0;
      const scale = Math.min(1, Math.max(0.67, w / 800));
      const s = Math.max(0, Math.min(1, subStep));

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const pSize = Math.max(2, p.size * 10 * scale);
        const rx = p.prevX + (p.x - p.prevX) * s;
        const ry = p.prevY + (p.y - p.prevY) * s;
        const rRot = p.prevRotation + (p.rotation - p.prevRotation) * s;
        const fadeNorm = Math.max(0, Math.min(1, fadeDuration <= 0 ? 1 : p.fade / fadeDuration));
        const fadeAlpha = fadeNorm * fadeNorm * (3 - 2 * fadeNorm);

        if (imgReady) {
          ctx.save();
          ctx.globalAlpha = fadeAlpha;
          ctx.translate(rx, ry);
          ctx.rotate(rRot);
          ctx.drawImage(petalImg, -pSize / 2, -pSize / 2, pSize, pSize);
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = fadeAlpha;
          ctx.beginPath();
          ctx.arc(rx, ry, Math.max(1, p.size * scale), 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(235, 110, 130, 0.8)';
          ctx.fill();
          ctx.restore();
        }
      }
    }

    function tick(timestamp) {
      animId = null;
      if (!canvas.isConnected) {
        stop();
        return;
      }
      if (document.hidden || !inViewport || !canvas.parentElement || canvas.parentElement.offsetParent === null) {
        pause();
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const prevT = lastTime || timestamp;
      const delta = Math.max(0, (timestamp - prevT) / 1000);
      lastTime = timestamp;

      const smoothFactor = 0.1;
      avgDelta = avgDelta * (1 - smoothFactor) + delta * smoothFactor;
      const clampedDelta = Math.min(0.033, avgDelta);
      const subStepDt = 1 / 240;

      accumulator = Math.min(0.1, accumulator + clampedDelta);
      while (accumulator >= subStepDt) {
        updatePhysics(width, height, subStepDt);
        accumulator -= subStepDt;
      }

      const alphaLerp = accumulator / subStepDt;
      render(width, height, alphaLerp);

      animId = requestAnimationFrame(tick);
    }

    function resize() {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const newW = Math.max(1, Math.round(rect.width));
      const newH = Math.max(1, Math.round(rect.height));

      if (newW <= 1 || newH <= 1) return;

      dpr = Math.max(0.75, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3500000 / (newW * newH))));
      const pixelW = Math.max(1, Math.round(newW * dpr));
      const pixelH = Math.max(1, Math.round(newH * dpr));
      if (canvas.width !== pixelW) canvas.width = pixelW;
      if (canvas.height !== pixelH) canvas.height = pixelH;

      const count = getTargetParticleCount();
      if (Math.abs(width - newW) > 24 || Math.abs(height - newH) > 24 || particles.length !== count) {
        width = newW;
        height = newH;
        initParticles(width, height);
        lastTime = 0;
        accumulator = 0;
      } else {
        width = newW;
        height = newH;
      }
      syncPlayback();
    }

    function stop() {
      disposed = true;
      pause();
      if (intersectionObserver) intersectionObserver.disconnect();
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
      document.removeEventListener('visibilitychange', syncPlayback);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('orientationchange', resize, { passive: true });

    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas.parentElement);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(function(entries) {
        inViewport = entries.some(function(entry) { return entry.isIntersecting; });
        syncPlayback();
      });
      intersectionObserver.observe(canvas);
    }
    document.addEventListener('visibilitychange', syncPlayback);
    syncPlayback();

    return {
      resize: resize,
      stop: stop
    };
  }

  function setupPetalContainers() {
    const containers = document.querySelectorAll('[data-m="petals"]');
    if (!containers || containers.length === 0) return;

    containers.forEach(function(container) {
      if (container.dataset.petalsActive === 'true') return;
      container.dataset.petalsActive = 'true';
      container.style.transform = 'translateY(0px)';
      container.style.opacity = '1';
      container.style.pointerEvents = 'none';

      let innerDiv = container.querySelector('div');
      if (!innerDiv) {
        innerDiv = document.createElement('div');
        innerDiv.style.cssText = 'width:100%;height:100%;background-color:rgba(0,0,0,0);position:relative;overflow:hidden;pointer-events:none;';
        container.appendChild(innerDiv);
      } else {
        innerDiv.style.pointerEvents = 'none';
      }

      let canvas = innerDiv.querySelector('canvas');
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;image-rendering:auto;will-change:transform;pointer-events:none;';
        innerDiv.appendChild(canvas);
      } else {
        canvas.style.pointerEvents = 'none';
      }

      createPetalSystem(canvas, container);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupPetalContainers);
  } else {
    setupPetalContainers();
  }
  window.addEventListener('load', setupPetalContainers);
  setTimeout(setupPetalContainers, 500);
  setTimeout(setupPetalContainers, 1500);
})();
