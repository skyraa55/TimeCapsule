import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, EyeOff } from 'lucide-react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Skeleton from '../ui/Skeleton';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import { typeMeta } from '../../constants/itemTypes';
import { timeAgo } from '../../utils/date';
import { itemsApi } from '../../services/endpoints';
import { useToast } from '../../context/ToastContext';
import { useCapture } from '../CaptureContext';

// The signature moment of the product: lead with how long ago you saved it.
function RediscoveryCard({ item, onDismiss, busy }) {
  const { icon: Icon, label } = typeMeta(item.type);
  const snippet = item.personalContext || item.description;
  return (
    <motion.li layout initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} className="flex flex-col rounded-xl border border-line bg-canvas/60 p-5">
      <p className="text-sm font-semibold text-accent-dark">You saved this {timeAgo(item.createdAt)}</p>
      <h3 className="mt-2 text-lg font-bold leading-snug"><Link to={`/app/items/${item._id}`} className="hover:text-accent-dark hover:underline">{item.title}</Link></h3>
      {snippet && <p className="mt-2 line-clamp-3 text-sm text-muted">{snippet}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <Badge icon={Icon}>{label}</Badge>
        {item.category && <Badge tone="accent">{item.category.name}</Badge>}
        {item.tags.slice(0, 2).map((t) => <Badge key={t}>#{t}</Badge>)}
      </div>
      <div className="mt-auto flex pt-4">
        <Button variant="ghost" size="sm" icon={EyeOff} onClick={() => onDismiss(item)} disabled={busy} aria-label={`Hide “${item.title}” for a week`}>
          Hide for a week
        </Button>
      </div>
    </motion.li>
  );
}

export default function Rediscovery({ items, loading, error, onReload }) {
  const toast = useToast();
  const { openCapture } = useCapture();
  const [hidden, setHidden] = useState([]);
  const [busyId, setBusyId] = useState(null);

  const dismiss = async (item) => {
    setBusyId(item._id);
    try {
      await itemsApi.dismiss(item._id);
      setHidden((h) => [...h, item._id]);
      toast.success('Hidden for a week');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const visible = (items || []).filter((i) => !hidden.includes(i._id));

  return (
    <section aria-labelledby="rediscovery-title" className="card p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <Sparkles aria-hidden size={18} className="text-accent" />
        <h2 id="rediscovery-title" className="text-lg font-bold">Rediscover today</h2>
      </div>
      <p className="mt-1 text-sm text-muted">Older things you haven’t looked at in a while.</p>

      <div className="mt-4">
        {loading ? (
          <div className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-44" />)}</div>
        ) : error ? (
          <ErrorState message={error.message} onRetry={onReload} />
        ) : visible.length === 0 ? (
          <EmptyState icon={Sparkles} title="Nothing to rediscover yet" action={<Button onClick={openCapture}>Capture something</Button>}>
            Save a few notes, links or ideas. They’ll come back to you here, oldest first.
          </EmptyState>
        ) : (
          <ul className="grid gap-4 md:grid-cols-3">
            <AnimatePresence>{visible.map((item) => <RediscoveryCard key={item._id} item={item} onDismiss={dismiss} busy={busyId === item._id} />)}</AnimatePresence>
          </ul>
        )}
      </div>
    </section>
  );
}
