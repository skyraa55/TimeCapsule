import { Hourglass } from 'lucide-react';

export default function Logo({ compact = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 font-extrabold tracking-tight">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent text-white"><Hourglass aria-hidden size={17} /></span>
      {!compact && <span className="text-lg">TimeCapsule</span>}
    </span>
  );
}
