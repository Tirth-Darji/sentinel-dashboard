/* ==========================================================================
   todo.js — the advanced task manager. Owns its own slice of LocalStorage
   ("tasks") and renders itself into #taskList. Also exposes getTasks() so
   the Calendar widget can mark deadline days without a second data store.
   ========================================================================== */

const Todo = (() => {
  const STORE_KEY = 'tasks';
  const FLAGS = ['Cybersecurity', 'College', 'Personal', 'Career', 'Important', 'Exam'];
  const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

  let tasks = [];
  let state = {
    search: '',
    status: 'all',      // all | active | completed
    priority: 'all',    // all | high | medium | low
    flag: 'all',        // all | <flag name>
  };

  let listEl, progressFillEl, progressLabelEl, emptyStateEl, searchInput;

  /* ---------------- persistence ---------------- */
  function load() {
    tasks = Store.get(STORE_KEY, null);
    if (tasks === null) {
      tasks = seedTasks();
      save();
    }
  }
  function save() { Store.set(STORE_KEY, tasks); }

  function seedTasks() {
    const now = Date.now();
    const inDays = (n) => new Date(now + n * 86400000).toISOString();
    return [
      {
        id: Utils.uid(), title: 'Confirm BOSS OS VM is the real image',
        description: 'Diff the VirtualBox instance against a stock Debian install before logging any CVE findings.',
        priority: 'high', flag: 'Cybersecurity', deadline: inDays(1),
        created: new Date(now - 86400000).toISOString(), completed: false, completedAt: null,
      },
      {
        id: Utils.uid(), title: 'Test ESP32 on the RuView CSI pipeline',
        description: 'Confirm CSI extraction works on the ESP32-D0WD-V3; document the two ESP8266s as incompatible.',
        priority: 'medium', flag: 'Personal', deadline: inDays(4),
        created: new Date(now - 2 * 86400000).toISOString(), completed: false, completedAt: null,
      },
      {
        id: Utils.uid(), title: 'Add GitHub link to resume',
        description: 'ATS review flagged the missing portfolio URL.',
        priority: 'medium', flag: 'Career', deadline: inDays(6),
        created: new Date(now - 3 * 86400000).toISOString(), completed: false, completedAt: null,
      },
      {
        id: Utils.uid(), title: 'Set up local dev environment',
        description: 'Kitty, Fish shell, and the II dotfiles reinstalled cleanly.',
        priority: 'low', flag: 'Personal', deadline: null,
        created: new Date(now - 5 * 86400000).toISOString(), completed: true, completedAt: new Date(now - 86400000).toISOString(),
      },
    ];
  }

  /* ---------------- CRUD ---------------- */
  function getTasks() { return tasks.slice(); }

  function addTask(data) {
    tasks.push({
      id: Utils.uid(),
      title: data.title.trim(),
      description: (data.description || '').trim(),
      priority: data.priority || 'medium',
      flag: data.flag || FLAGS[0],
      deadline: data.deadline || null,
      created: new Date().toISOString(),
      completed: false,
      completedAt: null,
    });
    save(); render(); Calendar.refresh();
  }

  function updateTask(id, patch) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    Object.assign(t, patch);
    save(); render(); Calendar.refresh();
  }

  function deleteTask(id) {
    tasks = tasks.filter(x => x.id !== id);
    save(); render(); Calendar.refresh();
  }

  function toggleComplete(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    t.completed = !t.completed;
    t.completedAt = t.completed ? new Date().toISOString() : null;
    save(); render(); Calendar.refresh();
  }

  /* ---------------- derived view ---------------- */
  function visibleTasks() {
    const q = state.search.trim().toLowerCase();
    let list = tasks.filter(t => {
      if (state.status === 'active' && t.completed) return false;
      if (state.status === 'completed' && !t.completed) return false;
      if (state.priority !== 'all' && t.priority !== state.priority) return false;
      if (state.flag !== 'all' && t.flag !== state.flag) return false;
      if (q && !(t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q))) return false;
      return true;
    });

    list.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (!a.completed) {
        const pDiff = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        if (pDiff !== 0) return pDiff;
        const ad = a.deadline ? new Date(a.deadline).getTime() : Infinity;
        const bd = b.deadline ? new Date(b.deadline).getTime() : Infinity;
        return ad - bd;
      }
      // completed: most recently completed first
      return new Date(b.completedAt || 0) - new Date(a.completedAt || 0);
    });

    return list;
  }

  /* ---------------- rendering ---------------- */
  function taskItemHtml(t) {
    const dl = Utils.formatDeadline(t.deadline);
    const checkIcon = Icons.get('check');
    return `
    <li class="task-item ${t.completed ? 'completed' : ''}" data-priority="${t.priority}" data-id="${t.id}">
      <div class="task-check" data-action="toggle" role="checkbox" aria-checked="${t.completed}" tabindex="0">${checkIcon}</div>
      <div class="task-main">
        <div class="task-title-row">
          <span class="prio-dot ${t.priority}"></span>
          <span class="task-title">${Utils.escapeHtml(t.title)}</span>
        </div>
        ${t.description ? `<div class="task-desc">${Utils.escapeHtml(t.description)}</div>` : ''}
        <div class="task-meta-row">
          <span class="badge flag">${Utils.escapeHtml(t.flag)}</span>
          <span class="badge deadline ${dl.level}" data-deadline-badge>${dl.text}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-btn small" data-action="edit" aria-label="Edit task">${Icons.get('edit')}</button>
        <button class="icon-btn small danger" data-action="delete" aria-label="Delete task">${Icons.get('trash')}</button>
      </div>
    </li>`;
  }

  function render() {
    const visible = visibleTasks();
    listEl.innerHTML = visible.map(taskItemHtml).join('');
    emptyStateEl.classList.toggle('hidden', visible.length > 0);

    const total = tasks.length;
    const done = tasks.filter(t => t.completed).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    progressFillEl.style.width = pct + '%';
    progressLabelEl.textContent = `${done} / ${total} \u00B7 ${pct}%`;
  }

  // Lightweight tick: refresh only the deadline badge text/colour so active
  // countdowns stay accurate without rebuilding the whole list every minute.
  function tickDeadlines() {
    listEl.querySelectorAll('.task-item').forEach(li => {
      const id = li.dataset.id;
      const t = tasks.find(x => x.id === id);
      if (!t) return;
      const badge = li.querySelector('[data-deadline-badge]');
      if (!badge) return;
      const dl = Utils.formatDeadline(t.deadline);
      badge.textContent = dl.text;
      badge.className = `badge deadline ${dl.level}`;
    });
  }

  /* ---------------- modal form ---------------- */
  function priorityPillsHtml(selected) {
    return ['high', 'medium', 'low'].map(p =>
      `<div class="priority-opt ${p === selected ? 'active' : ''}" data-p="${p}">${p[0].toUpperCase() + p.slice(1)}</div>`
    ).join('');
  }

  function flagOptionsHtml(selected) {
    return FLAGS.map(f => `<option value="${f}" ${f === selected ? 'selected' : ''}>${f}</option>`).join('');
  }

  function isoToLocalInputValue(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const pad = Utils.pad2;
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function openForm(existing) {
    const isEdit = !!existing;
    const t = existing || { title: '', description: '', priority: 'medium', flag: FLAGS[0], deadline: null };

    const html = `
      <div class="modal-head">
        <h3>${isEdit ? 'Edit Task' : 'New Task'}</h3>
        <button class="icon-btn small" data-close>${Icons.get('close')}</button>
      </div>
      <div class="modal-field">
        <label>Title</label>
        <input type="text" id="tfTitle" placeholder="What needs doing?" value="${Utils.escapeHtml(t.title)}" maxlength="120" />
      </div>
      <div class="modal-field">
        <label>Description</label>
        <textarea id="tfDesc" placeholder="Optional details…" maxlength="500">${Utils.escapeHtml(t.description)}</textarea>
      </div>
      <div class="modal-field">
        <label>Priority</label>
        <div class="priority-select-group" id="tfPriorityGroup">${priorityPillsHtml(t.priority)}</div>
      </div>
      <div class="modal-row">
        <div class="modal-field">
          <label>Flag</label>
          <select id="tfFlag">${flagOptionsHtml(t.flag)}</select>
        </div>
        <div class="modal-field">
          <label>Deadline</label>
          <input type="datetime-local" id="tfDeadline" value="${isoToLocalInputValue(t.deadline)}" />
        </div>
      </div>
      <div class="modal-actions">
        ${isEdit ? `<button class="btn danger small" id="tfDelete" style="margin-right:auto">Delete</button>` : ''}
        <button class="btn ghost small" data-close>Cancel</button>
        <button class="btn primary small" id="tfSave">${isEdit ? 'Save Changes' : 'Add Task'}</button>
      </div>
    `;

    Modal.open(html, {
      onMount: (root) => {
        let priority = t.priority;
        root.querySelectorAll('.priority-opt').forEach(el => {
          el.addEventListener('click', () => {
            priority = el.dataset.p;
            root.querySelectorAll('.priority-opt').forEach(o => o.classList.toggle('active', o === el));
          });
        });
        root.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', () => Modal.close()));

        root.querySelector('#tfSave').addEventListener('click', () => {
          const title = root.querySelector('#tfTitle').value.trim();
          if (!title) {
            root.querySelector('#tfTitle').focus();
            return;
          }
          const deadlineVal = root.querySelector('#tfDeadline').value;
          const payload = {
            title,
            description: root.querySelector('#tfDesc').value.trim(),
            priority,
            flag: root.querySelector('#tfFlag').value,
            deadline: deadlineVal ? new Date(deadlineVal).toISOString() : null,
          };
          if (isEdit) updateTask(t.id, payload);
          else addTask(payload);
          Modal.close();
          App.toast(isEdit ? 'Task updated' : 'Task added');
        });

        if (isEdit) {
          root.querySelector('#tfDelete').addEventListener('click', () => {
            deleteTask(t.id);
            Modal.close();
            App.toast('Task deleted');
          });
        }
      }
    });
  }

  /* ---------------- events ---------------- */
  function wireListEvents() {
    listEl.addEventListener('click', (e) => {
      const item = e.target.closest('.task-item');
      if (!item) return;
      const id = item.dataset.id;
      const action = e.target.closest('[data-action]')?.dataset.action;
      if (action === 'toggle') toggleComplete(id);
      else if (action === 'delete') deleteTask(id);
      else if (action === 'edit') openForm(tasks.find(x => x.id === id));
    });
    listEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const check = e.target.closest('.task-check');
      if (!check) return;
      e.preventDefault();
      toggleComplete(check.closest('.task-item').dataset.id);
    });
  }

  function wireToolbarEvents() {
    searchInput.addEventListener('input', Utils.debounce(() => {
      state.search = searchInput.value;
      render();
    }, 150));

    document.getElementById('filterChips').addEventListener('click', (e) => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      state.status = btn.dataset.filterValue;
      document.querySelectorAll('#filterChips .chip').forEach(c => c.classList.toggle('active', c === btn));
      render();
    });

    document.getElementById('priorityChips').addEventListener('click', (e) => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      state.priority = btn.dataset.filterValue;
      document.querySelectorAll('#priorityChips .chip').forEach(c => c.classList.toggle('active', c === btn));
      render();
    });

    document.getElementById('flagChips').addEventListener('click', (e) => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      state.flag = btn.dataset.filterValue;
      document.querySelectorAll('#flagChips .chip').forEach(c => c.classList.toggle('active', c === btn));
      render();
    });

    document.getElementById('moreFiltersBtn').addEventListener('click', () => {
      document.getElementById('filterPanel').classList.toggle('hidden');
    });

    document.getElementById('addTaskBtn').addEventListener('click', () => openForm(null));
  }

  function renderFlagChips() {
    const el = document.getElementById('flagChips');
    el.innerHTML = `<button class="chip active" data-filter-type="flag" data-filter-value="all">All</button>` +
      FLAGS.map(f => `<button class="chip" data-filter-type="flag" data-filter-value="${f}">${f}</button>`).join('');
  }

  function init() {
    listEl = document.getElementById('taskList');
    progressFillEl = document.getElementById('todoProgressFill');
    progressLabelEl = document.getElementById('todoProgressLabel');
    emptyStateEl = document.getElementById('taskEmptyState');
    searchInput = document.getElementById('todoSearch');

    load();
    renderFlagChips();
    wireListEvents();
    wireToolbarEvents();
    render();

    setInterval(tickDeadlines, 60000);
  }

  return { init, getTasks, addTask, updateTask, deleteTask, FLAGS };
})();
