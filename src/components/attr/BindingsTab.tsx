import { useEffect, useState } from 'react';
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Attribute, Binding, CategoryNode } from '../../types';
import DataTypeBadge from './DataTypeBadge';
import BindModal from './BindModal';
import * as api from '../../api';

interface Props {
  selectedNode: CategoryNode | null;
  attributes: Attribute[];
  breadcrumb: CategoryNode[];
  addToast: (msg: string, v: 'success' | 'error') => void;
}

function SortableBindRow({ binding, onUnbind }: { binding: Binding; onUnbind: (b: Binding) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: binding.attribute_id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
  const a = binding.attribute;

  return (
    <tr ref={setNodeRef} style={style} className="border-b border-gray-100 hover:bg-gray-50">
      <td className="px-3 py-2.5 w-8">
        <span {...attributes} {...listeners} className="cursor-grab text-gray-300 hover:text-gray-500 text-lg select-none">⠿</span>
      </td>
      <td className="px-3 py-2.5">
        <div className="text-sm font-medium text-gray-800">{a.name}</div>
        <div className="text-xs text-gray-400 font-mono">{a.code}</div>
      </td>
      <td className="px-3 py-2.5"><DataTypeBadge type={a.data_type} /></td>
      <td className="px-3 py-2.5 text-center">
        <span className={`inline-block w-2.5 h-2.5 rounded-full ${binding.is_required ? 'bg-green-500' : 'bg-gray-300'}`} />
      </td>
      <td className="px-3 py-2.5 text-center text-xs text-gray-500">{binding.display_order}</td>
      <td className="px-3 py-2.5">
        <button onClick={() => onUnbind(binding)} className="text-xs text-red-500 hover:underline">Remove</button>
      </td>
    </tr>
  );
}

function InheritedRow({ binding }: { binding: Binding }) {
  const a = binding.attribute;
  return (
    <tr className="border-b border-gray-100 opacity-60">
      <td className="px-3 py-2.5 w-8 text-gray-300 text-base">🔒</td>
      <td className="px-3 py-2.5">
        <div className="text-sm text-gray-600">{a.name}</div>
        <div className="text-xs text-gray-400">Inherited from {binding.inherited_from}</div>
      </td>
      <td className="px-3 py-2.5"><DataTypeBadge type={a.data_type} /></td>
      <td className="px-3 py-2.5 text-center">
        <span className={`inline-block w-2.5 h-2.5 rounded-full ${binding.is_required ? 'bg-green-500' : 'bg-gray-300'}`} />
      </td>
      <td className="px-3 py-2.5 text-center text-xs text-gray-400">{binding.display_order}</td>
      <td className="px-3 py-2.5 text-xs text-gray-400 italic">Inherited</td>
    </tr>
  );
}

export default function BindingsTab({ selectedNode, attributes, breadcrumb, addToast }: Props) {
  const [direct, setDirect]       = useState<Binding[]>([]);
  const [inherited, setInherited] = useState<Binding[]>([]);
  const [showBind, setShowBind]   = useState(false);
  const [loading, setLoading]     = useState(false);
  const sensors = useSensors(useSensor(PointerSensor));

  async function load() {
    if (!selectedNode) return;
    setLoading(true);
    try {
      const data = await api.fetchBindings(selectedNode.id);
      setDirect(data.direct || []);
      setInherited(data.inherited || []);
    } catch { /* ignore */ }
    setLoading(false);
  }

  useEffect(() => { load(); }, [selectedNode?.id]);

  async function handleUnbind(binding: Binding) {
    if (!selectedNode) return;
    try {
      await api.unbindAttribute(selectedNode.id, binding.attribute_id);
      addToast(`"${binding.attribute.name}" unbound.`, 'success');
      load();
    } catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  async function handleBind(attributeId: string, isRequired: boolean, displayOrder: number) {
    if (!selectedNode) return;
    try {
      await api.bindAttribute(selectedNode.id, { attribute_id: attributeId, is_required: isRequired, display_order: displayOrder });
      setShowBind(false);
      addToast('Attribute bound.', 'success');
      load();
    } catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  async function handleDragEnd(e: DragEndEvent) {
    if (!selectedNode) return;
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = direct.findIndex(b => b.attribute_id === active.id);
    const newIdx = direct.findIndex(b => b.attribute_id === over.id);
    const reordered = arrayMove(direct, oldIdx, newIdx);
    setDirect(reordered);
    await api.reorderBindings(selectedNode.id, reordered.map(b => b.attribute_id));
  }

  if (!selectedNode) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400">
        <svg className="w-12 h-12 text-gray-200 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
        <p className="text-sm">Select a category to manage its attributes</p>
      </div>
    );
  }

  const boundIds = new Set(direct.map(b => b.attribute_id));
  const breadcrumbStr = breadcrumb.map(n => n.name).join(' › ');

  return (
    <div className="flex flex-col h-full">
      {/* Info strip */}
      <div className="px-4 py-2.5 border-b border-yellow-100 flex items-center justify-between flex-shrink-0"
        style={{ background: '#fef9ec' }}>
      <span className="text-xs text-amber-800">
        Showing attributes bound to <span className="font-medium">{breadcrumbStr}</span>
      </span>
        <button onClick={() => setShowBind(true)}
          className="flex items-center gap-1 text-xs text-white px-3 py-1.5 rounded font-semibold"
          style={{ background: '#d4a017' }}
          onMouseEnter={e => (e.currentTarget.style.background = '#b8860b')}
          onMouseLeave={e => (e.currentTarget.style.background = '#d4a017')}>
          + Bind Attribute
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-20 text-sm text-gray-400">Loading...</div>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
              <tr>
                <th className="px-3 py-2 w-8"></th>
                <th className="px-3 py-2 text-xs font-semibold text-gray-600">Attribute</th>
                <th className="px-3 py-2 text-xs font-semibold text-gray-600">Type</th>
                <th className="px-3 py-2 text-xs font-semibold text-gray-600 text-center">Required</th>
                <th className="px-3 py-2 text-xs font-semibold text-gray-600 text-center">Order</th>
                <th className="px-3 py-2 text-xs font-semibold text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody>
              {/* Direct bindings — draggable */}
              {direct.length > 0 && (
                <tr><td colSpan={6} className="px-3 py-1.5 text-xs font-semibold text-gray-500 bg-gray-50">
                  Bound to {selectedNode.name}
                </td></tr>
              )}
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={direct.map(b => b.attribute_id)} strategy={verticalListSortingStrategy}>
                  {direct.map(b => <SortableBindRow key={b.attribute_id} binding={b} onUnbind={handleUnbind} />)}
                </SortableContext>
              </DndContext>

              {/* Inherited — read-only */}
              {inherited.length > 0 && (
                <tr><td colSpan={6} className="px-3 py-1.5 text-xs font-semibold text-gray-400 bg-gray-50">
                  Inherited from parent
                </td></tr>
              )}
              {inherited.map(b => <InheritedRow key={b.attribute_id} binding={b} />)}

              {direct.length === 0 && inherited.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-400">
                  No attributes bound to this category yet
                </td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showBind && (
        <BindModal
          attributes={attributes}
          alreadyBound={new Set([...boundIds, ...inherited.map(b => b.attribute_id)])}
          onSave={handleBind}
          onClose={() => setShowBind(false)}
        />
      )}
    </div>
  );
}
