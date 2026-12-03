/* Local controls for the experience and dining detail studies. */
(function () {
  'use strict';
  if (window.self !== window.top) document.documentElement.classList.add('detail-study-embedded');

  document.querySelectorAll('[data-detail-study-tabs]').forEach(root => {
    const buttons = Array.from(root.querySelectorAll('[data-detail-study-tab]'));
    const panels = Array.from(root.querySelectorAll('[data-detail-study-panel]'));
    const nav = root.querySelector('.detail-study-tabs');
    if (!nav || !buttons.length) return;
    nav.setAttribute('role', 'tablist');
    function choose(key, focus) {
      buttons.forEach(button => {
        const active = button.dataset.detailStudyTab === key;
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-controls', `detail-study-panel-${button.dataset.detailStudyTab}`);
        button.setAttribute('aria-selected', String(active));
        button.tabIndex = active ? 0 : -1;
        if (active && focus) button.focus();
      });
      panels.forEach(panel => {
        panel.setAttribute('role', 'tabpanel');
        panel.tabIndex = 0;
        panel.hidden = panel.dataset.detailStudyPanel !== key;
      });
    }
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => choose(button.dataset.detailStudyTab));
      button.addEventListener('keydown', event => {
        const next = event.key === 'ArrowRight' ? (index + 1) % buttons.length : event.key === 'ArrowLeft' ? (index + buttons.length - 1) % buttons.length : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : null;
        if (next !== null) { event.preventDefault(); choose(buttons[next].dataset.detailStudyTab, true); }
      });
    });
    choose(buttons[0].dataset.detailStudyTab);
  });

  const board = document.querySelector('[data-detail-study-board]');
  if (!board) return;
  let type = 'experience';
  let device = 'desktop';
  let position = 'middle';
  const frames = Array.from(board.querySelectorAll('iframe'));
  function resize() {
    frames.forEach(frame => {
      const width = device === 'mobile' ? 390 : 1200;
      const scale = frame.parentElement.clientWidth / width;
      frame.style.width = `${width}px`;
      frame.style.height = `${740 / scale}px`;
      frame.style.transform = `scale(${scale})`;
    });
  }
  function setFramePosition(frame) {
    try {
      const doc = frame.contentDocument;
      if (!doc?.querySelector('.detail-study')) return;
      doc.documentElement.classList.toggle('detail-study-middle-only', position === 'middle');
      frame.contentWindow.scrollTo({ top: 0, behavior: 'instant' });
    } catch (_) { /* Preview pages are same-origin in the local build. */ }
  }
  function switchType(next) {
    type = next;
    board.querySelectorAll('[data-detail-type]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.detailType === type)));
    frames.forEach(frame => {
      const src = frame.dataset[`${type}Src`];
      if (frame.getAttribute('src') !== src) frame.src = src;
    });
    board.querySelectorAll('[data-detail-full]').forEach((link, index) => {
      const slug = ['editorial','guide','overview'][index];
      link.href = `/previews/details/${type}/${slug}/`;
    });
    board.querySelectorAll('.detail-board-option iframe').forEach(frame => frame.title = `${frame.parentElement.parentElement.querySelector('h2').textContent} ${type} preview`);
  }
  board.querySelectorAll('[data-detail-type]').forEach(button => button.addEventListener('click', () => switchType(button.dataset.detailType)));
  board.querySelectorAll('[data-preview-device]').forEach(button => button.addEventListener('click', () => {
    device = button.dataset.previewDevice;
    board.dataset.device = device;
    board.querySelectorAll('[data-preview-device]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    resize(); frames.forEach(setFramePosition);
  }));
  board.querySelectorAll('[data-preview-position]').forEach(button => button.addEventListener('click', () => {
    position = button.dataset.previewPosition;
    board.querySelectorAll('[data-preview-position]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    frames.forEach(setFramePosition);
  }));
  frames.forEach(frame => {
    frame.addEventListener('load', () => { resize(); setFramePosition(frame); });
    if (frame.contentDocument?.readyState === 'complete') setFramePosition(frame);
  });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(board.querySelector('.detail-board-options'));
  else window.addEventListener('resize', resize);
  resize();
  if (new URLSearchParams(window.location.search).get('type') === 'dining') switchType('dining');
})();
