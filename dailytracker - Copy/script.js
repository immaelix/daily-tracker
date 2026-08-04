const QUOTES = [
  { text: "Small daily improvements are the key to staggering long-term results.", author: "Robin Sharma" },
  { text: "Motivation is what gets you started. Habit is what keeps you going.", author: "Jim Ryun" },
  { text: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.", author: "Aristotle" },
  { text: "Habits are the compound interest of self-improvement.", author: "James Clear" },
  { text: "The chains of habit are too weak to be felt until they are too strong to be broken.", author: "Samuel Johnson" },
  { text: "Your habits will determine your future.", author: "Jack Canfield" },
  { text: "Successful people are simply those with successful habits.", author: "Brian Tracy" },
  { text: "The best way to predict the future is to create it. Habits create the future.", author: "Peter Drucker" },
  { text: "First we form habits, then they form us. Conquer your bad habits, or they'll conquer you.", author: "Dr. Rob Gilbert" },
  { text: "A good system shortens the road to the goal.", author: "Orison Swett Marden" },
  { text: "Consistency is the hallmark of the unimaginative... wait no — it's the key to mastery.", author: "Oscar Wilde (modified)" },
  { text: "You'll never change your life until you change something you do daily.", author: "John C. Maxwell" }
];

const ICONS = [
  '💧','🏃','🧘','📖','🎯','💪','🥗','😴','🚶','✍️',
  '🎨','🎵','💻','🧠','☀️','🌙','💯','🔥','🚀','⭐',
  '🍎','💊','🧹','💇','📝','🎓','👨‍👩‍👧','🐶','🌱','❤️',
  '🧹','🪥','🧖','🛁','🧺','💰','📈','🧩','🎯','🏆'
];

const CAT_LABELS = {
  health: { label: 'Health', icon: '💪' },
  mind: { label: 'Mind', icon: '🧠' },
  productivity: { label: 'Productivity', icon: '⚡' },
  lifestyle: { label: 'Lifestyle', icon: '🌟' },
  creative: { label: 'Creative', icon: '🎨' }
};

const STORAGE_KEY = 'habitpulse_v1';
const DEFAULT_STATE = {
  habits: [],
  theme: 'light',
  calendarOffset: 0,
  filter: 'all'
};

let state = { ...DEFAULT_STATE };

const todayKey = () => new Date().toISOString().split('T')[0];
const formatKey = d => d.toISOString().split('T')[0];
const parseKey = k => new Date(k + 'T00:00:00');

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = { ...state, ...parsed };
      if (!state.habits) state.habits = [];
    }
  } catch (e) {
    state = { ...DEFAULT_STATE };
  }
}

function uid() {
  return 'h_' + Math.random().toString(36).slice(2, 10);
}

function $(id) { return document.getElementById(id); }

function showToast(msg, type = 'info', icon = '✨') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-icon">${icon}</span><span>${msg}</span>`;
  $('toastContainer').appendChild(el);
  setTimeout(() => {
    el.style.animation = 'toastEnter 0.3s ease reverse';
    setTimeout(() => el.remove(), 300);
  }, 2800);
}

function fireConfetti() {
  const container = $('confettiContainer');
  const colors = ['#6366f1','#ec4899','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4'];
  for (let i = 0; i < 80; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = colors[Math.floor(Math.random() * colors.length)];
    c.style.animationDuration = (Math.random() * 2 + 2) + 's';
    c.style.animationDelay = (Math.random() * 0.4) + 's';
    c.style.transform = `rotate(${Math.random()*360}deg)`;
    c.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    c.style.width = (Math.random()*6 + 6) + 'px';
    c.style.height = (Math.random()*8 + 10) + 'px';
    container.appendChild(c);
    setTimeout(() => c.remove(), 4600);
  }
}

function setTheme(t) {
  state.theme = t;
  document.documentElement.setAttribute('data-theme', t);
  save();
}

function toggleTheme() {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
}

function isDone(habit, key) {
  return !!habit.completions[key];
}

function calcStreak(habit) {
  let streak = 0;
  const d = new Date();
  if (!isDone(habit, formatKey(d))) {
    d.setDate(d.getDate() - 1);
  }
  while (isDone(habit, formatKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

function calcLongestStreak(habit) {
  const keys = Object.keys(habit.completions).filter(k => habit.completions[k]).sort();
  if (keys.length === 0) return 0;
  let longest = 1, cur = 1;
  for (let i = 1; i < keys.length; i++) {
    const a = parseKey(keys[i-1]);
    const b = parseKey(keys[i]);
    const diff = (b - a) / (1000 * 60 * 60 * 24);
    if (diff === 1) { cur++; longest = Math.max(longest, cur); }
    else cur = 1;
  }
  return longest;
}

function overallCurrentStreak() {
  if (state.habits.length === 0) return 0;
  let streak = 0;
  const d = new Date();
  const check = () => state.habits.every(h => isDone(h, formatKey(d)));
  if (!check()) d.setDate(d.getDate() - 1);
  while (check()) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}

function overallLongestStreak() {
  if (state.habits.length === 0) return 0;
  const allKeys = new Set();
  state.habits.forEach(h => Object.keys(h.completions).forEach(k => { if (h.completions[k]) allKeys.add(k); }));
  const keys = [...allKeys].sort();
  let longest = 0, cur = 0;
  keys.forEach(k => {
    const d = parseKey(k);
    if (state.habits.every(h => isDone(h, formatKey(d)))) {
      cur++; longest = Math.max(longest, cur);
    } else {
      cur = 0;
    }
  });
  return longest;
}

function totalCheckins() {
  return state.habits.reduce((sum, h) => sum + Object.values(h.completions).filter(Boolean).length, 0);
}

function checkinsOnDate(dateKey) {
  return state.habits.filter(h => isDone(h, dateKey)).length;
}

function renderDate() {
  const now = new Date();
  const optsBig = { month: 'short', day: 'numeric' };
  const optsSmall = { weekday: 'long', year: 'numeric' };
  $('currentDate').textContent = now.toLocaleDateString('en-US', optsBig);
  $('currentDay').textContent = now.toLocaleDateString('en-US', optsSmall);
}

function renderQuote() {
  const q = QUOTES[Math.floor(Math.random() * QUOTES.length)];
  $('quoteText').textContent = q.text;
  $('quoteAuthor').textContent = '— ' + q.author;
}

function renderStats() {
  const total = state.habits.length;
  const done = state.habits.filter(h => isDone(h, todayKey())).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  $('todayCount').textContent = `${done} / ${total}`;
  $('todayPercent').textContent = pct + '%';
  const ring = $('todayProgress');
  const circ = 2 * Math.PI * 42;
  ring.style.strokeDasharray = circ;
  ring.style.strokeDashoffset = circ - (pct / 100) * circ;

  const streak = overallCurrentStreak();
  $('currentStreak').textContent = streak + (streak === 1 ? ' day' : ' days');
  const streakMsgs = [
    "You're just getting started! 💪",
    "Nice momentum — keep going! 🔥",
    "Impressive streak — unstoppable! ⚡",
    "That's dedication! 🌟",
    "You're a machine! 🚀",
    "LEGENDARY STREAK! 👑"
  ];
  $('streakMsg').textContent = streakMsgs[Math.min(Math.floor(streak / 7), streakMsgs.length - 1)];

  const longest = overallLongestStreak();
  $('longestStreak').textContent = longest + (longest === 1 ? ' day' : ' days');

  $('totalCheckins').textContent = totalCheckins().toLocaleString();
}

function filterHabits() {
  return state.filter === 'all'
    ? state.habits
    : state.habits.filter(h => h.category === state.filter);
}

function last7Days() {
  const arr = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    arr.push(d);
  }
  return arr;
}

function renderHabits() {
  const list = $('habitsList');
  const empty = $('emptyState');
  const filtered = filterHabits();

  if (state.habits.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');

  if (filtered.length === 0) {
    list.innerHTML = `<div style="grid-column: 1/-1; text-align:center; padding:40px; color:var(--text-muted)">No habits in this category yet.</div>`;
    return;
  }

  list.innerHTML = filtered.map(h => {
    const done = isDone(h, todayKey());
    const streak = calcStreak(h);
    const week = last7Days();
    const todayK = todayKey();
    const cat = CAT_LABELS[h.category] || CAT_LABELS.health;

    const weekHtml = week.map(d => {
      const k = formatKey(d);
      const classes = ['habit-day'];
      if (isDone(h, k)) classes.push('done');
      if (k === todayK) classes.push('today');
      const label = d.toLocaleDateString('en-US', { weekday: 'short' }).charAt(0);
      return `<div class="${classes.join(' ')}" title="${d.toLocaleDateString('en-US', { month:'short', day:'numeric' })}">${label}</div>`;
    }).join('');

    return `
      <div class="habit-card ${done ? 'completed' : ''}" 
           style="--habit-color: ${h.color}; animation-delay: ${filtered.indexOf(h) * 0.05}s"
           data-id="${h.id}">
        <div class="habit-header">
          <div class="habit-icon">${h.icon}</div>
          <div class="habit-title">
            <h3 class="habit-name">${escapeHtml(h.name)}</h3>
            <span class="habit-cat">${cat.icon} ${cat.label}</span>
          </div>
          <button class="habit-check" data-action="toggle" data-id="${h.id}" title="${done ? 'Uncheck for today' : 'Mark done!'}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </button>
        </div>
        <div class="habit-meta">
          <span class="streak-badge">🔥 ${streak} day${streak !== 1 ? 's' : ''}</span>
          <span class="goal-badge">🎯 ${h.goal}x / week</span>
        </div>
        <div class="habit-week">${weekHtml}</div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-action="toggle"]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      toggleHabit(btn.dataset.id);
    });
  });

  list.querySelectorAll('.habit-card').forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.closest('[data-action="toggle"]')) return;
      openHabitModal(card.dataset.id);
    });
  });
}

function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function toggleHabit(id) {
  const h = state.habits.find(x => x.id === id);
  if (!h) return;
  const k = todayKey();
  const wasDone = isDone(h, k);
  h.completions[k] = !wasDone;
  save();
  renderAll();

  if (!wasDone) {
    const allDone = state.habits.every(x => isDone(x, k));
    showToast(`Nice! "${h.name}" complete.`, 'success', '✅');
    if (allDone && state.habits.length > 0) {
      setTimeout(() => {
        fireConfetti();
        showToast('🎉 ALL habits done today! You crushed it!', 'success', '🏆');
      }, 250);
    }
  } else {
    showToast(`Unchecked "${h.name}".`, 'info', '↩️');
  }
}

function renderIconOptions() {
  $('iconOptions').innerHTML = ICONS.map(ic =>
    `<button type="button" class="icon-opt" data-icon="${ic}">${ic}</button>`
  ).join('');
}

function clearAllData() {
  const shouldClear = confirm('Clear all habits and tracking data? Your theme setting will stay the same.');
  if (!shouldClear) return;

  state = {
    ...DEFAULT_STATE,
    theme: state.theme
  };
  save();
  renderAll();
  showToast('All habit data cleared.', 'warning', '🧹');
}

function openHabitModal(id = null) {
  const modal = $('habitModal');
  const form = $('habitForm');
  form.reset();
  $('deleteHabitBtn').classList.add('hidden');

  if (id) {
    const h = state.habits.find(x => x.id === id);
    if (!h) return;
    $('modalTitle').textContent = 'Edit Habit';
    $('habitId').value = h.id;
    $('habitName').value = h.name;
    $('habitCategory').value = h.category;
    $('habitIcon').value = h.icon;
    $('habitColor').value = h.color;
    $('habitGoal').value = h.goal;
    $('goalValue').textContent = h.goal + (h.goal === 1 ? ' day' : ' days');
    $('deleteHabitBtn').classList.remove('hidden');
    setActiveCategory(h.category);
    setActiveIcon(h.icon);
    setActiveColor(h.color);
  } else {
    $('modalTitle').textContent = 'New Habit';
    $('habitId').value = '';
    $('habitCategory').value = 'health';
    $('habitIcon').value = '💧';
    $('habitColor').value = '#6366f1';
    $('habitGoal').value = '7';
    $('goalValue').textContent = '7 days';
    setActiveCategory('health');
    setActiveIcon('💧');
    setActiveColor('#6366f1');
  }

  modal.classList.add('active');
  setTimeout(() => $('habitName').focus(), 200);
}

function closeHabitModal() {
  $('habitModal').classList.remove('active');
}

function setActiveCategory(cat) {
  document.querySelectorAll('.category-opt').forEach(b => {
    b.classList.toggle('active', b.dataset.cat === cat);
  });
  $('habitCategory').value = cat;
}

function setActiveIcon(icon) {
  document.querySelectorAll('.icon-opt').forEach(b => {
    b.classList.toggle('active', b.dataset.icon === icon);
  });
  $('habitIcon').value = icon;
}

function setActiveColor(color) {
  document.querySelectorAll('.color-opt').forEach(b => {
    b.classList.toggle('active', b.dataset.color === color);
  });
  $('habitColor').value = color;
}

function setupModalHandlers() {
  document.querySelectorAll('.category-opt').forEach(b => {
    b.addEventListener('click', () => setActiveCategory(b.dataset.cat));
  });

  $('iconOptions').addEventListener('click', e => {
    const b = e.target.closest('.icon-opt');
    if (b) setActiveIcon(b.dataset.icon);
  });

  document.querySelectorAll('.color-opt').forEach(b => {
    b.addEventListener('click', () => setActiveColor(b.dataset.color));
  });

  $('habitGoal').addEventListener('input', e => {
    const v = parseInt(e.target.value) || 1;
    $('goalValue').textContent = v + (v === 1 ? ' day' : ' days');
  });

  $('habitForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('habitName').value.trim();
    if (!name) return;
    const id = $('habitId').value;
    const data = {
      name,
      category: $('habitCategory').value,
      icon: $('habitIcon').value,
      color: $('habitColor').value,
      goal: parseInt($('habitGoal').value) || 7
    };
    if (id) {
      const h = state.habits.find(x => x.id === id);
      if (h) Object.assign(h, data);
      showToast('Habit updated!', 'success', '📝');
    } else {
      state.habits.push({ id: uid(), ...data, completions: {} });
      showToast('Habit created! Now crush it! 💪', 'success', '🌱');
    }
    save();
    closeHabitModal();
    renderAll();
  });

  $('deleteHabitBtn').addEventListener('click', () => {
    const id = $('habitId').value;
    const h = state.habits.find(x => x.id === id);
    if (!h) return;
    if (!confirm(`Delete "${h.name}"? This removes all history.`)) return;
    state.habits = state.habits.filter(x => x.id !== id);
    save();
    closeHabitModal();
    renderAll();
    showToast('Habit deleted.', 'warning', '🗑️');
  });

  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.filter = tab.dataset.filter;
      save();
      renderHabits();
    });
  });

  document.querySelector('.modal-backdrop').addEventListener('click', closeHabitModal);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeHabitModal();
  });
}

function renderWeekBars() {
  const week = last7Days();
  const total = state.habits.length;
  const wrap = $('weekBars');
  const todayK = todayKey();

  wrap.innerHTML = week.map(d => {
    const k = formatKey(d);
    const cnt = checkinsOnDate(k);
    const pct = total === 0 ? 0 : (cnt / total) * 100;
    const isToday = k === todayK;
    return `
      <div class="week-bar-col">
        <span class="week-bar-val">${cnt}</span>
        <div class="week-bar ${isToday ? 'today' : ''}" 
             style="height: ${Math.max(pct, 4)}%"></div>
      </div>
    `;
  }).join('');
}

function renderCalendar() {
  const base = new Date();
  base.setDate(1);
  base.setMonth(base.getMonth() + state.calendarOffset);
  const year = base.getFullYear();
  const month = base.getMonth();
  $('calendarMonth').textContent = base.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const todayK = todayKey();
  const total = state.habits.length;

  const cells = [];
  for (let i = startOffset - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, prevMonthDays - i);
    cells.push({ date: d, inMonth: false });
  }
  for (let i = 1; i <= daysInMonth; i++) {
    cells.push({ date: new Date(year, month, i), inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1].date;
    const d = new Date(last);
    d.setDate(d.getDate() + 1);
    cells.push({ date: d, inMonth: false });
  }

  const grid = $('calendarGrid');
  grid.innerHTML = cells.map(c => {
    const k = formatKey(c.date);
    const cnt = checkinsOnDate(k);
    let heat = 0;
    if (total > 0) {
      const r = cnt / total;
      if (r > 0) heat = 1;
      if (r >= 0.25) heat = 2;
      if (r >= 0.5) heat = 3;
      if (r >= 1) heat = 4;
    }
    const classes = ['cal-cell', 'heat-' + heat];
    if (c.inMonth) classes.push('in-month');
    if (k === todayK) classes.push('today');
    return `<div class="${classes.join(' ')}" title="${c.date.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' })} — ${cnt}/${total} habits">
      ${c.date.getDate()}
    </div>`;
  }).join('');
}

function setupCalendarNav() {
  $('prevMonth').addEventListener('click', () => { state.calendarOffset--; save(); renderCalendar(); });
  $('nextMonth').addEventListener('click', () => { state.calendarOffset++; save(); renderCalendar(); });
}

function renderAll() {
  renderStats();
  renderHabits();
  renderWeekBars();
  renderCalendar();
}

function init() {
  load();
  document.documentElement.setAttribute('data-theme', state.theme || 'light');
  renderDate();
  renderQuote();
  renderIconOptions();
  setupModalHandlers();
  setupCalendarNav();
  renderAll();

  $('addHabitBtn').addEventListener('click', () => openHabitModal());
  $('clearDataBtn').addEventListener('click', clearAllData);
  $('themeToggle').addEventListener('click', toggleTheme);

  document.querySelector('.section-header').querySelectorAll('.filter-tab').forEach(tab => {
    if (tab.dataset.filter === state.filter) {
      document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
    }
  });

  setInterval(() => {
    const now = new Date();
    if (now.getHours() === 0 && now.getMinutes() === 0 && now.getSeconds() < 5) {
      renderAll();
      renderDate();
    }
  }, 5000);
}

init();
