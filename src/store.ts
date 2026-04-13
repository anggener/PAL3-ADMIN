import { create } from 'zustand';
import { CategoryNode, Toast } from './types';
import * as api from './api';

interface Store {
  tree: CategoryNode[];
  selected: CategoryNode | null;
  expandedIds: Set<string>;
  search: string;
  toasts: Toast[];
  loading: boolean;

  loadTree: () => Promise<void>;
  setSelected: (node: CategoryNode | null) => void;
  toggleExpand: (id: string) => void;
  expandAll: (nodes?: CategoryNode[]) => void;
  collapseAll: () => void;
  setSearch: (s: string) => void;
  addToast: (message: string, variant?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;
  setTree: (tree: CategoryNode[]) => void;
}

function collectIds(nodes: CategoryNode[]): string[] {
  return nodes.flatMap(n => [n.id, ...collectIds(n.children)]);
}

export const useStore = create<Store>((set, get) => ({
  tree: [],
  selected: null,
  expandedIds: new Set(),
  search: '',
  toasts: [],
  loading: false,

  loadTree: async () => {
    set({ loading: true });
    try {
      const tree = await api.fetchTree();
      set({ tree, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  setTree: (tree) => {
    // Sync selected node from new tree
    const { selected } = get();
    if (selected) {
      const updated = findNode(tree, selected.id);
      set({ tree, selected: updated ?? null });
    } else {
      set({ tree });
    }
  },

  setSelected: (node) => set({ selected: node }),

  toggleExpand: (id) => {
    const ids = new Set(get().expandedIds);
    ids.has(id) ? ids.delete(id) : ids.add(id);
    set({ expandedIds: ids });
  },

  expandAll: (nodes) => {
    const all = nodes ?? get().tree;
    set({ expandedIds: new Set(collectIds(all)) });
  },

  collapseAll: () => set({ expandedIds: new Set() }),

  setSearch: (search) => {
    set({ search });
    if (search) {
      // Auto-expand all when searching
      get().expandAll();
    }
  },

  addToast: (message, variant = 'success') => {
    const id = Math.random().toString(36).slice(2);
    set(s => ({ toasts: [...s.toasts, { id, message, variant }] }));
    setTimeout(() => get().removeToast(id), 3500);
  },

  removeToast: (id) => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
}));

export function findNode(nodes: CategoryNode[], id: string): CategoryNode | null {
  for (const n of nodes) {
    if (n.id === id) return n;
    const found = findNode(n.children, id);
    if (found) return found;
  }
  return null;
}

export function countDescendants(node: CategoryNode): number {
  return node.children.reduce((acc, c) => acc + 1 + countDescendants(c), 0);
}

export function getBreadcrumb(tree: CategoryNode[], id: string): CategoryNode[] {
  function search(nodes: CategoryNode[], path: CategoryNode[]): CategoryNode[] | null {
    for (const n of nodes) {
      const newPath = [...path, n];
      if (n.id === id) return newPath;
      const found = search(n.children, newPath);
      if (found) return found;
    }
    return null;
  }
  return search(tree, []) ?? [];
}

export function countAll(nodes: CategoryNode[]): number {
  return nodes.reduce((acc, n) => acc + 1 + countAll(n.children), 0);
}
