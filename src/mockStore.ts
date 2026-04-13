// ── mockStore.ts — fully in-memory store for Vercel demo ─────────────────────
// Ported from backend stores. Uses crypto.randomUUID() for IDs.

const now = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);
const uuid = () => crypto.randomUUID();

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────
export type NodeType = 'category' | 'subcategory' | 'classification' | 'specification';
export type DataType = 'text' | 'number' | 'dropdown' | 'boolean' | 'date';
export type TransactionMode = 'pawn_loan' | 'gold_bar_sale' | 'buy_back' | 'layaway';

export interface CategoryNode {
  id: string; parent_id: string | null; name: string; code: string; type: NodeType;
  description: string | null; require_photo: boolean; require_signature: boolean;
  is_active: boolean; display_order: number; created_at: string; updated_at: string;
  children: CategoryNode[];
}

export interface AttributeOption {
  id: string; attribute_id: string; label: string; value: string;
  display_order: number; is_active: boolean;
}

export interface Attribute {
  id: string; name: string; code: string; data_type: DataType;
  is_required: boolean; is_active: boolean; display_order: number;
  placeholder: string | null; validation_min: number | null;
  validation_max: number | null; validation_regex: string | null;
  created_at: string; updated_at: string; options?: AttributeOption[];
}

export interface Binding {
  id: string; category_id: string; attribute_id: string;
  is_required: boolean; display_order: number; created_at: string;
  inherited: boolean; inherited_from: string | null; attribute: Attribute;
}

export interface AuditEntry {
  id: string; timestamp: string; action: string;
  attribute_name: string; changed_by: string; details: string;
}

export interface LoanPackage {
  id: string; code: string; name: string; description: string;
  pawner_types: string[]; min_age: number; max_age: number;
  channels: string[]; min_principal: number; max_principal: number;
  service_charge: number; other_fees: number;
  grace_period: number; maturity_period: number; expiry_period: number; foreclosure_period: number;
  advance_interest: number; monthly_interest: number; unpaid_interest: number; liquidated_damages: number;
  interest_tiers: { min: number; max: number; rate: number }[];
  start_date: string; end_date: string | null; is_active: boolean;
  created_at: string; updated_at: string;
}

export interface ProductType {
  id: string; code: string; name: string; transaction_mode: TransactionMode;
  description: string; is_active: boolean; created_at: string; updated_at: string;
  package_count?: number; branch_count?: number;
  checklist?: ChecklistStatus;
}

export interface ChecklistStatus {
  basic_info: boolean; packages: boolean; fee_schedule: boolean;
  collateral: boolean; eligibility: boolean; rules: boolean; branches: boolean;
}

export interface FeeSchedule {
  id: string; code: string; name: string; description: string;
  service_charge: number; handling_fee: number; assay_fee: number;
  penalty_rate: number; usage_count?: number; created_at: string; updated_at: string;
}

export interface PtPackage {
  id: string; product_type_id: string; package_id: string;
  assigned_at: string; assigned_by: string;
}

export interface Eligibility {
  id: string; product_type_id: string; min_age: number; max_age: number;
  allowed_pawner_types: string[]; fee_schedule_id: string | null;
}

export interface Rules {
  id: string; product_type_id: string; renewal_allowed: boolean;
  modification_allowed: boolean; requires_appraisal: boolean;
  requires_photo: boolean; manager_approval_threshold: number;
}

export interface BranchAssignment {
  id: string; product_type_id: string; branch_id: string;
  is_branch_active: boolean; assigned_at: string; assigned_by: string; removed_at: string | null;
}

export interface RateTier {
  id: string; code: string; name: string; description: string;
  is_active: boolean; requires_approval: boolean;
  effectivity_date: string; expiry_date: string | null;
  created_at: string; updated_at: string;
}

export interface RateItem {
  id: string; category: string; subcategory: string; specification: string;
  unit: string; is_active: boolean; created_at: string; updated_at: string;
}

export interface RateValue {
  id: string; tier_id: string; rate_item_id: string; rate: number;
  effective_date: string; end_date: string | null;
  status: 'active' | 'pending_approval' | 'rejected';
  approved_by: string | null; approved_at: string | null;
  created_by: string; created_at: string; updated_at: string;
}

export interface RateApproval {
  id: string; rate_value_id: string; rate_item_id: string; item_label: string;
  tier_name: string; old_rate: number | null; new_rate: number;
  effective_date: string; status: 'pending' | 'approved' | 'rejected';
  requested_by: string; requested_at: string;
  reviewed_by: string | null; reviewed_at: string | null; notes: string;
}

export interface RateAuditEntry {
  id: string; entity: string; entity_id: string; entity_name: string;
  action: string; changed_by: string; changed_at: string; details: Record<string, unknown>;
}

// ─────────────────────────────────────────────────────────────────────────────
// CATEGORY STORE
// ─────────────────────────────────────────────────────────────────────────────
interface CatRecord {
  id: string; parent_id: string | null; name: string; code: string; type: NodeType;
  description: string | null; require_photo: boolean; require_signature: boolean;
  is_active: boolean; display_order: number; created_at: string; updated_at: string;
}

function makeNode(id: string, parent_id: string | null, name: string, code: string, type: NodeType, display_order: number): CatRecord {
  return { id, parent_id, name, code, type, description: null, require_photo: true, require_signature: false, is_active: true, display_order, created_at: now(), updated_at: now() };
}

const ids = {
  jwl: uuid(), elec: uuid(), appl: uuid(),
  gld: uuid(), slv: uuid(), lap: uuid(),
  rng: uuid(), nck: uuid(), men: uuid(),
};

let catRecords: CatRecord[] = [
  makeNode(ids.jwl,  null,     'Jewelry',     'JWL',             'category',       1),
  makeNode(ids.elec, null,     'Electronics', 'ELEC',            'category',       2),
  makeNode(ids.appl, null,     'Appliances',  'APPL',            'category',       3),
  makeNode(ids.gld,  ids.jwl,  'Gold',        'JWL-GLD',         'subcategory',    1),
  makeNode(ids.slv,  ids.jwl,  'Silver',      'JWL-SLV',         'subcategory',    2),
  makeNode(ids.lap,  ids.elec, 'Laptop',      'ELEC-LAP',        'subcategory',    1),
  makeNode(ids.rng,  ids.gld,  'Ring',        'JWL-GLD-RNG',     'classification', 1),
  makeNode(ids.nck,  ids.gld,  'Necklace',    'JWL-GLD-NCK',     'classification', 2),
  makeNode(ids.men,  ids.rng,  "Men's",       'JWL-GLD-RNG-MEN', 'specification',  1),
];

export function buildTree(): CategoryNode[] {
  const sorted = [...catRecords].sort((a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name));
  const map: Record<string, CategoryNode> = {};
  sorted.forEach(r => { map[r.id] = { ...r, children: [] }; });
  const roots: CategoryNode[] = [];
  sorted.forEach(r => {
    if (r.parent_id && map[r.parent_id]) map[r.parent_id].children.push(map[r.id]);
    else roots.push(map[r.id]);
  });
  return roots;
}

function getDescendantIds(id: string): string[] {
  const children = catRecords.filter(r => r.parent_id === id);
  return children.flatMap(c => [c.id, ...getDescendantIds(c.id)]);
}

export function createNode(data: Partial<CatRecord>): { id: string; tree: CategoryNode[] } {
  const node: CatRecord = {
    id: uuid(), parent_id: data.parent_id || null, name: data.name!, code: data.code!,
    type: data.type!, description: data.description || null,
    require_photo: data.require_photo ?? true, require_signature: data.require_signature ?? false,
    is_active: data.is_active ?? true, display_order: data.display_order ?? 1,
    created_at: now(), updated_at: now(),
  };
  catRecords.push(node);
  return { id: node.id, tree: buildTree() };
}

export function updateNode(id: string, data: Partial<CatRecord>): { tree: CategoryNode[] } {
  const idx = catRecords.findIndex(r => r.id === id);
  if (idx !== -1) catRecords[idx] = { ...catRecords[idx], ...data, id, updated_at: now() };
  return { tree: buildTree() };
}

export function deleteNode(id: string): { tree: CategoryNode[] } {
  const toDelete = [id, ...getDescendantIds(id)];
  catRecords = catRecords.filter(r => !toDelete.includes(r.id));
  return { tree: buildTree() };
}

export function toggleNode(id: string): { tree: CategoryNode[] } {
  const idx = catRecords.findIndex(r => r.id === id);
  if (idx !== -1) { catRecords[idx].is_active = !catRecords[idx].is_active; catRecords[idx].updated_at = now(); }
  return { tree: buildTree() };
}

// ─────────────────────────────────────────────────────────────────────────────
// ATTRIBUTE STORE
// ─────────────────────────────────────────────────────────────────────────────
let attributes: Attribute[] = [
  { id: uuid(), name: 'Weight (grams)', code: 'weight_grams', data_type: 'number',   is_required: true,  is_active: true, display_order: 1, placeholder: 'e.g. 3.5', validation_min: 0, validation_max: 9999, validation_regex: null, created_at: now(), updated_at: now() },
  { id: uuid(), name: 'Karat',          code: 'karat',        data_type: 'dropdown', is_required: true,  is_active: true, display_order: 2, placeholder: null, validation_min: null, validation_max: null, validation_regex: null, created_at: now(), updated_at: now() },
  { id: uuid(), name: 'Color',          code: 'color',        data_type: 'dropdown', is_required: false, is_active: true, display_order: 3, placeholder: null, validation_min: null, validation_max: null, validation_regex: null, created_at: now(), updated_at: now() },
  { id: uuid(), name: 'Brand',          code: 'brand',        data_type: 'text',     is_required: false, is_active: true, display_order: 4, placeholder: 'e.g. Rolex', validation_min: null, validation_max: null, validation_regex: null, created_at: now(), updated_at: now() },
  { id: uuid(), name: 'With Gemstone',  code: 'with_gemstone',data_type: 'boolean',  is_required: false, is_active: true, display_order: 5, placeholder: null, validation_min: null, validation_max: null, validation_regex: null, created_at: now(), updated_at: now() },
  { id: uuid(), name: 'Model',          code: 'model',        data_type: 'text',     is_required: false, is_active: true, display_order: 6, placeholder: 'e.g. ThinkPad X1', validation_min: null, validation_max: null, validation_regex: null, created_at: now(), updated_at: now() },
  { id: uuid(), name: 'Serial Number',  code: 'serial_number',data_type: 'text',     is_required: false, is_active: true, display_order: 7, placeholder: 'e.g. SN123456', validation_min: null, validation_max: null, validation_regex: null, created_at: now(), updated_at: now() },
  { id: uuid(), name: 'Purchase Date',  code: 'purchase_date',data_type: 'date',     is_required: false, is_active: true, display_order: 8, placeholder: null, validation_min: null, validation_max: null, validation_regex: null, created_at: now(), updated_at: now() },
];

let attrOptions: AttributeOption[] = [];
(function seedOptions() {
  const karat = attributes.find(a => a.code === 'karat')!;
  const color = attributes.find(a => a.code === 'color')!;
  [['10k','10k'],['14k','14k'],['18k','18k'],['21k','21k'],['24k','24k']].forEach(([label, value], i) => {
    attrOptions.push({ id: uuid(), attribute_id: karat.id, label, value, display_order: i + 1, is_active: true });
  });
  [['Yellow Gold','yellow'],['White Gold','white'],['Rose Gold','rose']].forEach(([label, value], i) => {
    attrOptions.push({ id: uuid(), attribute_id: color.id, label, value, display_order: i + 1, is_active: true });
  });
})();

let bindings: Array<{ id: string; category_id: string; attribute_id: string; is_required: boolean; display_order: number; created_at: string }> = [];
(function seedBindings() {
  const jwl  = catRecords.find(c => c.code === 'JWL')!;
  const gld  = catRecords.find(c => c.code === 'JWL-GLD')!;
  const lap  = catRecords.find(c => c.code === 'ELEC-LAP')!;
  const weight = attributes.find(a => a.code === 'weight_grams')!;
  const karat  = attributes.find(a => a.code === 'karat')!;
  const color  = attributes.find(a => a.code === 'color')!;
  const brand  = attributes.find(a => a.code === 'brand')!;
  const gem    = attributes.find(a => a.code === 'with_gemstone')!;
  const model  = attributes.find(a => a.code === 'model')!;
  const serial = attributes.find(a => a.code === 'serial_number')!;
  bindings.push({ id: uuid(), category_id: jwl.id, attribute_id: weight.id, is_required: true,  display_order: 1, created_at: now() });
  bindings.push({ id: uuid(), category_id: gld.id, attribute_id: karat.id,  is_required: true,  display_order: 2, created_at: now() });
  bindings.push({ id: uuid(), category_id: gld.id, attribute_id: color.id,  is_required: false, display_order: 3, created_at: now() });
  bindings.push({ id: uuid(), category_id: gld.id, attribute_id: brand.id,  is_required: false, display_order: 4, created_at: now() });
  bindings.push({ id: uuid(), category_id: gld.id, attribute_id: gem.id,    is_required: false, display_order: 5, created_at: now() });
  bindings.push({ id: uuid(), category_id: lap.id, attribute_id: brand.id,  is_required: false, display_order: 1, created_at: now() });
  bindings.push({ id: uuid(), category_id: lap.id, attribute_id: model.id,  is_required: false, display_order: 2, created_at: now() });
  bindings.push({ id: uuid(), category_id: lap.id, attribute_id: serial.id, is_required: false, display_order: 3, created_at: now() });
})();

let attrAuditLog: AuditEntry[] = [];
function addAttrAudit(action: string, attributeName: string, details = '') {
  attrAuditLog.unshift({ id: uuid(), timestamp: now(), action, attribute_name: attributeName, changed_by: 'Admin User', details });
  if (attrAuditLog.length > 200) attrAuditLog.pop();
}

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

export function getAllAttributes(): Attribute[] {
  return [...attributes].sort((a, b) => a.display_order - b.display_order);
}

export function createAttribute(data: Partial<Attribute>): Attribute {
  const code = slugify(data.name!);
  const base = attributes.find(a => a.code === code);
  const finalCode = base ? code + '_' + Date.now() : code;
  const attr: Attribute = {
    id: uuid(), name: data.name!, code: finalCode, data_type: data.data_type!,
    is_required: data.is_required ?? false, is_active: data.is_active ?? true,
    display_order: data.display_order ?? (attributes.length + 1),
    placeholder: data.placeholder || null, validation_min: data.validation_min ?? null,
    validation_max: data.validation_max ?? null, validation_regex: data.validation_regex || null,
    created_at: now(), updated_at: now(),
  };
  attributes.push(attr);
  addAttrAudit('created', attr.name);
  return attr;
}

export function updateAttribute(id: string, data: Partial<Attribute>): Attribute {
  const idx = attributes.findIndex(a => a.id === id);
  if (idx === -1) throw new Error('Attribute not found');
  attributes[idx] = { ...attributes[idx], ...data, id, updated_at: now() };
  addAttrAudit('updated', attributes[idx].name, JSON.stringify(data));
  return attributes[idx];
}

export function deleteAttribute(id: string): boolean {
  const attr = attributes.find(a => a.id === id);
  if (!attr) return false;
  attributes = attributes.filter(a => a.id !== id);
  attrOptions = attrOptions.filter(o => o.attribute_id !== id);
  bindings = bindings.filter(b => b.attribute_id !== id);
  addAttrAudit('deleted', attr.name);
  return true;
}

export function toggleAttribute(id: string): Attribute {
  const idx = attributes.findIndex(a => a.id === id);
  if (idx === -1) throw new Error('Attribute not found');
  attributes[idx].is_active = !attributes[idx].is_active;
  attributes[idx].updated_at = now();
  addAttrAudit(attributes[idx].is_active ? 'activated' : 'deactivated', attributes[idx].name);
  return attributes[idx];
}

export function getAuditLog(): AuditEntry[] { return attrAuditLog; }

export function getOptions(attrId: string): AttributeOption[] {
  return attrOptions.filter(o => o.attribute_id === attrId).sort((a, b) => a.display_order - b.display_order);
}

export function createOption(attrId: string, data: Partial<AttributeOption>): AttributeOption {
  const opt: AttributeOption = {
    id: uuid(), attribute_id: attrId, label: data.label!, value: data.value!,
    display_order: data.display_order ?? (attrOptions.filter(o => o.attribute_id === attrId).length + 1),
    is_active: true,
  };
  attrOptions.push(opt);
  return opt;
}

export function updateOption(optId: string, data: Partial<AttributeOption>): AttributeOption {
  const idx = attrOptions.findIndex(o => o.id === optId);
  if (idx === -1) throw new Error('Option not found');
  attrOptions[idx] = { ...attrOptions[idx], ...data, id: optId };
  return attrOptions[idx];
}

export function deleteOption(optId: string): void {
  attrOptions = attrOptions.filter(o => o.id !== optId);
}

function getAncestorIds(categoryId: string): string[] {
  const result: string[] = [];
  let current = catRecords.find(c => c.id === categoryId);
  while (current && current.parent_id) {
    result.push(current.parent_id);
    current = catRecords.find(c => c.id === current!.parent_id);
  }
  return result;
}

export function getCategoryAttributes(catId: string): { direct: Binding[]; inherited: Binding[] } {
  const direct = bindings
    .filter(b => b.category_id === catId)
    .map(b => ({ ...b, inherited: false, inherited_from: null }));

  const ancestorIds = getAncestorIds(catId);
  const inherited: typeof direct = [];
  const directAttrIds = new Set(direct.map(b => b.attribute_id));

  for (const ancId of ancestorIds) {
    const anc = catRecords.find(c => c.id === ancId);
    bindings
      .filter(b => b.category_id === ancId && !directAttrIds.has(b.attribute_id))
      .forEach(b => {
        if (!inherited.find(i => i.attribute_id === b.attribute_id)) {
          inherited.push({ ...b, inherited: true, inherited_from: (anc?.name || ancId) as unknown as null });
        }
      });
  }

  const enrich = (list: typeof direct): Binding[] =>
    list.map(b => ({ ...b, attribute: attributes.find(a => a.id === b.attribute_id)! }))
        .filter(b => b.attribute);

  return { direct: enrich(direct), inherited: enrich(inherited) };
}

export function bindAttribute(catId: string, data: { attribute_id: string; is_required?: boolean; display_order?: number }): Binding {
  const existing = bindings.find(b => b.category_id === catId && b.attribute_id === data.attribute_id);
  if (existing) {
    const attr = attributes.find(a => a.id === existing.attribute_id)!;
    return { ...existing, inherited: false, inherited_from: null, attribute: attr };
  }
  const binding = { id: uuid(), category_id: catId, attribute_id: data.attribute_id, is_required: data.is_required ?? false, display_order: data.display_order ?? (bindings.filter(b => b.category_id === catId).length + 1), created_at: now() };
  bindings.push(binding);
  const attr = attributes.find(a => a.id === data.attribute_id)!;
  addAttrAudit('bound', attr?.name || data.attribute_id, `to category ${catId}`);
  return { ...binding, inherited: false, inherited_from: null, attribute: attr };
}

export function unbindAttribute(catId: string, attrId: string): void {
  const attr = attributes.find(a => a.id === attrId);
  bindings = bindings.filter(b => !(b.category_id === catId && b.attribute_id === attrId));
  addAttrAudit('unbound', attr?.name || attrId, `from category ${catId}`);
}

export function reorderBindings(catId: string, orderedIds: string[]): void {
  orderedIds.forEach((attrId, i) => {
    const b = bindings.find(b => b.category_id === catId && b.attribute_id === attrId);
    if (b) b.display_order = i + 1;
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// LOAN PACKAGE STORE
// ─────────────────────────────────────────────────────────────────────────────
let packages: LoanPackage[] = [
  {
    id: uuid(), code: 'PKG-001', name: 'Swakto sa Budget', description: 'Standard pawn package for all items',
    pawner_types: ['all'], min_age: 18, max_age: 70,
    channels: ['all'], min_principal: 500, max_principal: 50000,
    service_charge: 50, other_fees: 0,
    grace_period: 0, maturity_period: 30, expiry_period: 30, foreclosure_period: 30,
    advance_interest: 0, monthly_interest: 3.5, unpaid_interest: 3.5, liquidated_damages: 1,
    interest_tiers: [], start_date: '2026-01-01', end_date: null, is_active: true,
    created_at: now(), updated_at: now(),
  },
  {
    id: uuid(), code: 'PKG-002', name: 'No Advance Interest', description: 'No advance interest deduction on release',
    pawner_types: ['regular', 'vip'], min_age: 18, max_age: 70,
    channels: ['otc'], min_principal: 1000, max_principal: 100000,
    service_charge: 0, other_fees: 0,
    grace_period: 5, maturity_period: 30, expiry_period: 30, foreclosure_period: 30,
    advance_interest: 0, monthly_interest: 3.0, unpaid_interest: 3.0, liquidated_damages: 1,
    interest_tiers: [{ min: 1000, max: 5000, rate: 3.5 }, { min: 5001, max: 20000, rate: 3.0 }, { min: 20001, max: 100000, rate: 2.5 }],
    start_date: '2026-01-01', end_date: null, is_active: true,
    created_at: now(), updated_at: now(),
  },
  {
    id: uuid(), code: 'PKG-003', name: 'Sulit Advance Interest', description: 'With advance interest, lower monthly rate',
    pawner_types: ['all'], min_age: 18, max_age: 70,
    channels: ['all'], min_principal: 500, max_principal: 200000,
    service_charge: 30, other_fees: 0,
    grace_period: 0, maturity_period: 30, expiry_period: 30, foreclosure_period: 30,
    advance_interest: 3.5, monthly_interest: 2.5, unpaid_interest: 2.5, liquidated_damages: 1,
    interest_tiers: [], start_date: '2026-01-01', end_date: null, is_active: true,
    created_at: now(), updated_at: now(),
  },
];

export function getAllPackages(): LoanPackage[] {
  return [...packages].sort((a, b) => a.code.localeCompare(b.code));
}

export function createPackage(data: Partial<LoanPackage>): LoanPackage {
  const pkg: LoanPackage = { ...data as LoanPackage, id: uuid(), created_at: now(), updated_at: now() };
  packages.push(pkg);
  return pkg;
}

export function updatePackage(id: string, data: Partial<LoanPackage>): LoanPackage {
  const idx = packages.findIndex(p => p.id === id);
  if (idx === -1) throw new Error('Package not found');
  packages[idx] = { ...packages[idx], ...data, id, updated_at: now() };
  return packages[idx];
}

export function deletePackage(id: string): void {
  packages = packages.filter(p => p.id !== id);
}

export function togglePackage(id: string): LoanPackage {
  const idx = packages.findIndex(p => p.id === id);
  if (idx === -1) throw new Error('Package not found');
  packages[idx].is_active = !packages[idx].is_active;
  packages[idx].updated_at = now();
  return packages[idx];
}

// ─────────────────────────────────────────────────────────────────────────────
// PRODUCT TYPE STORE
// ─────────────────────────────────────────────────────────────────────────────
let product_types: Array<Omit<ProductType, 'package_count' | 'branch_count' | 'checklist'>> = [];
let fee_schedules: FeeSchedule[] = [];
let pt_packages: PtPackage[] = [];
let pt_eligibility: Eligibility[] = [];
let pt_rules: Rules[] = [];
let branch_assignments: BranchAssignment[] = [];
let pt_audit_log: Array<{ id: string; entity_type: string; entity_id: string; entity_name: string; action: string; changed_by: string; changed_at: string; details: object }> = [];

(function seedProductTypes() {
  const t = now();
  const ptId1 = 'pt-pawn-001', ptId2 = 'pt-gold-001', ptId3 = 'pt-buyback-001', ptId4 = 'pt-layaway-001';
  const fsId1 = 'fs-std-001',  fsId2 = 'fs-gold-001', fsId3 = 'fs-buyback-001', fsId4 = 'fs-layaway-001';

  fee_schedules = [
    { id: fsId1, code: 'FS-STD',     name: 'Standard Pawn Fees',  description: 'Default fees for pawn loan transactions',   service_charge: 50,  handling_fee: 0,   assay_fee: 0,   penalty_rate: 1,   created_at: t, updated_at: t },
    { id: fsId2, code: 'FS-GOLD',    name: 'Gold Bar Sale Fees',  description: 'Fees for gold bar purchase transactions',   service_charge: 0,   handling_fee: 100, assay_fee: 200, penalty_rate: 0,   created_at: t, updated_at: t },
    { id: fsId3, code: 'FS-BUYBACK', name: 'Buy-Back Fees',       description: 'Fees for buy-back transactions',            service_charge: 30,  handling_fee: 50,  assay_fee: 100, penalty_rate: 0.5, created_at: t, updated_at: t },
    { id: fsId4, code: 'FS-LAYAWAY', name: 'Layaway Fees',        description: 'Fees for layaway/installment transactions', service_charge: 100, handling_fee: 0,   assay_fee: 0,   penalty_rate: 2,   created_at: t, updated_at: t },
  ];

  product_types = [
    { id: ptId1, code: 'PT-PAWN',    name: 'Pawn Loan',     transaction_mode: 'pawn_loan',    description: 'Standard pawn loan — customer pledges item as collateral for a cash loan.', is_active: true,  created_at: t, updated_at: t },
    { id: ptId2, code: 'PT-GOLD',    name: 'Gold Bar Sale', transaction_mode: 'gold_bar_sale', description: 'Outright purchase of gold bars from customers. Assay required.',             is_active: false, created_at: t, updated_at: t },
    { id: ptId3, code: 'PT-BUYBACK', name: 'Buy-Back',      transaction_mode: 'buy_back',      description: 'Customer sells item with option to repurchase within agreed period.',        is_active: false, created_at: t, updated_at: t },
    { id: ptId4, code: 'PT-LAYAWAY', name: 'Layaway',       transaction_mode: 'layaway',       description: 'Customer reserves item through installment payments.',                       is_active: false, created_at: t, updated_at: t },
  ];

  pt_eligibility = [
    { id: uuid(), product_type_id: ptId1, min_age: 18, max_age: 70, allowed_pawner_types: ['new_customer','regular','vip','referred','employee'], fee_schedule_id: fsId1 },
    { id: uuid(), product_type_id: ptId2, min_age: 18, max_age: 70, allowed_pawner_types: ['regular','vip'],                                      fee_schedule_id: fsId2 },
    { id: uuid(), product_type_id: ptId3, min_age: 18, max_age: 70, allowed_pawner_types: ['regular','vip','referred'],                           fee_schedule_id: fsId3 },
    { id: uuid(), product_type_id: ptId4, min_age: 18, max_age: 65, allowed_pawner_types: ['new_customer','regular','vip','referred','employee'],  fee_schedule_id: fsId4 },
  ];

  pt_rules = [
    { id: uuid(), product_type_id: ptId1, renewal_allowed: true,  modification_allowed: true,  requires_appraisal: true,  requires_photo: true,  manager_approval_threshold: 50000 },
    { id: uuid(), product_type_id: ptId2, renewal_allowed: false, modification_allowed: false, requires_appraisal: true,  requires_photo: true,  manager_approval_threshold: 0     },
    { id: uuid(), product_type_id: ptId3, renewal_allowed: false, modification_allowed: true,  requires_appraisal: true,  requires_photo: true,  manager_approval_threshold: 30000 },
    { id: uuid(), product_type_id: ptId4, renewal_allowed: false, modification_allowed: false, requires_appraisal: false, requires_photo: false, manager_approval_threshold: 0     },
  ];

  branch_assignments = [
    { id: uuid(), product_type_id: ptId1, branch_id: 'branch-001', is_branch_active: true,  assigned_at: t, assigned_by: 'admin', removed_at: null },
    { id: uuid(), product_type_id: ptId1, branch_id: 'branch-002', is_branch_active: true,  assigned_at: t, assigned_by: 'admin', removed_at: null },
    { id: uuid(), product_type_id: ptId2, branch_id: 'branch-001', is_branch_active: false, assigned_at: t, assigned_by: 'admin', removed_at: null },
    { id: uuid(), product_type_id: ptId3, branch_id: 'branch-001', is_branch_active: false, assigned_at: t, assigned_by: 'admin', removed_at: null },
  ];

  // Seed pt_packages from the already-initialized packages array
  const p1 = packages.find(p => p.code === 'PKG-001');
  const p2 = packages.find(p => p.code === 'PKG-002');
  const p3 = packages.find(p => p.code === 'PKG-003');
  if (p1) pt_packages.push({ id: uuid(), product_type_id: ptId1, package_id: p1.id, assigned_at: t, assigned_by: 'admin' });
  if (p2) pt_packages.push({ id: uuid(), product_type_id: ptId1, package_id: p2.id, assigned_at: t, assigned_by: 'admin' });
  if (p3) pt_packages.push({ id: uuid(), product_type_id: ptId1, package_id: p3.id, assigned_at: t, assigned_by: 'admin' });
  if (p1) pt_packages.push({ id: uuid(), product_type_id: ptId2, package_id: p1.id, assigned_at: t, assigned_by: 'admin' });
  if (p1) pt_packages.push({ id: uuid(), product_type_id: ptId3, package_id: p1.id, assigned_at: t, assigned_by: 'admin' });
  if (p2) pt_packages.push({ id: uuid(), product_type_id: ptId3, package_id: p2.id, assigned_at: t, assigned_by: 'admin' });

  pt_audit_log = [
    { id: uuid(), entity_type: 'product_type', entity_id: ptId1, entity_name: 'Pawn Loan',     action: 'created',   changed_by: 'admin', changed_at: t, details: {} },
    { id: uuid(), entity_type: 'product_type', entity_id: ptId1, entity_name: 'Pawn Loan',     action: 'activated', changed_by: 'admin', changed_at: t, details: {} },
    { id: uuid(), entity_type: 'product_type', entity_id: ptId2, entity_name: 'Gold Bar Sale', action: 'created',   changed_by: 'admin', changed_at: t, details: {} },
    { id: uuid(), entity_type: 'product_type', entity_id: ptId3, entity_name: 'Buy-Back',      action: 'created',   changed_by: 'admin', changed_at: t, details: {} },
    { id: uuid(), entity_type: 'product_type', entity_id: ptId4, entity_name: 'Layaway',       action: 'created',   changed_by: 'admin', changed_at: t, details: {} },
  ];
})();

function appendPtAudit(entity_type: string, entity_id: string, entity_name: string, action: string, changed_by: string, details: object = {}) {
  pt_audit_log.unshift({ id: uuid(), entity_type, entity_id, entity_name, action, changed_by, changed_at: now(), details });
}

export function getChecklistStatus(id: string): ChecklistStatus {
  const pt   = product_types.find(p => p.id === id);
  const pkgs = pt_packages.filter(p => p.product_type_id === id);
  const elig = pt_eligibility.find(e => e.product_type_id === id);
  const rules = pt_rules.find(r => r.product_type_id === id);
  const brs  = branch_assignments.filter(b => b.product_type_id === id && b.removed_at === null);
  return {
    basic_info:   !!(pt && pt.code && pt.name && pt.transaction_mode),
    packages:     pkgs.length > 0,
    fee_schedule: !!(elig && elig.fee_schedule_id),
    collateral:   true, // simplified for demo
    eligibility:  !!(elig && elig.min_age !== undefined),
    rules:        !!rules,
    branches:     brs.length > 0,
  };
}

export function getAllProductTypes(filters?: { transaction_mode?: string; is_active?: boolean | string }): ProductType[] {
  let r = [...product_types];
  if (filters?.transaction_mode) r = r.filter(p => p.transaction_mode === filters.transaction_mode);
  if (filters?.is_active !== undefined) r = r.filter(p => p.is_active === (filters.is_active === 'true' || filters.is_active === true));
  return r.map(pt => ({
    ...pt,
    package_count: pt_packages.filter(p => p.product_type_id === pt.id).length,
    branch_count:  branch_assignments.filter(b => b.product_type_id === pt.id && b.is_branch_active && !b.removed_at).length,
    checklist:     getChecklistStatus(pt.id),
  }));
}

export function getProductTypeById(id: string): ProductType | null {
  const pt = product_types.find(p => p.id === id);
  if (!pt) return null;
  return { ...pt, checklist: getChecklistStatus(id) };
}

export function createProductType(data: { code: string; name: string; transaction_mode: TransactionMode; description?: string }): ProductType {
  const code = (data.code || '').toUpperCase();
  if (product_types.find(p => p.code === code)) throw new Error(`Code '${code}' already exists`);
  const pt = { id: uuid(), code, name: data.name, transaction_mode: data.transaction_mode, description: data.description || '', is_active: false, created_at: now(), updated_at: now() };
  product_types.push(pt);
  appendPtAudit('product_type', pt.id, pt.name, 'created', 'admin', { after: pt });
  return { ...pt, checklist: getChecklistStatus(pt.id) };
}

export function toggleProductType(id: string): ProductType {
  const idx = product_types.findIndex(p => p.id === id);
  if (idx === -1) throw new Error('Not found');
  product_types[idx].is_active = !product_types[idx].is_active;
  product_types[idx].updated_at = now();
  appendPtAudit('product_type', id, product_types[idx].name, product_types[idx].is_active ? 'activated' : 'deactivated', 'admin', {});
  return { ...product_types[idx], checklist: getChecklistStatus(id) };
}

export function getPackages(ptId: string): PtPackage[] {
  return pt_packages.filter(p => p.product_type_id === ptId);
}

export function assignPackage(ptId: string, pkgId: string): PtPackage {
  if (pt_packages.find(p => p.product_type_id === ptId && p.package_id === pkgId)) throw new Error('Already assigned');
  const rec: PtPackage = { id: uuid(), product_type_id: ptId, package_id: pkgId, assigned_at: now(), assigned_by: 'admin' };
  pt_packages.push(rec);
  const pt = product_types.find(p => p.id === ptId);
  appendPtAudit('product_type', ptId, pt?.name || ptId, 'package_assigned', 'admin', { package_id: pkgId });
  return rec;
}

export function unassignPackage(ptId: string, pkgId: string): void {
  pt_packages = pt_packages.filter(p => !(p.product_type_id === ptId && p.package_id === pkgId));
  const pt = product_types.find(p => p.id === ptId);
  appendPtAudit('product_type', ptId, pt?.name || ptId, 'package_unassigned', 'admin', { package_id: pkgId });
}

export function getEligibility(ptId: string): Eligibility | null {
  return pt_eligibility.find(e => e.product_type_id === ptId) || null;
}

export function setEligibility(ptId: string, data: Partial<Eligibility>): Eligibility {
  const idx = pt_eligibility.findIndex(e => e.product_type_id === ptId);
  const rec: Eligibility = {
    id: idx >= 0 ? pt_eligibility[idx].id : uuid(),
    product_type_id: ptId,
    min_age: data.min_age ?? 18, max_age: data.max_age ?? 70,
    allowed_pawner_types: data.allowed_pawner_types ?? [],
    fee_schedule_id: data.fee_schedule_id ?? null,
  };
  if (idx >= 0) pt_eligibility[idx] = rec; else pt_eligibility.push(rec);
  const pt = product_types.find(p => p.id === ptId);
  appendPtAudit('product_type', ptId, pt?.name || ptId, 'eligibility_updated', 'admin', { after: rec });
  return rec;
}

export function getRules(ptId: string): Rules | null {
  return pt_rules.find(r => r.product_type_id === ptId) || null;
}

export function setRules(ptId: string, data: Partial<Rules>): Rules {
  const idx = pt_rules.findIndex(r => r.product_type_id === ptId);
  const rec: Rules = {
    id: idx >= 0 ? pt_rules[idx].id : uuid(),
    product_type_id: ptId,
    renewal_allowed: data.renewal_allowed ?? true,
    modification_allowed: data.modification_allowed ?? true,
    requires_appraisal: data.requires_appraisal ?? true,
    requires_photo: data.requires_photo ?? false,
    manager_approval_threshold: data.manager_approval_threshold ?? 0,
  };
  if (idx >= 0) pt_rules[idx] = rec; else pt_rules.push(rec);
  const pt = product_types.find(p => p.id === ptId);
  appendPtAudit('product_type', ptId, pt?.name || ptId, 'rules_updated', 'admin', { after: rec });
  return rec;
}

export function getBranchAssignments(ptId: string): BranchAssignment[] {
  return branch_assignments.filter(b => b.product_type_id === ptId && b.removed_at === null);
}

export function assignBranch(ptId: string, branchId: string): BranchAssignment {
  if (branch_assignments.find(b => b.product_type_id === ptId && b.branch_id === branchId && b.removed_at === null)) throw new Error('Already assigned');
  const rec: BranchAssignment = { id: uuid(), product_type_id: ptId, branch_id: branchId, is_branch_active: true, assigned_at: now(), assigned_by: 'admin', removed_at: null };
  branch_assignments.push(rec);
  const pt = product_types.find(p => p.id === ptId);
  appendPtAudit('product_type', ptId, pt?.name || ptId, 'branch_assigned', 'admin', { branch_id: branchId });
  return rec;
}

export function toggleBranchAssignment(ptId: string, branchId: string): BranchAssignment {
  const rec = branch_assignments.find(b => b.product_type_id === ptId && b.branch_id === branchId && b.removed_at === null);
  if (!rec) throw new Error('Not found');
  rec.is_branch_active = !rec.is_branch_active;
  const pt = product_types.find(p => p.id === ptId);
  appendPtAudit('product_type', ptId, pt?.name || ptId, 'branch_toggled', 'admin', { branch_id: branchId, is_branch_active: rec.is_branch_active });
  return rec;
}

export function getAllFeeSchedules(): FeeSchedule[] {
  return fee_schedules.map(fs => ({ ...fs, usage_count: pt_eligibility.filter(e => e.fee_schedule_id === fs.id).length }));
}

export function getPtAuditLog(entityType: string, entityId: string) {
  return pt_audit_log.filter(e => e.entity_type === entityType && e.entity_id === entityId)
    .sort((a, b) => b.changed_at.localeCompare(a.changed_at));
}

// ─────────────────────────────────────────────────────────────────────────────
// APPRAISAL RATE STORE
// ─────────────────────────────────────────────────────────────────────────────
let rate_tiers: RateTier[] = [];
let rate_items: RateItem[] = [];
let rate_values: RateValue[] = [];
let rate_approvals: RateApproval[] = [];
let rate_audit_log: RateAuditEntry[] = [];

(function seedAppraisalRates() {
  const t = now();
  const tid1 = 'rt-regular', tid2 = 'rt-special', tid3 = 'rt-manager', tid4 = 'rt-pgc';

  rate_tiers = [
    { id: tid1, code: 'REGULAR', name: 'Regular Rate',  description: 'Standard rate for items in below excellent condition', is_active: true, requires_approval: false, effectivity_date: '2026-01-01', expiry_date: null, created_at: t, updated_at: t },
    { id: tid2, code: 'SPECIAL',  name: 'Special Rate',  description: 'Premium rate for items in excellent/mint condition',   is_active: true, requires_approval: false, effectivity_date: '2026-01-01', expiry_date: null, created_at: t, updated_at: t },
    { id: tid3, code: 'MANAGER',  name: 'Manager Rate',  description: 'Elevated rate requiring manager approval',             is_active: true, requires_approval: true,  effectivity_date: '2026-01-01', expiry_date: null, created_at: t, updated_at: t },
    { id: tid4, code: 'PGC',      name: 'PGC Rate',      description: 'Special rate for PGC-manufactured items',              is_active: true, requires_approval: false, effectivity_date: '2026-01-01', expiry_date: null, created_at: t, updated_at: t },
  ];

  const goldItems: Omit<RateItem, 'created_at' | 'updated_at'>[] = [
    { id: 'ri-gld-10k',       category: 'Jewelry', subcategory: 'Gold', specification: '10K',            unit: 'per gram', is_active: true },
    { id: 'ri-gld-12k',       category: 'Jewelry', subcategory: 'Gold', specification: '12K',            unit: 'per gram', is_active: true },
    { id: 'ri-gld-14k',       category: 'Jewelry', subcategory: 'Gold', specification: '14K',            unit: 'per gram', is_active: true },
    { id: 'ri-gld-14k-italy', category: 'Jewelry', subcategory: 'Gold', specification: '14K (Italy)',    unit: 'per gram', is_active: true },
    { id: 'ri-gld-16k',       category: 'Jewelry', subcategory: 'Gold', specification: '16K',            unit: 'per gram', is_active: true },
    { id: 'ri-gld-18k',       category: 'Jewelry', subcategory: 'Gold', specification: '18K',            unit: 'per gram', is_active: true },
    { id: 'ri-gld-18k-japan', category: 'Jewelry', subcategory: 'Gold', specification: '18K (Japan)',    unit: 'per gram', is_active: true },
    { id: 'ri-gld-20k',       category: 'Jewelry', subcategory: 'Gold', specification: '20K',            unit: 'per gram', is_active: true },
    { id: 'ri-gld-21k',       category: 'Jewelry', subcategory: 'Gold', specification: '21K',            unit: 'per gram', is_active: true },
    { id: 'ri-gld-22k',       category: 'Jewelry', subcategory: 'Gold', specification: '22K',            unit: 'per gram', is_active: true },
    { id: 'ri-gld-24k',       category: 'Jewelry', subcategory: 'Gold', specification: '24K',            unit: 'per gram', is_active: true },
    { id: 'ri-gld-24k-7g',    category: 'Jewelry', subcategory: 'Gold', specification: '24K&7.5G/999Ag', unit: 'per gram', is_active: true },
    { id: 'ri-gld-24k-15g',   category: 'Jewelry', subcategory: 'Gold', specification: '24K&15G/999Ag',  unit: 'per gram', is_active: true },
  ];
  const silverItems: Omit<RateItem, 'created_at' | 'updated_at'>[] = [
    { id: 'ri-slv-925', category: 'Jewelry', subcategory: 'Silver', specification: '925 (Sterling)', unit: 'per gram', is_active: true },
    { id: 'ri-slv-999', category: 'Jewelry', subcategory: 'Silver', specification: '999 (Fine)',     unit: 'per gram', is_active: true },
    { id: 'ri-slv-800', category: 'Jewelry', subcategory: 'Silver', specification: '800 (Coin)',     unit: 'per gram', is_active: true },
  ];
  const bagItems: Omit<RateItem, 'created_at' | 'updated_at'>[] = [
    { id: 'ri-bag-lux-a', category: 'Bags', subcategory: 'Luxury',   specification: 'Grade A (Authentic)', unit: 'per piece', is_active: true },
    { id: 'ri-bag-lux-b', category: 'Bags', subcategory: 'Luxury',   specification: 'Grade B (Good)',      unit: 'per piece', is_active: true },
    { id: 'ri-bag-des-a', category: 'Bags', subcategory: 'Designer', specification: 'Grade A (Authentic)', unit: 'per piece', is_active: true },
    { id: 'ri-bag-des-b', category: 'Bags', subcategory: 'Designer', specification: 'Grade B (Good)',      unit: 'per piece', is_active: true },
  ];
  const elecItems: Omit<RateItem, 'created_at' | 'updated_at'>[] = [
    { id: 'ri-elec-lap-a', category: 'Electronics', subcategory: 'Laptop', specification: 'Grade A (Excellent)', unit: 'per unit', is_active: true },
    { id: 'ri-elec-lap-b', category: 'Electronics', subcategory: 'Laptop', specification: 'Grade B (Good)',      unit: 'per unit', is_active: true },
    { id: 'ri-elec-phn-a', category: 'Electronics', subcategory: 'Phone',  specification: 'Grade A (Excellent)', unit: 'per unit', is_active: true },
    { id: 'ri-elec-phn-b', category: 'Electronics', subcategory: 'Phone',  specification: 'Grade B (Good)',      unit: 'per unit', is_active: true },
    { id: 'ri-elec-tab-a', category: 'Electronics', subcategory: 'Tablet', specification: 'Grade A (Excellent)', unit: 'per unit', is_active: true },
  ];

  rate_items = [...goldItems, ...silverItems, ...bagItems, ...elecItems].map(i => ({ ...i, created_at: t, updated_at: t }));

  // [item_id, regular, special, manager, pgc]  null = not applicable
  const rateData: [string, number | null, number | null, number | null, number | null][] = [
    ['ri-gld-10k',       2600,  3060,  3210,  null],
    ['ri-gld-12k',       3120,  3680,  3860,  null],
    ['ri-gld-14k',       3640,  4290,  4490,  null],
    ['ri-gld-14k-italy', 3640,  4290,  4490,  null],
    ['ri-gld-16k',       4160,  4900,  5150,  null],
    ['ri-gld-18k',       4760,  5600,  5900,  5700],
    ['ri-gld-18k-japan', 4760,  5600,  5900,  null],
    ['ri-gld-20k',       5200,  6130,  6430,  null],
    ['ri-gld-21k',       5460,  6430,  6750,  null],
    ['ri-gld-22k',       5720,  6740,  7070,  null],
    ['ri-gld-24k',       6240,  7350,  7720,  7500],
    ['ri-gld-24k-7g',    7400,  9000,  null,  null],
    ['ri-gld-24k-15g',   7400,  9000,  null,  null],
    ['ri-slv-925',       80,    100,   null,  null],
    ['ri-slv-999',       90,    110,   null,  null],
    ['ri-slv-800',       65,    80,    null,  null],
    ['ri-bag-lux-a',     15000, 20000, 25000, null],
    ['ri-bag-lux-b',     8000,  12000, 15000, null],
    ['ri-bag-des-a',     5000,  8000,  10000, null],
    ['ri-bag-des-b',     2500,  4000,  5000,  null],
    ['ri-elec-lap-a',    20000, 25000, 30000, null],
    ['ri-elec-lap-b',    12000, 15000, 18000, null],
    ['ri-elec-phn-a',    8000,  10000, 12000, null],
    ['ri-elec-phn-b',    4000,  5500,  7000,  null],
    ['ri-elec-tab-a',    10000, 13000, 16000, null],
  ];

  const tierIds = [tid1, tid2, tid3, tid4];
  rate_values = [];
  rateData.forEach(([itemId, ...rates]) => {
    rates.forEach((rate, i) => {
      if (rate === null) return;
      rate_values.push({ id: uuid(), tier_id: tierIds[i], rate_item_id: itemId, rate: rate as number, effective_date: '2026-01-01', end_date: null, status: 'active', approved_by: 'admin', approved_at: t, created_by: 'admin', created_at: t, updated_at: t });
    });
  });

  // Pending approval example: 24K Regular Rate update 6240 → 7000 effective Apr 15
  const pending24k: RateValue = { id: uuid(), tier_id: tid1, rate_item_id: 'ri-gld-24k', rate: 7000, effective_date: '2026-04-15', end_date: null, status: 'pending_approval', approved_by: null, approved_at: null, created_by: 'admin', created_at: t, updated_at: t };
  rate_values.push(pending24k);

  rate_approvals = [{ id: uuid(), rate_value_id: pending24k.id, rate_item_id: 'ri-gld-24k', item_label: 'Gold / 24K', tier_name: 'Regular Rate', old_rate: 6240, new_rate: 7000, effective_date: '2026-04-15', status: 'pending', requested_by: 'admin', requested_at: t, reviewed_by: null, reviewed_at: null, notes: 'Market rate adjustment for 24K Gold effective April 15, 2026' }];

  rate_audit_log = [
    { id: uuid(), entity: 'rate_tier', entity_id: tid1, entity_name: 'Regular Rate', action: 'created', changed_by: 'admin', changed_at: t, details: {} },
    { id: uuid(), entity: 'rate_tier', entity_id: tid2, entity_name: 'Special Rate',  action: 'created', changed_by: 'admin', changed_at: t, details: {} },
    { id: uuid(), entity: 'rate_tier', entity_id: tid3, entity_name: 'Manager Rate',  action: 'created', changed_by: 'admin', changed_at: t, details: {} },
    { id: uuid(), entity: 'rate_tier', entity_id: tid4, entity_name: 'PGC Rate',      action: 'created', changed_by: 'admin', changed_at: t, details: {} },
    { id: uuid(), entity: 'rate_value', entity_id: 'bulk', entity_name: 'Initial rates', action: 'bulk_created', changed_by: 'admin', changed_at: t, details: { count: rate_values.length } },
    { id: uuid(), entity: 'rate_value', entity_id: pending24k.id, entity_name: 'Gold 24K - Regular Rate', action: 'update_requested', changed_by: 'admin', changed_at: t, details: { old_rate: 6240, new_rate: 7000, effective_date: '2026-04-15' } },
  ];
})();

function addRateAudit(entity: string, entity_id: string, entity_name: string, action: string, changed_by: string, details: Record<string, unknown> = {}) {
  rate_audit_log.unshift({ id: uuid(), entity, entity_id, entity_name, action, changed_by, changed_at: now(), details });
}

// ── Rate Tiers ────────────────────────────────────────────────────────────────
export function getAllTiers(): RateTier[] { return rate_tiers.slice(); }

export function createTier(data: Partial<RateTier>): RateTier {
  const code = (data.code || '').toUpperCase();
  if (rate_tiers.find(t => t.code === code)) throw new Error('Tier code already exists');
  const tier: RateTier = { id: uuid(), code, name: data.name!, description: data.description || '', is_active: true, requires_approval: data.requires_approval || false, effectivity_date: data.effectivity_date || today(), expiry_date: data.expiry_date || null, created_at: now(), updated_at: now() };
  rate_tiers.push(tier);
  addRateAudit('rate_tier', tier.id, tier.name, 'created', 'admin', { after: tier });
  return tier;
}

export function updateTier(id: string, data: Partial<RateTier>): RateTier {
  const idx = rate_tiers.findIndex(t => t.id === id);
  if (idx === -1) throw new Error('Tier not found');
  const before = { ...rate_tiers[idx] };
  (['name','description','is_active','requires_approval','effectivity_date','expiry_date'] as (keyof RateTier)[]).forEach(k => { if (data[k] !== undefined) (rate_tiers[idx] as unknown as Record<string, unknown>)[k] = data[k] as unknown; });
  rate_tiers[idx].updated_at = now();
  addRateAudit('rate_tier', id, rate_tiers[idx].name, 'updated', 'admin', { before, after: { ...rate_tiers[idx] } });
  return rate_tiers[idx];
}

export function toggleTier(id: string): RateTier {
  const idx = rate_tiers.findIndex(t => t.id === id);
  if (idx === -1) throw new Error('Tier not found');
  rate_tiers[idx].is_active = !rate_tiers[idx].is_active;
  rate_tiers[idx].updated_at = now();
  addRateAudit('rate_tier', id, rate_tiers[idx].name, rate_tiers[idx].is_active ? 'activated' : 'deactivated', 'admin', {});
  return rate_tiers[idx];
}

export function deleteTier(id: string): void {
  const tier = rate_tiers.find(t => t.id === id);
  if (!tier) throw new Error('Tier not found');
  const inUse = rate_values.filter(v => v.tier_id === id);
  if (inUse.length > 0) throw new Error(`Tier has ${inUse.length} rate values. Deactivate instead.`);
  rate_tiers = rate_tiers.filter(t => t.id !== id);
  addRateAudit('rate_tier', id, tier.name, 'deleted', 'admin', {});
}

// ── Rate Items ────────────────────────────────────────────────────────────────
export function getAllRateItems(filters?: { category?: string; subcategory?: string; is_active?: boolean | string }): RateItem[] {
  let r = rate_items.slice();
  if (filters?.category) r = r.filter(i => i.category === filters.category);
  if (filters?.subcategory) r = r.filter(i => i.subcategory === filters.subcategory);
  if (filters?.is_active !== undefined) r = r.filter(i => i.is_active === (filters.is_active === 'true' || filters.is_active === true));
  return r;
}

export function createRateItem(data: Partial<RateItem>): RateItem {
  if (!data.category || !data.specification) throw new Error('category and specification are required');
  const item: RateItem = { id: uuid(), category: data.category, subcategory: data.subcategory || '', specification: data.specification, unit: data.unit || 'per gram', is_active: true, created_at: now(), updated_at: now() };
  rate_items.push(item);
  addRateAudit('rate_item', item.id, `${item.category} / ${item.specification}`, 'created', 'admin', { after: item });
  return item;
}

export function updateRateItem(id: string, data: Partial<RateItem>): RateItem {
  const idx = rate_items.findIndex(i => i.id === id);
  if (idx === -1) throw new Error('Rate item not found');
  const before = { ...rate_items[idx] };
  (['category','subcategory','specification','unit','is_active'] as (keyof RateItem)[]).forEach(k => { if (data[k] !== undefined) (rate_items[idx] as unknown as Record<string, unknown>)[k] = data[k] as unknown; });
  rate_items[idx].updated_at = now();
  addRateAudit('rate_item', id, `${rate_items[idx].category} / ${rate_items[idx].specification}`, 'updated', 'admin', { before, after: { ...rate_items[idx] } });
  return rate_items[idx];
}

export function toggleRateItem(id: string): RateItem {
  const idx = rate_items.findIndex(i => i.id === id);
  if (idx === -1) throw new Error('Rate item not found');
  rate_items[idx].is_active = !rate_items[idx].is_active;
  rate_items[idx].updated_at = now();
  addRateAudit('rate_item', id, `${rate_items[idx].category} / ${rate_items[idx].specification}`, rate_items[idx].is_active ? 'activated' : 'deactivated', 'admin', {});
  return rate_items[idx];
}

export function deleteRateItem(id: string): void {
  const item = rate_items.find(i => i.id === id);
  if (!item) throw new Error('Rate item not found');
  rate_items = rate_items.filter(i => i.id !== id);
  rate_values = rate_values.filter(v => v.rate_item_id !== id);
  addRateAudit('rate_item', id, `${item.category} / ${item.specification}`, 'deleted', 'admin', {});
}

// ── Rate Values ───────────────────────────────────────────────────────────────
export function getAllRateValues(filters?: { tier_id?: string; rate_item_id?: string; status?: string }): RateValue[] {
  let r = rate_values.slice();
  if (filters?.tier_id) r = r.filter(v => v.tier_id === filters.tier_id);
  if (filters?.rate_item_id) r = r.filter(v => v.rate_item_id === filters.rate_item_id);
  if (filters?.status) r = r.filter(v => v.status === filters.status);
  return r.sort((a, b) => b.effective_date.localeCompare(a.effective_date));
}

export function getEffectiveRate(tierId: string, rateItemId: string, onDate?: string): RateValue | null {
  const d = onDate || today();
  return rate_values
    .filter(v => v.tier_id === tierId && v.rate_item_id === rateItemId && v.status === 'active' && v.effective_date <= d && (v.end_date === null || v.end_date >= d))
    .sort((a, b) => b.effective_date.localeCompare(a.effective_date))[0] || null;
}

export function getRatePivot(onDate?: string, filters?: { category?: string; is_active?: boolean | string }): { items: RateItem[]; tiers: RateTier[]; matrix: Record<string, Record<string, { rate: number | null; status: string | null; pending_rate: number | null; pending_effective: string | null; value_id: string | null }>> } {
  const d = onDate || today();
  const activeTiers = rate_tiers.filter(t => t.is_active);
  let items = rate_items.slice();
  if (filters?.category) items = items.filter(i => i.category === filters.category);
  if (filters?.is_active !== undefined) items = items.filter(i => i.is_active === (filters.is_active === 'true' || filters.is_active === true));

  const matrix: Record<string, Record<string, { rate: number | null; status: string | null; pending_rate: number | null; pending_effective: string | null; value_id: string | null }>> = {};
  items.forEach(item => {
    matrix[item.id] = {};
    activeTiers.forEach(tier => {
      const active = getEffectiveRate(tier.id, item.id, d);
      const pending = rate_values.find(v => v.tier_id === tier.id && v.rate_item_id === item.id && v.status === 'pending_approval');
      matrix[item.id][tier.id] = { rate: active ? active.rate : null, status: active ? 'active' : null, pending_rate: pending ? pending.rate : null, pending_effective: pending ? pending.effective_date : null, value_id: active ? active.id : null };
    });
  });
  return { items, tiers: activeTiers, matrix };
}

export function createRateValue(data: { tier_id: string; rate_item_id: string; rate: number; effective_date?: string; end_date?: string | null; notes?: string }): RateValue {
  const tier = rate_tiers.find(t => t.id === data.tier_id);
  if (!tier) throw new Error('Tier not found');
  const item = rate_items.find(i => i.id === data.rate_item_id);
  if (!item) throw new Error('Rate item not found');
  const needsApproval = tier.requires_approval;
  const val: RateValue = { id: uuid(), tier_id: data.tier_id, rate_item_id: data.rate_item_id, rate: data.rate, effective_date: data.effective_date || today(), end_date: data.end_date || null, status: needsApproval ? 'pending_approval' : 'active', approved_by: needsApproval ? null : 'admin', approved_at: needsApproval ? null : now(), created_by: 'admin', created_at: now(), updated_at: now() };
  rate_values.push(val);
  const label = `${item.category} / ${item.specification} - ${tier.name}`;
  addRateAudit('rate_value', val.id, label, needsApproval ? 'update_requested' : 'created', 'admin', { rate: val.rate, effective_date: val.effective_date });
  if (needsApproval) {
    const existing = getEffectiveRate(data.tier_id, data.rate_item_id, data.effective_date);
    rate_approvals.push({ id: uuid(), rate_value_id: val.id, rate_item_id: data.rate_item_id, item_label: `${item.category} / ${item.specification}`, tier_name: tier.name, old_rate: existing ? existing.rate : null, new_rate: val.rate, effective_date: val.effective_date || today(), status: 'pending', requested_by: 'admin', requested_at: now(), reviewed_by: null, reviewed_at: null, notes: data.notes || '' });
  }
  return val;
}

export function deleteRateValue(id: string): void {
  const val = rate_values.find(v => v.id === id);
  if (!val) throw new Error('Rate value not found');
  rate_values = rate_values.filter(v => v.id !== id);
  addRateAudit('rate_value', id, 'rate value', 'deleted', 'admin', {});
}

// ── Approvals ─────────────────────────────────────────────────────────────────
export function getAllRateApprovals(filters?: { status?: string }): RateApproval[] {
  let r = rate_approvals.slice();
  if (filters?.status) r = r.filter(a => a.status === filters.status);
  return r.sort((a, b) => b.requested_at.localeCompare(a.requested_at));
}

export function reviewRateApproval(id: string, status: 'approved' | 'rejected', reviewer: string, notes?: string): RateApproval {
  const appr = rate_approvals.find(a => a.id === id);
  if (!appr) throw new Error('Approval not found');
  if (appr.status !== 'pending') throw new Error('Approval already reviewed');
  appr.status = status; appr.reviewed_by = reviewer; appr.reviewed_at = now();
  if (notes) appr.notes = notes;
  const valIdx = rate_values.findIndex(v => v.id === appr.rate_value_id);
  if (valIdx >= 0) {
    rate_values[valIdx].status = status === 'approved' ? 'active' : 'rejected';
    rate_values[valIdx].approved_by = status === 'approved' ? reviewer : null;
    rate_values[valIdx].approved_at = status === 'approved' ? now() : null;
    rate_values[valIdx].updated_at = now();
  }
  addRateAudit('rate_value', appr.rate_value_id, `${appr.item_label} - ${appr.tier_name}`, status === 'approved' ? 'approved' : 'rejected', reviewer, { old_rate: appr.old_rate, new_rate: appr.new_rate });
  return appr;
}

export function getRateAuditLog(filters?: { entity?: string }): RateAuditEntry[] {
  let r = rate_audit_log.slice();
  if (filters?.entity) r = r.filter(e => e.entity === filters.entity);
  return r.sort((a, b) => b.changed_at.localeCompare(a.changed_at));
}
