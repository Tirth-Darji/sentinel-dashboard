/* ==========================================================================
   bookmarks.js — collapsible bookmark categories.
   ========================================================================== */

const Bookmarks = (() => {
  const STORE_KEY = 'bookmarks';
  let categories = [];
  let listEl;

  function load() {
    categories = Store.get(STORE_KEY, null);
    if (categories === null) {
      categories = seedDefaults();
      save();
    }
  }
  function save() { Store.set(STORE_KEY, categories); }

  function seedDefaults() {
    const cat = (name, bookmarks) => ({
      id: Utils.uid(), name, collapsed: false,
      bookmarks: bookmarks.map(([name, url]) => ({ id: Utils.uid(), name, url })),
    });
    return [
      cat('Development', [
        ['GitHub', 'https://github.com/'],
        ['StackOverflow', 'https://stackoverflow.com/'],
      ]),
      cat('Cybersecurity', [
        ['HTB', 'https://www.hackthebox.com/'],
        ['THM', 'https://tryhackme.com/'],
        ['PortSwigger', 'https://portswigger.net/web-security'],
      ]),
      cat('College', [
        ['GSFC Portal', 'https://www.gsfcuniversity.ac.in/'],
        ['ERP', 'https://www.gsfcuniversity.ac.in/'],
      ]),
      cat('Productivity', [
        ['Gmail', 'https://mail.google.com/'],
        ['Google Drive', 'https://drive.google.com/'],
      ]),
    ];
  }

  /* ---------------- rendering ---------------- */
  function linkHtml(catId, bm) {
    return `
    <a class="bm-link" href="${Utils.escapeHtml(bm.url)}" target="_blank" rel="noopener noreferrer" data-cat="${catId}" data-bm="${bm.id}">
      <span class="icon">${Icons.get('link')}</span>
      <span class="bm-link-name">${Utils.escapeHtml(bm.name)}</span>
      <span class="bm-link-actions">
        <span class="icon-btn small" data-action="edit-bm" title="Edit">${Icons.get('edit')}</span>
        <span class="icon-btn small danger" data-action="delete-bm" title="Delete">${Icons.get('trash')}</span>
      </span>
    </a>`;
  }

  function categoryHtml(cat) {
    return `
    <div class="bm-category ${cat.collapsed ? 'collapsed' : ''}" data-cat="${cat.id}">
      <div class="bm-cat-head" data-action="toggle-collapse">
        <span class="icon chevron">${Icons.get('chevronDown')}</span>
        <span class="bm-cat-name">${Utils.escapeHtml(cat.name)}</span>
        <span class="bm-cat-count">${cat.bookmarks.length}</span>
        <span class="bm-cat-actions">
          <span class="icon-btn small" data-action="rename-cat" title="Rename">${Icons.get('edit')}</span>
          <span class="icon-btn small danger" data-action="delete-cat" title="Delete category">${Icons.get('trash')}</span>
        </span>
      </div>
      <div class="bm-cat-body">
        ${cat.bookmarks.map(bm => linkHtml(cat.id, bm)).join('')}
        <div class="bm-add-link-btn" data-action="add-bm">${Icons.get('plus')} Add bookmark</div>
      </div>
    </div>`;
  }

  function render() {
    listEl.innerHTML = categories.map(categoryHtml).join('');
  }

  /* ---------------- category modals ---------------- */
  function promptCategoryName(existingName) {
    return new Promise((resolve) => {
      const html = `
        <div class="modal-head">
          <h3>${existingName ? 'Rename Category' : 'New Category'}</h3>
          <button class="icon-btn small" data-close>${Icons.get('close')}</button>
        </div>
        <div class="modal-field">
          <label>Category name</label>
          <input type="text" id="catName" placeholder="e.g. Research" value="${Utils.escapeHtml(existingName || '')}" maxlength="30" />
        </div>
        <div class="modal-actions">
          <button class="btn ghost small" data-close>Cancel</button>
          <button class="btn primary small" id="catSave">Save</button>
        </div>`;
      let resolved = false;
      Modal.open(html, {
        onMount: (root) => {
          const submit = () => {
            const val = root.querySelector('#catName').value.trim();
            if (!val) return;
            resolved = true;
            Modal.close();
            resolve(val);
          };
          root.querySelector('#catSave').addEventListener('click', submit);
          root.querySelector('#catName').addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
          root.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', () => Modal.close()));
        },
        onClose: () => { if (!resolved) resolve(null); }
      });
    });
  }

  function openBookmarkForm(catId, existing) {
    const isEdit = !!existing;
    const bm = existing || { name: '', url: '' };
    const html = `
      <div class="modal-head">
        <h3>${isEdit ? 'Edit Bookmark' : 'Add Bookmark'}</h3>
        <button class="icon-btn small" data-close>${Icons.get('close')}</button>
      </div>
      <div class="modal-field">
        <label>Name</label>
        <input type="text" id="bmName" placeholder="e.g. PortSwigger" value="${Utils.escapeHtml(bm.name)}" maxlength="40" />
      </div>
      <div class="modal-field">
        <label>URL</label>
        <input type="url" id="bmUrl" placeholder="https://example.com" value="${Utils.escapeHtml(bm.url)}" />
      </div>
      <div class="modal-actions">
        ${isEdit ? `<button class="btn danger small" id="bmDelete" style="margin-right:auto">Delete</button>` : ''}
        <button class="btn ghost small" data-close>Cancel</button>
        <button class="btn primary small" id="bmSave">${isEdit ? 'Save Changes' : 'Add Bookmark'}</button>
      </div>`;

    Modal.open(html, {
      onMount: (root) => {
        root.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', () => Modal.close()));
        root.querySelector('#bmSave').addEventListener('click', () => {
          const name = root.querySelector('#bmName').value.trim();
          const urlRaw = root.querySelector('#bmUrl').value.trim();
          if (!name || !urlRaw) return;
          const url = Utils.normalizeUrl(urlRaw);
          const cat = categories.find(c => c.id === catId);
          if (isEdit) {
            Object.assign(bm, { name, url });
          } else {
            cat.bookmarks.push({ id: Utils.uid(), name, url });
          }
          save(); render();
          Modal.close();
          App.toast(isEdit ? 'Bookmark updated' : 'Bookmark added');
        });
        if (isEdit) {
          root.querySelector('#bmDelete').addEventListener('click', () => {
            const cat = categories.find(c => c.id === catId);
            cat.bookmarks = cat.bookmarks.filter(x => x.id !== bm.id);
            save(); render();
            Modal.close();
            App.toast('Bookmark removed');
          });
        }
      }
    });
  }

  /* ---------------- events ---------------- */
  function wireEvents() {
    listEl.addEventListener('click', async (e) => {
      const catEl = e.target.closest('.bm-category');
      if (!catEl) return;
      const catId = catEl.dataset.cat;
      const cat = categories.find(c => c.id === catId);

      const bmLink = e.target.closest('.bm-link');
      const action = e.target.closest('[data-action]')?.dataset.action;

      if (action === 'toggle-collapse') {
        cat.collapsed = !cat.collapsed;
        save(); render();
        return;
      }
      if (action === 'rename-cat') {
        const name = await promptCategoryName(cat.name);
        if (name) { cat.name = name; save(); render(); }
        return;
      }
      if (action === 'delete-cat') {
        categories = categories.filter(c => c.id !== catId);
        save(); render();
        App.toast('Category deleted');
        return;
      }
      if (action === 'add-bm') {
        openBookmarkForm(catId, null);
        return;
      }
      if (action === 'edit-bm') {
        e.preventDefault(); e.stopPropagation();
        const bm = cat.bookmarks.find(b => b.id === bmLink.dataset.bm);
        openBookmarkForm(catId, bm);
        return;
      }
      if (action === 'delete-bm') {
        e.preventDefault(); e.stopPropagation();
        cat.bookmarks = cat.bookmarks.filter(b => b.id !== bmLink.dataset.bm);
        save(); render();
        App.toast('Bookmark removed');
        return;
      }
      // clicking the link itself with no data-action just navigates (default <a> behavior)
    });

    document.getElementById('addCategoryBtn').addEventListener('click', async () => {
      const name = await promptCategoryName(null);
      if (name) {
        categories.push({ id: Utils.uid(), name, collapsed: false, bookmarks: [] });
        save(); render();
      }
    });
  }

  function init() {
    listEl = document.getElementById('bookmarkCategories');
    load();
    render();
    wireEvents();
  }

  return { init };
})();
