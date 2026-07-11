/* ==========================================================================
   background.js — wallpaper manager.
   Built-in presets are pure CSS (zero decode cost, defined in style.css).
   A user-uploaded photo is downscaled through an offscreen <canvas> to a
   1080p-max JPEG before being written to IndexedDB, so a giant phone photo
   never turns into an unbounded LocalStorage/DOM payload.

   Extended: now integrates with ColorEngine for automatic/manual theming.
   ========================================================================== */

const Background = (() => {
  const STORE_KEY = 'wallpaper';
  const IMG_KEY = 'wallpaper-custom';
  const PRESETS = [
    { id: 'red-cyber', label: 'Red Cyber' },
    { id: 'dark-minimal', label: 'Dark Minimal' },
    { id: 'black-gradient', label: 'Black Gradient' },
    { id: 'abstract-glass', label: 'Abstract Glass' },
    { id: 'red-sunset', label: 'Red Sunset' },
  ];
  const MAX_DIM = 1920;

  let bgLayer;

  function getSettings() {
    return Store.get(STORE_KEY, { type: 'preset', preset: 'red-cyber' });
  }

  async function apply() {
    const cfg = getSettings();
    if (cfg.type === 'custom') {
      try {
        const dataUrl = await ImageStore.getItem(IMG_KEY);
        if (dataUrl) {
          bgLayer.dataset.preset = 'custom';
          bgLayer.style.backgroundImage = `url("${dataUrl}")`;
          // Auto-extract colours if no manual override saved
          const savedColors = ColorEngine.getCurrent();
          const defaults = ColorEngine.getDefaults();
          const isDefault = Object.keys(defaults).every(k => savedColors[k] === defaults[k]);
          if (isDefault) {
            const palette = await ColorEngine.extractFromImage(dataUrl);
            ColorEngine.apply(palette);
          }
          return;
        }
      } catch (e) { console.warn('Failed to load custom wallpaper', e); }
      // fall back if the image failed to load
      setPreset('red-cyber', true);
      return;
    }
    bgLayer.style.backgroundImage = '';
    bgLayer.dataset.preset = cfg.preset || 'red-cyber';
    // Apply preset palette
    ColorEngine.applyPreset(cfg.preset || 'red-cyber');
  }

  function setPreset(id, skipSave) {
    if (!skipSave) Store.set(STORE_KEY, { type: 'preset', preset: id });
    bgLayer.style.backgroundImage = '';
    bgLayer.dataset.preset = id;
    ColorEngine.applyPreset(id);
  }

  function downscaleToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const reader = new FileReader();
      reader.onload = () => { img.src = reader.result; };
      reader.onerror = reject;
      img.onload = () => {
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          const scale = Math.min(MAX_DIM / width, MAX_DIM / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function setCustomImage(file) {
    const dataUrl = await downscaleToDataUrl(file);
    await ImageStore.put(IMG_KEY, dataUrl);
    Store.set(STORE_KEY, { type: 'custom' });
    // Extract and apply colours from the new image
    const palette = await ColorEngine.extractFromImage(dataUrl);
    ColorEngine.apply(palette);
    bgLayer.dataset.preset = 'custom';
    bgLayer.style.backgroundImage = `url("${dataUrl}")`;
  }

  /* ----------- Colour picker rows HTML ----------- */
  function colorRowsHtml(colors) {
    const groups = {};
    ColorEngine.BASE_VARS.forEach(v => {
      if (!groups[v.group]) groups[v.group] = [];
      groups[v.group].push(v);
    });

    let html = '';
    Object.entries(groups).forEach(([groupName, vars]) => {
      html += `<div class="theme-group-label">${groupName}</div><div class="theme-color-grid">`;
      vars.forEach(v => {
        const val = colors[v.key] || v.def;
        html += `<div class="theme-color-item">
          <input type="color" class="theme-color-input" data-key="${v.key}" data-css="${v.cssVar}" value="${val}" title="${v.label}" />
          <span class="theme-color-label">${v.label}</span>
        </div>`;
      });
      html += '</div>';
    });
    return html;
  }

  /* ---------------- modal ---------------- */
  function presetGridHtml(current) {
    return PRESETS.map(p =>
      `<div class="bg-preset-opt ${current === p.id ? 'active' : ''}" data-preset="${p.id}"><span>${p.label}</span></div>`
    ).join('');
  }

  function openPicker() {
    const cfg = getSettings();
    const currentColors = ColorEngine.getCurrent();
    const html = `
      <div class="modal-head">
        <h3>Background & Theme</h3>
        <button class="icon-btn small" data-close>${Icons.get('close')}</button>
      </div>
      <div class="modal-field">
        <label>Built-in wallpapers</label>
        <div class="bg-preset-grid" id="bgPresetGrid">${presetGridHtml(cfg.type === 'preset' ? cfg.preset : null)}</div>
      </div>
      <div class="bg-upload-zone" id="bgUploadZone">
        <span class="icon">${Icons.get('image')}</span>
        <div>Click to upload your own image</div>
        <div style="color:var(--text-faint); margin-top:4px;">Colours auto-extracted from your wallpaper</div>
      </div>
      <input type="file" id="bgFileInput" accept="image/*" hidden />
      <div class="theme-divider"></div>
      <div class="modal-field">
        <label>Theme Colours <span style="font-weight:400;text-transform:none;letter-spacing:0">(click swatches to customise)</span></label>
        <div id="themeColorPanel">${colorRowsHtml(currentColors)}</div>
      </div>
      <div class="modal-actions">
        <button class="btn ghost small" id="themeAutoBtn" title="Re-extract colours from current wallpaper">Auto from Wallpaper</button>
        <button class="btn ghost small" id="themeResetBtn" title="Reset to default red theme">Reset Default</button>
        <button class="btn ghost small" data-close>Close</button>
      </div>
    `;

    Modal.open(html, {
      onMount: (root) => {
        root.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', () => Modal.close()));

        // Preset selection
        root.querySelectorAll('.bg-preset-opt').forEach(el => {
          el.addEventListener('click', () => {
            setPreset(el.dataset.preset);
            root.querySelectorAll('.bg-preset-opt').forEach(o => o.classList.toggle('active', o === el));
            // Refresh the colour panel
            const newColors = ColorEngine.getCurrent();
            root.querySelector('#themeColorPanel').innerHTML = colorRowsHtml(newColors);
            wireColorInputs(root);
            App.toast('Background updated');
          });
        });

        // File upload
        const fileInput = root.querySelector('#bgFileInput');
        root.querySelector('#bgUploadZone').addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', async () => {
          const file = fileInput.files[0];
          if (!file) return;
          root.querySelector('#bgUploadZone').textContent = 'Optimizing image…';
          try {
            await setCustomImage(file);
            // Refresh colour panel with extracted palette
            const newColors = ColorEngine.getCurrent();
            root.querySelector('#themeColorPanel').innerHTML = colorRowsHtml(newColors);
            wireColorInputs(root);
            App.toast('Background & colours updated');
          } catch (e) {
            console.warn(e);
            App.toast('Could not load that image');
          }
        });

        // Auto from wallpaper
        root.querySelector('#themeAutoBtn').addEventListener('click', async () => {
          const curCfg = getSettings();
          if (curCfg.type === 'custom') {
            try {
              const dataUrl = await ImageStore.getItem(IMG_KEY);
              if (dataUrl) {
                const palette = await ColorEngine.extractFromImage(dataUrl);
                ColorEngine.apply(palette);
                root.querySelector('#themeColorPanel').innerHTML = colorRowsHtml(palette);
                wireColorInputs(root);
                App.toast('Colours extracted from wallpaper');
                return;
              }
            } catch (e) { /* fall through */ }
          }
          // For presets, apply preset palette
          ColorEngine.applyPreset(curCfg.preset || 'red-cyber');
          const newColors = ColorEngine.getCurrent();
          root.querySelector('#themeColorPanel').innerHTML = colorRowsHtml(newColors);
          wireColorInputs(root);
          App.toast('Preset colours applied');
        });

        // Reset to defaults
        root.querySelector('#themeResetBtn').addEventListener('click', () => {
          ColorEngine.resetToDefaults();
          const newColors = ColorEngine.getDefaults();
          root.querySelector('#themeColorPanel').innerHTML = colorRowsHtml(newColors);
          wireColorInputs(root);
          App.toast('Theme reset to defaults');
        });

        wireColorInputs(root);
      }
    });
  }

  function wireColorInputs(root) {
    root.querySelectorAll('.theme-color-input').forEach(input => {
      input.addEventListener('input', () => {
        // Live preview
        document.documentElement.style.setProperty(input.dataset.css, input.value);
      });
      input.addEventListener('change', () => {
        // Save on commit
        const current = ColorEngine.getCurrent();
        current[input.dataset.key] = input.value;
        ColorEngine.apply(current);
      });
    });
  }

  function init() {
    bgLayer = document.getElementById('bg-layer');
    apply();
    document.getElementById('backgroundBtn').addEventListener('click', openPicker);
  }

  return { init, openPicker };
})();
