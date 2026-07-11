/* ==========================================================================
   app.js — wires everything together. Loads last, after every widget
   module has defined itself.
   ========================================================================== */

const App = (() => {
  const TITLE_KEY = 'dashTitle';
  let toastEl, toastTimer;

  /* ---------------- toast ---------------- */
  function toast(msg) {
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  /* ---------------- editable title ---------------- */
  function initTitle() {
    const titleEl = document.getElementById('dashTitle');
    const editBtn = document.getElementById('editTitleBtn');

    const saved = Store.get(TITLE_KEY, null);
    if (saved) titleEl.textContent = saved;

    function save() {
      const val = titleEl.textContent.trim() || 'Tirth Dashboard';
      titleEl.textContent = val;
      Store.set(TITLE_KEY, val);
    }

    editBtn.addEventListener('click', () => {
      const isEditing = titleEl.getAttribute('contenteditable') === 'true';
      if (isEditing) {
        titleEl.setAttribute('contenteditable', 'false');
        save();
      } else {
        titleEl.setAttribute('contenteditable', 'true');
        titleEl.focus();
        try { document.execCommand('selectAll', false, null); } catch (e) { /* selection is a nicety, not required */ }
      }
    });

    titleEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); titleEl.blur(); }
    });
    titleEl.addEventListener('blur', () => {
      if (titleEl.getAttribute('contenteditable') === 'true') {
        titleEl.setAttribute('contenteditable', 'false');
        save();
      }
    });
  }

  /* ---------------- export / import ---------------- */
  async function exportData() {
    try {
      const data = { exportedAt: new Date().toISOString(), version: 1, store: {} };
      Store.allKeys().forEach(k => { data.store[k] = Store.get(k, null); });
      try {
        const img = await ImageStore.getItem('wallpaper-custom');
        if (img) data.customWallpaper = img;
      } catch (e) { /* no custom wallpaper stored — fine */ }

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dashboard-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('Data exported');
    } catch (e) {
      console.warn('Export failed', e);
      toast('Export failed — see console for details');
    }
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data.store) throw new Error('Not a recognized backup file');
        Object.entries(data.store).forEach(([k, v]) => Store.set(k, v));
        if (data.customWallpaper) {
          await ImageStore.put('wallpaper-custom', data.customWallpaper);
        }
        toast('Data imported — reloading…');
        setTimeout(() => location.reload(), 700);
      } catch (e) {
        console.warn(e);
        toast('Could not read that file');
      }
    };
    reader.readAsText(file);
  }

  function initFooterExtras() {
    document.getElementById('exportBtn').addEventListener('click', exportData);
    const importInput = document.getElementById('importFile');
    document.getElementById('importBtn').addEventListener('click', () => importInput.click());
    importInput.addEventListener('change', () => {
      if (importInput.files[0]) importData(importInput.files[0]);
      importInput.value = '';
    });
  }

  /* ---------------- icon hydration for static toolbar icons ---------------- */
  function hydrateStaticIcons() {
    document.querySelectorAll('[data-icon]').forEach(el => {
      el.innerHTML = Icons.get(el.dataset.icon);
    });
    document.getElementById('editTitleIcon').innerHTML = Icons.get('edit');
  }

  /* ---------------- init ---------------- */
  let initialized = false;
  function init() {
    if (initialized) return; // guard against a stray duplicate DOMContentLoaded
    initialized = true;

    toastEl = document.getElementById('toast');

    Modal.init();
    hydrateStaticIcons();
    initTitle();
    initFooterExtras();

    Clock.init();
    Todo.init();       // load tasks before Calendar so deadline dots are correct on first paint
    Calendar.init();
    Shortcuts.init();
    Bookmarks.init();
    ColorEngine.init();  // restore saved theme before wallpaper loads
    Background.init();
    Layout.init();
  }

  return { init, toast };
})();

document.addEventListener('DOMContentLoaded', App.init);
