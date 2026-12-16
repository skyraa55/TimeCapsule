import { FileText, Link2, Lightbulb, Newspaper, FileArchive } from 'lucide-react';

export const ITEM_TYPES = [
  { value: 'note', label: 'Note', icon: FileText },
  { value: 'link', label: 'Link', icon: Link2 },
  { value: 'idea', label: 'Idea', icon: Lightbulb },
  { value: 'article', label: 'Article', icon: Newspaper },
  { value: 'document', label: 'Document', icon: FileArchive },
];

export const typeMeta = (value) => ITEM_TYPES.find((t) => t.value === value) || ITEM_TYPES[0];

export const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];
