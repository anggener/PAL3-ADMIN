import { useState } from 'react';
import { Attribute } from '../../types';
import DataTypeBadge from './DataTypeBadge';

interface Props {
  attributes: Attribute[];
  alreadyBound: Set<string>;
  onSave: (attributeId: string, isRequired: boolean, displayOrder: number) => void;
  onClose: () => void;
}

export default function BindModal({ attributes, alreadyBound, onSave, onClose }: Props) {
  const [search, setSearch]       = useState('');
  const [selected, setSelected]   = useState<string>('');
  const [isRequired, setRequired] = useState(false);
  const [order, setOrder]         = useState(1);
  const [error, setError]         = useState('');

  const filtered = attributes.filter(a =>
    a.is_active &&
    !alreadyBound.has(a.id) &&
    (a.name.toLowerCase().includes(search.toLowerCase()) || a.code.includes(search.toLowerCase()))
  );

  function submit() {
    if (!selected) { setError('Select an attribute.'); return; }
    onSave(selected, isRequired, order);
  }

  const preview = attributes.find(a => a.id === selected);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md flex flex-col max-h-[85vh]"
        onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800">Bind Attribute</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Search */}
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search attributes..."
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />

          {/* List */}
          <div className="border border-gray-200 rounded max-h-48 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="p-4 text-sm text-gray-400 text-center">No available attributes</div>
            ) : filtered.map(a => (
              <button key={a.id} onClick={() => setSelected(a.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-left border-b border-gray-100 last:border-0
                  ${selected === a.id ? 'bg-yellow-50' : 'hover:bg-yellow-50'}`}>
                <span
              className="w-3 h-3 rounded-full border-2 flex-shrink-0"
              style={selected === a.id
                ? { background: '#d4a017', borderColor: '#d4a017' }
                : { borderColor: '#d1d5db' }} />
                <span className="text-sm text-gray-800 flex-1">{a.name}</span>
                <DataTypeBadge type={a.data_type} />
              </button>
            ))}
          </div>

          {/* Preview */}
          {preview && (
            <div className="bg-gray-50 rounded p-3 text-xs text-gray-600 space-y-1">
              <div className="font-medium text-gray-700">Preview</div>
              <div>Code: <span className="font-mono">{preview.code}</span></div>
              {preview.placeholder && <div>Placeholder: {preview.placeholder}</div>}
              {preview.data_type === 'dropdown' && preview.options && (
                <div>Options: {preview.options.map(o => o.label).join(', ')}</div>
              )}
            </div>
          )}

          {/* Settings */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Display Order</label>
              <input type="number" min={1} value={order} onChange={e => setOrder(parseInt(e.target.value)||1)}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={isRequired} onChange={e => setRequired(e.target.checked)} className="accent-amber-600" />
                <span className="text-sm text-gray-700">Required</span>
              </label>
            </div>
          </div>
        </div>

        {error && <p className="px-5 text-sm text-red-600">{error}</p>}

        <div className="px-5 py-4 border-t border-gray-200 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:bg-gray-50">Cancel</button>
          <button onClick={submit} className="px-4 py-2 text-sm text-white rounded font-semibold"
            style={{ background: '#d4a017' }}
            onMouseEnter={e => (e.currentTarget.style.background = '#b8860b')}
            onMouseLeave={e => (e.currentTarget.style.background = '#d4a017')}>Bind</button>
        </div>
      </div>
    </div>
  );
}
