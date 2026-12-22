const STORAGE_KEY = 'habitly.habits';
const EMOJIS = ['💧', '📚', '🏃', '🧘', '🥗', '😴', '✍️'];
const FALLBACK_QUOTES = [
  { quote: 'Well begun is half done.', author: 'Aristotle' },
  { quote: 'Small steps every day add up.', author: 'Unknown' },
  { quote: 'A journey of a thousand miles begins with a single step.', author: 'Lao Tzu' },
];

const $ = (id) => document.getElementById(id);
const form = $('habit-form');
const input = $('habit-name');
const list = $('habit-list');
const message = $('form-message');

let habits = loadHabits();
let selectedEmoji = EMOJIS[0];


function loadHabits() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveHabits() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
  } catch {
    message.textContent = 'Could not save. Your changes will be lost on refresh.';
  }
}


const today = () => new Date().toLocaleDateString('en-CA');
const isDone = (habit) => habit.completedDates.includes(today());

function escapeHTML(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}


function createHabitCard(habit) {
  const done = isDone(habit);
  return `
    <li data-id="${habit.id}" class="${done ? 'done' : ''}">
      <span>${habit.emoji}</span>
      <span class="name">${escapeHTML(habit.name)}</span>
      <button class="toggle" data-action="toggle" aria-pressed="${done}">${done ? '✓ Done' : 'Complete'}</button>
      <button class="delete" data-action="delete" aria-label="Delete habit">🗑️</button>
    </li>`;
}

function render() {
  list.innerHTML = habits.map(createHabitCard).join('');
  $('summary').textContent = `${habits.filter(isDone).length}/${habits.length}`;
  $('empty-state').hidden = habits.length > 0;
}

function renderEmojis() {
  $('emoji-row').innerHTML = EMOJIS.map((emoji) =>
    `<button type="button" aria-pressed="${emoji === selectedEmoji}">${emoji}</button>`
  ).join('');
}


function update(newHabits) {
  habits = newHabits;
  render();
  saveHabits();
}

function addHabit(rawName) {
  const name = rawName.trim();
  if (!name) {
    message.textContent = 'Type a habit name first.';
    return;
  }
  if (habits.some((h) => h.name.toLowerCase() === name.toLowerCase())) {
    message.textContent = 'You already have that habit.';
    return;
  }
  message.textContent = '';
  input.value = '';
  update([...habits, { id: Date.now(), name, emoji: selectedEmoji, completedDates: [] }]);
}

function toggleHabit(id) {
  const date = today();
  update(habits.map((h) => {
    if (h.id !== id) return h;
    const completedDates = isDone(h)
      ? h.completedDates.filter((d) => d !== date)
      : [...h.completedDates, date];
    return { ...h, completedDates };
  }));
}

function deleteHabit(id) {
  const habit = habits.find((h) => h.id === id);
  if (confirm(`Delete "${habit.name}"?`)) {
    update(habits.filter((h) => h.id !== id));
  }
}


function showQuote({ quote, author }) {
  $('quote-text').textContent = quote;
  $('quote-author').textContent = author;
}

async function loadQuote() {
  try {
    const response = await fetch('https://dummyjson.com/quotes/random', {
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    showQuote(await response.json());
  } catch {
    showQuote(FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)]);
  }
}


form.addEventListener('submit', (event) => {
  event.preventDefault(); 
  addHabit(input.value);
});

$('emoji-row').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  selectedEmoji = button.textContent;
  renderEmojis();
});

list.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const id = Number(button.closest('li').dataset.id);
  if (button.dataset.action === 'toggle') toggleHabit(id);
  else deleteHabit(id);
});


document.addEventListener('visibilitychange', render);

renderEmojis();
render();
loadQuote();