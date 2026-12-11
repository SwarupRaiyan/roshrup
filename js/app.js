(function () {
  var sizes = { phone: '(max-width: 809.98px)', mid: '(min-width: 810px) and (max-width: 1399.98px)', wide: '(min-width: 1400px)' };
  var size = Object.keys(sizes).filter(function (k) { return matchMedia(sizes[k]).matches; })[0] || 'phone';
  var root = document.documentElement;

  document.body.insertAdjacentHTML('afterbegin', document.getElementById(size).textContent);
  Object.keys(sizes).forEach(function (k) { document.querySelector('script#' + k).remove(); });
  /* a different screen shape has its own layout */
  matchMedia(sizes[size]).addEventListener('change', function () { location.reload(); });

  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  /* on screens wider than the 1500px design, scale the whole page up evenly instead of leaving empty sides */
  var page = document.getElementById('main'), grow = 1;
  function fit() {
    if (size !== 'wide') return;
    grow = Math.max(1, root.clientWidth / 1500);
    page.style.zoom = grow === 1 ? '' : grow;
  }
  fit();

  /* ---------- music and opening screen ---------- */
  var song = new Audio();
  song.loop = true;
  song.preload = 'none';
  song.src = 'media/our-song.mp3?v=2';
  var pausedByGuest = false;
  var PLAY = '<svg width="18" height="18" viewBox="0 0 24 24" fill="#e2ba72"><path d="M8 5v14l11-7z"/></svg>';
  var PAUSE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="#e2ba72"><rect x="6" y="4" width="4" height="16" rx="1.5"/><rect x="14" y="4" width="4" height="16" rx="1.5"/></svg>';

  var button = document.createElement('button');
  button.id = 'rs-music';
  button.type = 'button';
  function paint() {
    button.innerHTML = song.paused ? PLAY : PAUSE;
    button.setAttribute('aria-label', song.paused ? 'Play music' : 'Pause music');
  }
  button.onclick = function () {
    pausedByGuest = !song.paused;
    if (song.paused) song.play(); else song.pause();
  };
  song.addEventListener('play', paint);
  song.addEventListener('pause', paint);
  paint();
  document.body.appendChild(button);

  var cover = document.createElement('div');
  cover.id = 'rs-cover';
  var petals = '';
  for (var i = 0; i < 12; i++) {
    petals += '<img class="rs-petal" alt="" src="images/petal.webp" style="left:' + (i * 37 % 100) +
      '%;width:' + (18 + i * 7 % 20) + 'px;animation-duration:' + (7 + i % 5) + 's;animation-delay:-' + (i * 1.7).toFixed(1) + 's">';
  }
  cover.innerHTML = '<div class="rs-words"><div class="rs-small rs-top">The wedding of</div>' +
    '<div class="rs-frame"><img class="rs-pic" alt="Roshni and Swarup" fetchpriority="high" src="images/couple.jpg?v=3">' +
    '<img class="rs-gold" alt="" fetchpriority="high" src="images/frame' + (size === 'phone' ? '-s' : '') + '.webp"></div>' +
    '<div class="rs-names">Roshni <em>&amp;</em> Swarup</div>' +
    '<div class="rs-small rs-date">25 December 2026</div><button type="button">Open our invitation</button></div>' + petals;
  root.style.overflow = 'hidden';
  cover.onclick = function () {
    cover.onclick = null;
    if (song.paused && !pausedByGuest) song.play();
    /* open as soon as the first screen behind the cover has its pictures (never wait more than 8s) */
    var opened = false, label = cover.querySelector('button');
    function open() {
      if (opened) return;
      opened = true;
      window.scrollTo(0, 0);
      cover.classList.add('rs-open');
      scene();
      setTimeout(function () { cover.remove(); root.style.overflow = ''; }, 1550);
    }
    (firstReady || Promise.resolve()).then(open);
    setTimeout(open, 8000);
    setTimeout(function () { if (!opened) label.textContent = 'Opening…'; }, 200);
  };
  document.body.appendChild(cover);

  /* ---------- show the opening only once its pictures have arrived ---------- */
  function arrived(img) {
    img.loading = 'eager';
    return new Promise(function (done) {
      if (img.complete) return done();
      img.onload = img.onerror = done;
    });
  }
  var shown = false;
  function reveal() {
    if (shown) return;
    shown = true;
    var wait = document.getElementById('rs-wait');
    wait.classList.add('rs-gone');
    setTimeout(function () { wait.remove(); }, 700);
    /* now fetch the rest quietly, while the guest is looking at the opening */
    all('#main img').forEach(function (img) { img.loading = 'eager'; });
    song.preload = 'auto';
    song.load();
  }
  var firstReady = null;
  function ready() {
    var sky = new Image();
    sky.src = matchMedia('(min-aspect-ratio: 1/1)').matches ? 'images/sky-wide.webp' : 'images/sky-tall-s.webp';
    /* the cover appears as soon as its own pictures are here; the first screen behind it keeps loading meanwhile */
    var first = all('#main img').filter(function (img) { return img.getBoundingClientRect().top < window.innerHeight; });
    firstReady = Promise.all(first.map(arrived));
    var pictures = Array.prototype.slice.call(cover.querySelectorAll('img')).concat([sky]);
    Promise.all(pictures.map(arrived)).then(reveal);
  }
  ready();
  setTimeout(reveal, 9000);

  /* ---------- the opening scene: sky fades in, palace and garden rise ---------- */
  function scene() {
    [['.x-ylj85k', 'translateY(1000px) scale(1.5)', 5000],
     ['.x-18gievs', 'translateY(600px) rotate(12deg)', 5200],
     ['.x-11zh7yv', 'translateY(600px) rotate(15deg)', 5200],
     ['.x-1peofkq', 'translateY(600px) rotate(-10deg)', 5200]].forEach(function (part) {
      all(part[0]).forEach(function (el) {
        if (el.animate) el.animate([{ transform: part[1] }, { transform: 'translateY(0px)' }],
          { duration: part[2], easing: 'cubic-bezier(.16,1,.3,1)', composite: 'add' });
      });
    });
    all('.x-1b0kpk6').forEach(function (el) {
      if (el.animate) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 5000, easing: 'ease-out' });
    });
  }

  /* ---------- countdown to 25 December 2026, 1:30 PM in Dhaka ---------- */
  var when = Date.parse('2026-12-25T13:30:00+06:00');
  function count() {
    var s = Math.max(0, Math.floor((when - Date.now()) / 1000));
    var parts = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
    all('[data-m="count"]').forEach(function (p) {
      p.textContent = parts.map(function (n) { return (n < 10 ? '0' : '') + n; }).join(':');
    });
  }
  count();
  setInterval(count, 1000);

  /* ---------- everything that moves with your scrolling ---------- */
  var names = all('[data-m="names"]');
  var ships = all('[data-m="ship"]').map(function (el) {
    el.style.pointerEvents = 'none';
    if (el.animate) {
      el.animate([{ rotate: '0deg' }, { rotate: '1deg' }],
        { duration: 1000, direction: 'alternate', iterations: Infinity, easing: 'cubic-bezier(.44,0,.56,1)' });
    }
    return { el: el, rest: el.style.transform === 'none' ? '' : el.style.transform };
  });

  var map = null;
  function findMap() {
    var el = document.querySelector('.rs-map');
    while (el && !(el.hasAttribute('data-n') && getComputedStyle(el).position === 'sticky')) el = el.parentElement;
    return el;
  }
  var mapDrop = size === 'phone' ? 700 : 770;

  function topOf(el) { return el.getBoundingClientRect().top + window.scrollY; }
  function between(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  var mapTop = 0, mapHeight = 1;
  function measure() {
    view = root.clientHeight;
    ships.forEach(function (s) {
      var was = s.el.style.transform;
      s.el.style.transform = 'none';
      s.top = topOf(s.el);
      s.height = s.el.getBoundingClientRect().height || 1;
      s.el.style.transform = was;
    });
    map = map || findMap();
    if (map) {
      map.style.position = 'relative';
      map.style.transform = 'none';
      var top = map.style.top;
      map.style.top = '0px';
      mapTop = topOf(map);
      mapHeight = map.getBoundingClientRect().height || 1;
      map.style.position = '';
      map.style.top = top;
    }
    move();
  }

  var waiting = false, view = root.clientHeight;
  function ask() {
    if (!waiting) { waiting = true; requestAnimationFrame(move); }
  }
  function move() {
    waiting = false;
    var y = window.scrollY, still = false;
    names.forEach(function (el) { el.style.transform = 'translateX(-50%) translate3d(0,' + y * 0.5 / grow + 'px,0)'; });
    /* a ship sails in as far as you have scrolled towards it */
    ships.forEach(function (s) {
      var goal = 1 - between((y + view - s.top) / s.height);
      /* glide towards the new place, which hides the small steps of a finger scroll */
      if (s.left === undefined || Math.abs(goal - s.left) < 0.002) s.left = goal;
      else { s.left += (goal - s.left) * 0.16; still = true; }
      var left = s.left;
      s.el.style.transform = s.rest + ' translate3d(' + 440 * left + 'px,' + -300 * left + 'px,0) scale(' + (1 - 0.4 * left) + ')';
    });
    if (map) map.style.transform = 'translate3d(0,' + mapDrop * between((y - mapTop) / mapHeight) + 'px,0)';
    if (still) ask();
  }
  addEventListener('scroll', ask, { passive: true });
  var width = window.innerWidth;
  addEventListener('resize', function () {
    if (window.innerWidth !== width) { width = window.innerWidth; fit(); measure(); }
  });
  addEventListener('load', measure);
  if (window.ResizeObserver) new ResizeObserver(measure).observe(document.getElementById('main'));
  measure();
})();
