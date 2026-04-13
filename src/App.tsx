import { useEffect, useState } from 'react';
import Layout, { Page } from './components/Layout';
import TreePanel from './components/TreePanel';
import DetailPanel from './components/DetailPanel';
import AddNodeModal from './components/AddNodeModal';
import DeleteModal from './components/DeleteModal';
import ToastContainer from './components/Toast';
import AttributeManagement from './pages/AttributeManagement';
import LoanPackages from './pages/LoanPackages';
import ProductTypes from './pages/ProductTypes';
import AppraisalRates from './pages/AppraisalRates';
import { useStore, findNode } from './store';
import { CategoryNode, NodeType } from './types';
import * as api from './api';

type ModalState =
  | { type: 'add'; parent: CategoryNode | null; childType: NodeType }
  | { type: 'delete'; node: CategoryNode }
  | null;

export default function App() {
  const { loadTree, setTree, setSelected, addToast, toggleExpand } = useStore();
  const [modal, setModal] = useState<ModalState>(null);
  const [page, setPage] = useState<Page>('catalog');

  useEffect(() => { loadTree(); }, []);

  function openAddChild(parent: CategoryNode, childType: NodeType) {
    setModal({ type: 'add', parent, childType });
  }

  async function handleToggle(node: CategoryNode) {
    try {
      const { tree } = await api.toggleNode(node.id);
      setTree(tree);
      addToast(`"${node.name}" set to ${node.is_active ? 'inactive' : 'active'}.`, 'success');
    } catch (e: unknown) {
      addToast(e instanceof Error ? e.message : 'Toggle failed.', 'error');
    }
  }

  async function handleAddSave(data: { name: string; code: string; parent_id: string | null; type: NodeType }) {
    try {
      const { id, tree } = await api.createNode(data);
      setTree(tree);
      setModal(null);
      if (data.parent_id) toggleExpand(data.parent_id);
      const newNode = findNode(tree, id);
      if (newNode) setSelected(newNode);
      addToast(`"${data.name}" created successfully.`, 'success');
    } catch (e: unknown) {
      addToast(e instanceof Error ? e.message : 'Create failed.', 'error');
    }
  }

  async function handleDeleteConfirm(node: CategoryNode) {
    try {
      const { tree } = await api.deleteNode(node.id);
      setTree(tree);
      setSelected(null);
      setModal(null);
      addToast(`"${node.name}" deleted.`, 'success');
    } catch (e: unknown) {
      addToast(e instanceof Error ? e.message : 'Delete failed.', 'error');
    }
  }

  const PAGE_META = {
    catalog:           { title: 'Manage Catalog',       subtitle: 'Configure collateral category hierarchy' },
    specification:     { title: 'Manage Specification', subtitle: 'Define and bind dynamic fields per category' },
    'loan-packages':   { title: 'Loan Package',         subtitle: 'Configure loan schemes, rates and periods' },
    'product-types':   { title: 'Product Types',        subtitle: 'Configure transaction types and branch availability' },
    'appraisal-rates': { title: 'Appraisal Rates',      subtitle: 'Configure item appraisal rates with effectivity dates and approval workflow' },
  };

  return (
    <Layout activePage={page} onNavigate={setPage}>
      <div className="px-6 py-4 bg-white border-b border-gray-200 flex-shrink-0">
        <h1 className="text-lg font-semibold text-gray-800">{PAGE_META[page].title}</h1>
        <p className="text-xs text-gray-400 mt-0.5">{PAGE_META[page].subtitle}</p>
      </div>

      {page === 'catalog' && (
        <div className="flex flex-1 overflow-hidden">
          <TreePanel
            onAddRoot={() => setModal({ type: 'add', parent: null, childType: 'category' })}
            onAddChild={openAddChild}
            onEdit={node => setSelected(node)}
            onDelete={node => setModal({ type: 'delete', node })}
            onToggle={handleToggle}
          />
          <DetailPanel onAddChild={openAddChild} onDelete={node => setModal({ type: 'delete', node })} />
        </div>
      )}

      {page === 'specification' && <AttributeManagement addToast={addToast} />}
      {page === 'loan-packages' && <LoanPackages addToast={addToast} />}
      {page === 'product-types' && <ProductTypes addToast={addToast} />}
      {page === 'appraisal-rates' && <AppraisalRates addToast={addToast} />}

      {modal?.type === 'add' && (
        <AddNodeModal parentNode={modal.parent} defaultType={modal.childType}
          onSave={handleAddSave} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'delete' && (
        <DeleteModal node={modal.node}
          onConfirm={() => handleDeleteConfirm(modal.node)}
          onCancel={() => setModal(null)} />
      )}

      <ToastContainer />
    </Layout>
  );
}
