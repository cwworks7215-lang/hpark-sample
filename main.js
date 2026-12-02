/* ブロッサム発達パーク 見本用の最小限のJS
   - トップの検索タブ(スマホ) / お気に入り・キープの切り替え
   - 絞り込みパネルの開閉 / チェック件数の固定バー / 見本の案内ダイアログ
   - 控えめな動き(見出しの1字ずつ表示・件数のカウントアップ・スクロールでのフェードアップ) */
(function () {
  'use strict';

  /* 検索ボックスのタブ(スマホ幅で2系統を切り替える) */
  var box = document.querySelector('.searchbox');
  if (box) {
    var tabs = box.querySelectorAll('[role="tab"]');
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab); });
      tab.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        next.focus(); select(next);
      });
    });
    function select(tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      box.setAttribute('data-active', tab.getAttribute('data-key'));
    }
  }

  /* お気に入り・キープ・リストに保存(押した状態は aria-pressed と文字で示す) */
  document.querySelectorAll('[data-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var label = btn.querySelector('[data-label]');
      if (label) label.textContent = on ? label.getAttribute('data-on') : label.getAttribute('data-off');
    });
  });

  /* ダイアログ(絞り込み・見本の案内) */
  var notice = document.getElementById('notice');
  function openNotice(title, names) {
    if (!notice) return;
    notice.querySelector('[data-notice-title]').textContent = title;
    var list = notice.querySelector('[data-notice-list]');
    list.innerHTML = '';
    (names || []).forEach(function (n) { var li = document.createElement('li'); li.textContent = n; list.appendChild(li); });
    list.hidden = !names || !names.length;
    notice.showModal();
  }
  document.querySelectorAll('[data-open-dialog]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var d = document.getElementById(btn.getAttribute('data-open-dialog'));
      if (d && d.showModal) d.showModal();
    });
  });
  document.querySelectorAll('[data-close-dialog]').forEach(function (btn) {
    btn.addEventListener('click', function () { btn.closest('dialog').close(); });
  });
  document.querySelectorAll('[data-inquiry]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openNotice('「' + btn.getAttribute('data-inquiry') + '」への問い合わせ', []);
    });
  });

  /* A案: 絞り込みカラム(スマホでは全画面のパネル) */
  var side = document.getElementById('a-side');
  var lastOpener = null;
  document.querySelectorAll('[data-open-side]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!side) return;
      lastOpener = btn;
      side.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      side.querySelector('h2').focus();
    });
  });
  if (side) {
    side.querySelector('[data-close-side]').addEventListener('click', closeSide);
    side.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSide(); });
  }
  function closeSide() {
    side.classList.remove('is-open');
    document.body.style.overflow = '';
    if (lastOpener) lastOpener.focus();
  }

  /* A案: チェックした施設の件数を固定バーに出す */
  var checks = document.querySelectorAll('[data-check]');
  var countEl = document.querySelector('[data-check-count]');
  var bulk = document.querySelector('[data-bulk]');
  function update() {
    var names = [];
    checks.forEach(function (c) {
      c.closest('.acard').classList.toggle('is-checked', c.checked);
      if (c.checked) names.push(c.value);
    });
    if (countEl) countEl.textContent = names.length;
    if (bulk) bulk.setAttribute('aria-disabled', names.length ? 'false' : 'true');
    return names;
  }
  checks.forEach(function (c) { c.addEventListener('change', update); });
  if (bulk) {
    bulk.addEventListener('click', function () {
      var names = update();
      if (!names.length) {
        openNotice('施設にチェックを入れてください', []);
        return;
      }
      openNotice('チェックした' + names.length + '件の施設にまとめて問い合わせ', names);
    });
    update();
  }
  /* ---------- 動き ----------
     動きを減らす設定・IntersectionObserver非対応では何もしない(HTMLのままの完成形を表示) */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* 1. スプリットテキスト: 読み上げは親の aria-label で1文として伝え、1字ごとの span は aria-hidden */
  var title = document.querySelector('.hero__title');
  if (title && !reduce) {
    var n = 0;
    title.setAttribute('aria-label', title.textContent);
    title.querySelectorAll('.l1, .l2').forEach(function (line) {
      var chars = Array.from(line.textContent);
      line.textContent = '';
      chars.forEach(function (c) {
        // 句読点は直前の字と同じ span に入れて、行頭に来ないようにする
        if (/[、。]/.test(c) && line.lastChild) { line.lastChild.textContent += c; return; }
        var sp = document.createElement('span');
        sp.className = 'ch';
        sp.setAttribute('aria-hidden', 'true');
        sp.style.setProperty('--i', n++);
        sp.textContent = c;
        line.appendChild(sp);
      });
    });
    title.classList.add('is-split');
    // 文字の形が途中で変わらないよう、Webフォントの読み込みを待ってから再生(待つのは最長0.6秒)
    var played = false;
    var play = function () { if (!played) { played = true; title.classList.add('is-play'); } };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(play);
    else play();
    setTimeout(play, 600);
  }

  /* 2. カウントアップ: 読み上げ用に最終値を別に置き、数える数字は aria-hidden。
     幅は最終値の幅で固定する(見えない複製で測り、Webフォントの読み込み後に測り直す) */
  var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  if (!reduce && hasIO) {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var to = +el.getAttribute('data-count');
      var fmt = function (v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
      var ruler = el.cloneNode(true);
      ruler.removeAttribute('data-count');
      ruler.setAttribute('aria-hidden', 'true');
      ruler.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;pointer-events:none';
      el.parentNode.appendChild(ruler);
      var fit = function () { el.style.minWidth = ruler.getBoundingClientRect().width + 'px'; };
      fit();
      var sr = document.createElement('span');
      sr.className = 'visually-hidden';
      sr.textContent = fmt(to);
      el.parentNode.insertBefore(sr, el.nextSibling);
      el.setAttribute('aria-hidden', 'true');
      el.textContent = '0';
      fontsReady.then(function () {
        fit();
        ruler.remove();
        var io = new IntersectionObserver(function (es) {
          if (!es[0].isIntersecting) return;
          io.disconnect();
          var t0 = null, dur = 1200;
          function step(t) {
            if (t0 === null) t0 = t;
            var k = Math.min(1, (t - t0) / dur);
            el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3))));
            if (k < 1) requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        });
        io.observe(el);
      });
    });
  }

  /* 3. フェードアップ+スタッガー(1回だけ)。出し終えたらクラスを外し、ホバーの反応を遅らせない */
  if (!reduce && hasIO) {
    var show = function (el) {
      el.classList.add('is-in');
      var wait = (parseFloat(el.style.getPropertyValue('--d')) || 0) + 600;
      setTimeout(function () { el.classList.remove('rv', 'rv--s', 'rv--q', 'is-in'); el.style.removeProperty('--d'); }, wait);
    };
    var groups = ['.themes__list > li', '.fcards > .fcard', '.ccards > li', '.steps > li', '.cta-band__inner'];
    var revealIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { revealIO.unobserve(e.target); show(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    groups.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el, i) {
        el.classList.add('rv');
        el.style.setProperty('--d', Math.min(i, 6) * 80 + 'ms');
        revealIO.observe(el);
      });
    });

    /* 検索結果のカード: 最初の画面内の分だけ軽く順に、画面外の分は出てきた時に短く */
    var cards = document.querySelectorAll('.g-list > .gcard, .a-list > .acard');
    if (cards.length) {
      var first = true;
      var cardIO = new IntersectionObserver(function (es) {
        var k = 0;
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          cardIO.unobserve(e.target);
          if (first) e.target.style.setProperty('--d', Math.min(k++, 3) * 60 + 'ms');
          else e.target.classList.add('rv--q');
          show(e.target);
        });
        first = false;
      });
      cards.forEach(function (el) { el.classList.add('rv', 'rv--s'); cardIO.observe(el); });
    }
  }
})();
