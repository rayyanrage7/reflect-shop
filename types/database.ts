export type UserRole = 'admin' | 'staff';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DeviceCondition {
  id: string;
  name: string;
  is_default: boolean;
  created_at: string;
}

export type ExtraChargesServiceType = 'Display' | 'Battery' | 'Back panel' | 'General service' | 'Custom' | 'None';

export type InventoryStatus = 'Available' | 'Sold';

export interface InventoryItem {
  id: string;
  serial_number: string;
  model_name: string;
  ram_storage: string;
  imei: string | null;
  condition: string;
  purchase_price: number;
  expected_selling_price: number;
  extra_charges: number;
  extra_charges_service_type: ExtraChargesServiceType | null;
  extra_charges_remarks: string | null;
  seller_name: string;
  seller_phone: string;
  alternate_phone: string | null;
  purchase_date: string;
  status: InventoryStatus;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PurchaseRecord {
  id: string;
  inventory_id: string | null;
  serial_number: string;
  imei: string | null;
  model_name: string;
  ram_storage: string;
  condition: string;
  purchase_price: number;
  extra_charges: number;
  extra_charges_service_type: string | null;
  extra_charges_remarks: string | null;
  seller_name: string;
  seller_phone: string;
  alternate_phone: string | null;
  purchase_date: string;
  created_by?: string | null;
  created_at: string;
}

export type PaymentMethod = 'Cash' | 'Card' | 'UPI' | 'Bank Transfer';

export interface SaleRecord {
  id: string;
  invoice_number: string;
  inventory_id: string;
  serial_number: string;
  model_name: string;
  imei: string | null;
  sale_price: number;
  purchase_cost: number;
  extra_cost: number;
  net_profit: number;
  payment_method: PaymentMethod;
  customer_name: string;
  customer_phone: string;
  alternate_phone: string | null;
  sale_date: string;
  notes: string | null;
  created_by?: string | null;
  created_at: string;
}

export type ServiceJobStatus =
  | 'Created'
  | 'Pending'
  | 'In Repair'
  | 'Hold'
  | 'Completed'
  | 'Delivered'
  | 'Reopened'
  | 'Cancelled';

export interface ServiceJob {
  id: string;
  service_number: string;
  customer_name: string;
  primary_phone: string;
  alternate_phone: string | null;
  device_brand_model: string;
  imei: string | null;
  repair_issue: string;
  technician_notes: string | null;
  estimated_cost: number;
  final_cost: number;
  advance_payment: number;
  remaining_balance: number;
  date_received: string;
  expected_delivery_date: string | null;
  actual_delivery_date: string | null;
  status: ServiceJobStatus;
  created_by?: string | null;
  updated_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ServiceStatusHistory {
  id: string;
  service_job_id: string;
  previous_status: ServiceJobStatus | null;
  new_status: ServiceJobStatus;
  notes: string | null;
  changed_by?: string | null;
  created_at: string;
}

export interface CustomerTrackingView {
  service_number: string;
  device_brand_model: string;
  date_received: string;
  repair_issue: string;
  status: ServiceJobStatus;
  expected_delivery_date: string | null;
  advance_payment: number;
  final_cost: number;
  remaining_balance: number;
  updated_at: string;
  status_history: {
    status: ServiceJobStatus;
    created_at: string;
    notes?: string | null;
  }[];
}

export interface DashboardMetrics {
  totalInventoryCount: number;
  availableCount: number;
  soldCount: number;
  totalInventoryPurchaseValue: number;
  recentSales: SaleRecord[];
  recentPurchases: PurchaseRecord[];
  activeRepairsCount: number;
  pendingDeliveriesCount: number;
}
