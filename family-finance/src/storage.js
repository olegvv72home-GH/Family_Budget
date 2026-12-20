// Хранилище данных в localStorage + базовые операции

const LS_KEYS = {
  members: 'ff_members',
  categories: 'ff_categories',
  transactions: 'ff_transactions',
  budgets: 'ff_budgets',
  settings: 'ff_settings',
}

export const DEFAULT_CATEGORIES = [
  { id: 'salary', name: 'Зарплата', type: 'income', color: '#2ecc71', icon: '💼' },
  { id: 'freelance', name: 'Подработка', type: 'income', color: '#27ae60', icon: '🧑‍💻' },
  { id: 'gift', name: 'Подарки', type: 'income', color: '#8e44ad', icon: '🎁' },
  { id: 'invest', name: 'Инвестиции', type: 'income', color: '#16a085', icon: '📈' },
  { id: 'other-in', name: 'Прочее', type: 'income', color: '#7f8c8d', icon: '➕' },
  { id: 'groceries', name: 'Продукты', type: 'expense', color: '#e74c3c', icon: '🛒' },
  { id: 'home', name: 'Жильё и ЖКХ', type: 'expense', color: '#e67e22', icon: '🏠' },
  { id: 'transport', name: 'Транспорт', type: 'expense', color: '#f1c40f', icon: '🚌' },
  { id: 'kids', name: 'Дети', type: 'expense', color: '#3498db', icon: '🧸' },
  { id: 'health', name: 'Здоровье', type: 'expense', color: '#1abc9c', icon: '⚕️' },
  { id: 'fun', name: 'Развлечения', type: 'expense', color: '#9b59b6', icon: '🎬' },
  { id: 'clothes', name: 'Одежда', type: 'expense', color: '#fd79a8', icon: '👕' },
  { id: 'cafes', name: 'Кафе и рестораны', type: 'expense', color: '#d35400', icon: '☕' },
  { id: 'other-out', name: 'Прочее', type: 'expense', color: '#95a5a6', icon: '📦' },
]

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function seedIfEmpty() {
  if (!localStorage.getItem(LS_KEYS.members)) {
    save(LS_KEYS.members, [
      { id: uid(), name: 'Папа', color: '#3498db' },
      { id: uid(), name: 'Мама', color: '#e84393' },
    ])
  }
  if (!localStorage.getItem(LS_KEYS.categories)) {
    save(LS_KEYS.categories, DEFAULT_CATEGORIES)
  }
  if (!localStorage.getItem(LS_KEYS.settings)) {
    save(LS_KEYS.settings, { currency: '₽' })
  }
}

// --- CRUD ---
export const store = {
  getMembers: () => load(LS_KEYS.members, []),
  saveMembers: (v) => save(LS_KEYS.members, v),

  getCategories: () => load(LS_KEYS.categories, DEFAULT_CATEGORIES),
  saveCategories: (v) => save(LS_KEYS.categories, v),

  getTransactions: () => load(LS_KEYS.transactions, []),
  saveTransactions: (v) => save(LS_KEYS.transactions, v),

  getBudgets: () => load(LS_KEYS.budgets, {}), // { 'YYYY-MM': { categoryId: limit } }
  saveBudgets: (v) => save(LS_KEYS.budgets, v),

  getSettings: () => load(LS_KEYS.settings, { currency: '₽' }),
  saveSettings: (v) => save(LS_KEYS.settings, v),
}

export const newId = uid

// --- Helpers ---
export function monthKey(dateStr) {
  return dateStr.slice(0, 7) // YYYY-MM
}

export function currentMonthKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const MONTH_NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number)
  return `${MONTH_NAMES[m - 1]} ${y}`
}

export function prevMonthKey(key) {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(y, m - 2, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function nextMonthKey(key) {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(y, m, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function fmtMoney(v, currency = '₽') {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(v) + ' ' + currency
}

export function fmtDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}
