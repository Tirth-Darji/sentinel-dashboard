/* ==========================================================================
   utils.js — small shared helpers
   ========================================================================== */

const Utils = (() => {

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function debounce(fn, wait) {
    let t = null;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Best-effort normalization so users can type "github.com" instead of
  // "https://github.com" and still get a working link.
  function normalizeUrl(url) {
    if (!url) return '';
    url = url.trim();
    if (!url) return '';
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(url)) {
      url = 'https://' + url;
    }
    return url;
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function formatClockTime(d) {
    let h = d.getHours();
    const m = pad2(d.getMinutes());
    const s = pad2(d.getSeconds());
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    return `${h}:${m}:${s} ${ampm}`;
  }

  function formatFullDate(d) {
    return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
  }

  // Human countdown to a deadline. Returns { text, level } where level is
  // one of 'green' | 'orange' | 'red' | 'none'.
  function formatDeadline(deadlineIso, nowDate) {
    if (!deadlineIso) return { text: 'No deadline', level: 'none' };
    const now = nowDate || new Date();
    const deadline = new Date(deadlineIso);
    if (isNaN(deadline.getTime())) return { text: 'No deadline', level: 'none' };

    const diffMs = deadline.getTime() - now.getTime();
    const absMs = Math.abs(diffMs);
    const hours = absMs / 3600000;
    const days = hours / 24;

    if (diffMs < 0) {
      // overdue
      if (days >= 1) return { text: `Overdue by ${Math.floor(days)}d`, level: 'red' };
      if (hours >= 1) return { text: `Overdue by ${Math.floor(hours)}h`, level: 'red' };
      return { text: 'Overdue', level: 'red' };
    }

    let text;
    if (days >= 1) text = `${Math.floor(days)} day${Math.floor(days) === 1 ? '' : 's'} left`;
    else if (hours >= 1) text = `${Math.floor(hours)} hour${Math.floor(hours) === 1 ? '' : 's'} left`;
    else text = `${Math.max(1, Math.round(absMs / 60000))} min left`;

    // Spec rule: more than 3 days out = green, within 3 days = orange, past due = red (handled above)
    const level = days > 3 ? 'green' : 'orange';

    return { text, level };
  }

  return {
    uid, debounce, escapeHtml, normalizeUrl, clamp,
    WEEKDAY_NAMES, MONTH_NAMES, pad2,
    formatClockTime, formatFullDate, formatDeadline
  };
})();
