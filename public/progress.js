/*
 * Прогресс-трекинг курса.
 * Хранит отмеченные чекпоинты в localStorage по уникальному id недели,
 * восстанавливает состояние чекбоксов и пересчитывает индикаторы прогресса.
 * Подключается на каждую страницу через Starlight `head` (см. astro.config.mjs).
 */
(function () {
  'use strict';

  var KEY = 'ml-course-progress-v1';

  function loadState() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      /* localStorage недоступен (приватный режим и т.п.) — работаем без сохранения */
    }
  }

  function renderProgress(state) {
    var bars = document.querySelectorAll('.ml-progress');
    for (var i = 0; i < bars.length; i++) {
      var bar = bars[i];
      var start = parseInt(bar.getAttribute('data-progress-start'), 10);
      var end = parseInt(bar.getAttribute('data-progress-end'), 10);
      if (isNaN(start) || isNaN(end)) continue;

      var total = 0;
      var done = 0;
      for (var w = start; w <= end; w++) {
        total++;
        if (state[w]) done++;
      }
      var pct = total ? Math.round((done / total) * 100) : 0;

      var countEl = bar.querySelector('.ml-progress__count');
      var fillEl = bar.querySelector('.ml-progress__fill');
      if (countEl) countEl.textContent = done + ' / ' + total + ' (' + pct + ' %)';
      if (fillEl) fillEl.style.width = pct + '%';
      bar.setAttribute('data-complete', total > 0 && done === total ? 'true' : 'false');
    }
  }

  function init() {
    var state = loadState();
    var boxes = document.querySelectorAll('input[data-checkpoint]');
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i];
      var week = box.getAttribute('data-checkpoint');
      box.checked = !!state[week];
      if (!box.dataset.mlBound) {
        box.dataset.mlBound = '1';
        box.addEventListener('change', onChange);
      }
    }
    renderProgress(state);
  }

  function onChange(event) {
    var box = event.currentTarget;
    var week = box.getAttribute('data-checkpoint');
    var state = loadState();
    if (box.checked) {
      state[week] = true;
    } else {
      delete state[week];
    }
    saveState(state);
    renderProgress(state);
  }

  // Синхронизация между вкладками.
  window.addEventListener('storage', function (event) {
    if (event.key === KEY) init();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  // На случай навигации через Astro View Transitions (безвредно, если не используется).
  document.addEventListener('astro:page-load', init);
})();
