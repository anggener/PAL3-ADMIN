import { useEffect, useState } from 'react';
import { AuditEntry } from '../../types';
import * as api from '../../api';

const ACTION_COLORS: Record<string, string> = {
  created:     'bg-green-100 text-green-700',
  updated:     'bg-blue-100 text-blue-700',
  deleted:     'bg-red-100 text-red-700',
  activated:   'bg-teal-100 text-teal-700',
  deactivated: 'bg-gray-100 text-gray-600',
  bound:       'bg-amber-100 text-amber-700',
  unbound:     'bg-orange-100 text-orange-700',
};

export default function AuditTab() {
  const [log, setLog]     = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.fetchAuditLog().then(data => { setLog(data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-20 text-sm text-gray-400">Loading...</div>
        ) : log.length === 0 ? (
          <div className="flex items-center justify-center h-20 text-sm text-gray-400">No audit entries yet</div>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
              <tr>
                <th className="px-4 py-2 text-xs font-semibold text-gray-600">Timestamp</th>
                <th className="px-4 py-2 text-xs font-semibold text-gray-600">Action</th>
                <th className="px-4 py-2 text-xs font-semibold text-gray-600">Attribute</th>
                <th className="px-4 py-2 text-xs font-semibold text-gray-600">Changed By</th>
                <th className="px-4 py-2 text-xs font-semibold text-gray-600">Details</th>
              </tr>
            </thead>
            <tbody>
              {log.map(entry => (
                <tr key={entry.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-2.5 text-xs text-gray-500 whitespace-nowrap">
                    {new Date(entry.timestamp).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ACTION_COLORS[entry.action] ?? 'bg-gray-100 text-gray-600'}`}>
                      {entry.action}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-sm text-gray-800">{entry.attribute_name}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-500">{entry.changed_by}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-400 max-w-xs truncate">{entry.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
