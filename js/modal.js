/* ==========================================================================
   modal.js — a single reusable modal surface. Widgets hand it an HTML
   string plus lifecycle callbacks; it takes care of show/hide, backdrop
   click, and Escape-to-close.
   ========================================================================== */

const Modal = (() => {
  let overlay, root, onCloseCb = null;

  function open(html, { onMount, onClose } = {}) {
    root.innerHTML = html;
    overlay.classList.remove('hidden');
    onCloseCb = onClose || null;
    if (onMount) onMount(root);
    const firstInput = root.querySelector('input, textarea, select');
    if (firstInput) setTimeout(() => firstInput.focus(), 30);
  }

  function close() {
    if (overlay.classList.contains('hidden')) return;
    overlay.classList.add('hidden');
    root.innerHTML = '';
    if (onCloseCb) onCloseCb();
    onCloseCb = null;
  }

  function init() {
    overlay = document.getElementById('modalOverlay');
    root = document.getElementById('modalRoot');
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });
  }

  return { init, open, close };
})();
