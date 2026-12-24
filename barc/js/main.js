(function () {
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* 신발 구조 벌려 보기 */
  var lab = $('#lab'), range = $('#open'), raf;
  function setOpen(v) { lab.style.setProperty('--o', v / 100); }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    range.value = 0; setOpen(0);
    var start;
    var run = function (t) {
      start = start || t + 600;
      var p = Math.min(1, Math.max(0, (t - start) / 1300)), e = 1 - Math.pow(1 - p, 3);
      range.value = e * 100; setOpen(e * 100);
      if (p < 1) raf = requestAnimationFrame(run);
    };
    raf = requestAnimationFrame(run);
  }
  ['pointerdown', 'keydown'].forEach(function (n) { range.addEventListener(n, function () { cancelAnimationFrame(raf); }); });
  range.addEventListener('input', function () { cancelAnimationFrame(raf); setOpen(range.value); });

  /* 겹 하나만 강조 */
  var layers = all('[data-layer]');
  layers.forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      layers.forEach(function (x) { x.setAttribute('aria-pressed', on && x === b); });
      if (on) lab.dataset.on = b.dataset.layer; else delete lab.dataset.on;
    });
  });

  /* 모바일 메뉴 */
  var nav = $('#nav'), mb = $('.menu-open');
  function menu(on) {
    nav.classList.toggle('on', on);
    mb.setAttribute('aria-expanded', on);
    mb.setAttribute('aria-label', on ? '메뉴 닫기' : '메뉴 열기');
    mb.querySelector('use').setAttribute('href', 'img/icons.svg#' + (on ? 'close' : 'menu'));
  }
  mb.addEventListener('click', function () { menu(!nav.classList.contains('on')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('on')) { menu(false); mb.focus(); } });

  /* 상품 종류 */
  var tabs = all('[data-f]'), list = $('.items');
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      tabs.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      list.dataset.view = b.dataset.f;
      all('.item').forEach(function (i) { i.hidden = b.dataset.f !== 'all' && i.dataset.cat !== b.dataset.f; });
    });
  });

  /* 장바구니와 안내 */
  var toast = $('.toast'), timer, count = $('.count'), n = 0;
  function say(t) { toast.textContent = t; toast.classList.add('on'); clearTimeout(timer); timer = setTimeout(function () { toast.classList.remove('on'); }, 2400); }
  all('[data-add]').forEach(function (b) {
    b.addEventListener('click', function () { count.textContent = ++n; count.hidden = false; count.parentNode.setAttribute('aria-label', '장바구니, 상품 ' + n + '개'); say('장바구니에 담았습니다'); });
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-draft]')) { e.preventDefault(); say('시안에서는 연결되지 않은 메뉴입니다'); }
  });
})();
