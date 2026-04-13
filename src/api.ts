// api.ts — in-memory mock, no backend needed
import * as store from './mockStore';

// ── Categories ────────────────────────────────────────────────────────────────
export const fetchTree    = ()                              => Promise.resolve(store.buildTree());
export const createNode   = (data: object)                 => Promise.resolve(store.createNode(data as Parameters<typeof store.createNode>[0]));
export const updateNode   = (id: string, data: object)     => Promise.resolve(store.updateNode(id, data as Parameters<typeof store.updateNode>[1]));
export const deleteNode   = (id: string)                   => Promise.resolve(store.deleteNode(id));
export const toggleNode   = (id: string)                   => Promise.resolve(store.toggleNode(id));

// ── Attributes ────────────────────────────────────────────────────────────────
export const fetchAttributes  = ()                         => Promise.resolve(store.getAllAttributes());
export const createAttribute  = (data: object)             => Promise.resolve(store.createAttribute(data as Parameters<typeof store.createAttribute>[0]));
export const updateAttribute  = (id: string, data: object) => Promise.resolve(store.updateAttribute(id, data as Parameters<typeof store.updateAttribute>[1]));
export const deleteAttribute  = (id: string)               => Promise.resolve(store.deleteAttribute(id));
export const toggleAttribute  = (id: string)               => Promise.resolve(store.toggleAttribute(id));
export const fetchAuditLog    = ()                         => Promise.resolve(store.getAuditLog());

// ── Category Bindings ─────────────────────────────────────────────────────────
export const fetchBindings    = (catId: string)            => Promise.resolve(store.getCategoryAttributes(catId));
export const bindAttribute    = (catId: string, data: object) => Promise.resolve(store.bindAttribute(catId, data as Parameters<typeof store.bindAttribute>[1]));
export const unbindAttribute  = (catId: string, attrId: string) => Promise.resolve(store.unbindAttribute(catId, attrId));
export const reorderBindings  = (catId: string, ordered_ids: string[]) => Promise.resolve(store.reorderBindings(catId, ordered_ids));

// ── Loan Packages ─────────────────────────────────────────────────────────────
export const fetchPackages    = ()                         => Promise.resolve(store.getAllPackages());
export const createPackage    = (data: object)             => Promise.resolve(store.createPackage(data as Parameters<typeof store.createPackage>[0]));
export const updatePackage    = (id: string, data: object) => Promise.resolve(store.updatePackage(id, data as Parameters<typeof store.updatePackage>[1]));
export const deletePackage    = (id: string)               => Promise.resolve(store.deletePackage(id));
export const togglePackage    = (id: string)               => Promise.resolve(store.togglePackage(id));

// ── Product Types ─────────────────────────────────────────────────────────────
export const fetchProductTypes    = (filters?: object)     => Promise.resolve(store.getAllProductTypes(filters as Parameters<typeof store.getAllProductTypes>[0]));
export const fetchProductTypeById = (id: string)           => Promise.resolve(store.getProductTypeById(id));
export const createProductType    = (data: object)         => Promise.resolve(store.createProductType(data as Parameters<typeof store.createProductType>[0]));
export const toggleProductType    = (id: string)           => Promise.resolve(store.toggleProductType(id));
export const fetchPtPackages      = (ptId: string)         => Promise.resolve(store.getPackages(ptId));
export const assignPtPackage      = (ptId: string, pkgId: string) => Promise.resolve(store.assignPackage(ptId, pkgId));
export const unassignPtPackage    = (ptId: string, pkgId: string) => Promise.resolve(store.unassignPackage(ptId, pkgId));
export const fetchEligibility     = (ptId: string)         => Promise.resolve(store.getEligibility(ptId));
export const saveEligibility      = (ptId: string, data: object) => Promise.resolve(store.setEligibility(ptId, data as Parameters<typeof store.setEligibility>[1]));
export const fetchRules           = (ptId: string)         => Promise.resolve(store.getRules(ptId));
export const saveRules            = (ptId: string, data: object) => Promise.resolve(store.setRules(ptId, data as Parameters<typeof store.setRules>[1]));
export const fetchBranches        = (ptId: string)         => Promise.resolve(store.getBranchAssignments(ptId));
export const assignBranch         = (ptId: string, branchId: string) => Promise.resolve(store.assignBranch(ptId, branchId));
export const toggleBranch         = (ptId: string, branchId: string) => Promise.resolve(store.toggleBranchAssignment(ptId, branchId));
export const fetchFeeSchedules    = ()                     => Promise.resolve(store.getAllFeeSchedules());
export const fetchPtAudit         = (ptId: string)         => Promise.resolve(store.getPtAuditLog('product_type', ptId));

// ── Appraisal Rates ───────────────────────────────────────────────────────────
export const fetchRateTiers       = ()                     => Promise.resolve(store.getAllTiers());
export const createRateTier       = (data: object)         => Promise.resolve(store.createTier(data as Parameters<typeof store.createTier>[0]));
export const updateRateTier       = (id: string, data: object) => Promise.resolve(store.updateTier(id, data as Parameters<typeof store.updateTier>[1]));
export const toggleRateTier       = (id: string)           => Promise.resolve(store.toggleTier(id));
export const deleteRateTier       = (id: string)           => Promise.resolve(store.deleteTier(id));
export const fetchRateItems       = (filters?: object)     => Promise.resolve(store.getAllRateItems(filters as Parameters<typeof store.getAllRateItems>[0]));
export const createRateItem       = (data: object)         => Promise.resolve(store.createRateItem(data as Parameters<typeof store.createRateItem>[0]));
export const toggleRateItem       = (id: string)           => Promise.resolve(store.toggleRateItem(id));
export const deleteRateItem       = (id: string)           => Promise.resolve(store.deleteRateItem(id));
export const fetchRatePivot       = (params?: { category?: string; is_active?: boolean }) => Promise.resolve(store.getRatePivot(undefined, params));
export const createRateValue      = (data: object)         => Promise.resolve(store.createRateValue(data as Parameters<typeof store.createRateValue>[0]));
export const deleteRateValue      = (id: string)           => Promise.resolve(store.deleteRateValue(id));
export const fetchRateApprovals   = (filters?: object)     => Promise.resolve(store.getAllRateApprovals(filters as Parameters<typeof store.getAllRateApprovals>[0]));
export const reviewRateApproval   = (id: string, status: 'approved' | 'rejected', reviewer: string, notes?: string) => Promise.resolve(store.reviewRateApproval(id, status, reviewer, notes));
export const fetchRateAuditLog    = (filters?: object)     => Promise.resolve(store.getRateAuditLog(filters as Parameters<typeof store.getRateAuditLog>[0]));
