/* ==========================================================================
   colorengine.js — Theme colour engine.
   • Extracts dominant colours from a wallpaper image (canvas sampling +
     median-cut quantization).
   • Derives a full CSS-variable theme from the extracted palette.
   • Supports fine-grained manual override of 14 base colour variables.
   • Automatically generates all rgba/glow variants from base colours.
   • Persists the active colour map to localStorage via Store.
   ========================================================================== */

const ColorEngine = (() => {
  const STORE_KEY = 'themeColors';
  const root = document.documentElement;

  /* ---- The 14 user-controllable base colours ---- */
  const BASE_VARS = [
    { key: 'accent',      cssVar: '--accent',       label: 'Accent',          def: '#b8151f', group: 'Accent' },
    { key: 'accentBright', cssVar: '--accent-bright', label: 'Accent Bright',  def: '#e8323a', group: 'Accent' },
    { key: 'accentDim',   cssVar: '--accent-dim',    label: 'Accent Dim',     def: '#7a1015', group: 'Accent' },
    { key: 'bgBlack',     cssVar: '--bg-black',      label: 'Background',     def: '#0a0707', group: 'Background' },
    { key: 'bgBlack2',    cssVar: '--bg-black-2',    label: 'Background Alt', def: '#0e0a0a', group: 'Background' },
    { key: 'textHi',      cssVar: '--text-hi',       label: 'Text Primary',   def: '#f4ece8', group: 'Text' },
    { key: 'textMid',     cssVar: '--text-mid',      label: 'Text Secondary', def: '#c9bab5', group: 'Text' },
    { key: 'textLow',     cssVar: '--text-low',      label: 'Text Tertiary',  def: '#8a7a76', group: 'Text' },
    { key: 'textFaint',   cssVar: '--text-faint',    label: 'Text Faint',     def: '#5c4f4c', group: 'Text' },
    { key: 'success',     cssVar: '--success',       label: 'Success',        def: '#4fae72', group: 'Status' },
    { key: 'warning',     cssVar: '--warning',       label: 'Warning',        def: '#e0902f', group: 'Status' },
    { key: 'prioHigh',    cssVar: '--prio-high',     label: 'High Priority',  def: '#e8323a', group: 'Priority' },
    { key: 'prioMedium',  cssVar: '--prio-medium',   label: 'Medium Priority',def: '#e0902f', group: 'Priority' },
    { key: 'prioLow',     cssVar: '--prio-low',      label: 'Low Priority',   def: '#4fae72', group: 'Priority' },
  ];

  /* ---- Preset palettes for built-in wallpapers ---- */
  const PRESET_PALETTES = {
    'red-cyber':     null, // null = use defaults
    'dark-minimal':  { accent: '#6b6b7b', accentBright: '#9595a8', accentDim: '#3e3e4d', bgBlack: '#0b0b0c', bgBlack2: '#131011', textHi: '#e8e8ec', textMid: '#b0b0b8', textLow: '#78787f', textFaint: '#4e4e54' },
    'black-gradient': { accent: '#8a3030', accentBright: '#c04545', accentDim: '#5a1f1f', bgBlack: '#060404', bgBlack2: '#100a0a', textHi: '#eae4e0', textMid: '#c0b4b0', textLow: '#887a76', textFaint: '#5a4f4c' },
    'abstract-glass': null,
    'red-sunset':    { accent: '#c03030', accentBright: '#e84848', accentDim: '#6e1218', bgBlack: '#0e0306', bgBlack2: '#1c0606', textHi: '#f4e8e8', textMid: '#d0b0b0', textLow: '#907070', textFaint: '#604848' },
  };

  /* ---- Colour helpers ---- */
  function hexToRgb(hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
    return { r: parseInt(hex.slice(0,2),16), g: parseInt(hex.slice(2,4),16), b: parseInt(hex.slice(4,6),16) };
  }

  function rgbToHex(r, g, b) {
    return '#' + [r,g,b].map(c => Math.max(0,Math.min(255,Math.round(c))).toString(16).padStart(2,'0')).join('');
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r,g,b), min = Math.min(r,g,b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return { h, s, l };
  }

  function hslToHex(h, s, l) {
    let r, g, b;
    if (s === 0) { r = g = b = l; }
    else {
      const hue2rgb = (p, q, t) => { if(t<0)t+=1; if(t>1)t-=1; if(t<1/6)return p+(q-p)*6*t; if(t<1/2)return q; if(t<2/3)return p+(q-p)*(2/3-t)*6; return p; };
      const q = l < 0.5 ? l*(1+s) : l+s-l*s;
      const p = 2*l - q;
      r = hue2rgb(p, q, h + 1/3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1/3);
    }
    return rgbToHex(Math.round(r*255), Math.round(g*255), Math.round(b*255));
  }

  function rgba(hex, alpha) {
    const {r,g,b} = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /* ---- Apply a colour map to CSS variables ---- */
  function applyToDOM(colors) {
    // Set base variables
    BASE_VARS.forEach(v => {
      const val = colors[v.key] || v.def;
      root.style.setProperty(v.cssVar, val);
    });

    // Derive rgba / glow variants from base colours
    const accent = colors.accent || BASE_VARS[0].def;
    const accentBright = colors.accentBright || BASE_VARS[1].def;
    const bgBlack = colors.bgBlack || BASE_VARS[3].def;
    const textHi = colors.textHi || BASE_VARS[5].def;
    const success = colors.success || BASE_VARS[9].def;
    const warning = colors.warning || BASE_VARS[10].def;

    root.style.setProperty('--glass',            rgba(bgBlack, 0.52));
    root.style.setProperty('--glass-strong',     rgba(bgBlack, 0.72));
    root.style.setProperty('--glass-border',     rgba(textHi, 0.09));
    root.style.setProperty('--glass-border-hi',  rgba(accentBright, 0.35));
    root.style.setProperty('--hairline',         'rgba(255,255,255,0.06)');
    root.style.setProperty('--accent-glow',      rgba(accent, 0.45));
    root.style.setProperty('--accent-glow-soft', rgba(accent, 0.18));
    root.style.setProperty('--success-glow',     rgba(success, 0.25));
    root.style.setProperty('--warning-glow',     rgba(warning, 0.25));
    root.style.setProperty('--danger',           accentBright);
  }

  function getDefaults() {
    const d = {};
    BASE_VARS.forEach(v => { d[v.key] = v.def; });
    return d;
  }

  function getSaved() {
    return Store.get(STORE_KEY, null);
  }

  function save(colors) {
    Store.set(STORE_KEY, colors);
  }

  function apply(colors) {
    applyToDOM(colors);
    save(colors);
  }

  function resetToDefaults() {
    Store.remove(STORE_KEY);
    applyToDOM(getDefaults());
  }

  /* ---- Image colour extraction ---- */
  function extractFromImage(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const sz = 64;
        canvas.width = sz; canvas.height = sz;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, sz, sz);
        const data = ctx.getImageData(0, 0, sz, sz).data;

        // Collect pixels
        const pixels = [];
        for (let i = 0; i < data.length; i += 4) {
          pixels.push([data[i], data[i+1], data[i+2]]);
        }

        // Simple median-cut quantization to 8 buckets
        const palette = medianCut(pixels, 3);
        resolve(deriveThemeFromPalette(palette));
      };
      img.onerror = () => resolve(getDefaults());
      img.src = dataUrl;
    });
  }

  function medianCut(pixels, depth) {
    if (depth === 0 || pixels.length === 0) {
      // Average the bucket
      if (pixels.length === 0) return [[0,0,0]];
      let r = 0, g = 0, b = 0;
      pixels.forEach(p => { r += p[0]; g += p[1]; b += p[2]; });
      const n = pixels.length;
      return [[Math.round(r/n), Math.round(g/n), Math.round(b/n)]];
    }
    // Find channel with greatest range
    let rMin=255,rMax=0,gMin=255,gMax=0,bMin=255,bMax=0;
    pixels.forEach(p => {
      if(p[0]<rMin)rMin=p[0]; if(p[0]>rMax)rMax=p[0];
      if(p[1]<gMin)gMin=p[1]; if(p[1]>gMax)gMax=p[1];
      if(p[2]<bMin)bMin=p[2]; if(p[2]>bMax)bMax=p[2];
    });
    const rRange = rMax-rMin, gRange = gMax-gMin, bRange = bMax-bMin;
    let ch = 0;
    if (gRange >= rRange && gRange >= bRange) ch = 1;
    else if (bRange >= rRange && bRange >= gRange) ch = 2;

    pixels.sort((a, b) => a[ch] - b[ch]);
    const mid = Math.floor(pixels.length / 2);
    return [
      ...medianCut(pixels.slice(0, mid), depth - 1),
      ...medianCut(pixels.slice(mid), depth - 1),
    ];
  }

  function deriveThemeFromPalette(palette) {
    // Sort by luminance
    const withLum = palette.map(c => ({ c, l: 0.299*c[0] + 0.587*c[1] + 0.114*c[2] }));
    withLum.sort((a, b) => a.l - b.l);

    // Find most saturated for accent
    let bestSat = -1, accentRgb = withLum[Math.floor(withLum.length/2)].c;
    palette.forEach(c => {
      const hsl = rgbToHsl(c[0], c[1], c[2]);
      if (hsl.s > bestSat && hsl.l > 0.08 && hsl.l < 0.85) {
        bestSat = hsl.s;
        accentRgb = c;
      }
    });

    const accentHsl = rgbToHsl(accentRgb[0], accentRgb[1], accentRgb[2]);
    const darkest = withLum[0].c;
    const lightest = withLum[withLum.length - 1].c;
    const midTone = withLum[Math.floor(withLum.length * 0.6)].c;

    // Generate the theme
    const accent = rgbToHex(accentRgb[0], accentRgb[1], accentRgb[2]);
    const accentBright = hslToHex(accentHsl.h, Math.min(1, accentHsl.s * 1.2), Math.min(0.55, accentHsl.l * 1.4));
    const accentDim = hslToHex(accentHsl.h, accentHsl.s * 0.8, Math.max(0.05, accentHsl.l * 0.5));

    const darkHsl = rgbToHsl(darkest[0], darkest[1], darkest[2]);
    const bgBlack = hslToHex(darkHsl.h, darkHsl.s * 0.5, Math.min(0.06, darkHsl.l));
    const bgBlack2 = hslToHex(darkHsl.h, darkHsl.s * 0.4, Math.min(0.08, darkHsl.l * 1.3));

    const lightHsl = rgbToHsl(lightest[0], lightest[1], lightest[2]);
    const textHi = hslToHex(lightHsl.h, Math.min(0.15, lightHsl.s), Math.max(0.9, lightHsl.l));
    const textMid = hslToHex(lightHsl.h, Math.min(0.12, lightHsl.s), 0.75);
    const textLow = hslToHex(lightHsl.h, Math.min(0.1, lightHsl.s), 0.52);
    const textFaint = hslToHex(lightHsl.h, Math.min(0.08, lightHsl.s), 0.35);

    return {
      accent, accentBright, accentDim,
      bgBlack, bgBlack2,
      textHi, textMid, textLow, textFaint,
      success: '#4fae72', warning: '#e0902f',
      prioHigh: accentBright, prioMedium: '#e0902f', prioLow: '#4fae72',
    };
  }

  /* ---- Apply preset palette ---- */
  function applyPreset(presetId) {
    const overrides = PRESET_PALETTES[presetId];
    if (!overrides) {
      resetToDefaults();
    } else {
      const colors = Object.assign(getDefaults(), overrides);
      apply(colors);
    }
  }

  /* ---- Get current active colors (saved or defaults) ---- */
  function getCurrent() {
    const saved = getSaved();
    return saved ? Object.assign(getDefaults(), saved) : getDefaults();
  }

  /* ---- Init: restore saved theme on load ---- */
  function init() {
    const saved = getSaved();
    if (saved) {
      applyToDOM(saved);
    }
    // If no saved colours, the CSS :root defaults are already correct
  }

  return {
    init, apply, applyPreset, resetToDefaults, extractFromImage,
    getCurrent, getDefaults, BASE_VARS, save,
    // Expose helpers for the background picker
    hexToRgb, rgbToHex, rgba
  };
})();
