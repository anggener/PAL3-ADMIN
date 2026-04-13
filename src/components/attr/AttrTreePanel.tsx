import { useState } from 'react';
import { CategoryNode } from '../../types';
import { useStore } from '../../store';

interface Props {
  selected: CategoryNode | null;
  onSelect: (node: CategoryNode) => void;
  bindingCounts: Record<string, number>;
}

function TreeItem({ node, depth, selected, onSelect, bindingCounts, expandedIds, toggleExpand }: {
  node: CategoryNode; depth: number; selected: CategoryNode | null;
  onSelect: (n: CategoryNode) => void; bindingCounts: Record<string, number>;
  expandedIds: Set<string>; toggleExpand: (id: string) => void;
}) {
  const isExpanded = expandedIds.has(node.id);
  const hasChildren = node.children.length > 0;
  const isSelected = selected?.id === node.id;
  const count = bindingCounts[node.id] ?? 0;

  const isFolder = node.type === 'category' || node.type === 'subcategory';

  return (
    <div>
      <div
        onClick={() => onSelect(node)}
        className={`flex items-center gap-1.5 px-2 py-1.5 rounded cursor-pointer select-none
          ${isSelected ? 'bg-amber-100 text-amber-900' : 'hover:bg-gray-100'}
          ${!node.is_active ? 'opacity-50' : ''}`}
        style={{ paddingLeft: `${8 + depth * 16}px` }}
      >
        <span className="w-4 h-4 flex items-center justify-center text-gray-400 flex-shrink-0"
          onClick={e => { e.stopPropagation(); if (hasChildren) toggleExpand(node.id); }}>
          {hasChildren ? (
            <svg className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-90' : ''}`} fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          ) : null}
        </span>
        {isFolder ? (
          <svg className="w-4 h-4 text-amber-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
          </svg>
        ) : (
          <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
          </svg>
        )}
        <span className="text-sm flex-1 truncate">{node.name}</span>
        {count > 0 && (
          <span className="text-xs bg-amber-100 text-amber-700 rounded-full px-1.5 py-0.5 flex-shrink-0">{count}</span>
        )}
      </div>
      {isExpanded && hasChildren && node.children.map(child => (
        <TreeItem key={child.id} node={child} depth={depth + 1} selected={selected}
          onSelect={onSelect} bindingCounts={bindingCounts}
          expandedIds={expandedIds} toggleExpand={toggleExpand} />
      ))}
    </div>
  );
}

export default function AttrTreePanel({ selected, onSelect, bindingCounts }: Props) {
  const { tree } = useStore();
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  function toggleExpand(id: string) {
    setExpandedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200" style={{ width: 280, minWidth: 280 }}>
      <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
        <span className="text-sm font-semibold text-gray-700">Categories</span>
        <p className="text-xs text-gray-400 mt-0.5">Select to manage attributes</p>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {tree.length === 0 ? (
          <div className="flex items-center justify-center h-20 text-sm text-gray-400">No categories</div>
        ) : tree.map(node => (
          <TreeItem key={node.id} node={node} depth={0} selected={selected}
            onSelect={onSelect} bindingCounts={bindingCounts}
            expandedIds={expandedIds} toggleExpand={toggleExpand} />
        ))}
      </div>
    </div>
  );
}
