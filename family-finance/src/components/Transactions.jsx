import { useState } from 'react'
import { fmtMoney, fmtDate } from '../storage.js'

export default function TransactionForm({ categories, members, onAdd, currency, editTx, onCancelEdit }) {
  const [type, setType] = useState(editTx?.type || 'expense')
  const [amount, setAmount] = useState(editTx ? String(editTx.amount) : '')
  const [categoryId, setCategoryId] = useState(editTx?.categoryId || '')
  const [memberId, setMemberId] = useState(editTx?.memberId || members[0]?.id || '')
  const [date, setDate] = useState(editTx?.date || new Date().toISOString().slice(0, 10))
  const [comment, setComment] = useState(editTx?.comment || '')
  const [error, setError] = useState('')

  const visibleCats = categories.filter((c) => c.type === type)

  function submit(e) {
    e.preventDefault()
    const a = parseFloat(amount)
    if (!a || a <= 0) return setError('Введите сумму больше нуля')
    if (!categoryId || !visibleCats.some((c) => c.id === categoryId)) {
      return setError('Выберите категорию')
    }
    onAdd({
      id: editTx?.id,
      type,
      amount: a,
      categoryId,
      memberId: memberId || null,
      date,
      comment: comment.trim(),
    })
    setAmount(''); setComment(''); setError('')
    if (editTx && onCancelEdit) onCancelEdit()
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>{editTx ? '✏️ Редактирование операции' : '➕ Новая операция'}</h2>
      <div className="form-row">
        <div className="field" style={{ flex: '0 0 auto' }}>
          <label>Тип</label>
          <div className="type-switch">
            <button type="button" className={type === 'income' ? 'in-on' : ''} onClick={() => { setType('income'); setCategoryId('') }}>Доход</button>
            <button type="button" className={type === 'expense' ? 'out-on' : ''} onClick={() => { setType('expense'); setCategoryId('') }}>Расход</button>
          </div>
        </div>
        <div className="field">
          <label>Сумма ({currency})</label>
          <input type="number" min="0" step="0.01" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
        </div>
        <div className="field">
          <label>Категория</label>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">— выберите —</option>
            {visibleCats.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Кто</label>
          <select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Дата</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>
      <div className="form-row" style={{ marginTop: 10 }}>
        <div className="field" style={{ flexGrow: 3 }}>
          <label>Комментарий</label>
          <input type="text" placeholder="Например: продукты в Пятёрочке" value={comment} onChange={(e) => setComment(e.target.value)} />
        </div>
        <button className="btn" type="submit">{editTx ? 'Сохранить' : 'Добавить'}</button>
        {editTx && <button className="btn secondary" type="button" onClick={onCancelEdit}>Отмена</button>}
      </div>
      {error && <div style={{ color: 'var(--red)', fontSize: 13, marginTop: 8 }}>{error}</div>}
    </form>
  )
}

export function TransactionList({ transactions, categories, members, currency, onDelete, onEdit }) {
  const catById = Object.fromEntries(categories.map((c) => [c.id, c]))
  const memById = Object.fromEntries(members.map((m) => [m.id, m]))

  if (!transactions.length) return <div className="empty">Пока нет операций 🤷</div>

  // group by date
  const groups = {}
  for (const t of transactions) (groups[t.date] ||= []).push(t)
  const dates = Object.keys(groups).sort().reverse()

  return (
    <div>
      {dates.map((d) => {
        const dayTotal = groups[d].reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0)
        return (
          <div key={d} style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--muted)', padding: '0 4px 4px' }}>
              <b>{fmtDate(d)}</b>
              <span style={{ color: dayTotal >= 0 ? 'var(--green)' : 'var(--red)' }}>
                {dayTotal >= 0 ? '+' : ''}{fmtMoney(dayTotal, currency)}
              </span>
            </div>
            <ul className="tx-list">
              {groups[d].map((t) => {
                const cat = catById[t.categoryId] || { name: 'Без категории', icon: '❓', color: '#b2bec3' }
                const mem = memById[t.memberId]
                return (
                  <li className="tx-item" key={t.id}>
                    <div className="tx-icon" style={{ background: cat.color + '22' }}>{cat.icon}</div>
                    <div className="tx-info">
                      <div className="name">{cat.name}{t.comment ? ` — ${t.comment}` : ''}</div>
                      <div className="meta">
                        {mem && <span style={{ color: mem.color }}>● {mem.name}</span>}
                      </div>
                    </div>
                    <div className="tx-sum" style={{ color: t.type === 'income' ? 'var(--green)' : 'var(--red)' }}>
                      {t.type === 'income' ? '+' : '−'}{fmtMoney(t.amount, currency)}
                    </div>
                    <button className="tx-del" title="Изменить" onClick={() => onEdit(t)}>✏️</button>
                    <button className="tx-del" title="Удалить" onClick={() => onDelete(t.id)}>🗑</button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
