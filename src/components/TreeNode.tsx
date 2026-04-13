import { useEffect, useRef, useState } from 'react';
import { CategoryNode, NodeType } from '../types';
import { useStore } from '../store';

interface ContextMenu { x: number; y: number; node: CategoryNode; }

interface Props {
  node: CategoryNode;
  search: string;
  onAddChild: (parent: CategoryNode, type: NodeType) => void;
  onEdit: (node: CategoryNode) => void;
  onDelete: (node: CategoryNode) => void;
  onToggle: (node: CategoryNode) => void;
}

const CHILD_TYPE: Record<string, NodeType> = {
  category: 'subcategory', subcategory: 'classification', classification: 'specification',
};
const CHILD_LABEL: Record<string, string> = {
  category: 'Sub-category', subcategory: 'Classification', classification: 'Specification',
};

function highlight(text: string, search: string) {
  if (!search) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(search.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark style={{ background: '#f5e6b0', color: '#7a5c00' }} className="rounded px-0.5">
        {text.slice(idx, idx + search.length)}
      </mark>
      {text.slice(idx + search.length)}
    </>
  );
}

export default function TreeNodeComponent({ node, search, onAddChild, onEdit, onDelete, onToggle }: Props) {
  const { expandedIds, toggleExpand, setSelected, selected } = useStore();
  const [ctx, setCtx] = useState<ContextMenu | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const isExpanded = expandedIds.has(node.id);
  const isSelected = selected?.id === node.id;
  const hasChildren = node.children.length > 0;
  const isLeaf = node.type === 'specification';

  function matchesSearch(n: CategoryNode): boolean {
    if (!search) return true;
    if (n.name.toLowerCase().includes(search.toLowerCase()) || n.code.toLowerCase().includes(search.toLowerCase())) return true;
    return n.children.some(matchesSearch);
  }
  if (!matchesSearch(node)) return null;

  function handleContextMenu(e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation();
    setCtx({ x: e.clientX, y: e.clientY, node });
  }

  useEffect(() => {
    function close(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setCtx(null);
    }
    if (ctx) document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [ctx]);

  const typeIcon = (type: NodeType) => {
    if (type === 'category' || type === 'subcategory') {
      return (
        <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" style={{ color: '#d4a017' }}>
          <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
        </svg>
      );
    }
    return (
      <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
      </svg>
    );
  };

  const depthPad = { category: 0, subcategory: 16, classification: 32, specification: 48 };

  return (
    <div>
      <div
        className={`flex items-center gap-1.5 px-2 py-1.5 rounded cursor-pointer select-none
          ${!node.is_active ? 'opacity-50' : ''}`}
        style={{ paddingLeft: `${8 + depthPad[node.type]}px`, ...(isSelected ? { background: '#f5e6b0', color: '#7a5c00' } : {}) }}
        onClick={() => setSelected(node)}
        onContextMenu={handleContextMenu}
        onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = '#f9f9f7'; }}
        onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = ''; }}
      >
        <span className="w-4 h-4 flex items-center justify-center text-gray-400 flex-shrink-0"
          onClick={e => { e.stopPropagation(); if (hasChildren) toggleExpand(node.id); }}>
          {hasChildren ? (
            <svg className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-90' : ''}`} fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          ) : null}
        </span>

        {typeIcon(node.type)}
        <span className="text-sm flex-1 truncate">{highlight(node.name, search)}</span>

        {hasChildren && (
          <span className="text-xs rounded-full px-1.5 py-0.5 flex-shrink-0"
            style={{ background: '#f5e6b0', color: '#7a5c00' }}>
            {node.children.length}
          </span>
        )}
        {!node.is_active && <span className="text-xs text-gray-400 flex-shrink-0">Off</span>}
      </div>

      {isExpanded && hasChildren && (
        <div>
          {node.children.map(child => (
            <TreeNodeComponent key={child.id} node={child} search={search}
              onAddChild={onAddChild} onEdit={onEdit} onDelete={onDelete} onToggle={onToggle} />
          ))}
        </div>
      )}

      {ctx && (
        <div ref={menuRef} className="fixed z-50 bg-white border border-gray-200 rounded shadow-lg py-1 min-w-[180px] text-sm"
          style={{ top: ctx.y, left: ctx.x }}>
          {!isLeaf && (
            <button className="w-full text-left px-4 py-2 text-gray-700 hover:bg-yellow-50"
              onClick={() => { onAddChild(node, CHILD_TYPE[node.type]); setCtx(null); }}>
              + Add {CHILD_LABEL[node.type]}
            </button>
          )}
          <button className="w-full text-left px-4 py-2 text-gray-700 hover:bg-yellow-50"
            onClick={() => { onEdit(node); setCtx(null); }}>Edit</button>
          <button className="w-full text-left px-4 py-2 text-gray-700 hover:bg-yellow-50"
            onClick={() => { onToggle(node); setCtx(null); }}>
            {node.is_active ? 'Set Inactive' : 'Set Active'}
          </button>
          <div className="border-t border-gray-100 my-1" />
          <button className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50"
            onClick={() => { onDelete(node); setCtx(null); }}>Delete</button>
        </div>
      )}
    </div>
  );
}
