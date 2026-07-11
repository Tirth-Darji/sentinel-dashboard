/* ==========================================================================
   layout.js — Free-form widget positioning with drag & resize.

   Widgets are absolutely positioned within .main-grid using percentage-based
   coordinates for resolution independence. Features:
   • Pointer-event-based drag from header / drag-handle
   • 8-point resize handles (4 corners + 4 edges)
   • AABB collision detection — widgets cannot overlap
   • Minimum size enforcement (200×150px equivalent)
   • Persistence to localStorage
   • "Layout Edit" toggle for resize handles visibility
   • "Reset Layout" to restore the default 3-column arrangement
   ========================================================================== */

const Layout = (() => {
  const STORE_KEY = 'widgetPositions';
  const MIN_W_PX = 200;
  const MIN_H_PX = 150;

  /* Default positions (percentage of .main-grid container) */
  const DEFAULT_POS = {
    calendar:  { x: 0,  y: 0,  w: 23, h: 48 },
    shortcuts: { x: 0,  y: 50, w: 23, h: 50 },
    todo:      { x: 24, y: 0,  w: 51, h: 100 },
    bookmarks: { x: 76, y: 0,  w: 24, h: 100 },
  };

  const HANDLE_DEFS = [
    { pos: 'nw', cursor: 'nwse-resize' },
    { pos: 'n',  cursor: 'ns-resize'   },
    { pos: 'ne', cursor: 'nesw-resize' },
    { pos: 'e',  cursor: 'ew-resize'   },
    { pos: 'se', cursor: 'nwse-resize' },
    { pos: 's',  cursor: 'ns-resize'   },
    { pos: 'sw', cursor: 'nesw-resize' },
    { pos: 'w',  cursor: 'ew-resize'   },
  ];

  let container, widgets, toggleBtn, editing = false;
  let positions = {};  // { widgetId: { x, y, w, h } }  all in %
  let activeOp = null; // tracks drag/resize in progress

  /* ---- Position persistence ---- */
  function loadPositions() {
    const saved = Store.get(STORE_KEY, null);
    positions = {};
    Object.keys(DEFAULT_POS).forEach(id => {
      positions[id] = saved && saved[id]
        ? { ...DEFAULT_POS[id], ...saved[id] }
        : { ...DEFAULT_POS[id] };
    });
  }

  function savePositions() {
    Store.set(STORE_KEY, positions);
  }

  /* ---- Apply positions to DOM ---- */
  function applyPositions() {
    widgets.forEach(w => {
      const id = w.dataset.widget;
      const p = positions[id];
      if (!p) return;
      w.style.left   = p.x + '%';
      w.style.top    = p.y + '%';
      w.style.width  = p.w + '%';
      w.style.height = p.h + '%';
    });
  }

  function applyOne(widget) {
    const p = positions[widget.dataset.widget];
    if (!p) return;
    widget.style.left   = p.x + '%';
    widget.style.top    = p.y + '%';
    widget.style.width  = p.w + '%';
    widget.style.height = p.h + '%';
  }

  /* ---- Collision detection ---- */
  function overlaps(a, b) {
    const PAD = 0.3; // small gap in % to prevent visual touching
    return !(a.x + a.w <= b.x + PAD || b.x + b.w <= a.x + PAD ||
             a.y + a.h <= b.y + PAD || b.y + b.h <= a.y + PAD);
  }

  function hasCollision(widgetId, proposed) {
    for (const [id, pos] of Object.entries(positions)) {
      if (id === widgetId) continue;
      if (overlaps(proposed, pos)) return true;
    }
    return false;
  }

  /* ---- Container geometry helpers ---- */
  function containerRect() {
    return container.getBoundingClientRect();
  }

  function pxToPctX(px) { return (px / containerRect().width) * 100; }
  function pxToPctY(px) { return (px / containerRect().height) * 100; }

  function minWPct() { return (MIN_W_PX / containerRect().width) * 100; }
  function minHPct() { return (MIN_H_PX / containerRect().height) * 100; }

  /* ---- Clamp position to container bounds ---- */
  function clampPos(p) {
    p.x = Math.max(0, Math.min(100 - p.w, p.x));
    p.y = Math.max(0, Math.min(100 - p.h, p.y));
    p.w = Math.max(minWPct(), Math.min(100 - p.x, p.w));
    p.h = Math.max(minHPct(), Math.min(100 - p.y, p.h));
    return p;
  }

  /* ---- Small-screen check ---- */
  function isSmallScreen() { return window.innerWidth <= 1100; }

  /* ---- Resize handles ---- */
  function createResizeHandles(widget) {
    HANDLE_DEFS.forEach(def => {
      const handle = document.createElement('div');
      handle.className = `widget-resize-handle rh-${def.pos}`;
      handle.style.cursor = def.cursor;
      handle.dataset.handlePos = def.pos;
      widget.appendChild(handle);
    });
  }

  /* ---- DRAG logic ---- */
  function startDrag(widget, e) {
    if (isSmallScreen()) return;
    e.preventDefault();
    const id = widget.dataset.widget;
    const startPos = { ...positions[id] };
    const startX = e.clientX;
    const startY = e.clientY;

    widget.classList.add('dragging');
    widget.style.zIndex = '10';
    widget.style.transition = 'none';

    activeOp = {
      type: 'drag',
      widget, id, startPos, startX, startY,
    };
  }

  /* ---- RESIZE logic ---- */
  function startResize(widget, handlePos, e) {
    if (isSmallScreen()) return;
    e.preventDefault();
    e.stopPropagation();
    const id = widget.dataset.widget;
    const startPos = { ...positions[id] };

    widget.classList.add('resizing');
    widget.style.zIndex = '10';
    widget.style.transition = 'none';

    activeOp = {
      type: 'resize',
      widget, id, handlePos, startPos,
      startX: e.clientX, startY: e.clientY,
    };
  }

  function onPointerMove(e) {
    if (!activeOp) return;
    e.preventDefault();

    const dx = pxToPctX(e.clientX - activeOp.startX);
    const dy = pxToPctY(e.clientY - activeOp.startY);
    const sp = activeOp.startPos;

    if (activeOp.type === 'drag') {
      const proposed = clampPos({ x: sp.x + dx, y: sp.y + dy, w: sp.w, h: sp.h });

      // Try full move
      if (!hasCollision(activeOp.id, proposed)) {
        positions[activeOp.id] = proposed;
      } else {
        // Try X-only
        const xOnly = clampPos({ x: sp.x + dx, y: sp.y, w: sp.w, h: sp.h });
        if (!hasCollision(activeOp.id, xOnly)) {
          positions[activeOp.id] = xOnly;
        } else {
          // Try Y-only
          const yOnly = clampPos({ x: sp.x, y: sp.y + dy, w: sp.w, h: sp.h });
          if (!hasCollision(activeOp.id, yOnly)) {
            positions[activeOp.id] = yOnly;
          }
          // else: stay put
        }
      }
      applyOne(activeOp.widget);

    } else if (activeOp.type === 'resize') {
      const hp = activeOp.handlePos;
      const proposed = { ...sp };

      // Apply delta to the correct edges
      if (hp.includes('w')) { proposed.x = sp.x + dx; proposed.w = sp.w - dx; }
      if (hp.includes('e') && !hp.includes('w')) { proposed.w = sp.w + dx; }
      if (hp === 'e') { proposed.w = sp.w + dx; }
      if (hp.includes('n')) { proposed.y = sp.y + dy; proposed.h = sp.h - dy; }
      if (hp.includes('s') && !hp.includes('n')) { proposed.h = sp.h + dy; }
      if (hp === 's') { proposed.h = sp.h + dy; }

      // Enforce min size
      const mw = minWPct(), mh = minHPct();
      if (proposed.w < mw) {
        if (hp.includes('w')) { proposed.x = sp.x + sp.w - mw; }
        proposed.w = mw;
      }
      if (proposed.h < mh) {
        if (hp.includes('n')) { proposed.y = sp.y + sp.h - mh; }
        proposed.h = mh;
      }

      // Clamp to bounds
      if (proposed.x < 0) { proposed.w += proposed.x; proposed.x = 0; }
      if (proposed.y < 0) { proposed.h += proposed.y; proposed.y = 0; }
      if (proposed.x + proposed.w > 100) proposed.w = 100 - proposed.x;
      if (proposed.y + proposed.h > 100) proposed.h = 100 - proposed.y;

      // Re-check min after clamping
      if (proposed.w < mw) proposed.w = mw;
      if (proposed.h < mh) proposed.h = mh;

      if (!hasCollision(activeOp.id, proposed)) {
        positions[activeOp.id] = proposed;
        applyOne(activeOp.widget);
      }
    }
  }

  function onPointerUp() {
    if (!activeOp) return;
    activeOp.widget.classList.remove('dragging', 'resizing');
    activeOp.widget.style.zIndex = '';
    activeOp.widget.style.transition = '';
    savePositions();
    activeOp = null;
  }

  /* ---- Wire events ---- */
  function wireWidget(widget) {
    // Drag from header or drag-handle
    const dragTargets = [
      widget.querySelector('.widget-head'),
      widget.querySelector('.widget-drag-handle'),
    ].filter(Boolean);

    dragTargets.forEach(target => {
      target.addEventListener('pointerdown', (e) => {
        // Don't start drag if clicking buttons inside the header
        if (e.target.closest('button, input, select, .icon-btn, .cal-nav')) return;
        startDrag(widget, e);
      });
    });

    // Resize handles
    createResizeHandles(widget);
    widget.querySelectorAll('.widget-resize-handle').forEach(handle => {
      handle.addEventListener('pointerdown', (e) => {
        startResize(widget, handle.dataset.handlePos, e);
      });
    });
  }

  /* ---- Layout edit toggle ---- */
  function setEditing(on) {
    editing = on;
    document.getElementById('dashboard').classList.toggle('layout-edit-on', editing);
  }

  function resetLayout() {
    Store.remove(STORE_KEY);
    loadPositions();
    applyPositions();
    App.toast('Layout reset');
  }

  /* ---- Init ---- */
  function init() {
    container = document.getElementById('mainGrid');
    widgets = Array.from(document.querySelectorAll('.widget[data-widget]'));
    toggleBtn = document.getElementById('layoutEditToggle');

    // Remove old slot classes
    widgets.forEach(w => {
      w.classList.remove('slot-a', 'slot-b', 'slot-c', 'slot-d');
      w.removeAttribute('draggable');
    });

    loadPositions();
    applyPositions();
    widgets.forEach(wireWidget);

    // Global pointer listeners for drag/resize
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);

    toggleBtn.addEventListener('click', () => setEditing(!editing));
    document.getElementById('resetLayoutBtn').addEventListener('click', resetLayout);

    // Re-check on resize
    window.addEventListener('resize', () => {
      if (isSmallScreen()) {
        widgets.forEach(w => {
          w.style.left = ''; w.style.top = '';
          w.style.width = ''; w.style.height = '';
        });
      } else {
        applyPositions();
      }
    });
  }

  return { init };
})();
