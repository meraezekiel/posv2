import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { peso } from '../lib/format'
import { prefersReducedMotion } from '../lib/useCountUp'

/** Sales per day/week/month as bars; the latest one is picked out in the accent colour. */
export default function SalesChart({ data }: { data: { label: string; total: number }[] }) {
  return (
    <div className="chart" role="img" aria-label="Sales over time">
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 4 }}>
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 12 }}
            minTickGap={16}
          />
          <Tooltip
            cursor={{ fill: 'transparent' }}
            formatter={(v) => [peso(Number(v)), 'Sales']}
            labelFormatter={(l) => String(l)}
            contentStyle={{
              background: 'var(--ink)',
              border: 'none',
              borderRadius: 12,
              color: 'var(--ink-text)',
            }}
            itemStyle={{ color: 'var(--ink-text)' }}
            labelStyle={{ color: 'var(--ink-text)' }}
          />
          <Bar
            dataKey="total"
            radius={[8, 8, 8, 8]}
            maxBarSize={44}
            isAnimationActive={!prefersReducedMotion()}
            animationDuration={900}
          >
            {data.map((d, i) => (
              // Colours come from the stylesheet: SVG attributes can't hold var().
              <Cell key={d.label} className={i === data.length - 1 ? 'bar-cell latest' : 'bar-cell'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
