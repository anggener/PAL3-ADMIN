import { useEffect, useState } from 'react';
import * as store from '../mockStore';

type TransactionMode = 'pawn_loan' | 'gold_bar_sale' | 'buy_back' | 'layaway';

interface ProductType {
  id: string; code: string; name: string; transaction_mode: TransactionMode;
  description: string; is_active: boolean; created_at: string; updated_at: string;
  package_count?: number; branch_count?: number;
  checklist?: { basic_info: boolean; packages: boolean; fee_schedule: boolean; collateral: boolean; eligibility: boolean; rules: boolean; branches: boolean; };
}
interface FeeSchedule { id: string; code: string; name: string; description: string; service_charge: number; handling_fee: number; assay_fee: number; penalty_rate: number; usage_count?: number; }
interface LoanPackage { id: string; code: string; name: string; monthly_interest: number; is_active?: boolean; }
interface AuditEntry { id: string; entity_type: string; entity_id: string; entity_name: string; action: string; changed_by: string; changed_at: string; details: object; }
interface Eligibility { min_age: number; max_age: number; allowed_pawner_types: string[]; fee_schedule_id: string | null; }
interface Rules { renewal_allowed: boolean; modification_allowed: boolean; requires_appraisal: boolean; requires_photo: boolean; manager_approval_threshold: number; }
interface BranchAssignment { id: string; branch_id: string; is_branch_active: boolean; assigned_at: string; assigned_by: string; }

const MODE_LABELS: Record<TransactionMode, string> = { pawn_loan: 'Pawn Loan', gold_bar_sale: 'Gold Bar Sale', buy_back: 'Buy-Back', layaway: 'Layaway' };
const MODE_COLORS: Record<TransactionMode, string> = { pawn_loan: '#2d7a3a', gold_bar_sale: '#d4a017', buy_back: '#3b82f6', layaway: '#7c3aed' };
const PAWNER_TYPES = ['new_customer','regular','vip','employee','referred'];
const BRANCHES = [{ id: 'branch-001', name: 'Main Branch' }, { id: 'branch-002', name: 'North Branch' }, { id: 'branch-003', name: 'South Branch' }];

function ModeBadge({ mode }: { mode: TransactionMode }) {
  return <span className="text-xs px-2 py-0.5 rounded-full font-medium text-white" style={{ background: MODE_COLORS[mode] }}>{MODE_LABELS[mode]}</span>;
}

function ChecklistIcon({ done, partial }: { done: boolean; partial?: boolean }) {
  if (done) return <span className="text-green-600 text-sm">✓</span>;
  if (partial) return <span className="text-amber-500 text-sm">⚠</span>;
  return <span className="text-gray-300 text-sm">○</span>;
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors"
      style={{ background: checked ? '#2d7a3a' : '#d1d5db' }}>
      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-1'}`} />
    </button>
  );
}

export default function ProductTypes({ addToast }: { addToast: (m: string, v?: 'success'|'error'|'info') => void }) {
  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [feeSchedules, setFeeSchedules] = useState<FeeSchedule[]>([]);
  const [loanPackages, setLoanPackages] = useState<LoanPackage[]>([]);
  const [selected, setSelected] = useState<ProductType | null>(null);
  const [tab, setTab] = useState('overview');
  const [modeFilter, setModeFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);
  const [showActivateModal, setShowActivateModal] = useState(false);
  const [newForm, setNewForm] = useState({ code: '', name: '', transaction_mode: 'pawn_loan' as TransactionMode, description: '' });

  // Sub-resource state
  const [assignedPkgs, setAssignedPkgs] = useState<{ id: string; package_id: string }[]>([]);
  const [eligibility, setEligibility] = useState<Eligibility | null>(null);
  const [rules, setRules] = useState<Rules | null>(null);
  const [branches, setBranches] = useState<BranchAssignment[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [eligForm, setEligForm] = useState<Eligibility>({ min_age: 18, max_age: 70, allowed_pawner_types: [], fee_schedule_id: null });
  const [rulesForm, setRulesForm] = useState<Rules>({ renewal_allowed: true, modification_allowed: true, requires_appraisal: true, requires_photo: false, manager_approval_threshold: 0 });

  function load() {
    setProductTypes(store.getAllProductTypes());
    setFeeSchedules(store.getAllFeeSchedules());
    setLoanPackages(store.getAllPackages());
  }

  function loadSubResources(id: string) {
    setAssignedPkgs(store.getPackages(id));
    const elig = store.getEligibility(id);
    setEligibility(elig); if (elig) setEligForm(elig);
    const r = store.getRules(id);
    setRules(r); if (r) setRulesForm(r);
    setBranches(store.getBranchAssignments(id));
    setAuditEntries(store.getPtAuditLog('product_type', id));
  }

  useEffect(() => { load(); }, []);
  useEffect(() => { if (selected) loadSubResources(selected.id); }, [selected?.id]);

  async function handleSelect(pt: ProductType) {
    const full = store.getProductTypeById(pt.id);
    setSelected(full); setTab('overview');
  }

  async function handleCreate() {
    try {
      store.createProductType(newForm);
      addToast('Product type created.', 'success');
      setShowNewModal(false); setNewForm({ code: '', name: '', transaction_mode: 'pawn_loan', description: '' });
      load();
    } catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  async function handleToggle(pt: ProductType) {
    try {
      store.toggleProductType(pt.id);
      addToast(`"${pt.name}" ${pt.is_active ? 'deactivated' : 'activated'}.`, 'success');
      load();
      if (selected?.id === pt.id) { setSelected(store.getProductTypeById(pt.id)); }
    } catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  async function handleAssignPackage(pkgId: string) {
    if (!selected) return;
    try { store.assignPackage(selected.id, pkgId); loadSubResources(selected.id); load(); addToast('Package assigned.', 'success'); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  async function handleUnassignPackage(pkgId: string) {
    if (!selected) return;
    try { store.unassignPackage(selected.id, pkgId); loadSubResources(selected.id); load(); addToast('Package removed.', 'success'); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  async function handleSaveEligibility() {
    if (!selected) return;
    try { store.setEligibility(selected.id, eligForm); loadSubResources(selected.id); load(); addToast('Eligibility saved.', 'success'); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  async function handleSaveRules() {
    if (!selected) return;
    try { store.setRules(selected.id, rulesForm); loadSubResources(selected.id); load(); addToast('Rules saved.', 'success'); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  async function handleAssignBranch(branchId: string) {
    if (!selected) return;
    try { store.assignBranch(selected.id, branchId); loadSubResources(selected.id); load(); addToast('Branch assigned.', 'success'); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  async function handleToggleBranch(branchId: string) {
    if (!selected) return;
    try { store.toggleBranchAssignment(selected.id, branchId); loadSubResources(selected.id); addToast('Branch updated.', 'success'); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  const filtered = productTypes
    .filter(pt => !modeFilter || pt.transaction_mode === modeFilter)
    .filter(pt => !activeFilter || String(pt.is_active) === activeFilter);

  const inp = "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400";
  const fmt = (n: number) => '₱' + n.toLocaleString('en-PH');
  const TABS = ['overview','packages','fee_schedule','eligibility','rules','branches','audit'];
  const TAB_LABELS: Record<string,string> = { overview: 'Overview', packages: 'Packages', fee_schedule: 'Fee Schedule', eligibility: 'Eligibility', rules: 'Rules', branches: 'Branches', audit: 'Audit Trail' };

  const checklist = selected?.checklist;
  const requiredDone = checklist && checklist.basic_info && checklist.packages && checklist.fee_schedule && checklist.branches;
  const assignedPkgIds = new Set(assignedPkgs.map(p => p.package_id));
  const assignedBranchIds = new Set(branches.map(b => b.branch_id));

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* ── Left: list ── */}
      <div className="flex flex-col bg-white border-r border-gray-200" style={{ width: 300, minWidth: 300 }}>
        <div className="px-4 py-3 border-b border-gray-200 bg-gray-50 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-700">Product Types <span className="text-xs font-normal text-gray-400">({filtered.length})</span></span>
            <button onClick={() => setShowNewModal(true)}
              className="text-xs text-white px-2.5 py-1.5 rounded font-semibold"
              style={{ background: '#d4a017' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#b8860b')}
              onMouseLeave={e => (e.currentTarget.style.background = '#d4a017')}>
              + New
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <select value={modeFilter} onChange={e => setModeFilter(e.target.value)} className="text-xs border border-gray-300 rounded px-2 py-1.5 focus:outline-none">
              <option value="">All modes</option>
              {Object.entries(MODE_LABELS).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <select value={activeFilter} onChange={e => setActiveFilter(e.target.value)} className="text-xs border border-gray-300 rounded px-2 py-1.5 focus:outline-none">
              <option value="">All status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto py-1">
          {filtered.map(pt => (
            <div key={pt.id} onClick={() => handleSelect(pt)}
              className={`px-4 py-3 cursor-pointer border-b border-gray-100 transition-colors ${selected?.id === pt.id ? 'bg-yellow-50' : 'hover:bg-gray-50'}`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-mono font-semibold" style={{ color: '#b8860b' }}>{pt.code}</span>
                <Toggle checked={pt.is_active} onChange={() => handleToggle(pt)} />
              </div>
              <div className="text-sm font-medium text-gray-800">{pt.name}</div>
              <div className="flex items-center gap-2 mt-1">
                <ModeBadge mode={pt.transaction_mode} />
                <span className="text-xs text-gray-400">{pt.package_count ?? 0} pkg · {pt.branch_count ?? 0} branch</span>
              </div>
              {pt.checklist && (
                <div className="flex gap-1 mt-1.5">
                  {Object.values(pt.checklist).map((v, i) => (
                    <span key={i} className={`w-2 h-2 rounded-full ${v ? 'bg-green-500' : 'bg-gray-200'}`} />
                  ))}
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && <div className="px-4 py-8 text-center text-sm text-gray-400">No product types</div>}
        </div>
      </div>

      {/* ── Right: detail ── */}
      {selected ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-6 py-3 bg-white border-b border-gray-200 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold text-gray-800">{selected.name}</span>
                <ModeBadge mode={selected.transaction_mode} />
                <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={selected.is_active ? { background: '#d1fae5', color: '#2d7a3a' } : { background: '#f3f4f6', color: '#6b7280' }}>
                  {selected.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="text-xs text-gray-400 mt-0.5 font-mono">{selected.code}</div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-gray-200 bg-white px-4 flex-shrink-0 overflow-x-auto">
            {TABS.map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-3 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition-colors
                  ${tab === t ? 'border-yellow-500 text-yellow-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                {TAB_LABELS[t]}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5">

            {/* ── Overview ── */}
            {tab === 'overview' && (
              <div className="max-w-xl space-y-4">
                {/* Setup Guide banner */}
                {!selected.is_active && !requiredDone && (
                  <div className="flex items-center justify-between p-3 rounded-lg border border-amber-200 bg-amber-50">
                    <div>
                      <p className="text-sm font-semibold text-amber-800">Setup incomplete</p>
                      <p className="text-xs text-amber-600 mt-0.5">Complete all required steps before activating.</p>
                    </div>
                    <button onClick={() => setTab('packages')} className="text-xs px-3 py-1.5 rounded font-medium" style={{ background: '#d4a017', color: 'white' }}>Continue Setup</button>
                  </div>
                )}
                {/* Ready to activate */}
                {!selected.is_active && requiredDone && (
                  <div className="flex items-center justify-between p-3 rounded-lg border border-green-200 bg-green-50">
                    <p className="text-sm font-semibold text-green-800">Ready to activate</p>
                    <button onClick={() => setShowActivateModal(true)} className="text-xs px-3 py-1.5 rounded font-medium text-white" style={{ background: '#2d7a3a' }}>Activate</button>
                  </div>
                )}

                {/* Checklist */}
                <div className="bg-white rounded-lg border border-gray-200 p-4">
                  <p className="text-sm font-semibold text-gray-700 mb-3">Setup Checklist</p>
                  {checklist && Object.entries(checklist).map(([key, done]) => (
                    <div key={key} className="flex items-center gap-3 py-1.5 border-b border-gray-50 last:border-0">
                      <ChecklistIcon done={done} />
                      <span className="text-sm text-gray-700 capitalize">{key.replace('_', ' ')}</span>
                      {!done && ['packages','fee_schedule','branches'].includes(key) && (
                        <span className="ml-auto text-xs text-amber-600 font-medium">Required</span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Description */}
                <div className="bg-white rounded-lg border border-gray-200 p-4">
                  <p className="text-xs text-gray-400 mb-1">Description</p>
                  <p className="text-sm text-gray-700">{selected.description || '—'}</p>
                </div>
              </div>
            )}

            {/* ── Packages ── */}
            {tab === 'packages' && (
              <div className="max-w-2xl space-y-3">
                <p className="text-xs text-gray-500">Assign loan packages available for this product type.</p>
                {loanPackages.map(pkg => {
                  const isAssigned = assignedPkgIds.has(pkg.id);
                  return (
                    <div key={pkg.id} className={`flex items-center justify-between p-3 rounded-lg border ${isAssigned ? 'border-yellow-300 bg-yellow-50' : 'border-gray-200'}`}>
                      <div>
                        <span className="text-sm font-medium text-gray-800">{pkg.name}</span>
                        <span className="ml-2 text-xs text-gray-400">{pkg.code} · {pkg.monthly_interest}%/mo</span>
                        {pkg.is_active === false && <span className="ml-2 text-xs text-red-500">Inactive</span>}
                      </div>
                      {isAssigned
                        ? <button onClick={() => handleUnassignPackage(pkg.id)} className="text-xs text-red-500 hover:underline">Remove</button>
                        : <button onClick={() => handleAssignPackage(pkg.id)} className="text-xs font-medium hover:underline" style={{ color: '#d4a017' }}>Assign</button>
                      }
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── Fee Schedule ── */}
            {tab === 'fee_schedule' && (
              <div className="max-w-xl space-y-3">
                <p className="text-xs text-gray-500">Assign a fee schedule to this product type.</p>
                {feeSchedules.map(fs => {
                  const isAssigned = eligibility?.fee_schedule_id === fs.id;
                  return (
                    <div key={fs.id} className={`p-3 rounded-lg border cursor-pointer transition-colors ${isAssigned ? 'border-yellow-400 bg-yellow-50' : 'border-gray-200 hover:border-gray-300'}`}
                      onClick={() => { setEligForm(f => ({ ...f, fee_schedule_id: isAssigned ? null : fs.id })); }}>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-800">{fs.name}</span>
                        {isAssigned && <span className="text-xs font-semibold" style={{ color: '#2d7a3a' }}>✓ Assigned</span>}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Service: {fmt(fs.service_charge)} · Handling: {fmt(fs.handling_fee)} · Assay: {fmt(fs.assay_fee)} · Penalty: {fs.penalty_rate}%
                      </div>
                    </div>
                  );
                })}
                <button onClick={handleSaveEligibility} className="text-sm px-4 py-2 rounded font-semibold text-white" style={{ background: '#2d7a3a' }}>Save Fee Schedule</button>
              </div>
            )}

            {/* ── Eligibility ── */}
            {tab === 'eligibility' && (
              <div className="max-w-md space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Min Age</label>
                    <input type="number" value={eligForm.min_age} onChange={e => setEligForm(f => ({ ...f, min_age: +e.target.value }))} className={inp} />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Max Age</label>
                    <input type="number" value={eligForm.max_age} onChange={e => setEligForm(f => ({ ...f, max_age: +e.target.value }))} className={inp} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-2">Eligible Pawner Types</label>
                  <div className="flex flex-wrap gap-2">
                    {PAWNER_TYPES.map(t => {
                      const checked = eligForm.allowed_pawner_types.includes(t);
                      return (
                        <button key={t} onClick={() => setEligForm(f => ({ ...f, allowed_pawner_types: checked ? f.allowed_pawner_types.filter(x => x !== t) : [...f.allowed_pawner_types, t] }))}
                          className="text-xs px-3 py-1.5 rounded-full border font-medium transition-colors"
                          style={checked ? { borderColor: '#d4a017', background: '#fef9ec', color: '#7a5c00' } : { borderColor: '#e5e7eb', color: '#6b7280' }}>
                          {t.replace('_', ' ')}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button onClick={handleSaveEligibility} className="text-sm px-4 py-2 rounded font-semibold text-white" style={{ background: '#2d7a3a' }}>Save Eligibility</button>
              </div>
            )}

            {/* ── Rules ── */}
            {tab === 'rules' && (
              <div className="max-w-md space-y-4">
                {([['renewal_allowed','Renewal Allowed'],['modification_allowed','Modification Allowed'],['requires_appraisal','Requires Appraisal'],['requires_photo','Requires Photo']] as [keyof Rules, string][]).map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between py-2 border-b border-gray-100">
                    <span className="text-sm text-gray-700">{label}</span>
                    <Toggle checked={rulesForm[key] as boolean} onChange={() => setRulesForm(f => ({ ...f, [key]: !f[key] }))} />
                  </div>
                ))}
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Manager Approval Threshold (₱) — 0 = none</label>
                  <input type="number" value={rulesForm.manager_approval_threshold} onChange={e => setRulesForm(f => ({ ...f, manager_approval_threshold: +e.target.value }))} className={inp} />
                </div>
                <button onClick={handleSaveRules} className="text-sm px-4 py-2 rounded font-semibold text-white" style={{ background: '#2d7a3a' }}>Save Rules</button>
              </div>
            )}

            {/* ── Branches ── */}
            {tab === 'branches' && (
              <div className="max-w-xl space-y-3">
                {BRANCHES.map(br => {
                  const assignment = branches.find(b => b.branch_id === br.id);
                  return (
                    <div key={br.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-200">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{br.name}</p>
                        {assignment && <p className="text-xs text-gray-400">Assigned {new Date(assignment.assigned_at).toLocaleDateString()}</p>}
                      </div>
                      {assignment
                        ? <Toggle checked={assignment.is_branch_active} onChange={() => handleToggleBranch(br.id)} />
                        : <button onClick={() => handleAssignBranch(br.id)} className="text-xs font-medium hover:underline" style={{ color: '#d4a017' }}>Assign</button>
                      }
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── Audit Trail ── */}
            {tab === 'audit' && (
              <div className="max-w-2xl space-y-2">
                {auditEntries.length === 0 ? <p className="text-sm text-gray-400">No audit entries</p> : auditEntries.map(e => (
                  <div key={e.id} className="flex gap-3 text-xs">
                    <div className="flex flex-col items-center">
                      <span className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: '#d4a017' }} />
                    </div>
                    <div className="pb-2">
                      <p className="font-medium text-gray-800 capitalize">{e.action.replace(/_/g, ' ')}</p>
                      <p className="text-gray-500">{e.changed_by} · {new Date(e.changed_at).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-gray-400 bg-gray-50">
          <div className="text-center">
            <svg className="w-12 h-12 text-gray-200 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H7m12 0l-4-4m4 4l-4 4" />
            </svg>
            <p className="text-sm">Select a product type to configure</p>
          </div>
        </div>
      )}

      {/* ── New Product Type Modal ── */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h2 className="text-base font-semibold text-gray-800 mb-4">New Product Type</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Code *</label>
                <input value={newForm.code} onChange={e => setNewForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} className={inp} placeholder="PT-PAWN" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Name *</label>
                <input value={newForm.name} onChange={e => setNewForm(f => ({ ...f, name: e.target.value }))} className={inp} placeholder="Pawn Loan" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Transaction Mode *</label>
                <select value={newForm.transaction_mode} onChange={e => setNewForm(f => ({ ...f, transaction_mode: e.target.value as TransactionMode }))} className={inp}>
                  {Object.entries(MODE_LABELS).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Description</label>
                <textarea value={newForm.description} onChange={e => setNewForm(f => ({ ...f, description: e.target.value }))} rows={2} className={`${inp} resize-none`} />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => setShowNewModal(false)} className="px-4 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:bg-gray-50">Cancel</button>
              <button onClick={handleCreate} className="px-4 py-2 text-sm rounded font-semibold text-white" style={{ background: '#d4a017' }}>Create</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Activation Review Modal ── */}
      {showActivateModal && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h2 className="text-base font-semibold text-gray-800 mb-2">Activate "{selected.name}"?</h2>
            <p className="text-xs text-gray-500 mb-4">Review the configuration before going live.</p>
            <div className="space-y-1 text-xs text-gray-600 bg-gray-50 rounded p-3 mb-4">
              <div className="flex justify-between"><span>Packages</span><span className="font-medium">{assignedPkgs.length}</span></div>
              <div className="flex justify-between"><span>Fee Schedule</span><span className="font-medium">{eligibility?.fee_schedule_id ? feeSchedules.find(f => f.id === eligibility.fee_schedule_id)?.name : '—'}</span></div>
              <div className="flex justify-between"><span>Branches</span><span className="font-medium">{branches.filter(b => b.is_branch_active).length} active</span></div>
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowActivateModal(false)} className="px-4 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:bg-gray-50">Cancel</button>
              <button onClick={async () => { await handleToggle(selected); setShowActivateModal(false); }} className="px-4 py-2 text-sm rounded font-semibold text-white" style={{ background: '#2d7a3a' }}>Confirm Activate</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
