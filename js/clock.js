/* ==========================================================================
   clock.js — header clock + date. Ticks once a second; the DOM writes are
   three tiny textContent updates, so idle CPU cost is effectively zero.
   ========================================================================== */

const Clock = (() => {
  let timeEl, dayEl, dateEl, timer;

  function tick() {
    const now = new Date();
    timeEl.textContent = Utils.formatClockTime(now);
    dayEl.textContent = Utils.WEEKDAY_NAMES[now.getDay()];
    dateEl.textContent = Utils.formatFullDate(now);
  }

  function init() {
    timeEl = document.getElementById('clockTime');
    dayEl = document.getElementById('clockDay');
    dateEl = document.getElementById('clockDate');
    tick();
    timer = setInterval(tick, 1000);
  }

  return { init };
})();
