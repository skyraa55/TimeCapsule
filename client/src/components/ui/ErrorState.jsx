import { AlertCircle } from 'lucide-react';
import Button from './Button';

export default function ErrorState({ message = 'Something went wrong', onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-8 text-center">
      <div className="mb-3 rounded-full bg-danger-soft p-3 text-danger"><AlertCircle aria-hidden size={22} /></div>
      <p className="font-semibold">Couldn’t load this</p>
      <p className="mt-1 text-sm text-muted">{message}</p>
      {onRetry && <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
