/* ==========================================================================
   icons.js
   A small set of hand-written, monoline SVG icons. All icons are generic
   / geometric — deliberately NOT reproductions of any brand's trademarked
   logo — so shortcuts like "GitHub" or "Gmail" get a representative generic
   glyph (mail, branch, shield, etc.) rather than the company's actual mark.
   ========================================================================== */

const Icons = (() => {
  const svg = (inner, vb = '0 0 24 24') =>
    `<svg viewBox="${vb}" fill="none" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

  const stroke = 'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';

  const UI = {
    edit: svg(`<path d="M12 20h9" ${stroke}/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" ${stroke}/>`),
    plus: svg(`<path d="M12 5v14M5 12h14" ${stroke}/>`),
    trash: svg(`<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6h16Z" ${stroke}/>`),
    check: svg(`<path d="M20 6 9 17l-5-5" ${stroke}/>`),
    close: svg(`<path d="M18 6 6 18M6 6l12 12" ${stroke}/>`),
    chevronLeft: svg(`<path d="M15 18l-6-6 6-6" ${stroke}/>`),
    chevronRight: svg(`<path d="M9 18l6-6-6-6" ${stroke}/>`),
    chevronDown: svg(`<path d="M6 9l6 6 6-6" ${stroke}/>`),
    search: svg(`<circle cx="11" cy="11" r="7" ${stroke}/><path d="m21 21-4.3-4.3" ${stroke}/>`),
    filter: svg(`<path d="M4 5h16M7 12h10M10 19h4" ${stroke}/>`),
    layout: svg(`<rect x="3" y="3" width="7" height="18" rx="1.5" ${stroke}/><rect x="13" y="3" width="8" height="8" rx="1.5" ${stroke}/><rect x="13" y="14" width="8" height="7" rx="1.5" ${stroke}/>`),
    reset: svg(`<path d="M3 12a9 9 0 1 0 3-6.7" ${stroke}/><path d="M3 4v5h5" ${stroke}/>`),
    download: svg(`<path d="M12 3v13m0 0-4.5-4.5M12 16l4.5-4.5" ${stroke}/><path d="M4 19h16" ${stroke}/>`),
    upload: svg(`<path d="M12 21V8m0 0 4.5 4.5M12 8 7.5 12.5" ${stroke}/><path d="M4 19h16" ${stroke}/>`),
    palette: svg(`<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-.5-1.5-1-2 0-2 1.5-2H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8Z" ${stroke}/><circle cx="7.5" cy="10.5" r="1" fill="currentColor"/><circle cx="11" cy="7" r="1" fill="currentColor"/><circle cx="15.5" cy="8" r="1" fill="currentColor"/>`),
    grip: svg(`<circle cx="8" cy="6" r="1.3" fill="currentColor"/><circle cx="8" cy="12" r="1.3" fill="currentColor"/><circle cx="8" cy="18" r="1.3" fill="currentColor"/><circle cx="16" cy="6" r="1.3" fill="currentColor"/><circle cx="16" cy="12" r="1.3" fill="currentColor"/><circle cx="16" cy="18" r="1.3" fill="currentColor"/>`),
    image: svg(`<rect x="3" y="4" width="18" height="16" rx="2" ${stroke}/><circle cx="8.5" cy="9.5" r="1.5" ${stroke}/><path d="m21 16-5-5-9 9" ${stroke}/>`),
    link: svg(`<path d="M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 1 1 0 10h-2M8 12h8" ${stroke}/>`),
    folder: svg(`<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" ${stroke}/>`),
  };

  // Shortcut / bookmark glyphs — generic representations, not brand logos.
  const SVC = {
    mail: svg(`<rect x="3" y="5" width="18" height="14" rx="2" ${stroke}/><path d="m4 7 8 6 8-6" ${stroke}/>`),
    code: svg(`<path d="m9 18-6-6 6-6M15 6l6 6-6 6" ${stroke}/>`),
    network: svg(`<circle cx="6" cy="6" r="2.5" ${stroke}/><circle cx="18" cy="6" r="2.5" ${stroke}/><circle cx="12" cy="18" r="2.5" ${stroke}/><path d="M8 7.2 10.5 16M16 7.2 13.5 16M8.5 6h7" ${stroke}/>`),
    spark: svg(`<path d="M12 3v3M12 18v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M3 12h3M18 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" ${stroke}/><circle cx="12" cy="12" r="3" ${stroke}/>`),
    target: svg(`<circle cx="12" cy="12" r="8" ${stroke}/><circle cx="12" cy="12" r="4" ${stroke}/><circle cx="12" cy="12" r="0.6" fill="currentColor" stroke="none"/>`),
    shield: svg(`<path d="M12 3l8 3v6c0 4.5-3.2 7.7-8 9-4.8-1.3-8-4.5-8-9V6Z" ${stroke}/>`),
    cap: svg(`<path d="M2 9 12 4l10 5-10 5-10-5Z" ${stroke}/><path d="M6 11.5V17c0 1.2 2.7 3 6 3s6-1.8 6-3v-5.5" ${stroke}/>`),
    building: svg(`<rect x="4" y="3" width="16" height="18" rx="1" ${stroke}/><path d="M9 8h1M14 8h1M9 12h1M14 12h1M9 16h1M14 16h1" ${stroke}/>`),
    stack: svg(`<path d="m12 3 9 5-9 5-9-5 9-5Z" ${stroke}/><path d="m3 13 9 5 9-5" ${stroke}/>`),
    drive: svg(`<path d="M12 3 3 19h18L12 3Z" ${stroke}/><path d="M9 14h6" ${stroke}/>`),
    globe: svg(`<circle cx="12" cy="12" r="9" ${stroke}/><path d="M3 12h18M12 3c2.5 2.6 4 6 4 9s-1.5 6.4-4 9c-2.5-2.6-4-6-4-9s1.5-6.4 4-9Z" ${stroke}/>`),
  };

  // Preset name -> icon key, used when seeding default shortcuts and when
  // the user picks an icon in the "add shortcut" modal.
  const PRESET_ICON_MAP = {
    gmail: 'mail',
    github: 'code',
    linkedin: 'network',
    chatgpt: 'spark',
    htb: 'target',
    tryhackme: 'shield',
    netacad: 'cap',
    gsfc: 'building',
    stackoverflow: 'stack',
    drive: 'drive',
    link: 'globe',
  };

  function get(name) {
    return UI[name] || SVC[name] || SVC.globe || '';
  }

  return { UI, SVC, PRESET_ICON_MAP, get };
})();
