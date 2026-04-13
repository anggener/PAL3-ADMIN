export type NodeType = 'category' | 'subcategory' | 'classification' | 'specification';
export type DataType = 'text' | 'number' | 'dropdown' | 'boolean' | 'date';

export interface CategoryNode {
  id: string;
  parent_id: string | null;
  name: string;
  code: string;
  type: NodeType;
  description: string | null;
  require_photo: boolean;
  require_signature: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
  children: CategoryNode[];
}

export interface AttributeOption {
  id: string;
  attribute_id: string;
  label: string;
  value: string;
  display_order: number;
  is_active: boolean;
}

export interface Attribute {
  id: string;
  name: string;
  code: string;
  data_type: DataType;
  is_required: boolean;
  is_active: boolean;
  display_order: number;
  placeholder: string | null;
  validation_min: number | null;
  validation_max: number | null;
  validation_regex: string | null;
  created_at: string;
  updated_at: string;
  options?: AttributeOption[];
}

export interface Binding {
  id: string;
  category_id: string;
  attribute_id: string;
  is_required: boolean;
  display_order: number;
  created_at: string;
  inherited: boolean;
  inherited_from: string | null;
  attribute: Attribute;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  attribute_name: string;
  changed_by: string;
  details: string;
}

export interface Toast {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}
