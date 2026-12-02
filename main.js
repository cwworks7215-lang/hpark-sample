/* ブロッサム発達パーク 見本用の最小限のJS
   - トップの検索タブ(スマホ) / お気に入り・キープの切り替え
   - 絞り込みパネルの開閉 / チェック件数の固定バー / 見本の案内ダイアログ */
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
})();
