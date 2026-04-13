import { useState } from 'react';
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, useSortable, arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Attribute, DataType } from '../../types';
import DataTypeBadge from './DataTypeBadge';
import AttributeModal from './AttributeModal';
import * as api from '../../api';

interface Props {
  attributes: Attribute[];
  onRefresh: () => void;
  addToast: (msg: string, v: 'success' | 'error') => void;
}

const DATA_TYPES: { value: DataType | ''; label: string }[] = [
  { value: '', label: 'All types' },
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'boolean', label: 'Yes/No' },
  { value: 'date', label: 'Date' },
];

function SortableRow({ attr, onEdit, onDelete, onToggle }: {
  attr: Attribute;
  onEdit: (a: Attribute) => void;
  onDelete: (a: Attribute) => void;
  onToggle: (a: Attribute) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: attr.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };

  return (
    <tr ref={setNodeRef} style={style} className="border-b border-gray-100 hover:bg-gray-50">
      <td className="px-3 py-2.5 w-8">
        <span {...attributes} {...listeners} className="cursor-grab text-gray-300 hover:text-gray-500 text-lg select-none">⠿</span>
      </td>
      <td className="px-3 py-2.5">
        <div className="text-sm font-medium text-gray-800">{attr.name}</div>
        <div className="text-xs text-gray-400 font-mono">{attr.code}</div>
      </td>
      <td className="px-3 py-2.5"><DataTypeBadge type={attr.data_type} /></td>
      <td className="px-3 py-2.5 text-center">
        <span className={`inline-block w-2.5 h-2.5 rounded-full ${attr.is_required ? 'bg-green-500' : 'bg-gray-300'}`} title={attr.is_required ? 'Required' : 'Optional'} />
      </td>
      <td className="px-3 py-2.5 text-center text-xs text-gray-500">{attr.display_order}</td>
      <td className="px-3 py-2.5">
        <button onClick={() => onToggle(attr)}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors`}
        style={{ background: attr.is_active ? '#2d7a3a' : '#d1d5db' }}>
          <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${attr.is_active ? 'translate-x-4' : 'translate-x-1'}`} />
        </button>
      </td>
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          <button onClick={() => onEdit(attr)} className="text-xs text-amber-700 hover:underline">Edit</button>
          <button onClick={() => onDelete(attr)} className="text-xs text-red-500 hover:underline">Delete</button>
        </div>
      </td>
    </tr>
  );
}

export default function LibraryTab({ attributes, onRefresh, addToast }: Props) {
  const [search, setSearch]       = useState('');
  const [typeFilter, setTypeFilter] = useState<DataType | ''>('');
  const [statusFilter, setStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [editAttr, setEditAttr]   = useState<Attribute | null | undefined>(undefined); // undefined=closed, null=new
  const [deleteAttr, setDeleteAttr] = useState<Attribute | null>(null);
  const [localOrder, setLocalOrder] = useState<string[]>([]);

  // Quick-add row state
  const [qaName, setQaName]       = useState('');
  const [qaType, setQaType]       = useState<DataType>('text');

  const sensors = useSensors(useSensor(PointerSensor));

  const displayed = attributes
    .filter(a => !search || a.name.toLowerCase().includes(search.toLowerCase()) || a.code.includes(search.toLowerCase()))
    .filter(a => !typeFilter || a.data_type === typeFilter)
    .filter(a => statusFilter === 'all' || (statusFilter === 'active' ? a.is_active : !a.is_active));

  // Apply local drag order
  const orderedIds = localOrder.length ? localOrder : displayed.map(a => a.id);
  const sorted = orderedIds.map(id => displayed.find(a => a.id === id)).filter(Boolean) as Attribute[];

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = sorted.findIndex(a => a.id === active.id);
    const newIdx = sorted.findIndex(a => a.id === over.id);
    const reordered = arrayMove(sorted, oldIdx, newIdx);
    setLocalOrder(reordered.map(a => a.id));
    // Persist order via individual updates (lightweight)
    reordered.forEach((a, i) => api.updateAttribute(a.id, { ...a, display_order: i + 1 }).catch(() => {}));
  }

  async function handleToggle(attr: Attribute) {
    try {
      await api.toggleAttribute(attr.id);
      onRefresh();
      addToast(`"${attr.name}" ${attr.is_active ? 'deactivated' : 'activated'}.`, 'success');
    } catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  async function handleSaveModal(data: object) {
    try {
      if (editAttr) {
        await api.updateAttribute(editAttr.id, data);
        addToast('Attribute updated.', 'success');
      } else {
        await api.createAttribute(data);
        addToast('Attribute created.', 'success');
      }
      setEditAttr(undefined);
      setLocalOrder([]);
      onRefresh();
    } catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  async function handleDelete(attr: Attribute) {
    try {
      await api.deleteAttribute(attr.id);
      setDeleteAttr(null);
      setLocalOrder([]);
      onRefresh();
      addToast(`"${attr.name}" deleted.`, 'success');
    } catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  async function handleQuickAdd() {
    if (!qaName.trim()) return;
    try {
      await api.createAttribute({ name: qaName.trim(), data_type: qaType });
      setQaName(''); setLocalOrder([]);
      onRefresh();
      addToast(`"${qaName}" added.`, 'success');
    } catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Filters */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 bg-gray-50 flex-shrink-0">
        <div className="relative flex-1 max-w-xs">
          <svg className="absolute left-2.5 top-2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search attributes..."
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-amber-400" />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value as DataType | '')}
          className="text-xs border border-gray-300 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-amber-400">
          {DATA_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <select value={statusFilter} onChange={e => setStatus(e.target.value as 'all'|'active'|'inactive')}
          className="text-xs border border-gray-300 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-amber-400">
          <option value="all">All status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <button onClick={() => setEditAttr(null)}
          className="ml-auto flex items-center gap-1 text-xs text-white px-3 py-1.5 rounded font-semibold"
          style={{ background: '#d4a017' }}
          onMouseEnter={e => (e.currentTarget.style.background = '#b8860b')}
          onMouseLeave={e => (e.currentTarget.style.background = '#d4a017')}>
          + Add Attribute
        </button>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
            <tr>
              <th className="px-3 py-2 w-8"></th>
              <th className="px-3 py-2 text-xs font-semibold text-gray-600">Name</th>
              <th className="px-3 py-2 text-xs font-semibold text-gray-600">Data Type</th>
              <th className="px-3 py-2 text-xs font-semibold text-gray-600 text-center">Required</th>
              <th className="px-3 py-2 text-xs font-semibold text-gray-600 text-center">Order</th>
              <th className="px-3 py-2 text-xs font-semibold text-gray-600">Status</th>
              <th className="px-3 py-2 text-xs font-semibold text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={sorted.map(a => a.id)} strategy={verticalListSortingStrategy}>
                {sorted.map(attr => (
                  <SortableRow key={attr.id} attr={attr}
                    onEdit={a => setEditAttr(a)}
                    onDelete={a => setDeleteAttr(a)}
                    onToggle={handleToggle}
                  />
                ))}
              </SortableContext>
            </DndContext>

            {sorted.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-gray-400">No attributes found</td></tr>
            )}

            {/* Quick-add row */}
            <tr className="border-t-2 border-dashed border-gray-200 bg-gray-50">
              <td className="px-3 py-2"></td>
              <td className="px-3 py-2">
                <input value={qaName} onChange={e => setQaName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleQuickAdd()}
                  placeholder="New attribute name..."
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-amber-400" />
              </td>
              <td className="px-3 py-2">
                <select value={qaType} onChange={e => setQaType(e.target.value as DataType)}
                  className="border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-amber-400">
                  {DATA_TYPES.filter(t => t.value).map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </td>
              <td colSpan={3}></td>
              <td className="px-3 py-2">
                <button onClick={handleQuickAdd}
                  className="text-xs text-white px-3 py-1.5 rounded font-semibold"
          style={{ background: '#d4a017' }}
          onMouseEnter={e => (e.currentTarget.style.background = '#b8860b')}
          onMouseLeave={e => (e.currentTarget.style.background = '#d4a017')}>Add</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Modals */}
      {editAttr !== undefined && (
        <AttributeModal initial={editAttr} onSave={handleSaveModal} onClose={() => setEditAttr(undefined)} />
      )}
      {deleteAttr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-6">
            <h2 className="text-base font-semibold text-gray-800 mb-2">Delete "{deleteAttr.name}"?</h2>
            <p className="text-sm text-gray-500">This will also remove all bindings for this attribute.</p>
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => setDeleteAttr(null)} className="px-4 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:bg-gray-50">Cancel</button>
              <button onClick={() => handleDelete(deleteAttr)} className="px-4 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
