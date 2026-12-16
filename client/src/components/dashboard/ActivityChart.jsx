import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Skeleton from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';
import { weekdayShort } from '../../utils/date';

export default function ActivityChart({ data, loading, error, onReload }) {
  const rows = (data || []).map((d) => ({ ...d, day: weekdayShort(d.date) }));
  const total = rows.reduce((n, d) => n + d.saved + d.reviewed, 0);
  return (
    <section aria-labelledby="activity-title" className="card p-5 sm:p-6">
      <h2 id="activity-title" className="text-lg font-bold">This week</h2>
      <p className="text-sm text-muted">Items saved and reviewed each day.</p>
      <div className="mt-4 h-56">
        {loading ? <Skeleton className="h-full" /> : error ? <ErrorState message={error.message} onRetry={onReload} /> : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 4, right: 4, left: -24, bottom: 0 }} barGap={2}>
              <CartesianGrid vertical={false} stroke="#E8E6DF" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#6B7086' }} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#6B7086' }} />
              <Tooltip cursor={{ fill: 'rgba(129,116,217,0.08)' }} contentStyle={{ borderRadius: 12, border: '1px solid #E8E6DF', fontSize: 13 }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="saved" name="Saved" fill="#8174D9" radius={[4, 4, 0, 0]} maxBarSize={22} />
              <Bar dataKey="reviewed" name="Reviewed" fill="#3E9B72" radius={[4, 4, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
      {!loading && !error && total === 0 && <p className="mt-2 text-center text-sm text-muted">No activity yet this week.</p>}
    </section>
  );
}
