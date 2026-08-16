import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DEPARTMENTS } from '../data'
import { BOROUGHS } from '../mapData'
import { useGame } from '../store/game'

export function Dashboard() {
  const { history } = useGame()

  if (history.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-gray-500">
        No history yet — end your first year to start tracking trends.
      </div>
    )
  }

  const approvalData = history.map((h) => ({ year: h.year, approval: h.approval, debt: h.debt, balance: h.balance }))
  const satData = history.map((h) => ({
    year: h.year,
    ...Object.fromEntries(DEPARTMENTS.map((d) => [d.short, h.deptSat[d.id]])),
  }))
  const boroughApprovalData = history.map((h) => ({
    year: h.year,
    ...h.boroughApproval,
  }))
  const BOROUGH_COLORS = ['#2563eb', '#dc2626', '#0f766e', '#d97706', '#7c3aed']

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-line bg-card p-4">
        <h3 className="mb-2 font-bold text-ink">Approval & debt over time</h3>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={approvalData} margin={{ top: 5, right: 20, bottom: 5, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
            <XAxis dataKey="year" stroke="#78716c" fontSize={12} />
            <YAxis stroke="#78716c" fontSize={12} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="approval" stroke="#16a34a" strokeWidth={2} />
            <Line type="monotone" dataKey="debt" stroke="#dc2626" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-xl border border-line bg-card p-4">
        <h3 className="mb-2 font-bold text-ink">Department satisfaction</h3>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={satData} margin={{ top: 5, right: 20, bottom: 5, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
            <XAxis dataKey="year" stroke="#78716c" fontSize={12} />
            <YAxis stroke="#78716c" fontSize={12} domain={[0, 100]} />
            <Tooltip />
            <Legend />
            {DEPARTMENTS.map((d, i) => (
              <Line
                key={d.id}
                type="monotone"
                dataKey={d.short}
                stroke={['#2563eb', '#dc2626', '#0f766e', '#d97706', '#7c3aed', '#16a34a'][i]}
                strokeWidth={2}
                dot={{ r: 2 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-xl border border-line bg-card p-4">
        <h3 className="mb-2 font-bold text-ink">Approval by borough</h3>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={boroughApprovalData} margin={{ top: 5, right: 20, bottom: 5, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
            <XAxis dataKey="year" stroke="#78716c" fontSize={12} />
            <YAxis stroke="#78716c" fontSize={12} domain={[0, 100]} />
            <Tooltip />
            <Legend />
            {BOROUGHS.map((b, i) => (
              <Line
                key={b.id}
                type="monotone"
                dataKey={b.id}
                name={b.name}
                stroke={BOROUGH_COLORS[i]}
                strokeWidth={2}
                dot={{ r: 2 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-card">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
            <tr>
              <th className="px-3 py-2">Year</th>
              <th className="px-3 py-2">Revenue</th>
              <th className="px-3 py-2">Spending</th>
              <th className="px-3 py-2">Balance</th>
              <th className="px-3 py-2">Debt</th>
              <th className="px-3 py-2">Approval</th>
            </tr>
          </thead>
          <tbody>
            {[...history].reverse().map((h) => (
              <tr key={h.year} className="border-t border-line">
                <td className="px-3 py-2 font-semibold text-ink">{h.year}</td>
                <td className="px-3 py-2 font-mono">${h.revenue.toFixed(1)}B</td>
                <td className="px-3 py-2 font-mono">${h.spending.toFixed(1)}B</td>
                <td className={`px-3 py-2 font-mono ${h.balance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  ${h.balance.toFixed(1)}B
                </td>
                <td className="px-3 py-2 font-mono">${h.debt.toFixed(1)}B</td>
                <td className="px-3 py-2 font-mono">{h.approval}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
