import { useEffect, useState } from 'react';
import * as store from '../mockStore';

interface RateTier { id: string; code: string; name: string; description: string; is_active: boolean; requires_approval: boolean; effectivity_date: string; expiry_date: string | null; }
interface RateItem { id: string; category: string; subcategory: string; specification: string; unit: string; is_active: boolean; }
interface RateApproval { id: string; rate_value_id: string; rate_item_id: string; item_label: string; tier_name: string; old_rate: number|null; new_rate: number; effective_date: string; status: 'pending'|'approved'|'rejected'; requested_by: string; requested_at: string; reviewed_by: string|null; reviewed_at: string|null; notes: string; }
interface AuditEntry { id: string; entity: string; entity_name: string; action: string; changed_by: string; changed_at: string; details: Record<string,unknown>; }
interface PivotCell { rate: number|null; status: string|null; pending_rate: number|null; pending_effective: string|null; value_id: string|null; }
interface PivotData { items: RateItem[]; tiers: RateTier[]; matrix: Record<string, Record<string, PivotCell>>; }

const CATEGORIES = ['Jewelry','Electronics','Appliances','Bags','Watches','Others'];
const SUBCATS: Record<string,string[]> = {
  Jewelry: ['Gold','Silver','Diamond','Platinum'],
  Electronics: ['Laptop','Phone','Tablet','Camera'],
  Appliances: ['TV','Refrigerator','Washing Machine','Air Conditioner'],
  Bags: ['Luxury','Designer','Leather'],
  Watches: ['Luxury','Sports'],
  Others: ['Others'],
};

const inp = "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400";
const TABS = ['rates','approvals','tiers','audit'];
const TAB_LABELS: Record<string,string> = { rates: 'Appraisal Rates', approvals: 'Pending Approvals', tiers: 'Rate Tiers', audit: 'Audit Trail' };

// ── Inline editable cell ──────────────────────────────────────────────────────
function RateCell({ cell, tierId, itemId, tierName, requiresApproval, onSave, onDelete }: {
  cell: PivotCell|undefined; tierId: string; itemId: string; tierName: string;
  requiresApproval: boolean; onSave: (tierId: string, itemId: string, rate: number, effDate: string) => void;
  onDelete: (valueId: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState('');
  const [effDate, setEffDate] = useState(new Date().toISOString().slice(0,10));

  function startEdit() { setVal(cell?.rate?.toString() ?? ''); setEditing(true); }
  function save() { if (!val || isNaN(parseFloat(val))) { setEditing(false); return; } onSave(tierId, itemId, parseFloat(val), effDate); setEditing(false); }

  if (editing) {
    return (
      <div className="flex flex-col gap-1 p-1 min-w-[120px]">
        <input type="number" value={val} onChange={e => setVal(e.target.value)} autoFocus
          className="w-full border border-yellow-400 rounded px-2 py-1 text-xs text-right focus:outline-none"
          onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }} />
        <input type="date" value={effDate} onChange={e => setEffDate(e.target.value)}
          className="w-full border border-gray-300 rounded px-1 py-0.5 text-xs focus:outline-none" />
        <div className="flex gap-1 justify-end">
          <button onClick={save} className="text-xs px-2 py-0.5 rounded text-white font-semibold" style={{ background: '#2d7a3a' }}>✓</button>
          <button onClick={() => setEditing(false)} className="text-xs px-2 py-0.5 rounded border border-gray-300 text-gray-500">✕</button>
        </div>
        {requiresApproval && <p className="text-xs text-amber-600 text-center">Needs approval</p>}
      </div>
    );
  }

  if (!cell || cell.rate === null) {
    return (
      <div className="text-center cursor-pointer group py-2" onClick={startEdit}>
        <span className="text-gray-200 group-hover:text-gray-400 text-base select-none">—</span>
      </div>
    );
  }

  return (
    <div className="text-right cursor-pointer group px-2 py-1.5" onClick={startEdit}>
      <div className="text-sm font-semibold text-gray-800 group-hover:text-yellow-700 tabular-nums">
        {cell.rate.toLocaleString('en-PH')}
      </div>
      {cell.pending_rate !== null && (
        <div className="text-xs mt-0.5 tabular-nums" style={{ color: '#c2410c' }}>
          → {cell.pending_rate.toLocaleString('en-PH')}
          <div className="text-gray-400 text-xs">{cell.pending_effective}</div>
        </div>
      )}
      {cell.value_id && (
        <button onClick={e => { e.stopPropagation(); onDelete(cell.value_id!); }}
          className="text-xs text-gray-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">✕</button>
      )}
    </div>
  );
}

export default function AppraisalRates({ addToast }: { addToast: (m: string, v?: 'success'|'error'|'info') => void }) {
  const [tab, setTab] = useState('rates');
  const [tiers, setTiers] = useState<RateTier[]>([]);
  const [pivot, setPivot] = useState<PivotData | null>(null);
  const [approvals, setApprovals] = useState<RateApproval[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [showOnlyActive, setShowOnlyActive] = useState(true);

  // Modals
  const [showAddTier, setShowAddTier] = useState(false);
  const [showAddItem, setShowAddItem] = useState(false);
  const [editTier, setEditTier] = useState<RateTier | null>(null);

  const [newTier, setNewTier] = useState({ code: '', name: '', description: '', requires_approval: false, effectivity_date: new Date().toISOString().slice(0,10), expiry_date: '' });
  const [newItem, setNewItem] = useState({ category: '', subcategory: '', specification: '', unit: 'per gram' });

  function load() {
    const params: { category?: string; is_active?: boolean } = {};
    if (catFilter) params.category = catFilter;
    if (showOnlyActive) params.is_active = true;
    setTiers(store.getAllTiers());
    setPivot(store.getRatePivot(undefined, params));
    setApprovals(store.getAllRateApprovals({ status: 'pending' }));
    setAuditLog(store.getRateAuditLog());
  }

  useEffect(() => { load(); }, [catFilter, showOnlyActive]);

  function handleCellSave(tierId: string, itemId: string, rate: number, effDate: string) {
    try {
      store.createRateValue({ tier_id: tierId, rate_item_id: itemId, rate, effective_date: effDate });
      const tier = tiers.find(t => t.id === tierId);
      addToast(`Rate saved${tier?.requires_approval ? ' — pending approval' : ''}.`, 'success');
      load();
    } catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  function handleCellDelete(valueId: string) {
    try { store.deleteRateValue(valueId); addToast('Rate removed.', 'success'); load(); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  function handleAddTier() {
    if (!newTier.code || !newTier.name) { addToast('Code and name are required.', 'error'); return; }
    try {
      const payload = { ...newTier, expiry_date: newTier.expiry_date || null };
      if (editTier) { store.updateTier(editTier.id, payload); addToast('Tier updated.', 'success'); }
      else { store.createTier(payload); addToast(`"${newTier.name}" tier created.`, 'success'); }
      setShowAddTier(false); setEditTier(null);
      setNewTier({ code: '', name: '', description: '', requires_approval: false, effectivity_date: new Date().toISOString().slice(0,10), expiry_date: '' });
      load();
    } catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  function handleToggleTier(id: string) {
    try { store.toggleTier(id); load(); addToast('Tier updated.', 'success'); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  function handleDeleteTier(id: string) {
    try { store.deleteTier(id); load(); addToast('Tier deleted.', 'success'); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  function handleAddItem() {
    if (!newItem.category || !newItem.specification) { addToast('Category and specification are required.', 'error'); return; }
    try {
      store.createRateItem(newItem);
      addToast('Item row added.', 'success');
      setShowAddItem(false); setNewItem({ category: '', subcategory: '', specification: '', unit: 'per gram' });
      load();
    } catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  function handleToggleItem(id: string) {
    try { store.toggleRateItem(id); load(); addToast('Item updated.', 'success'); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  function handleDeleteItem(id: string) {
    try { store.deleteRateItem(id); load(); addToast('Item deleted.', 'success'); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  function handleReview(id: string, status: 'approved'|'rejected') {
    try { store.reviewRateApproval(id, status, 'Admin User'); addToast(`Rate ${status}.`, status === 'approved' ? 'success' : 'info'); load(); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  function openEditTier(tier: RateTier) {
    setEditTier(tier);
    setNewTier({ code: tier.code, name: tier.name, description: tier.description, requires_approval: tier.requires_approval, effectivity_date: tier.effectivity_date, expiry_date: tier.expiry_date || '' });
    setShowAddTier(true);
  }

  const filteredItems = pivot?.items.filter(i => !search || i.specification.toLowerCase().includes(search.toLowerCase()) || i.category.toLowerCase().includes(search.toLowerCase()) || i.subcategory.toLowerCase().includes(search.toLowerCase())) ?? [];

  // Group items by category for section headers
  const grouped: Record<string, typeof filteredItems> = {};
  filteredItems.forEach(i => { if (!grouped[i.category]) grouped[i.category] = []; grouped[i.category].push(i); });

  const tierHeaderStyle = { background: '#3d6b4a', color: 'white' };
  const fmt = (n: number) => n.toLocaleString('en-PH');

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Tab bar */}
      <div className="flex items-center border-b border-gray-200 bg-white px-4 flex-shrink-0">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors relative
              ${tab === t ? 'border-yellow-500 text-yellow-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {TAB_LABELS[t]}
            {t === 'approvals' && approvals.length > 0 && (
              <span className="ml-1.5 text-xs rounded-full px-1.5 py-0.5 font-bold text-white" style={{ background: '#dc2626' }}>{approvals.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* ── Appraisal Rates pivot table ── */}
      {tab === 'rates' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Toolbar */}
          <div className="flex items-center gap-3 px-5 py-3 bg-white border-b border-gray-200 flex-shrink-0 flex-wrap">
            <div className="relative">
              <svg className="absolute left-2.5 top-2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search item..."
                className="pl-8 pr-3 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-yellow-400 w-44" />
            </div>
            <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
              className="text-xs border border-gray-300 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-yellow-400">
              <option value="">All Categories</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
              <input type="checkbox" checked={showOnlyActive} onChange={e => setShowOnlyActive(e.target.checked)} className="accent-yellow-500" />
              Active only
            </label>
            <span className="text-xs text-gray-400">{filteredItems.length} items · Click cell to edit</span>
            <div className="ml-auto flex gap-2">
              <button onClick={() => setShowAddItem(true)}
                className="text-xs px-3 py-1.5 rounded border font-medium"
                style={{ borderColor: '#d4a017', color: '#7a5c00' }}
                onMouseEnter={e => (e.currentTarget.style.background = '#fef9ec')}
                onMouseLeave={e => (e.currentTarget.style.background = '')}>
                + Add Item Row
              </button>
              <button onClick={() => { setEditTier(null); setNewTier({ code: '', name: '', description: '', requires_approval: false, effectivity_date: new Date().toISOString().slice(0,10), expiry_date: '' }); setShowAddTier(true); }}
                className="text-xs text-white px-3 py-1.5 rounded font-semibold"
                style={{ background: '#d4a017' }}
                onMouseEnter={e => (e.currentTarget.style.background = '#b8860b')}
                onMouseLeave={e => (e.currentTarget.style.background = '#d4a017')}>
                + Add Rate Tier
              </button>
            </div>
          </div>

          {/* Pivot table */}
          <div className="flex-1 overflow-auto">
            {!pivot ? (
              <div className="flex items-center justify-center h-20 text-sm text-gray-400">Loading...</div>
            ) : (
              <table className="text-left border-collapse w-full">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3 text-xs font-bold text-gray-600 bg-gray-100 border border-gray-200 sticky left-0 z-20 whitespace-nowrap" style={{ minWidth: 120 }}>Category</th>
                    <th className="px-4 py-3 text-xs font-bold text-gray-600 bg-gray-100 border border-gray-200 whitespace-nowrap" style={{ minWidth: 160 }}>Specification</th>
                    <th className="px-3 py-2 text-xs font-bold text-gray-600 bg-gray-100 border border-gray-200 whitespace-nowrap text-center" style={{ minWidth: 60 }}>Unit</th>
                    <th className="px-3 py-2 text-xs font-bold text-gray-600 bg-gray-100 border border-gray-200 whitespace-nowrap text-center" style={{ minWidth: 60 }}>Status</th>
                    {pivot.tiers.map(tier => (
                      <th key={tier.id} className="px-4 py-2 text-xs font-bold text-center border border-gray-200 whitespace-nowrap" style={{ ...tierHeaderStyle, minWidth: 130 }}>
                        <div className="font-bold">{tier.name}</div>
                        {tier.description && <div className="text-xs font-normal opacity-75 mt-0.5 max-w-[120px] truncate">{tier.description}</div>}
                        {tier.requires_approval && <div className="text-xs font-normal opacity-80 mt-0.5">⚠ Approval req.</div>}
                        <div className="text-xs font-normal opacity-70 mt-0.5">Eff: {tier.effectivity_date}</div>
                      </th>
                    ))}
                    <th className="px-3 py-2 text-xs font-bold text-gray-500 bg-gray-100 border border-gray-200 whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(grouped).map(([category, items]) => (
                    items.map((item, rowIdx) => {
                      const row = pivot.matrix[item.id] || {};
                      const isEven = rowIdx % 2 === 0;
                      const bg = isEven ? 'white' : '#f9fafb';
                      return (
                        <tr key={item.id} className="group" style={{ background: bg }}>
                          {/* Category — show only on first row of group */}
                          {rowIdx === 0 ? (
                            <td className="px-4 py-2.5 text-xs font-bold text-gray-700 border border-gray-200 sticky left-0 z-10 align-top"
                              rowSpan={items.length} style={{ background: '#f0f4f0', minWidth: 120 }}>
                              {category}
                            </td>
                          ) : null}
                          {/* Specification */}
                          <td className="px-4 py-2.5 text-sm font-medium text-gray-800 border border-gray-200 whitespace-nowrap" style={{ background: bg }}>
                            {item.specification}
                            {item.subcategory && <div className="text-xs text-gray-400">{item.subcategory}</div>}
                          </td>
                          {/* Unit */}
                          <td className="px-3 py-2.5 text-xs text-gray-500 border border-gray-200 text-center whitespace-nowrap">{item.unit}</td>
                          {/* Active toggle */}
                          <td className="px-3 py-2.5 border border-gray-200 text-center">
                            <button onClick={() => handleToggleItem(item.id)}
                              className="relative inline-flex h-4 w-8 items-center rounded-full transition-colors"
                              style={{ background: item.is_active ? '#2d7a3a' : '#d1d5db' }}>
                              <span className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${item.is_active ? 'translate-x-4' : 'translate-x-0.5'}`} />
                            </button>
                          </td>
                          {/* Rate cells */}
                          {pivot.tiers.map(tier => (
                            <td key={tier.id} className="border border-gray-200 p-0" style={{ background: bg, minWidth: 130 }}>
                              <RateCell
                                cell={row[tier.id]}
                                tierId={tier.id} itemId={item.id}
                                tierName={tier.name} requiresApproval={tier.requires_approval}
                                onSave={handleCellSave} onDelete={handleCellDelete}
                              />
                            </td>
                          ))}
                          {/* Row actions */}
                          <td className="px-3 py-2.5 border border-gray-200 whitespace-nowrap" style={{ background: bg }}>
                            <button onClick={() => handleDeleteItem(item.id)}
                              className="text-xs text-red-400 hover:text-red-600 hover:underline">Delete</button>
                          </td>
                        </tr>
                      );
                    })
                  ))}
                  {filteredItems.length === 0 && (
                    <tr><td colSpan={(pivot?.tiers.length ?? 0) + 5} className="px-5 py-8 text-center text-sm text-gray-400">No items found</td></tr>
                  )}
                </tbody>
              </table>
            )}
          </div>

          {/* Legend */}
          <div className="px-5 py-2 bg-gray-50 border-t border-gray-200 flex items-center gap-6 text-xs text-gray-500 flex-shrink-0">
            <span className="flex items-center gap-1.5"><span className="text-sm font-semibold text-gray-800 tabular-nums">3,500</span> Active rate</span>
            <span className="flex items-center gap-1.5"><span className="text-sm font-semibold tabular-nums" style={{ color: '#c2410c' }}>→ 4,000</span> Pending update</span>
            <span className="flex items-center gap-1.5"><span className="text-gray-300 text-base">—</span> Not set (click to add)</span>
          </div>
        </div>
      )}

      {/* ── Pending Approvals ── */}
      {tab === 'approvals' && (
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
              <tr>{['Item','Tier','Old Rate','New Rate','Effective Date','Requested By','Notes','Status','Actions'].map(h => (
                <th key={h} className="px-4 py-2.5 text-xs font-semibold text-gray-500 whitespace-nowrap">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {approvals.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-sm text-gray-400">No pending approvals</td></tr>
              ) : approvals.map(a => (
                <tr key={a.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-2.5 text-sm text-gray-800">{a.item_label}</td>
                  <td className="px-4 py-2.5 text-sm text-gray-700">{a.tier_name}</td>
                  <td className="px-4 py-2.5 text-sm text-gray-500 tabular-nums">{a.old_rate !== null ? fmt(a.old_rate) : '—'}</td>
                  <td className="px-4 py-2.5 text-sm font-semibold tabular-nums" style={{ color: '#2d7a3a' }}>{fmt(a.new_rate)}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-700">{a.effective_date}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-500">{a.requested_by}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-400 max-w-xs truncate">{a.notes || '—'}</td>
                  <td className="px-4 py-2.5">
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: '#ffedd5', color: '#c2410c' }}>Pending</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex gap-2">
                      <button onClick={() => handleReview(a.id, 'approved')} className="text-xs px-2.5 py-1 rounded font-semibold text-white" style={{ background: '#2d7a3a' }}>Approve</button>
                      <button onClick={() => handleReview(a.id, 'rejected')} className="text-xs px-2.5 py-1 rounded font-semibold border border-red-300 text-red-600 hover:bg-red-50">Reject</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Rate Tiers ── */}
      {tab === 'tiers' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 bg-white border-b border-gray-200 flex-shrink-0">
            <span className="text-sm text-gray-500">{tiers.length} tiers</span>
            <button onClick={() => { setEditTier(null); setNewTier({ code: '', name: '', description: '', requires_approval: false, effectivity_date: new Date().toISOString().slice(0,10), expiry_date: '' }); setShowAddTier(true); }}
              className="text-xs text-white px-3 py-1.5 rounded font-semibold"
              style={{ background: '#d4a017' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#b8860b')}
              onMouseLeave={e => (e.currentTarget.style.background = '#d4a017')}>
              + Add Tier
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
                <tr>{['Code','Name','Description','Effectivity','Expiry','Approval Req.','Status','Actions'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-xs font-semibold text-gray-500 whitespace-nowrap">{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {tiers.map(t => (
                  <tr key={t.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-2.5 text-xs font-mono font-semibold" style={{ color: '#b8860b' }}>{t.code}</td>
                    <td className="px-4 py-2.5 text-sm font-medium text-gray-800">{t.name}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-500 max-w-xs truncate">{t.description}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">{t.effectivity_date}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-400">{t.expiry_date || '—'}</td>
                    <td className="px-4 py-2.5">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${t.requires_approval ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500'}`}>
                        {t.requires_approval ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <button onClick={() => handleToggleTier(t.id)}
                        className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors"
                        style={{ background: t.is_active ? '#2d7a3a' : '#d1d5db' }}>
                        <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${t.is_active ? 'translate-x-4' : 'translate-x-1'}`} />
                      </button>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex gap-3">
                        <button onClick={() => openEditTier(t)} className="text-xs hover:underline" style={{ color: '#b8860b' }}>Edit</button>
                        <button onClick={() => handleDeleteTier(t.id)} className="text-xs text-red-500 hover:underline">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Audit Trail ── */}
      {tab === 'audit' && (
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
              <tr>{['Timestamp','Action','Entity','Changed By','Details'].map(h => (
                <th key={h} className="px-4 py-2.5 text-xs font-semibold text-gray-500 whitespace-nowrap">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {auditLog.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-400">No audit entries</td></tr>
              ) : auditLog.map(e => (
                <tr key={e.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-2.5 text-xs text-gray-500 whitespace-nowrap">{new Date(e.changed_at).toLocaleString()}</td>
                  <td className="px-4 py-2.5"><span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-600 capitalize">{e.action.replace(/_/g,' ')}</span></td>
                  <td className="px-4 py-2.5 text-sm text-gray-800">{e.entity_name}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-500">{e.changed_by}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-400">{Object.entries(e.details || {}).map(([k,v]) => `${k}: ${v}`).join(' · ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Add/Edit Rate Tier Modal ── */}
      {showAddTier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
            <h2 className="text-base font-semibold text-gray-800 mb-4">{editTier ? 'Edit Rate Tier' : 'Add Rate Tier'}</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Code *</label>
                <input value={newTier.code} onChange={e => setNewTier(t => ({...t, code: e.target.value.toUpperCase()}))} className={inp} placeholder="VIP" disabled={!!editTier} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Name *</label>
                <input value={newTier.name} onChange={e => setNewTier(t => ({...t, name: e.target.value}))} className={inp} placeholder="VIP Rate" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-gray-500 mb-1">Description</label>
                <input value={newTier.description} onChange={e => setNewTier(t => ({...t, description: e.target.value}))} className={inp} placeholder="Rate for VIP customers" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Effectivity Date *</label>
                <input type="date" value={newTier.effectivity_date} onChange={e => setNewTier(t => ({...t, effectivity_date: e.target.value}))} className={inp} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Expiry Date (optional)</label>
                <input type="date" value={newTier.expiry_date} onChange={e => setNewTier(t => ({...t, expiry_date: e.target.value}))} className={inp} />
              </div>
              <div className="col-span-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={newTier.requires_approval} onChange={e => setNewTier(t => ({...t, requires_approval: e.target.checked}))} className="accent-yellow-500" />
                  <span className="text-sm text-gray-700">Requires manager approval for rate changes under this tier</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => { setShowAddTier(false); setEditTier(null); }} className="px-4 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:bg-gray-50">Cancel</button>
              <button onClick={handleAddTier} className="px-4 py-2 text-sm rounded font-semibold text-white" style={{ background: '#d4a017' }}>{editTier ? 'Save Changes' : 'Create Tier'}</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Add Item Row Modal ── */}
      {showAddItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h2 className="text-base font-semibold text-gray-800 mb-2">Add Item Row</h2>
            <p className="text-xs text-gray-500 mb-4">Bind a catalog item to the rate table. Set rates by clicking cells after adding.</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Category *</label>
                <select value={newItem.category} onChange={e => setNewItem(i => ({...i, category: e.target.value, subcategory: ''}))} className={inp}>
                  <option value="">Select category</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Sub-category</label>
                <select value={newItem.subcategory} onChange={e => setNewItem(i => ({...i, subcategory: e.target.value}))} className={inp} disabled={!newItem.category}>
                  <option value="">Select sub-category</option>
                  {(SUBCATS[newItem.category] ?? []).map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Specification * <span className="text-gray-400">(e.g. 18K, 925, Grade A)</span></label>
                <input value={newItem.specification} onChange={e => setNewItem(i => ({...i, specification: e.target.value}))} className={inp} placeholder="e.g. 18K, Grade A (Excellent)" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Unit</label>
                <select value={newItem.unit} onChange={e => setNewItem(i => ({...i, unit: e.target.value}))} className={inp}>
                  <option value="per gram">per gram</option>
                  <option value="per piece">per piece</option>
                  <option value="per unit">per unit</option>
                  <option value="per carat">per carat</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => setShowAddItem(false)} className="px-4 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:bg-gray-50">Cancel</button>
              <button onClick={handleAddItem} className="px-4 py-2 text-sm rounded font-semibold text-white" style={{ background: '#d4a017' }}>Add Row</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
