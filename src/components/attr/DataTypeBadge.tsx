import { DataType } from '../../types';

const CONFIG: Record<DataType, { label: string; cls: string }> = {
  text:     { label: 'Text',     cls: 'bg-green-100 text-green-700' },
  number:   { label: 'Number',   cls: 'bg-blue-100 text-blue-700' },
  dropdown: { label: 'Dropdown', cls: 'bg-amber-100 text-amber-700' },
  boolean:  { label: 'Yes/No',   cls: 'bg-purple-100 text-purple-700' },
  date:     { label: 'Date',     cls: 'bg-teal-100 text-teal-700' },
};

export default function DataTypeBadge({ type }: { type: DataType }) {
  const { label, cls } = CONFIG[type] ?? { label: type, cls: 'bg-gray-100 text-gray-600' };
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cls}`}>{label}</span>;
}
