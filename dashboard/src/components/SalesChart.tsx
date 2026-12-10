import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { peso } from '../lib/format'

export default function SalesChart({ data }: { data: { label: string; total: number }[] }) {
  return (
    <div className="chart" role="img" aria-label="Sales over time">
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--muted)' }} minTickGap={24} />
          <YAxis
            width={72}
            tick={{ fontSize: 12, fill: 'var(--muted)' }}
            tickFormatter={(v: number) => peso(v)}
          />
          <Tooltip
            formatter={(v) => [peso(Number(v)), 'Sales']}
            labelFormatter={(l) => String(l)}
            contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)' }}
          />
          <Line type="monotone" dataKey="total" stroke="var(--accent)" strokeWidth={2} dot={data.length <= 31} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
