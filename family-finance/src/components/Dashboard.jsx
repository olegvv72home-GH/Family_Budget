import { useMemo } from 'react'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
} from 'recharts'
import { fmtMoney, monthLabel, prevMonthKey } from '../storage.js'

const PALETTE = ['#4a69bd', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c', '#e84393', '#3498db', '#d35400', '#7f8c8d']

export default function Dashboard({ transactions, categories, budgets, month, currency, members }) {
  const catById = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c])), [categories])
  const monthTx = useMemo(() => transactions.filter((t) => t.date.startsWith(month)), [transactions, month])

  const income = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const balance = income - expense

  // расходы по категориям
  const pieData = useMemo(() => {
    const map = {}
    for (const t of monthTx) if (t.type === 'expense') map[t.categoryId] = (map[t.categoryId] || 0) + t.amount
    return Object.entries(map)
      .map(([id, value], i) => ({
        name: catById[id] ? `${catById[id].icon} ${catById[id].name}` : 'Прочее',
        value,
        color: catById[id]?.color || PALETTE[i % PALETTE.length],
      }))
      .sort((a, b) => b.value - a.value)
  }, [monthTx, catById])

  // доходы по категориям
  const incomePie = useMemo(() => {
    const map = {}
    for (const t of monthTx) if (t.type === 'income') map[t.categoryId] = (map[t.categoryId] || 0) + t.amount
    return Object.entries(map).map(([id, value]) => ({
      name: catById[id] ? `${catById[id].icon} ${catById[id].name}` : 'Прочее',
      value,
      color: catById[id]?.color || PALETTE[0],
    }))
  }, [monthTx, catById])

  // динамика за 6 месяцев
  const trend = useMemo(() => {
    const keys = []
    let k = month
    for (let i = 0; i < 6; i++) { keys.unshift(k); k = prevMonthKey(k) }
    return keys.map((key) => {
      const txs = transactions.filter((t) => t.date.startsWith(key))
      return {
        name: monthLabel(key).split(' ')[0].slice(0, 3),
        Доходы: txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
        Расходы: txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
      }
    })
  }, [transactions, month])

  // бюджеты месяца
  const monthBudgets = budgets[month] || {}
  const budgetRows = Object.entries(monthBudgets)
    .filter(([, limit]) => limit > 0)
    .map(([catId, limit]) => {
      const spent = monthTx.filter((t) => t.type === 'expense' && t.categoryId === catId).reduce((s, t) => s + t.amount, 0)
      const pct = Math.min(100, (spent / limit) * 100)
      const over = spent > limit
      const cat = catById[catId] || { name: 'Категория', color: '#95a5a6', icon: '❓' }
      return { cat, spent, limit, pct, over }
    })
    .sort((a, b) => b.pct - a.pct)

  return (
    <div>
      <div className="summary">
        <div className="card"><div className="t">Доходы за месяц</div><div className="v green">+{fmtMoney(income, currency)}</div></div>
        <div className="card"><div className="t">Расходы за месяц</div><div className="v red">−{fmtMoney(expense, currency)}</div></div>
        <div className="card"><div className="t">Баланс</div><div className={`v ${balance >= 0 ? 'blue' : 'red'}`}>{fmtMoney(balance, currency)}</div></div>
        <div className="card"><div className="t">Операций</div><div className="v">{monthTx.length}</div></div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <h2>📊 Структура расходов</h2>
          {pieData.length ? (
            <>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                    {pieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => fmtMoney(v, currency)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="legend">
                {pieData.map((d, i) => (
                  <div className="li" key={i}>
                    <span className="sw" style={{ background: d.color }} />
                    {d.name}: <b>{Math.round((d.value / expense) * 100)}%</b>
                  </div>
                ))}
              </div>
            </>
          ) : <div className="empty">Нет расходов в этом месяце</div>}
        </div>

        <div className="panel">
          <h2>💹 Динамика (6 месяцев)</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef1f8" />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={11} width={70} tickFormatter={(v) => v >= 1000 ? (v / 1000) + 'к' : v} />
              <Tooltip formatter={(v) => fmtMoney(v, currency)} />
              <Legend />
              <Bar dataKey="Доходы" fill="#2ecc71" radius={[5, 5, 0, 0]} />
              <Bar dataKey="Расходы" fill="#e74c3c" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <h2>🎯 Бюджеты месяца</h2>
          {budgetRows.length ? budgetRows.map((r) => (
            <div className="budget-row" key={r.cat.id}>
              <div className="top">
                <span>{r.cat.icon} {r.cat.name}</span>
                <span style={{ color: r.over ? 'var(--red)' : 'var(--muted)' }}>
                  {fmtMoney(r.spent, currency)} / {fmtMoney(r.limit, currency)}
                </span>
              </div>
              <div className="bar">
                <div style={{ width: r.pct + '%', background: r.over ? 'var(--red)' : r.cat.color }} />
              </div>
            </div>
          )) : <div className="empty">Бюджеты не заданы. Настройте на вкладке «Бюджет».</div>}
        </div>

        <div className="panel">
          <h2>💰 Откуда деньги</h2>
          {incomePie.length ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={incomePie} dataKey="value" nameKey="name" outerRadius={80} label={(e) => Math.round((e.value / income) * 100) + '%'}>
                    {incomePie.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => fmtMoney(v, currency)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="legend">
                {incomePie.map((d, i) => <div className="li" key={i}><span className="sw" style={{ background: d.color }} />{d.name}</div>)}
              </div>
            </>
          ) : <div className="empty">Нет доходов в этом месяце</div>}
        </div>
      </div>
    </div>
  )
}
