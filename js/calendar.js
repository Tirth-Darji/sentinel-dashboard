/* ==========================================================================
   calendar.js — self-contained monthly calendar, no external date libs.
   ========================================================================== */

const Calendar = (() => {
  let viewYear, viewMonth; // month is 0-indexed
  let weekdaysEl, gridEl, labelEl;

  function daysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  // Set of "YYYY-M-D" strings for days that have at least one task deadline,
  // so the calendar can show a small marker dot.
  function deadlineDaySet() {
    const set = new Set();
    if (typeof Todo === 'undefined') return set;
    Todo.getTasks().forEach(t => {
      if (!t.deadline) return;
      const d = new Date(t.deadline);
      if (isNaN(d.getTime())) return;
      set.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
    });
    return set;
  }

  function render() {
    labelEl.textContent = `${Utils.MONTH_NAMES[viewMonth]} ${viewYear}`;

    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = daysInMonth(viewYear, viewMonth);
    const prevMonth = viewMonth - 1 < 0 ? 11 : viewMonth - 1;
    const prevMonthYear = viewMonth - 1 < 0 ? viewYear - 1 : viewYear;
    const prevMonthDays = daysInMonth(prevMonthYear, prevMonth);

    const today = new Date();
    const marks = deadlineDaySet();

    let html = '';
    const totalCells = 42; // 6 rows x 7 — keeps the grid height constant, no reflow jump between months
    let dayCounter = 1;
    let nextMonthCounter = 1;

    for (let i = 0; i < totalCells; i++) {
      let cellDay, cellMonth, cellYear, outside = false;

      if (i < firstWeekday) {
        // leading days from previous month
        const pm = viewMonth - 1 < 0 ? 11 : viewMonth - 1;
        const py = viewMonth - 1 < 0 ? viewYear - 1 : viewYear;
        cellDay = prevMonthDays - firstWeekday + i + 1;
        cellMonth = pm; cellYear = py; outside = true;
      } else if (dayCounter <= totalDays) {
        cellDay = dayCounter; cellMonth = viewMonth; cellYear = viewYear;
        dayCounter++;
      } else {
        const nm = viewMonth + 1 > 11 ? 0 : viewMonth + 1;
        const ny = viewMonth + 1 > 11 ? viewYear + 1 : viewYear;
        cellDay = nextMonthCounter; cellMonth = nm; cellYear = ny; outside = true;
        nextMonthCounter++;
      }

      const isToday = !outside && cellDay === today.getDate() && cellMonth === today.getMonth() && cellYear === today.getFullYear();
      const hasDeadline = marks.has(`${cellYear}-${cellMonth}-${cellDay}`);

      const cls = ['cal-day'];
      if (outside) cls.push('outside');
      if (isToday) cls.push('today');
      if (hasDeadline) cls.push('has-deadline');

      html += `<div class="${cls.join(' ')}">${cellDay}</div>`;
    }

    gridEl.innerHTML = html;
  }

  function renderWeekdayHeader() {
    weekdaysEl.innerHTML = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<span>${d}</span>`).join('');
  }

  function goToToday() {
    const now = new Date();
    viewYear = now.getFullYear();
    viewMonth = now.getMonth();
    render();
  }

  function init() {
    weekdaysEl = document.getElementById('calWeekdays');
    gridEl = document.getElementById('calGrid');
    labelEl = document.getElementById('calMonthLabel');

    const now = new Date();
    viewYear = now.getFullYear();
    viewMonth = now.getMonth();

    renderWeekdayHeader();
    render();

    document.getElementById('calPrev').addEventListener('click', () => {
      viewMonth--;
      if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      render();
    });
    document.getElementById('calNext').addEventListener('click', () => {
      viewMonth++;
      if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      render();
    });
    document.getElementById('calTodayBtn').addEventListener('click', goToToday);
  }

  return { init, refresh: render };
})();
