import { useEffect, useState } from 'react';
import * as store from '../mockStore';

interface LoanPackage {
  id: string; code: string; name: string; description: string;
  pawner_types: string[]; min_age: number; max_age: number;
  channels: string[]; min_principal: number; max_principal: number;
  service_charge: number; other_fees: number;
  grace_period: number; maturity_period: number; expiry_period: number; foreclosure_period: number;
  advance_interest: number; monthly_interest: number; unpaid_interest: number; liquidated_damages: number;
  interest_tiers: { min: number; max: number; rate: number }[];
  start_date: string; end_date: string | null; is_active: boolean;
}

const PAWNER_TYPES = ['all','regular','vip','walk_in','employee','referred'];
const CHANNELS = ['all','otc','palawanpay','others'];

const EMPTY: Partial<LoanPackage> = {
  code: '', name: '', description: '',
  pawner_types: ['all'], min_age: 18, max_age: 70,
  channels: ['all'], min_principal: 500, max_principal: 50000,
  service_charge: 0, other_fees: 0,
  grace_period: 0, maturity_period: 30, expiry_period: 30, foreclosure_period: 30,
  advance_interest: 0, monthly_interest: 3.5, unpaid_interest: 3.5, liquidated_damages: 1,
  interest_tiers: [], start_date: new Date().toISOString().slice(0,10), end_date: null, is_active: true,
};

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors"
      style={{ background: checked ? '#2d7a3a' : '#d1d5db' }}>
      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-1'}`} />
    </button>
  );
}

function CheckBox({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange}
      className="flex items-center gap-2 px-3 py-2 rounded border text-xs transition-colors"
      style={checked ? { borderColor: '#d4a017', background: '#fef9ec', color: '#7a5c00', fontWeight: 600 } : { borderColor: '#e5e7eb', color: '#6b7280' }}>
      <span className={`w-4 h-4 rounded flex items-center justify-center border ${checked ? 'border-yellow-500' : 'border-gray-300'}`}
        style={checked ? { background: '#d4a017' } : {}}>
        {checked && <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
      </span>
      {label.charAt(0).toUpperCase() + label.slice(1).replace('_', ' ')}
    </button>
  );
}

export default function LoanPackages({ addToast }: { addToast: (m: string, v?: 'success'|'error'|'info') => void }) {
  const [packages, setPackages] = useState<LoanPackage[]>([]);
  const [modal, setModal] = useState<{ open: boolean; step: 1|2; pkg: Partial<LoanPackage>; editing: string|null }>({ open: false, step: 1, pkg: { ...EMPTY }, editing: null });
  const [deleteId, setDeleteId] = useState<string|null>(null);

  function load() { setPackages(store.getAllPackages()); }
  useEffect(() => { load(); }, []);

  function openNew() { setModal({ open: true, step: 1, pkg: { ...EMPTY, interest_tiers: [] }, editing: null }); }
  function openEdit(pkg: LoanPackage) { setModal({ open: true, step: 1, pkg: { ...pkg }, editing: pkg.id }); }

  function setField(key: string, val: unknown) {
    setModal(m => ({ ...m, pkg: { ...m.pkg, [key]: val } }));
  }

  function toggleArr(key: 'pawner_types'|'channels', val: string) {
    const arr = (modal.pkg[key] ?? []) as string[];
    if (val === 'all') { setField(key, ['all']); return; }
    const without = arr.filter(v => v !== 'all' && v !== val);
    setField(key, arr.includes(val) ? (without.length ? without : ['all']) : [...without, val]);
  }

  function handleSave() {
    const { pkg, editing } = modal;
    if (!pkg.code?.trim() || !pkg.name?.trim()) { addToast('Code and name are required.', 'error'); return; }
    try {
      if (editing) { store.updatePackage(editing, pkg as Parameters<typeof store.updatePackage>[1]); addToast('Package updated.'); }
      else { store.createPackage(pkg as Parameters<typeof store.createPackage>[0]); addToast('Package created.'); }
      setModal(m => ({ ...m, open: false }));
      load();
    } catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  function handleToggle(pkg: LoanPackage) {
    try { store.togglePackage(pkg.id); load(); addToast(`"${pkg.name}" ${pkg.is_active ? 'deactivated' : 'activated'}.`); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  function handleDelete(id: string) {
    try { store.deletePackage(id); setDeleteId(null); load(); addToast('Package deleted.'); }
    catch (e: unknown) { addToast(e instanceof Error ? e.message : 'Failed', 'error'); }
  }

  const fmt = (n: number) => '₱' + n.toLocaleString('en-PH');
  const { pkg, step } = modal;

  const inputCls = "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400";
  const numCls = "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400";

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-6 py-3 bg-white border-b border-gray-200 flex-shrink-0">
        <span className="text-sm text-gray-500">{packages.length} packages</span>
        <button onClick={openNew}
          className="flex items-center gap-1.5 text-sm px-4 py-2 rounded font-semibold text-white"
          style={{ background: '#d4a017' }}
          onMouseEnter={e => (e.currentTarget.style.background = '#b8860b')}
          onMouseLeave={e => (e.currentTarget.style.background = '#d4a017')}>
          + New Package
        </button>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
            <tr>
              {['Code','Package Name','Description','Principal Range','Monthly Interest','Periods','Status','Actions'].map(h => (
                <th key={h} className="px-4 py-2.5 text-xs font-semibold text-gray-500 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {packages.length === 0 ? (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-gray-400">No packages yet</td></tr>
            ) : packages.map(p => (
              <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-3 text-xs font-mono font-semibold" style={{ color: '#b8860b' }}>{p.code}</td>
                <td className="px-4 py-3 text-sm font-medium text-gray-800">{p.name}</td>
                <td className="px-4 py-3 text-xs text-gray-500 max-w-xs truncate">{p.description || '—'}</td>
                <td className="px-4 py-3 text-xs text-gray-600">{fmt(p.min_principal)} – {fmt(p.max_principal)}</td>
                <td className="px-4 py-3 text-sm font-medium" style={{ color: '#2d7a3a' }}>{p.monthly_interest}%</td>
                <td className="px-4 py-3 text-xs text-gray-500">
                  <div>Maturity: {p.maturity_period}d</div>
                  <div>Expiry: {p.expiry_period}d</div>
                  <div>Foreclosure: {p.foreclosure_period}d</div>
                </td>
                <td className="px-4 py-3">
                  <Toggle checked={p.is_active} onChange={() => handleToggle(p)} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <button onClick={() => openEdit(p)} className="text-xs hover:underline" style={{ color: '#b8860b' }}>Edit</button>
                    <button onClick={() => setDeleteId(p.id)} className="text-xs text-red-500 hover:underline">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-800">
                  {modal.editing ? 'Edit' : '+ New'} Loan Package
                </span>
                <span className="text-xs text-gray-400">Step {step} of 2</span>
              </div>
              <button onClick={() => setModal(m => ({ ...m, open: false }))} className="text-gray-400 hover:text-gray-600 text-lg">✕</button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {step === 1 && (
                <>
                  {/* Package Info */}
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-3">Package Information</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Package Code</label>
                        <input value={pkg.code ?? ''} onChange={e => setField('code', e.target.value.toUpperCase())} className={inputCls} placeholder="PKG-001" />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Package Name <span className="text-red-500">*</span></label>
                        <input value={pkg.name ?? ''} onChange={e => setField('name', e.target.value)} className={inputCls} placeholder="e.g. Swakto sa Budget" />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs text-gray-500 mb-1">Package Description</label>
                        <textarea value={pkg.description ?? ''} onChange={e => setField('description', e.target.value)} rows={2} className={`${inputCls} resize-none`} placeholder="Package description..." />
                      </div>
                    </div>
                  </div>

                  {/* Pawner Type */}
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-3">Pawner Type and Age Limits</p>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {PAWNER_TYPES.map(t => (
                        <CheckBox key={t} label={t} checked={(pkg.pawner_types ?? []).includes(t)} onChange={() => toggleArr('pawner_types', t)} />
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Min Age</label>
                        <input type="number" value={pkg.min_age ?? 18} onChange={e => setField('min_age', +e.target.value)} className={numCls} />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Max Age</label>
                        <input type="number" value={pkg.max_age ?? 70} onChange={e => setField('max_age', +e.target.value)} className={numCls} />
                      </div>
                    </div>
                  </div>

                  {/* Channels */}
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-3">Channels and Locations</p>
                    <div className="flex flex-wrap gap-2">
                      {CHANNELS.map(c => (
                        <CheckBox key={c} label={c === 'otc' ? 'OTC Channel' : c === 'palawanpay' ? 'PalawanPay' : c} checked={(pkg.channels ?? []).includes(c)} onChange={() => toggleArr('channels', c)} />
                      ))}
                    </div>
                  </div>

                  {/* Loan Amount Limits */}
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-3">Loan Amount Limits</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">₱ Minimum Principal</label>
                        <input type="number" value={pkg.min_principal ?? 500} onChange={e => setField('min_principal', +e.target.value)} className={numCls} />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">₱ Maximum Principal</label>
                        <input type="number" value={pkg.max_principal ?? 50000} onChange={e => setField('max_principal', +e.target.value)} className={numCls} />
                      </div>
                    </div>
                  </div>

                  {/* Charges */}
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-3">Loan Charges, Other Fees, and Discounts</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">₱ Service Charge</label>
                        <input type="number" value={pkg.service_charge ?? 0} onChange={e => setField('service_charge', +e.target.value)} className={numCls} />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">₱ Other Fees</label>
                        <input type="number" value={pkg.other_fees ?? 0} onChange={e => setField('other_fees', +e.target.value)} className={numCls} />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Start Date</label>
                        <input type="date" value={pkg.start_date ?? ''} onChange={e => setField('start_date', e.target.value)} className={numCls} />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">End Date</label>
                        <input type="date" value={pkg.end_date ?? ''} onChange={e => setField('end_date', e.target.value || null)} className={numCls} />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  {/* Period Setup */}
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-3">Period Setup (days)</p>
                    <div className="grid grid-cols-4 gap-3">
                      {(['grace_period','maturity_period','expiry_period','foreclosure_period'] as const).map(k => (
                        <div key={k}>
                          <label className="block text-xs text-gray-500 mb-1">{k.replace('_period','').replace('_',' ').replace(/\b\w/g,c=>c.toUpperCase())} Period</label>
                          <input type="number" value={(pkg as Record<string,unknown>)[k] as number ?? 0} onChange={e => setField(k, +e.target.value)} className={numCls} />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Interest Setup */}
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-3">Interest Setup (%)</p>
                    <div className="grid grid-cols-4 gap-3">
                      {(['advance_interest','monthly_interest','unpaid_interest','liquidated_damages'] as const).map(k => (
                        <div key={k}>
                          <label className="block text-xs text-gray-500 mb-1">{k.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}</label>
                          <input type="number" step="0.1" value={(pkg as Record<string,unknown>)[k] as number ?? 0} onChange={e => setField(k, +e.target.value)} className={numCls} />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Interest Rate Tiers */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-gray-600">Interest Rate Tier</p>
                      <button onClick={() => setField('interest_tiers', [...(pkg.interest_tiers ?? []), { min: 0, max: 0, rate: 0 }])}
                        className="text-xs hover:underline" style={{ color: '#b8860b' }}>+ Add Tier</button>
                    </div>
                    <div className="border border-gray-200 rounded p-3 min-h-[80px] space-y-2 bg-gray-50">
                      {(pkg.interest_tiers ?? []).length === 0 ? (
                        <p className="text-xs text-gray-400 text-center py-4">No tiers — flat rate applies</p>
                      ) : (pkg.interest_tiers ?? []).map((tier, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <input type="number" value={tier.min} onChange={e => { const t = [...(pkg.interest_tiers??[])]; t[i]={...t[i],min:+e.target.value}; setField('interest_tiers',t); }} placeholder="Min ₱" className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-yellow-400" />
                          <span className="text-gray-400 text-xs">–</span>
                          <input type="number" value={tier.max} onChange={e => { const t = [...(pkg.interest_tiers??[])]; t[i]={...t[i],max:+e.target.value}; setField('interest_tiers',t); }} placeholder="Max ₱" className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-yellow-400" />
                          <input type="number" step="0.1" value={tier.rate} onChange={e => { const t = [...(pkg.interest_tiers??[])]; t[i]={...t[i],rate:+e.target.value}; setField('interest_tiers',t); }} placeholder="Rate %" className="w-20 border border-gray-300 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-yellow-400" />
                          <button onClick={() => setField('interest_tiers', (pkg.interest_tiers??[]).filter((_,j)=>j!==i))} className="text-red-400 hover:text-red-600 text-xs">✕</button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
              <button onClick={() => setModal(m => ({ ...m, open: false }))}
                className="px-4 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:bg-gray-50">Cancel</button>
              <div className="flex gap-2">
                {step === 2 && (
                  <button onClick={() => setModal(m => ({ ...m, step: 1 }))}
                    className="px-4 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:bg-gray-50">Back</button>
                )}
                <button onClick={() => setModal(m => ({ ...m, pkg: { ...m.pkg } }))}
                  className="px-4 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:bg-gray-50">Reset</button>
                {step === 1 ? (
                  <button onClick={() => setModal(m => ({ ...m, step: 2 }))}
                    className="px-4 py-2 text-sm rounded font-semibold text-white"
                    style={{ background: '#d4a017' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#b8860b')}
                    onMouseLeave={e => (e.currentTarget.style.background = '#d4a017')}>Next</button>
                ) : (
                  <button onClick={handleSave}
                    className="px-4 py-2 text-sm rounded font-semibold text-white"
                    style={{ background: '#2d7a3a' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#1a5c28')}
                    onMouseLeave={e => (e.currentTarget.style.background = '#2d7a3a')}>Save Package</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-6">
            <h2 className="text-base font-semibold text-gray-800 mb-2">Delete this package?</h2>
            <p className="text-sm text-gray-500">This cannot be undone.</p>
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:bg-gray-50">Cancel</button>
              <button onClick={() => handleDelete(deleteId)} className="px-4 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
