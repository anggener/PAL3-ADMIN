import { useEffect, useRef, useState } from 'react';
import { CategoryNode, NodeType } from '../types';

interface Props {
  parentNode: CategoryNode | null;
  defaultType: NodeType;
  onSave: (data: { name: string; code: string; parent_id: string | null; type: NodeType }) => void;
  onClose: () => void;
}

const TYPE_LABELS: Record<NodeType, string> = {
  category: 'Category', subcategory: 'Sub-category',
  classification: 'Classification', specification: 'Specification',
};

export default function AddNodeModal({ parentNode, defaultType, onSave, onClose }: Props) {
  const [name, setName] = useState('');
  const [code, setCode] = useState(parentNode ? parentNode.code + '-' : '');
  const [error, setError] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => { nameRef.current?.focus(); }, []);

  function submit() {
    if (!name.trim()) { setError('Name is required.'); return; }
    if (!code.trim()) { setError('Code is required.'); return; }
    const upper = code.toUpperCase();
    if (!/^[A-Z0-9-]+$/.test(upper)) { setError('Code must be uppercase alphanumeric with hyphens only.'); return; }
    onSave({ name: name.trim(), code: upper, parent_id: parentNode?.id ?? null, type: defaultType });
  }

  const inputCls = "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6"
        onKeyDown={e => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') onClose(); }}>
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Add {TYPE_LABELS[defaultType]}</h2>

        {parentNode && (
          <div className="mb-4 text-sm text-gray-500">
            Parent: <span className="font-medium text-gray-700">{parentNode.name}</span>
            <span className="ml-2 text-xs bg-gray-100 px-2 py-0.5 rounded">{parentNode.code}</span>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
            <input ref={nameRef} value={name} onChange={e => setName(e.target.value)} className={inputCls} placeholder="e.g. Gold" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Code <span className="text-red-500">*</span></label>
            <input value={code} onChange={e => setCode(e.target.value.toUpperCase())} className={`${inputCls} font-mono`} placeholder="e.g. JWL-GLD" />
            <p className="text-xs text-gray-400 mt-1">Uppercase, alphanumeric + hyphens only</p>
          </div>
        </div>

        {error && <p className="text-sm text-red-600 mt-3">{error}</p>}

        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded border border-gray-300 text-gray-600 hover:bg-gray-50">Cancel</button>
          <button onClick={submit}
            className="px-4 py-2 text-sm rounded text-white font-semibold transition-colors"
            style={{ background: '#d4a017' }}
            onMouseEnter={e => (e.currentTarget.style.background = '#b8860b')}
            onMouseLeave={e => (e.currentTarget.style.background = '#d4a017')}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
