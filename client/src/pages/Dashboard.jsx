import { Plus } from 'lucide-react';
import Button from '../components/ui/Button';
import LibraryGlance from '../components/dashboard/LibraryGlance';
import Rediscovery from '../components/dashboard/Rediscovery';
import RecentItems from '../components/dashboard/RecentItems';
import ActivityChart from '../components/dashboard/ActivityChart';
import GuidePanel from '../components/dashboard/GuidePanel';
import { useAuth } from '../context/AuthContext';
import { useCapture } from '../components/CaptureContext';
import useFetch from '../hooks/useFetch';
import { analyticsApi, itemsApi } from '../services/endpoints';
import { formatDate, greeting, hourIn } from '../utils/date';

export default function Dashboard() {
  const { user } = useAuth();
  const { openCapture, version } = useCapture();
  const tz = user.preferences?.timezone || 'UTC';

  // Refetch everything after a capture so the new item shows up immediately.
  const overview = useFetch(() => analyticsApi.overview(), [version]);
  const rediscover = useFetch(() => itemsApi.rediscover(), [version]);
  const recent = useFetch(() => itemsApi.list({ limit: 6, sort: '-createdAt' }), [version]);
  const activity = useFetch(() => analyticsApi.activity(7), [version]);

  const stats = overview.data?.data;
  const firstName = user.name.split(' ')[0];
  const due = stats?.dueForReview;
  const subtitle = !stats ? 'Here’s what’s in your library today.'
    : due ? `${due} ${due === 1 ? 'item is' : 'items are'} waiting for you.` : 'Nothing waiting. Nice work.';

  // A brand-new library has nothing to show yet, so the guide leads. Otherwise it waits at the bottom.
  const newUser = stats?.totalItems === 0;
  const guide = <GuidePanel totalItems={stats?.totalItems} loading={overview.loading && !stats} />;

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-muted">{formatDate(new Date().toISOString(), tz, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{greeting(hourIn(tz))}, {firstName}</h1>
          <p className="mt-1.5 text-muted">{subtitle}</p>
        </div>
        <Button icon={Plus} onClick={openCapture}>Quick capture</Button>
      </header>

      {newUser && guide}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
        <div className="min-w-0 space-y-10">
          <Rediscovery items={rediscover.data?.data} loading={rediscover.loading} error={rediscover.error} onReload={rediscover.reload} />
          <RecentItems items={recent.data?.data || []} loading={recent.loading} error={recent.error} onReload={recent.reload} />
        </div>
        <aside aria-label="Summary" className="space-y-6">
          <LibraryGlance stats={stats} loading={overview.loading} />
          <ActivityChart data={activity.data?.data} loading={activity.loading} error={activity.error} onReload={activity.reload} />
        </aside>
      </div>

      {!newUser && guide}
    </div>
  );
}