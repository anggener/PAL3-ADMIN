import { useEffect, useRef, useState } from 'react';
import { Attribute, AttributeOption, DataType } from '../../types';

interface Props {
  initial?: Attribute | null;
  onSave: (data: object) => void;
  onClose: () => void;
}

const DATA_TYPES: { value: DataType; label: string }[] = [
  { value: 'text',     label: 'Text' },
  { value: 'number',   label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'boolean',  label: 'Yes/No' },
  { value: 'date',     label: 'Date' },
];

type DraftOption = { id?: string; label: string; value: string };

export default function AttributeModal({ initial, onSave, onClose }: Props) {
  const [name, setName]           = useState(initial?.name ?? '');
  const [dataType, setDataType]   = useState<DataType>(initial?.data_type ?? 'text');
  const [required, setRequired]   = useState(initial?.is_required ?? false);
  const [active, setActive]       = useState(initial?.is_active ?? true);
  const [placeholder, setPlaceholder] = useState(initial?.placeholder ?? '');
  const [valMin, setValMin]       = useState<string>(initial?.validation_min?.toString() ?? '');
  const [valMax, setValMax]       = useState<string>(initial?.validation_max?.toString() ?? '');
  const [valRegex, setValRegex]   = useState(initial?.validation_regex ?? '');
  const [opts, setOpts]           = useState<DraftOption[]>(
    initial?.options?.map(o => ({ id: o.id, label: o.label, value: o.value })) ?? [{ label: '', value: '' }, { label: '', value: '' }]
  );
  const [error, setError]         = useState('');
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => { nameRef.current?.focus(); }, []);

  function addOpt()    { setOpts(o => [...o, { label: '', value: '' }]); }
  function removeOpt(i: number) { setOpts(o => o.filter((_, idx) => idx !== i)); }
  function updateOpt(i: number, field: 'label' | 'value', val: string) {
    setOpts(o => o.map((opt, idx) => idx === i ? { ...opt, [field]: val } : opt));
  }

  function submit() {
    if (!name.trim()) { setError('Name is required.'); return; }
    if (!dataType)    { setError('Data type is required.'); return; }
    if (dataType === 'dropdown') {
      const valid = opts.filter(o => o.label.trim() && o.value.trim());
      if (valid.length < 2) { setError('Dropdown requires at least 2 options.'); return; }
    }
    if (valMin !== '' && valMax !== '' && parseFloat(valMin) >= parseFloat(valMax)) {
      setError('Min must be less than Max.'); return;
    }
    onSave({
      name: name.trim(), data_type: dataType,
      is_required: required, is_active: active,
      placeholder: placeholder || null,
      validation_min: valMin !== '' ? parseFloat(valMin) : null,
      validation_max: valMax !== '' ? parseFloat(valMax) : null,
      validation_regex: valRegex || null,
      options: dataType === 'dropdown' ? opts.filter(o => o.label.trim() && o.value.trim()) : [],
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col"
        onKeyDown={e => { if (e.key === 'Escape') onClose(); }}
      >
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800">{initial ? 'Edit Attribute' : 'Add Attribute'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Name <span className="text-red-500">*</span></label>
            <input ref={nameRef} value={name} onChange={e => setName(e.target.value)} maxLength={100}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
          </div>

          {/* Data type */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Data Type <span className="text-red-500">*</span></label>
            <select value={dataType} onChange={e => setDataType(e.target.value as DataType)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400">
              {DATA_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>

          {/* Placeholder */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Placeholder</label>
            <input value={placeholder} onChange={e => setPlaceholder(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              placeholder="Optional hint text" />
          </div>

          {/* Validation — number */}
          {dataType === 'number' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Min Value</label>
                <input type="number" value={valMin} onChange={e => setValMin(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Max Value</label>
                <input type="number" value={valMax} onChange={e => setValMax(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
              </div>
            </div>
          )}

          {/* Validation — text regex */}
          {dataType === 'text' && (
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Regex Pattern</label>
              <input value={valRegex} onChange={e => setValRegex(e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-400"
                placeholder="e.g. ^[A-Z]{2}\d{6}$" />
            </div>
          )}

          {/* Dropdown options */}
          {dataType === 'dropdown' && (
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-2">Options <span className="text-red-500">*</span> (min 2)</label>
              <div className="space-y-2">
                {opts.map((opt, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <input value={opt.label} onChange={e => updateOpt(i, 'label', e.target.value)}
                      placeholder="Label" className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-amber-400" />
                    <input value={opt.value} onChange={e => updateOpt(i, 'value', e.target.value)}
                      placeholder="Value" className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-amber-400" />
                    <button onClick={() => removeOpt(i)} className="text-red-400 hover:text-red-600 text-sm px-1">✕</button>
                  </div>
                ))}
              </div>
        <button onClick={addOpt} className="mt-2 text-xs hover:underline" style={{ color: '#b8860b' }}>+ Add option</button>
            </div>
          )}

          {/* Toggles */}
          <div className="flex gap-6 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={required} onChange={e => setRequired(e.target.checked)} className="accent-amber-600" />
              <span className="text-sm text-gray-700">Required by default</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} className="accent-amber-600" />
              <span className="text-sm text-gray-700">Active</span>
            </label>
          </div>
        </div>

        {error && <p className="px-6 text-sm text-red-600">{error}</p>}

        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:bg-gray-50">Cancel</button>
          <button onClick={submit} className="px-4 py-2 text-sm text-white rounded font-semibold"
            style={{ background: '#d4a017' }}
            onMouseEnter={e => (e.currentTarget.style.background = '#b8860b')}
            onMouseLeave={e => (e.currentTarget.style.background = '#d4a017')}>
            {initial ? 'Save Changes' : 'Add Attribute'}
          </button>
        </div>
      </div>
    </div>
  );
}
