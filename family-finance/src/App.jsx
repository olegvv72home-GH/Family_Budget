import { useEffect, useMemo, useState } from 'react'
import {
  seedIfEmpty, store, currentMonthKey, monthLabel,
  prevMonthKey, nextMonthKey, fmtMoney, newId,
} from './storage.js'
import TransactionForm, { TransactionList } from './components/Transactions.jsx'
import Dashboard from './components/Dashboard.jsx'
import BudgetPage, { SettingsPage } from './components/Pages.jsx'

const TABS = [
  { id: 'dashboard', label: '📊 Обзор' },
  { id: 'tx', label: '💳 Операции' },
  { id: 'budget', label: '🎯 Бюджет' },
  { id: 'settings', label: '⚙️ Настройки' },
]

export default function App() {
  const [tab, setTab] = useState('dashboard')
  const [month, setMonth] = useState(currentMonthKey())
  const [members, setMembers] = useState([])
  const [categories, setCategories] = useState([])
  const [transactions, setTransactions] = useState([])
  const [budgets, setBudgets] = useState({})
  const [settings, setSettings] = useState({ currency: '₽' })
  const [editTx, setEditTx] = useState(null)
  // фильтры
  const [fMember, setFMember] = useState('')
  const [fCat, setFCat] = useState('')
  const [fType, setFType] = useState('')
  const [fSearch, setFSearch] = useState('')

  useEffect(() => {
    seedIfEmpty()
    setMembers(store.getMembers())
    setCategories(store.getCategories())
    setTransactions(store.getTransactions())
    setBudgets(store.getBudgets())
    setSettings(store.getSettings())
  }, [])

  const currency = settings.currency || '₽'

  const monthTx = useMemo(
    () => transactions.filter((t) => t.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, month],
  )

  const filteredTx = useMemo(() => {
    return monthTx.filter((t) => {
      if (fMember && t.memberId !== fMember) return false
      if (fCat && t.categoryId !== fCat) return false
      if (fType && t.type !== fType) return false
      if (fSearch) {
        const q = fSearch.toLowerCase()
        const cat = categories.find((c) => c.id === t.categoryId)
        const hay = `${t.comment} ${cat?.name || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [monthTx, fMember, fCat, fType, fSearch, categories])

  function upsertTx(tx) {
    setTransactions((prev) => {
      let next
      if (tx.id) {
        next = prev.map((t) => (t.id === tx.id ? { ...t, ...tx } : t))
      } else {
        next = [...prev, { ...tx, id: newId() }]
      }
      store.saveTransactions(next)
      return next
    })
  }

  function deleteTx(id) {
    if (!confirm('Удалить операцию?')) return
    setTransactions((prev) => {
      const next = prev.filter((t) => t.id !== id)
      store.saveTransactions(next)
      return next
    })
    if (editTx?.id === id) setEditTx(null)
  }

  function updateMembers(v) { setMembers(v); store.saveMembers(v) }
  function updateCategories(v) { setCategories(v); store.saveCategories(v) }
  function updateBudgets(v) { setBudgets(v); store.saveBudgets(v) }
  function updateSettings(v) { setSettings(v); store.saveSettings(v) }

  function handleImport(d) {
    if (Array.isArray(d.transactions)) { setTransactions(d.transactions); store.saveTransactions(d.transactions) }
    if (Array.isArray(d.members)) { setMembers(d.members); store.saveMembers(d.members) }
    if (Array.isArray(d.categories)) { setCategories(d.categories); store.saveCategories(d.categories) }
    if (d.settings) { setSettings(d.settings); store.saveSettings(d.settings) }
  }

  return (
    <div className="app">
      <header className="header">
        <h1><span>💰</span>Семейный бюджет</h1>
        <div className="month-nav">
          <button onClick={() => setMonth(prevMonthKey(month))} title="Предыдущий месяц">‹</button>
          <div className="label">{monthLabel(month)}</div>
          <button onClick={() => setMonth(nextMonthKey(month))} title="Следующий месяц">›</button>
          {month !== currentMonthKey() && (
            <button onClick={() => setMonth(currentMonthKey())} title="К текущему месяцу" style={{ width: 'auto', padding: '0 10px', fontSize: 13 }}>Сегодня</button>
          )}
        </div>
      </header>

      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </nav>

      {tab === 'dashboard' && (
        <Dashboard
          transactions={transactions} categories={categories} budgets={budgets}
          month={month} currency={currency} members={members}
        />
      )}

      {tab === 'tx' && (
        <div>
          <TransactionForm
            key={editTx?.id || 'new'}
            categories={categories} members={members} currency={currency}
            editTx={editTx} onCancelEdit={() => setEditTx(null)}
            onAdd={(tx) => { upsertTx(tx); setEditTx(null) }}
          />
          <div className="panel">
            <h2>🧾 Операции за {monthLabel(month).toLowerCase()}</h2>
            <div className="filters">
              <select value={fType} onChange={(e) => setFType(e.target.value)}>
                <option value="">Все типы</option>
                <option value="income">Доходы</option>
                <option value="expense">Расходы</option>
              </select>
              <select value={fCat} onChange={(e) => setFCat(e.target.value)}>
                <option value="">Все категории</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
              <select value={fMember} onChange={(e) => setFMember(e.target.value)}>
                <option value="">Все участники</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <input placeholder="🔍 Поиск..." value={fSearch} onChange={(e) => setFSearch(e.target.value)} style={{ minWidth: 160 }} />
            </div>
            {filteredTx.length > 0 && filteredTx.length !== monthTx.length && (
              <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 8 }}>
                Найдено: {filteredTx.length} •
                доходы <b style={{ color: 'var(--green)' }}>{fmtMoney(filteredTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0), currency)}</b> •
                расходы <b style={{ color: 'var(--red)' }}>{fmtMoney(filteredTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0), currency)}</b>
              </div>
            )}
            <TransactionList
              transactions={filteredTx} categories={categories} members={members}
              currency={currency} onDelete={deleteTx} onEdit={setEditTx}
            />
          </div>
        </div>
      )}

      {tab === 'budget' && (
        <BudgetPage
          categories={categories} budgets={budgets} transactions={transactions}
          month={month} currency={currency} onSaveBudgets={updateBudgets}
        />
      )}

      {tab === 'settings' && (
        <SettingsPage
          members={members} categories={categories} settings={settings}
          transactions={transactions}
          onMembers={updateMembers} onCategories={updateCategories}
          onSettings={updateSettings} onImport={handleImport}
        />
      )}
    </div>
  )
}
