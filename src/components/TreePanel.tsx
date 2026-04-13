import { CategoryNode, NodeType } from '../types';
import { useStore, countAll } from '../store';
import TreeNodeComponent from './TreeNode';

interface Props {
  onAddRoot: () => void;
  onAddChild: (parent: CategoryNode, type: NodeType) => void;
  onEdit: (node: CategoryNode) => void;
  onDelete: (node: CategoryNode) => void;
  onToggle: (node: CategoryNode) => void;
}

export default function TreePanel({ onAddRoot, onAddChild, onEdit, onDelete, onToggle }: Props) {
  const { tree, search, setSearch, expandAll, collapseAll, loading } = useStore();
  const total = countAll(tree);

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200" style={{ width: 280, minWidth: 280 }}>
      <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-gray-700">
            Catalog
            <span className="ml-2 text-xs font-normal text-gray-400">({total})</span>
          </span>
          <button onClick={onAddRoot}
            className="flex items-center gap-1 text-xs text-white px-2.5 py-1.5 rounded transition-colors font-semibold"
            style={{ background: '#d4a017' }}
            onMouseEnter={e => (e.currentTarget.style.background = '#b8860b')}
            onMouseLeave={e => (e.currentTarget.style.background = '#d4a017')}
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Category
          </button>
        </div>

        <div className="relative">
          <svg className="absolute left-2.5 top-2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..."
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-300 rounded focus:outline-none"
            style={{ '--tw-ring-color': '#d4a017' } as React.CSSProperties}
            onFocus={e => (e.target.style.boxShadow = '0 0 0 2px #d4a01740')}
            onBlur={e => (e.target.style.boxShadow = '')}
          />
          {search && <button onClick={() => setSearch('')} className="absolute right-2 top-1.5 text-gray-400 hover:text-gray-600 text-xs">✕</button>}
        </div>

        <div className="flex gap-2 mt-2">
          <button onClick={() => expandAll()} className="text-xs hover:underline" style={{ color: '#b8860b' }}>Expand all</button>
          <span className="text-gray-300">|</span>
          <button onClick={collapseAll} className="text-xs hover:underline" style={{ color: '#b8860b' }}>Collapse all</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        {loading ? (
          <div className="flex items-center justify-center h-20 text-sm text-gray-400">Loading...</div>
        ) : tree.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-sm text-gray-400 gap-2">
            <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
            No categories yet
          </div>
        ) : tree.map(node => (
          <TreeNodeComponent key={node.id} node={node} search={search}
            onAddChild={onAddChild} onEdit={onEdit} onDelete={onDelete} onToggle={onToggle} />
        ))}
      </div>
    </div>
  );
}
