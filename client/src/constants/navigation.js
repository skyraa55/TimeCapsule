import { Archive, FilePlus2, Inbox, LayoutDashboard, Settings, Tags, Trash2 } from 'lucide-react';

// A page is added here in the same phase it is built, so every link goes somewhere real.
export const NAV_ITEMS = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/library', label: 'Library', icon: Inbox },
  { to: '/app/items/new', label: 'New item', icon: FilePlus2 },
  { to: '/app/organize', label: 'Categories & tags', icon: Tags },
  { to: '/app/archive', label: 'Archive', icon: Archive },
  { to: '/app/trash', label: 'Recycle bin', icon: Trash2 },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];
