(function () {
  var sizes = { phone: '(max-width: 809.98px)', mid: '(min-width: 810px) and (max-width: 1399.98px)', wide: '(min-width: 1400px)' };
  var size = Object.keys(sizes).filter(function (k) { return matchMedia(sizes[k]).matches; })[0] || 'phone';
  var root = document.documentElement;

  var sheet = document.createElement('link');
  sheet.rel = 'stylesheet';
  sheet.href = 'css/' + size + '.css';
  document.head.insertBefore(sheet, document.getElementById('extra'));
  document.body.insertAdjacentHTML('afterbegin', document.getElementById(size).textContent);
  Object.keys(sizes).forEach(function (k) { document.querySelector('script#' + k).remove(); });
  /* a different screen shape has its own layout */
  matchMedia(sizes[size]).addEventListener('change', function () { location.reload(); });

  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  /* ---------- music and opening screen ---------- */
  var song = new Audio('media/our-song.mp3');
  song.loop = true;
  song.preload = 'auto';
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
    '<div class="rs-frame"><img class="rs-pic" alt="Roshni and Swarup" src="images/couple.jpg">' +
    '<img class="rs-gold" alt="" src="images/frame.webp"></div>' +
    '<div class="rs-names">Roshni <em>&amp;</em> Swarup</div>' +
    '<div class="rs-small rs-date">25 December 2026</div><button type="button">Open our invitation</button></div>' + petals;
  root.style.overflow = 'hidden';
  cover.onclick = function () {
    cover.onclick = null;
    if (song.paused && !pausedByGuest) song.play();
    window.scrollTo(0, 0);
    cover.classList.add('rs-open');
    setTimeout(function () { cover.remove(); root.style.overflow = ''; }, 1550);
  };
  document.body.appendChild(cover);

  /* ---------- RSVP on WhatsApp ---------- */
  var form = document.querySelector('#rs-rsvp form');
  var attend = document.getElementById('rs-attend');
  attend.addEventListener('change', function () { document.querySelector('.rs-guests').style.display = attend.value === 'yes' ? '' : 'none'; });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var yes = attend.value === 'yes';
    var message = document.getElementById('rs-msg').value.trim();
    var lines = ['Wedding RSVP: Roshni & Swarup', 'Name: ' + document.getElementById('rs-name').value.trim(), 'Attending: ' + (yes ? 'Yes' : 'No')];
    if (yes) lines.push('Guests with me: ' + (document.getElementById('rs-count').value || '0'));
    if (message) lines.push('Message: ' + message);
    var chosen = e.submitter || form.querySelector('button[data-number]');
    var url = 'https://wa.me/' + chosen.getAttribute('data-number') + '?text=' + encodeURIComponent(lines.join('\n'));
    if (!window.open(url, '_blank')) window.location.href = url;
  });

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

  /* ---------- the names drift down as you scroll ---------- */
  var names = all('[data-m="names"]');
  function drift() {
    names.forEach(function (el) { el.style.transform = 'translateX(-50%) translateY(' + window.scrollY * 0.5 + 'px)'; });
  }
  addEventListener('scroll', drift, { passive: true });
  drift();

  /* ---------- the ships sail in and rock gently ---------- */
  all('[data-m="ship"]').forEach(function (ship) {
    var rest = ship.style.transform === 'none' ? '' : ship.style.transform;
    ship.style.pointerEvents = 'none';
    ship.style.transform = rest + ' translate(440px,-300px) scale(.6)';
    var seen = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      seen.disconnect();
      ship.style.transition = 'transform 2s cubic-bezier(.2,.7,.2,1)';
      ship.style.transform = rest || 'none';
      if (ship.firstElementChild && ship.firstElementChild.animate) {
        ship.firstElementChild.animate([{ rotate: '-1deg' }, { rotate: '1deg' }],
          { duration: 3200, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
      }
    }, { rootMargin: '0px 0px -15% 0px' });
    seen.observe(ship.parentElement);
  });
})();
