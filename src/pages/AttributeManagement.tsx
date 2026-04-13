import { useEffect, useState } from 'react';
import { Attribute, CategoryNode } from '../types';
import { useStore, getBreadcrumb } from '../store';
import AttrTreePanel from '../components/attr/AttrTreePanel';
import LibraryTab from '../components/attr/LibraryTab';
import BindingsTab from '../components/attr/BindingsTab';
import AuditTab from '../components/attr/AuditTab';
import * as api from '../api';

interface Props {
  addToast: (msg: string, v: 'success' | 'error') => void;
}

type Tab = 'library' | 'bindings' | 'audit';

export default function AttributeManagement({ addToast }: Props) {
  const { tree } = useStore();
  const [attributes, setAttributes] = useState<Attribute[]>([]);
  const [selectedNode, setSelectedNode] = useState<CategoryNode | null>(null);
  const [tab, setTab] = useState<Tab>('library');
  const [bindingCounts] = useState<Record<string, number>>({});

  async function loadAttributes() {
    try { setAttributes(await api.fetchAttributes()); } catch { /* ignore */ }
  }

  useEffect(() => { loadAttributes(); }, []);

  const breadcrumb = selectedNode ? getBreadcrumb(tree, selectedNode.id) : [];

  const TABS: { key: Tab; label: string }[] = [
    { key: 'library',  label: 'Attribute Library' },
    { key: 'bindings', label: 'Category Bindings' },
    { key: 'audit',    label: 'Audit Log' },
  ];

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Left: category tree */}
      <AttrTreePanel
        selected={selectedNode}
        onSelect={node => { setSelectedNode(node); setTab('bindings'); }}
        bindingCounts={bindingCounts}
      />

      {/* Right: tabs */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Tab bar */}
        <div className="flex items-center border-b border-gray-200 bg-white px-4 flex-shrink-0">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
          className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors
                ${tab === t.key
                  ? 'border-yellow-500 text-yellow-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-hidden">
          {tab === 'library' && (
            <LibraryTab attributes={attributes} onRefresh={loadAttributes} addToast={addToast} />
          )}
          {tab === 'bindings' && (
            <BindingsTab
              selectedNode={selectedNode}
              attributes={attributes}
              breadcrumb={breadcrumb}
              addToast={addToast}
            />
          )}
          {tab === 'audit' && <AuditTab />}
        </div>
      </div>
    </div>
  );
}
