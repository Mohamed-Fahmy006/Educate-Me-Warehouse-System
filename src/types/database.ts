export type UserRole = 'manager' | 'inventory_officer' | 'staff';

export type ItemCategory = 'consumable' | 'durable_asset';

export type ItemCondition = 'new' | 'used_good' | 'used_fair' | 'damaged';

export type LoanStatus = 'pending' | 'approved' | 'rejected' | 'returned' | 'overdue';

export type AuditFrequency = 'monthly' | 'quarterly';

export type AuditStatus = 'in_progress' | 'completed';

export type GuidelineScope =
  | 'warehouse'
  | 'facility'
  | 'handling'
  | 'safety'
  | 'audit'
  | 'loan_policy';

export type GuidelinePriority = 'info' | 'important' | 'critical';

export type PhysicalPropertyTag =
  | 'fragile'
  | 'heavy'
  | 'temperature_sensitive'
  | 'optical'
  | 'battery_operated';

export interface Warehouse {
  id: string;
  name: string;
  code: 'ASW' | 'CAI-MD' | 'DMT';
  city: string;
  address: string | null;
  is_active: boolean;
  created_at: string;
}

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  department: string;
  warehouse_id: string | null;
  is_active: boolean;
  password_set?: boolean;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  warehouse_id: string;
  name: string;
  description: string | null;
  category: ItemCategory;
  quantity_total: number;
  quantity_available: number;
  min_threshold: number;
  color: string | null;
  physical_properties: PhysicalPropertyTag[];
  condition: ItemCondition;
  is_reusable: boolean;
  storage_location: string;
  photo_url: string | null;
  item_guidelines: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoanRequestItem {
  id: string;
  loan_request_id: string;
  item_id: string;
  quantity_requested: number;
  quantity_issued: number;
  return_condition: ItemCondition | null;
  is_reusable_on_return: boolean | null;
}

export interface LoanRequest {
  id: string;
  warehouse_id: string;
  borrower_id: string;
  borrower_name: string;
  project_name: string;
  project_manager: string;
  loan_duration_days: number;
  requested_date: string;
  expected_return_date: string;
  actual_return_date: string | null;
  status: LoanStatus;
  approved_by: string | null;
  rejection_reason: string | null;
  notes: string | null;
  sop_acknowledged: boolean;
  created_at: string;
  items: LoanRequestItem[];
}

export interface AuditItem {
  id: string;
  audit_id: string;
  item_id: string;
  system_quantity: number;
  physical_quantity: number;
  discrepancy: number;
  recorded_condition: ItemCondition;
  action_required: string | null;
}

export interface InventoryAudit {
  id: string;
  warehouse_id: string;
  audit_period: string;
  frequency: AuditFrequency;
  conducted_by: string;
  audit_date: string;
  status: AuditStatus;
  signed_off_by: string | null;
  signed_off_at: string | null;
  summary_notes: string | null;
  items: AuditItem[];
}

export interface FacilityGuideline {
  id: string;
  warehouse_id: string | null;
  scope: GuidelineScope;
  title: string;
  content: string;
  severity_or_priority: GuidelinePriority;
  requires_acknowledgment: boolean;
  updated_by: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_name?: string;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
}
