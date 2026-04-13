import { useEffect, useState } from 'react';
import { CategoryNode, NodeType } from '../types';
import { useStore, getBreadcrumb } from '../store';
import * as api from '../api';

interface Props {
  onAddChild: (parent: CategoryNode, type: NodeType) => void;
  onDelete: (node: CategoryNode) => void;
}

const TYPE_LABELS: Record<NodeType, string> = {
  category: 'Category', subcategory: 'Sub-category',
  classification: 'Classification', specification: 'Specification',
};
const CHILD_TYPE: Record<string, NodeType> = {
  category: 'subcategory', subcategory: 'classification', classification: 'specification',
};
const CHILD_LABEL: Record<string, string> = {
  category: 'Sub-category', subcategory: 'Classification', classification: 'Specification',
};

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center justify-between py-2 cursor-pointer">
      <span className="text-sm text-gray-700">{label}</span>
      <button type="button" onClick={() => onChange(!checked)}
        className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none"
        style={{ background: checked ? '#2d7a3a' : '#d1d5db' }}>
        <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform
          ${checked ? 'translate-x-4' : 'translate-x-1'}`} />
      </button>
    </label>
  );
}

export default function DetailPanel({ onAddChild, onDelete }: Props) {
  const { selected, tree, setTree, addToast } = useStore();
  const [form, setForm] = useState<Partial<CategoryNode>>({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (selected) { setForm({ ...selected }); setDirty(false); }
  }, [selected]);

  if (!selected) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-gray-400 bg-gray-50">
        <svg className="w-16 h-16 text-gray-200 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
        <p className="text-sm font-medium">No item selected</p>
        <p className="text-xs mt-1">Click a category in the tree to view details</p>
      </div>
    );
  }

  const breadcrumb = getBreadcrumb(tree, selected.id);
  const isLeaf = selected.type === 'specification';

  function update<K extends keyof CategoryNode>(key: K, value: CategoryNode[K]) {
    setForm(f => ({ ...f, [key]: value }));
    setDirty(true);
  }

  async function handleSave() {
    if (!form.name?.trim()) { addToast('Name is required.', 'error'); return; }
    if (!form.code?.trim()) { addToast('Code is required.', 'error'); return; }
    const code = form.code.toUpperCase();
    if (!/^[A-Z0-9-]+$/.test(code)) { addToast('Code must be uppercase alphanumeric with hyphens only.', 'error'); return; }
    setSaving(true);
    try {
      const { tree: newTree } = await api.updateNode(selected!.id, { ...form, code });
      setTree(newTree);
      setDirty(false);
      addToast('Changes saved successfully.', 'success');
    } catch (e: unknown) {
      addToast(e instanceof Error ? e.message : 'Save failed.', 'error');
    } finally { setSaving(false); }
  }

  const inputCls = "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400";

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-gray-50">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between px-6 py-3 bg-white border-b border-gray-200">
        <div className="flex items-center gap-1 text-sm text-gray-500 flex-wrap">
          {breadcrumb.map((n, i) => (
            <span key={n.id} className="flex items-center gap-1">
              {i > 0 && <span className="text-gray-300">›</span>}
              <span className={i === breadcrumb.length - 1 ? 'text-gray-800 font-medium' : ''}>{n.name}</span>
            </span>
          ))}
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full font-medium"
          style={selected.is_active
            ? { background: '#d1fae5', color: '#2d7a3a' }
            : { background: '#f3f4f6', color: '#6b7280' }}>
          {selected.is_active ? 'Active' : 'Inactive'}
        </span>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-100">Basic Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-600 mb-1">Name <span className="text-red-500">*</span></label>
                <input value={form.name ?? ''} onChange={e => update('name', e.target.value)} maxLength={100} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Code <span className="text-red-500">*</span></label>
                <input value={form.code ?? ''} onChange={e => update('code', e.target.value.toUpperCase())} maxLength={30} className={`${inputCls} font-mono`} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Display Order</label>
                <input type="number" value={form.display_order ?? 1} onChange={e => update('display_order', parseInt(e.target.value) || 1)} min={1} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Type</label>
                <div className="px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded text-gray-600">{TYPE_LABELS[selected.type]}</div>
              </div>
              {selected.parent_id && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Parent</label>
                  <div className="px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded text-gray-600 truncate">
                    {breadcrumb[breadcrumb.length - 2]?.name ?? '—'}
                  </div>
                </div>
              )}
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                <textarea value={form.description ?? ''} onChange={e => update('description', e.target.value)}
                  rows={3} className={`${inputCls} resize-none`} placeholder="Optional description..." />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-2 pb-2 border-b border-gray-100">Settings</h3>
            <div className="divide-y divide-gray-100">
              <Toggle label="Require photo on intake" checked={form.require_photo ?? true} onChange={v => update('require_photo', v)} />
              <Toggle label="Require appraiser signature" checked={form.require_signature ?? false} onChange={v => update('require_signature', v)} />
              <Toggle label="Active / Visible" checked={form.is_active ?? true} onChange={v => update('is_active', v)} />
            </div>
          </div>

          <div className="text-xs text-gray-400 flex gap-4">
            <span>Created: {new Date(selected.created_at).toLocaleString()}</span>
            <span>Updated: {new Date(selected.updated_at).toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-6 py-4 bg-white border-t border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {!isLeaf && (
            <button onClick={() => onAddChild(selected, CHILD_TYPE[selected.type])}
              className="flex items-center gap-1.5 text-sm px-3 py-2 rounded border transition-colors"
              style={{ borderColor: '#d4a017', color: '#7a5c00' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#fef9ec')}
              onMouseLeave={e => (e.currentTarget.style.background = '')}>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add {CHILD_LABEL[selected.type]}
            </button>
          )}
          <button onClick={() => onDelete(selected)}
            className="flex items-center gap-1.5 text-sm px-3 py-2 border border-red-300 text-red-600 rounded hover:bg-red-50 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete
          </button>
        </div>

        <div className="flex items-center gap-3">
          {dirty && <span className="text-xs italic" style={{ color: '#b8860b' }}>Unsaved changes</span>}
          <button onClick={() => { setForm({ ...selected }); setDirty(false); }} disabled={!dirty}
            className="text-sm px-4 py-2 border border-gray-300 text-gray-600 rounded hover:bg-gray-50 disabled:opacity-40 transition-colors">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving || !dirty}
            className="text-sm px-4 py-2 text-white rounded disabled:opacity-40 transition-colors font-semibold"
            style={{ background: '#2d7a3a' }}
            onMouseEnter={e => { if (!saving && dirty) (e.currentTarget.style.background = '#1a5c28'); }}
            onMouseLeave={e => (e.currentTarget.style.background = '#2d7a3a')}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
