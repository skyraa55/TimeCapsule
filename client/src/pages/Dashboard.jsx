import { Plus } from 'lucide-react';
import Button from '../components/ui/Button';
import StatStrip from '../components/dashboard/StatStrip';
import Rediscovery from '../components/dashboard/Rediscovery';
import RecentItems from '../components/dashboard/RecentItems';
import ActivityChart from '../components/dashboard/ActivityChart';
import { useAuth } from '../context/AuthContext';
import { useCapture } from '../components/CaptureContext';
import useFetch from '../hooks/useFetch';
import { analyticsApi, itemsApi } from '../services/endpoints';
import { greeting, hourIn } from '../utils/date';

export default function Dashboard() {
  const { user } = useAuth();
  const { openCapture, version } = useCapture();
  const tz = user.preferences?.timezone || 'UTC';

  // Refetch everything after a capture so the new item shows up immediately.
  const overview = useFetch(() => analyticsApi.overview(), [version]);
  const rediscover = useFetch(() => itemsApi.rediscover(), [version]);
  const recent = useFetch(() => itemsApi.list({ limit: 5, sort: '-createdAt' }), [version]);
  const activity = useFetch(() => analyticsApi.activity(7), [version]);

  const firstName = user.name.split(' ')[0];
  const due = overview.data?.data.dueForReview;
  const subtitle = overview.loading || overview.error ? 'Here’s what’s in your library today.'
    : due ? `${due} ${due === 1 ? 'item is' : 'items are'} waiting for you.` : 'Nothing waiting. Nice work.';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{greeting(hourIn(tz))}, {firstName}</h1>
          <p className="mt-1 text-muted">{subtitle}</p>
        </div>
        <Button icon={Plus} onClick={openCapture}>Quick capture</Button>
      </div>

      <StatStrip stats={overview.data?.data} loading={overview.loading} />
      <Rediscovery items={rediscover.data?.data} loading={rediscover.loading} error={rediscover.error} onReload={rediscover.reload} />

      <div className="grid gap-6 lg:grid-cols-2">
        <RecentItems items={recent.data?.data || []} loading={recent.loading} error={recent.error} onReload={recent.reload} />
        <ActivityChart data={activity.data?.data} loading={activity.loading} error={activity.error} onReload={activity.reload} />
      </div>
    </div>
  );
}
