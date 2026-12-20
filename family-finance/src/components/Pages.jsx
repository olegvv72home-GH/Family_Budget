import { useState } from 'react'
import { fmtMoney, newId } from '../storage.js'

export default function BudgetPage({ categories, budgets, transactions, month, currency, onSaveBudgets }) {
  const expenseCats = categories.filter((c) => c.type === 'expense')
  const monthTx = transactions.filter((t) => t.date.startsWith(month) && t.type === 'expense')
  const current = { ...(budgets[month] || {}) }

  // скопировать бюджет прошлого месяца
  const [y, m] = month.split('-').map(Number)
  const pd = new Date(y, m - 2, 1)
  const prevKey = `${pd.getFullYear()}-${String(pd.getMonth() + 1).padStart(2, '0')}`
  const prev = budgets[prevKey] || {}

  function setLimit(catId, val) {
    const copy = { ...budgets[month] }
    const n = parseFloat(val)
    if (!n || n <= 0) delete copy[catId]
    else copy[catId] = n
    onSaveBudgets({ ...budgets, [month]: copy })
  }

  function copyPrev() {
    onSaveBudgets({ ...budgets, [month]: { ...prev } })
  }

  return (
    <div className="panel">
      <h2>🎯 Лимиты расходов на месяц</h2>
      <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: -6 }}>
        Задайте месячные лимиты по категориям. Прогресс виден на главной странице.
      </p>
      {Object.keys(prev).length > 0 && (
        <button className="btn secondary small" onClick={copyPrev} style={{ marginBottom: 14 }}>
          📋 Скопировать лимиты прошлого месяца
        </button>
      )}
      {expenseCats.map((c) => {
        const limit = current[c.id] || 0
        const spent = monthTx.filter((t) => t.categoryId === c.id).reduce((s, t) => s + t.amount, 0)
        const pct = limit ? Math.min(100, (spent / limit) * 100) : 0
        const over = limit && spent > limit
        return (
          <div key={c.id} style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ width: 170, fontSize: 14, fontWeight: 600 }}>{c.icon} {c.name}</span>
              <input
                type="number" min="0" placeholder="лимит не задан"
                value={limit || ''}
                onChange={(e) => setLimit(c.id, e.target.value)}
                style={{ width: 150 }}
              />
              <span style={{ fontSize: 13, color: over ? 'var(--red)' : 'var(--muted)' }}>
                потрачено {fmtMoney(spent, currency)}{limit ? ` из ${fmtMoney(limit, currency)}` : ''}
                {over && ' ⚠️ превышение!'}
              </span>
            </div>
            {limit > 0 && (
              <div className="bar" style={{ marginTop: 6, marginLeft: 170, maxWidth: 400 }}>
                <div style={{ width: pct + '%', background: over ? 'var(--red)' : c.color }} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function SettingsPage({ members, categories, onMembers, onCategories, settings, onSettings, transactions, onImport }) {
  const [name, setName] = useState('')
  const [color, setColor] = useState('#3498db')
  const [catName, setCatName] = useState('')
  const [catType, setCatType] = useState('expense')
  const [catIcon, setCatIcon] = useState('🏷️')
  const [catColor, setCatColor] = useState('#4a69bd')

  function addMember(e) {
    e.preventDefault()
    if (!name.trim()) return
    onMembers([...members, { id: newId(), name: name.trim(), color }])
    setName('')
  }
  function removeMember(id) {
    if (!confirm('Удалить участника? Его операции останутся без имени.')) return
    onMembers(members.filter((m) => m.id !== id))
  }

  function addCategory(e) {
    e.preventDefault()
    if (!catName.trim()) return
    onCategories([...categories, { id: newId(), name: catName.trim(), type: catType, icon: catIcon, color: catColor }])
    setCatName('')
  }
  function removeCategory(id) {
    const used = transactions.some((t) => t.categoryId === id)
    if (used && !confirm('Категория используется в операциях. Всё равно удалить?')) return
    onCategories(categories.filter((c) => c.id !== id))
  }

  function exportJson() {
    const data = { members, categories, transactions, settings, exportedAt: new Date().toISOString() }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `family-finance-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }

  function exportCsv() {
    const catById = Object.fromEntries(categories.map((c) => [c.id, c]))
    const memById = Object.fromEntries(members.map((m) => [m.id, m]))
    const rows = [['Дата', 'Тип', 'Категория', 'Кто', 'Сумма', 'Комментарий']]
    for (const t of [...transactions].sort((a, b) => a.date.localeCompare(b.date))) {
      rows.push([t.date, t.type === 'income' ? 'Доход' : 'Расход',
        catById[t.categoryId]?.name || '', memById[t.memberId]?.name || '',
        String(t.amount).replace('.', ','), (t.comment || '').replace(/;/g, ',')])
    }
    const csv = '\uFEFF' + rows.map((r) => r.join(';')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `family-finance-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  function importJson(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const d = JSON.parse(reader.result)
        if (!Array.isArray(d.transactions)) throw new Error('bad format')
        onImport(d)
        alert('Данные импортированы ✅')
      } catch {
        alert('Не удалось прочитать файл резервной копии ❌')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="grid-2">
      <div className="panel">
        <h2>👨‍👩‍👧 Участники семьи</h2>
        <div className="chip-list" style={{ marginBottom: 14 }}>
          {members.map((m) => (
            <span className="chip" key={m.id}>
              <span className="dot" style={{ background: m.color }} />{m.name}
              <button onClick={() => removeMember(m.id)}>✕</button>
            </span>
          ))}
          {!members.length && <span className="empty">Пока никого нет</span>}
        </div>
        <form className="form-row" onSubmit={addMember}>
          <div className="field"><label>Имя</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Напр. Алиса" /></div>
          <div className="field" style={{ flex: '0 0 auto' }}><label>Цвет</label><input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ width: 52, height: 42, padding: 3 }} /></div>
          <button className="btn small" type="submit">Добавить</button>
        </form>
      </div>

      <div className="panel">
        <h2>🏷️ Категории</h2>
        <div className="chip-list" style={{ marginBottom: 14 }}>
          {categories.map((c) => (
            <span className="chip" key={c.id} title={c.type === 'income' ? 'доход' : 'расход'}>
              <span className="dot" style={{ background: c.color }} />{c.icon} {c.name}
              <button onClick={() => removeCategory(c.id)}>✕</button>
            </span>
          ))}
        </div>
        <form className="form-row" onSubmit={addCategory}>
          <div className="field" style={{ flex: '0 0 auto' }}><label>Значок</label><input value={catIcon} onChange={(e) => setCatIcon(e.target.value)} style={{ width: 60, textAlign: 'center' }} /></div>
          <div className="field"><label>Название</label><input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Напр. Спорт" /></div>
          <div className="field" style={{ flex: '0 0 auto' }}>
            <label>Тип</label>
            <select value={catType} onChange={(e) => setCatType(e.target.value)}>
              <option value="expense">Расход</option>
              <option value="income">Доход</option>
            </select>
          </div>
          <div className="field" style={{ flex: '0 0 auto' }}><label>Цвет</label><input type="color" value={catColor} onChange={(e) => setCatColor(e.target.value)} style={{ width: 52, height: 42, padding: 3 }} /></div>
          <button className="btn small" type="submit">Добавить</button>
        </form>
      </div>

      <div className="panel">
        <h2>⚙️ Настройки</h2>
        <div className="form-row">
          <div className="field">
            <label>Валюта отображения</label>
            <select value={settings.currency} onChange={(e) => onSettings({ ...settings, currency: e.target.value })}>
              <option value="₽">Рубль ₽</option>
              <option value="₸">Тенге ₸</option>
              <option value="сом">Сом</option>
              <option value="$">Доллар $</option>
              <option value="€">Евро €</option>
              <option value="BYN">Бел. руб. BYN</option>
            </select>
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>💾 Данные</h2>
        <p style={{ fontSize: 13, color: 'var(--muted)' }}>Все данные хранятся локально в вашем браузере (localStorage). Делайте резервные копии!</p>
        <div className="export-row">
          <button className="btn secondary" onClick={exportJson}>⬇️ Экспорт (JSON)</button>
          <button className="btn secondary" onClick={exportCsv}>⬇️ Экспорт (CSV для Excel)</button>
          <label className="btn secondary" style={{ cursor: 'pointer' }}>
            ⬆️ Импорт (JSON)
            <input type="file" accept=".json,application/json" onChange={importJson} style={{ display: 'none' }} />
          </label>
        </div>
        <div style={{ marginTop: 14 }}>
          <button className="btn danger small" onClick={() => { if (confirm('Удалить ВСЕ операции? Это действие необратимо.')) onImport({ transactions: [] }) }}>
            🗑 Очистить все операции
          </button>
        </div>
      </div>
    </div>
  )
}
