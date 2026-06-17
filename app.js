// ============================================================
// HABIT TRACKER - app.js
// ============================================================

// ---- STATE ----
let currentYear  = new Date().getFullYear();
let currentMonth = new Date().getMonth(); // 0-indexed

let habits = [];    // ["Review class notes", "Exercise", ...]
let checkData = {}; // { "2026-6-habitIndex-day": true/false }

const WEEK_COLORS = ['#6c8cff','#f472b6','#34d399','#fbbf24','#f87171'];
const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
];

// ---- LOAD FROM LOCALSTORAGE ----
function loadData() {
  habits   = JSON.parse(localStorage.getItem('ht_habits')   || '[]');
  checkData= JSON.parse(localStorage.getItem('ht_checks')   || '{}');
}

function saveData() {
  localStorage.setItem('ht_habits', JSON.stringify(habits));
  localStorage.setItem('ht_checks', JSON.stringify(checkData));
}

// ---- HELPERS ----
function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getWeekIndex(day) {
  return Math.floor((day - 1) / 7);
}

function checkKey(habitIdx, day) {
  return `${currentYear}-${currentMonth}-${habitIdx}-${day}`;
}

function isChecked(habitIdx, day) {
  return !!checkData[checkKey(habitIdx, day)];
}

function setCheck(habitIdx, day, val) {
  checkData[checkKey(habitIdx, day)] = val;
  saveData();
}

// ---- HABIT SETUP ----
function renderHabitList() {
  const list = document.getElementById('habit-list');
  list.innerHTML = '';
  habits.forEach((h, i) => {
    const row = document.createElement('div');
    row.className = 'habit-item';
    row.innerHTML = `
      <span class="habit-num">${i + 1}.</span>
      <span style="flex:1;margin-left:8px;">${h}</span>
      <button onclick="removeHabit(${i})" title="Remove">✕</button>
    `;
    list.appendChild(row);
  });
}

function addHabit() {
  const input = document.getElementById('habitInput');
  const val = input.value.trim();
  if (!val) return;
  habits.push(val);
  saveData();
  input.value = '';
  renderAll();
}

function removeHabit(idx) {
  habits.splice(idx, 1);
  saveData();
  renderAll();
}

document.getElementById('addHabitBtn').addEventListener('click', addHabit);
document.getElementById('habitInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') addHabit();
});

// ---- TRACKER GRID ----
function renderTrackerGrid() {
  const container = document.getElementById('tracker-grid');
  container.innerHTML = '';

  const totalDays = daysInMonth(currentYear, currentMonth);
  const firstDay  = new Date(currentYear, currentMonth, 1).getDay();

  // Week bands row
  const bandRow = document.createElement('div');
  bandRow.className = 'week-band';
  bandRow.style.marginLeft = '190px'; // offset for # + name columns

  const weekRanges = [];
  let d = 1;
  for (let w = 0; w < 5; w++) {
    const start = d;
    const end   = Math.min(d + 6, totalDays);
    weekRanges.push({ start, end, days: end - start + 1 });
    d += 7;
    if (d > totalDays) break;
  }

  weekRanges.forEach((wr, wi) => {
    const lbl = document.createElement('span');
    lbl.className = 'week-label';
    lbl.textContent = `Week ${wi + 1}`;
    lbl.style.background = WEEK_COLORS[wi];
    lbl.style.minWidth = (wr.days * 22) + 'px';
    bandRow.appendChild(lbl);
  });
  container.appendChild(bandRow);

  // Column count: 1 (num) + 1 (name) + totalDays
  const colTemplate = `30px 160px repeat(${totalDays}, 22px)`;

  // Header row
  const header = document.createElement('div');
  header.className = 'tracker-header-row';
  header.style.gridTemplateColumns = colTemplate;
  header.innerHTML = `<div class="cell-num">#</div><div class="cell-name">Habit</div>`;

  for (let day = 1; day <= totalDays; day++) {
    const dayNames = ['S','M','T','W','T','F','S'];
    const dow = new Date(currentYear, currentMonth, day).getDay();
    const cell = document.createElement('div');
    cell.className = 'cell-day';
    cell.style.fontSize = '0.7rem';
    cell.style.color = '#888';
    cell.textContent = day;
    header.appendChild(cell);
  }
  container.appendChild(header);

  // Habit rows
  if (habits.length === 0) {
    const empty = document.createElement('p');
    empty.style.color = '#aaa';
    empty.style.marginTop = '12px';
    empty.textContent = 'No habits yet. Add some above!';
    container.appendChild(empty);
    return;
  }

  habits.forEach((habit, hi) => {
    const row = document.createElement('div');
    row.className = 'tracker-row';
    row.style.gridTemplateColumns = colTemplate;

    const numCell = document.createElement('div');
    numCell.className = 'cell-num';
    numCell.textContent = hi + 1;

    const nameCell = document.createElement('div');
    nameCell.className = 'cell-name';
    nameCell.textContent = habit;

    row.appendChild(numCell);
    row.appendChild(nameCell);

    for (let day = 1; day <= totalDays; day++) {
      const cell = document.createElement('div');
      cell.className = 'cell-day';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = isChecked(hi, day);
      cb.addEventListener('change', () => {
        setCheck(hi, day, cb.checked);
        renderChartsAndProgress();
      });

      cell.appendChild(cb);
      row.appendChild(cell);
    }

    container.appendChild(row);
  });
}

// ---- ANALYTICS HELPERS ----
function getHabitStats() {
  const totalDays = daysInMonth(currentYear, currentMonth);

  return habits.map((habit, hi) => {
    let count = 0;
    let longestStreak = 0;
    let currentStreak = 0;

    for (let day = 1; day <= totalDays; day++) {
      if (isChecked(hi, day)) {
        count++;
        currentStreak++;
        longestStreak = Math.max(longestStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
    }

    const pct = totalDays > 0 ? Math.round((count / totalDays) * 100) : 0;
    return { habit, count, totalDays, pct, longestStreak };
  });
}

function getWeeklyData() {
  const totalDays = daysInMonth(currentYear, currentMonth);
  const weeks = [[], [], [], [], []];

  for (let day = 1; day <= totalDays; day++) {
    const wi = Math.min(getWeekIndex(day), 4);
    weeks[wi].push(day);
  }

  return weeks.map((days, wi) => {
    if (days.length === 0) return { pct: 0, dailyPcts: [] };
    const dailyPcts = days.map(day => {
      const checked = habits.filter((_, hi) => isChecked(hi, day)).length;
      return habits.length > 0 ? Math.round((checked / habits.length) * 100) : 0;
    });
    const avg = dailyPcts.length > 0
      ? Math.round(dailyPcts.reduce((a,b) => a+b, 0) / dailyPcts.length)
      : 0;
    return { pct: avg, dailyPcts, days };
  });
}

// ---- WEEKLY BAR CHARTS ----
const weekChartInstances = {};

function renderWeekCharts() {
  const weekData = getWeeklyData();

  weekData.forEach((wk, wi) => {
    const canvasId = `chart-w${wi + 1}`;
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    if (weekChartInstances[canvasId]) {
      weekChartInstances[canvasId].destroy();
    }

    const labels = wk.days ? wk.days.map(d => d.toString()) : [];
    const data   = wk.dailyPcts || [];

    if (labels.length === 0) {
      canvas.style.display = 'none';
      return;
    }
    canvas.style.display = '';

    weekChartInstances[canvasId] = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: WEEK_COLORS[wi] + 'aa',
          borderColor: WEEK_COLORS[wi],
          borderWidth: 1,
          borderRadius: 3,
        }]
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: {
            min: 0, max: 100,
            ticks: { font: { size: 9 }, callback: v => v + '%' },
            grid: { color: '#f0f0f0' }
          },
          x: {
            ticks: { font: { size: 8 } },
            grid: { display: false }
          }
        },
        animation: { duration: 400 }
      }
    });
  });
}

// ---- DONUT CHARTS ----
const donutInstances = {};

function renderDonutCharts() {
  const weekData = getWeeklyData();

  weekData.forEach((wk, wi) => {
    const canvasId = `donut-w${wi + 1}`;
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    if (donutInstances[canvasId]) {
      donutInstances[canvasId].destroy();
    }

    const pct = wk.pct;

    donutInstances[canvasId] = new Chart(canvas, {
      type: 'doughnut',
      data: {
        datasets: [{
          data: [pct, 100 - pct],
          backgroundColor: [WEEK_COLORS[wi], '#f0f0f0'],
          borderWidth: 0,
        }]
      },
      options: {
        cutout: '70%',
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false },
        },
        animation: { duration: 400 }
      },
      plugins: [{
        id: 'centerText',
        afterDraw(chart) {
          const { ctx, chartArea: { top, bottom, left, right } } = chart;
          const cx = (left + right) / 2;
          const cy = (top + bottom) / 2;
          ctx.save();
          ctx.font = 'bold 13px Segoe UI';
          ctx.fillStyle = '#333';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pct + '%', cx, cy);
          ctx.restore();
        }
      }]
    });
  });
}

// ---- PROGRESS TABLE ----
function renderProgressTable() {
  const stats = getHabitStats();
  const tbody = document.getElementById('progress-body');
  tbody.innerHTML = '';

  const totalChecked = stats.reduce((s, h) => s + h.count, 0);
  const totalPossible = stats.reduce((s, h) => s + h.totalDays, 0);

  document.getElementById('summary-stats').textContent =
    `📌 ${totalChecked} / ${totalPossible} completed this month`;

  stats.forEach((s, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${s.habit}</td>
      <td>${s.pct}%</td>
      <td>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill" style="width:${s.pct}%"></div>
        </div>
      </td>
      <td>${s.count} / ${s.totalDays}</td>
      <td>${s.longestStreak}</td>
    `;
    tbody.appendChild(tr);
  });
}

// ---- TOP HABITS ----
function renderTopHabits() {
  const stats = getHabitStats();
  const sorted = [...stats].sort((a, b) => b.pct - a.pct).slice(0, 10);
  const list = document.getElementById('top-habits-list');
  list.innerHTML = '';

  sorted.forEach((s, i) => {
    const li = document.createElement('li');
    li.innerHTML = `${s.habit} <span>${s.pct}%</span>`;
    list.appendChild(li);
  });

  if (sorted.length === 0) {
    list.innerHTML = '<li style="color:#aaa">No habits yet</li>';
  }
}

// ---- MONTH NAVIGATION ----
function updateMonthLabel() {
  document.getElementById('monthLabel').textContent =
    `${MONTH_NAMES[currentMonth]} ${currentYear}`;
}

document.getElementById('prevMonth').addEventListener('click', () => {
  currentMonth--;
  if (currentMonth < 0) { currentMonth = 11; currentYear--; }
  renderAll();
});

document.getElementById('nextMonth').addEventListener('click', () => {
  currentMonth++;
  if (currentMonth > 11) { currentMonth = 0; currentYear++; }
  renderAll();
});

// ---- RENDER ALL ----
function renderChartsAndProgress() {
  renderWeekCharts();
  renderDonutCharts();
  renderProgressTable();
  renderTopHabits();
}

function renderAll() {
  updateMonthLabel();
  renderHabitList();
  renderTrackerGrid();
  renderChartsAndProgress();
}

// ---- INIT ----
loadData();
renderAll();