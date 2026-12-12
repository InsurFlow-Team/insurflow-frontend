
export type RepairOrderStatus =
  | "AUTHORIZED"
  | "IN_REPAIR"
  | "SUPPLEMENT_REQUESTED"
  | "READY"
  | "DELIVERED"
  | "CANCELLED";

export interface Garage {
  id: string;
  name: string;
  city: string;
  phone: string;
}

export interface StatusHistoryEntry {
  status: RepairOrderStatus;
  at: string;
  by?: string | null;
  notes?: string | null;
}

export interface RepairOrder {
  orderNumber: string;
  status: RepairOrderStatus;
  garage: Garage;
  authorizedAmount?: number;
  deductibleToCollect?: number;
  repairTotal?: number;
  notes?: string | null;
  statusHistory: StatusHistoryEntry[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRepairOrderPayload {
  garageId: string;
  notes?: string;
}

export interface UpdateRepairOrderStatusPayload {
  status: RepairOrderStatus;
  notes?: string;
}

export type PaymentStatus = "UNPAID" | "PARTIALLY_PAID" | "PAID";

export interface PaymentEntry {
  paymentNumber: string;
  type: "PAYMENT" | "REVERSAL" | string;
  amount: number;
  category?: string | null;
  payeeType?: string | null;
  payeeName?: string | null;
  garageId?: string | null;
  currency?: string | null;
  method?: string | null;
  reference?: string | null;
  paidAt?: string | null;
  reversesPaymentNumber?: string | null;
  reason?: string | null;
  recordedBy?: string | null;
  recordedAt?: string | null;
}

export interface ClaimPaymentSummary {
  entries: PaymentEntry[];
  paidTotals: { indemnity: number; expense: number };
  approved: number | null;
  remaining: number | null;
  paymentStatus: PaymentStatus;
}

export interface CloseClaimPayload {
  closingNotes: string;
}

export interface CloseClaimResult {
  id: string;
  claimNumber: string;
  status: "CLOSED";
  closedBy: string;
  closedAt: string;
  closingNotes: string | null;
}

export type RepairStageKey = RepairOrderStatus;
export type GarageInfo = Garage;
export type ClaimRepairTracking = RepairOrder;
