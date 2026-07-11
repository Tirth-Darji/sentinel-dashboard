/* ==========================================================================
   shortcuts.js — quick-launch grid. Each tile opens its URL in a new tab.
   Reordering uses the native HTML5 Drag and Drop API (no library needed).
   ========================================================================== */

const Shortcuts = (() => {
  const STORE_KEY = 'shortcuts';
  let items = [];
  let gridEl;
  let dragId = null;

  const ICON_CHOICES = ['mail', 'code', 'network', 'spark', 'target', 'shield', 'cap', 'building', 'stack', 'drive', 'globe'];

  function load() {
    items = Store.get(STORE_KEY, null);
    if (items === null) {
      items = seedDefaults();
      save();
    }
  }
  function save() { Store.set(STORE_KEY, items); }

  function seedDefaults() {
    return [
      { id: Utils.uid(), name: 'Gmail', url: 'https://mail.google.com/', icon: 'mail' },
      { id: Utils.uid(), name: 'GitHub', url: 'https://github.com/', icon: 'code' },
      { id: Utils.uid(), name: 'LinkedIn', url: 'https://www.linkedin.com/', icon: 'network' },
      { id: Utils.uid(), name: 'ChatGPT', url: 'https://chat.openai.com/', icon: 'spark' },
      { id: Utils.uid(), name: 'HTB', url: 'https://www.hackthebox.com/', icon: 'target' },
      { id: Utils.uid(), name: 'TryHackMe', url: 'https://tryhackme.com/', icon: 'shield' },
      { id: Utils.uid(), name: 'Cisco NetAcad', url: 'https://www.netacad.com/', icon: 'cap' },
      { id: Utils.uid(), name: 'GSFC Portal', url: 'https://www.gsfcuniversity.ac.in/', icon: 'building' },
    ];
  }

  function itemHtml(item) {
    return `
    <a class="shortcut-item" href="${Utils.escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer"
       draggable="true" data-id="${item.id}">
      <span class="sc-edit" data-action="edit" title="Edit">${Icons.get('edit')}</span>
      <span class="sc-icon">${Icons.get(item.icon)}</span>
      <span class="sc-name">${Utils.escapeHtml(item.name)}</span>
    </a>`;
  }

  function render() {
    gridEl.innerHTML = items.map(itemHtml).join('');
  }

  function iconPickerHtml(selected) {
    return ICON_CHOICES.map(k =>
      `<div class="icon-opt ${k === selected ? 'active' : ''}" data-icon-key="${k}">${Icons.get(k)}</div>`
    ).join('');
  }

  function openForm(existing) {
    const isEdit = !!existing;
    const item = existing || { name: '', url: '', icon: 'globe' };
    let chosenIcon = item.icon;

    const html = `
      <div class="modal-head">
        <h3>${isEdit ? 'Edit Shortcut' : 'Add Shortcut'}</h3>
        <button class="icon-btn small" data-close>${Icons.get('close')}</button>
      </div>
      <div class="modal-field">
        <label>Name</label>
        <input type="text" id="scName" placeholder="e.g. GitHub" value="${Utils.escapeHtml(item.name)}" maxlength="30" />
      </div>
      <div class="modal-field">
        <label>URL</label>
        <input type="url" id="scUrl" placeholder="https://example.com" value="${Utils.escapeHtml(item.url)}" />
      </div>
      <div class="modal-field">
        <label>Icon</label>
        <div class="icon-select-group" id="scIconGroup">${iconPickerHtml(chosenIcon)}</div>
      </div>
      <div class="modal-actions">
        ${isEdit ? `<button class="btn danger small" id="scDelete" style="margin-right:auto">Delete</button>` : ''}
        <button class="btn ghost small" data-close>Cancel</button>
        <button class="btn primary small" id="scSave">${isEdit ? 'Save Changes' : 'Add Shortcut'}</button>
      </div>
    `;

    Modal.open(html, {
      onMount: (root) => {
        root.querySelectorAll('.icon-opt').forEach(el => {
          el.addEventListener('click', () => {
            chosenIcon = el.dataset.iconKey;
            root.querySelectorAll('.icon-opt').forEach(o => o.classList.toggle('active', o === el));
          });
        });
        root.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', () => Modal.close()));

        root.querySelector('#scSave').addEventListener('click', () => {
          const name = root.querySelector('#scName').value.trim();
          const urlRaw = root.querySelector('#scUrl').value.trim();
          if (!name || !urlRaw) return;
          const url = Utils.normalizeUrl(urlRaw);
          if (isEdit) {
            Object.assign(item, { name, url, icon: chosenIcon });
          } else {
            items.push({ id: Utils.uid(), name, url, icon: chosenIcon });
          }
          save(); render();
          Modal.close();
          App.toast(isEdit ? 'Shortcut updated' : 'Shortcut added');
        });

        if (isEdit) {
          root.querySelector('#scDelete').addEventListener('click', () => {
            items = items.filter(x => x.id !== item.id);
            save(); render();
            Modal.close();
            App.toast('Shortcut removed');
          });
        }
      }
    });
  }

  function wireDragEvents() {
    gridEl.addEventListener('dragstart', (e) => {
      const el = e.target.closest('.shortcut-item');
      if (!el) return;
      dragId = el.dataset.id;
      el.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    gridEl.addEventListener('dragend', (e) => {
      const el = e.target.closest('.shortcut-item');
      if (el) el.classList.remove('dragging');
      dragId = null;
    });
    gridEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    });
    gridEl.addEventListener('drop', (e) => {
      e.preventDefault();
      const target = e.target.closest('.shortcut-item');
      if (!target || !dragId || target.dataset.id === dragId) return;
      const fromIdx = items.findIndex(x => x.id === dragId);
      const toIdx = items.findIndex(x => x.id === target.dataset.id);
      if (fromIdx === -1 || toIdx === -1) return;
      const [moved] = items.splice(fromIdx, 1);
      items.splice(toIdx, 0, moved);
      save(); render();
    });
  }

  function wireClickEvents() {
    gridEl.addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-action="edit"]');
      if (!editBtn) return; // otherwise let the <a> navigate normally
      e.preventDefault();
      e.stopPropagation();
      const id = editBtn.closest('.shortcut-item').dataset.id;
      openForm(items.find(x => x.id === id));
    });

    document.getElementById('addShortcutBtn').addEventListener('click', () => openForm(null));
  }

  function init() {
    gridEl = document.getElementById('shortcutGrid');
    load();
    render();
    wireDragEvents();
    wireClickEvents();
  }

  return { init };
})();
