(function () {
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var $ = function (s) { return document.querySelector(s); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = Math.min(innerWidth, innerHeight) < 700;
  var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var ease = function (x) { x = clamp(x); return x * x * (3 - 2 * x); };

  ScrollCraft.mount(document.body);

  /* 연속 이미지: 스크롤 위치에 맞는 프레임을 그린다 */
  var seqs = all('[data-seq]').map(function (el) {
    var cv = el.querySelector('canvas');
    if (small) { cv.width = 660; cv.height = 440; }
    return { el: el, act: el.closest('[data-sc-act]'), cv: cv, cx: cv.getContext('2d'), n: +el.dataset.count,
      dir: 'img/' + el.dataset.seq + (small ? '-m/' : '/'), im: [], cur: null, drawn: -1, asked: false,
      map: el.dataset.map.split(' ').map(function (s) { return s.split(':').map(Number); }) };
  });
  function load(s) {
    s.asked = true;
    /* 듬성듬성 먼저 받아 빠른 스크롤에도 빈 화면이 없게 한다 */
    var order = [], step, i;
    for (step = 8; step >= 1; step /= 2) for (i = 0; i < s.n; i += step) if (order.indexOf(i) < 0) order.push(i);
    if (reduce) order = [s.act.classList.contains('scan') ? s.n - 1 : 0];
    var next = function () {
      if (!order.length) return;
      var k = order.shift(), im = new Image();
      im.onload = function () { s.im[k] = im; s.drawn = -1; next(); };
      im.onerror = next;
      im.src = s.dir + (k < 10 ? '0' : '') + k + '.webp';
    };
    for (i = 0; i < 5; i++) next();
  }
  function frameAt(map, p) {
    for (var i = 1; i < map.length; i++) if (p <= map[i][0]) {
      var a = map[i - 1], b = map[i]; return a[1] + (b[1] - a[1]) * (p - a[0]) / (b[0] - a[0]);
    }
    return map[map.length - 1][1];
  }
  function draw(s) {
    var r = s.act.getBoundingClientRect();
    if (!s.asked && r.top < innerHeight * 2.5) load(s);
    if (r.top > innerHeight || r.bottom < 0) return;
    var p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    var t = reduce ? (s.act.classList.contains('scan') ? s.n - 1 : 0) : frameAt(s.map, p);
    s.cur = s.cur === null || reduce ? t : s.cur + (t - s.cur) * .22;
    if (Math.abs(t - s.cur) < .05) s.cur = t;
    var want = Math.round(s.cur), k = -1, d;
    for (d = 0; d < s.n && k < 0; d++) { if (s.im[want - d]) k = want - d; else if (s.im[want + d]) k = want + d; }
    if (k < 0 || k === s.drawn) return;
    s.cx.clearRect(0, 0, s.cv.width, s.cv.height);
    s.cx.drawImage(s.im[k], 0, 0, s.cv.width, s.cv.height);
    s.drawn = k; s.el.classList.add('ok');
  }

  /* 한 걸음씩: [시작, 끝, 출발 위치, 도착 위치] 위치는 화면 높이 % */
  var walk = $('.walk'), L = $('.sl'), R = $('.sr'), PL = $('.pl'), PR = $('.pr');
  var wide = !matchMedia('(max-width:800px),(max-aspect-ratio:1/1)').matches;
  var far = wide ? 1 : .62;
  var path = { l: [[0, .01, 58, 58], [.24, .44, 58, 0]], r: [[.03, .24, 125, 24], [.48, .66, 24, 0]] };
  function place(el, legs, p) {
    var y = legs[0][2], lift = 0;
    legs.forEach(function (g) { if (p >= g[0]) { var t = ease((p - g[0]) / (g[1] - g[0])); y = g[2] + (g[3] - g[2]) * t; lift = Math.sin(t * Math.PI); } });
    el.style.setProperty('--y', y * far + 'vh'); el.style.setProperty('--s', 1 + lift * .07);
  }
  PL.style.transform = 'translate3d(var(--x),' + 58 * far + 'vh,0)'; PR.style.transform = 'translate3d(var(--x),' + 24 * far + 'vh,0)';
  function steps() {
    var r = walk.getBoundingClientRect(); if (r.top > innerHeight) return;
    var p = reduce ? 1 : clamp(-r.top / Math.max(1, r.height - innerHeight));
    place(L, path.l, p); place(R, path.r, p);
    var fade = 1 - ease((p - .7) / .2);
    PL.style.opacity = p > .26 && !reduce ? .1 * fade : 0; PR.style.opacity = p > .5 && !reduce ? .1 * fade : 0;
  }

  /* 헤더 바탕을 지금 구간의 색에 맞춘다 */
  var head = $('.head'), grounds = all('[data-ground]'), g = '';
  function tint() {
    var c = grounds[0].dataset.ground;
    grounds.forEach(function (s) { if (s.getBoundingClientRect().top <= 40) c = s.dataset.ground; });
    if (c !== g) { g = c; head.style.setProperty('--g', c); head.classList.toggle('on-dark', c === '#0f2e27'); }
  }
  (function loop() { seqs.forEach(draw); steps(); tint(); requestAnimationFrame(loop); })();

  /* 상품 종류, 장바구니, 안내 */
  var tabs = all('[data-f]'), list = $('.items');
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      tabs.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      list.dataset.view = b.dataset.f;
      all('.item').forEach(function (i) { i.hidden = b.dataset.f !== 'all' && i.dataset.cat !== b.dataset.f; });
      dispatchEvent(new Event('resize'));
    });
  });
  var toast = $('.toast'), timer, count = $('.count'), n = 0;
  function say(t) { toast.textContent = t; toast.classList.add('on'); clearTimeout(timer); timer = setTimeout(function () { toast.classList.remove('on'); }, 2400); }
  all('[data-add]').forEach(function (b) {
    b.addEventListener('click', function () { count.textContent = ++n; count.hidden = false; count.parentNode.setAttribute('aria-label', '장바구니, 상품 ' + n + '개'); say('장바구니에 담았습니다'); });
  });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-draft]')) { e.preventDefault(); say('시안에서는 연결되지 않은 메뉴입니다'); } });
})();
