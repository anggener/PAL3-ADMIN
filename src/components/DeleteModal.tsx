import { CategoryNode } from '../types';
import { countDescendants } from '../store';

interface Props {
  node: CategoryNode;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function DeleteModal({ node, onConfirm, onCancel }: Props) {
  const childCount = countDescendants(node);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-2">Delete "{node.name}"?</h2>
        <p className="text-sm text-gray-600 mb-1">This action cannot be undone.</p>
        {childCount > 0 && (
          <p className="text-sm text-red-600 font-medium mt-2">
            ⚠ This will also delete {childCount} child node{childCount > 1 ? 's' : ''}.
          </p>
        )}
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onCancel} className="px-4 py-2 text-sm rounded border border-gray-300 text-gray-600 hover:bg-gray-50">
            Cancel
          </button>
          <button onClick={onConfirm} className="px-4 py-2 text-sm rounded bg-red-600 text-white hover:bg-red-700">
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
