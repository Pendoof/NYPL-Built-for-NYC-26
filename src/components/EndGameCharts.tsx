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
import { DEPARTMENTS, REAL_SPEND_BY_YEAR } from '../data'
import { useGame } from '../store/game'

const DEPT_COLORS = ['#2563eb', '#dc2626', '#0f766e', '#d97706', '#7c3aed', '#16a34a']

export function EndGameCharts() {
  const { history } = useGame()

  if (history.length === 0) return null

  const years = history.map((h) => h.year)

  const data = history.map((h) => ({
    year: h.year,
    ...Object.fromEntries(DEPARTMENTS.map((d) => [`you-${d.id}`, h.deptAlloc[d.id]])),
    ...Object.fromEntries(DEPARTMENTS.map((d) => [`real-${d.id}`, REAL_SPEND_BY_YEAR[h.year]?.[d.id] ?? 0])),
  }))

  return (
    <div className="mt-4 rounded-xl border border-line bg-card p-5">
      <h3 className="mb-1 text-sm font-bold uppercase tracking-wider text-gray-500">
        Department spending — you vs. real NYC, year by year
      </h3>
      <p className="mb-4 text-xs text-gray-500">
        Solid = your budget, dashed = real NYC adopted budget. Real figures from NYC Open Data (Expense Budget).
      </p>

      <div className="space-y-6">
        {DEPARTMENTS.map((d, i) => (
          <div key={d.id}>
            <p className="mb-1 text-sm font-semibold text-ink">
              {d.name} <span className="text-xs font-normal text-gray-400">({d.short})</span>
            </p>
            <ResponsiveContainer width="100%" height={140}>
              <LineChart data={data} margin={{ top: 5, right: 10, bottom: 5, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="year" stroke="#78716c" fontSize={11} />
                <YAxis stroke="#78716c" fontSize={11} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line
                  type="monotone"
                  dataKey={`you-${d.id}`}
                  name="You"
                  stroke={DEPT_COLORS[i]}
                  strokeWidth={2}
                  dot={{ r: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey={`real-${d.id}`}
                  name="Real NYC"
                  stroke={DEPT_COLORS[i]}
                  strokeWidth={2}
                  strokeDasharray="5 3"
                  dot={{ r: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ))}
      </div>

      <p className="mt-4 text-[11px] text-gray-400">
        Years {years[0]}–{years[years.length - 1]}. Real NYC figures combine the agencies your departments map to
        (e.g. Health = DOHMH + H+H; Housing = HPD + DHS). Source: NYC Open Data Expense Budget.
      </p>
    </div>
  )
}
