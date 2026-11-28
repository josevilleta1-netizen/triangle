export interface CashRegister {
  id: string;
  name: string;
  branch_name: string;
  is_active: boolean;
}

export interface CashMovement {
  id: string;
  type: 'VENTA_EFECTIVO' | 'INGRESO_MANUAL' | 'EGRESO_MANUAL' | 'PAGO_SERVICIO' | 'RETIRO_SEGURIDAD';
  amount: number;
  reason: string;
  user: string;
  createdAt: string;
}

export interface ActiveCashSession {
  id: string;
  cashRegister: {
    id: string;
    name: string;
    branch: string;
  };
  cashier: {
    id: string;
    fullName: string;
    username: string;
  };
  openingTime: string;
  closingTime: string | null;
  status: 'OPEN' | 'CLOSED' | 'AUDITED';
  initialCash: number;
  currentCashInDrawer: number;
  cashSalesTotal: number;
  manualCashIn: number;
  manualCashOut: number;
  totalElectronic: number;
  electronicBreakdown: Record<string, number>;
  totalSalesVolume: number;
  totalTransactions: number;
  finalExpected: number | null;
  finalCounted: number | null;
  discrepancy: number | null;
  notes: string | null;
  movements: CashMovement[];
  sales: Array<{
    id: string;
    saleNumber: string;
    total: number;
    createdAt: string;
    customer: string;
    payments: Array<{ method: string; amount: number }>;
  }>;
}

export interface CashCloseResult {
  id: string;
  cashRegister: string;
  cashier: string;
  openingTime: string;
  closingTime: string;
  initialCash: number;
  cashSalesTotal: number;
  electronicSalesTotal: number;
  manualCashIn: number;
  manualCashOut: number;
  expectedCash: number;
  countedCash: number;
  discrepancy: number;
  discrepancyStatus: 'EXACTO' | 'SOBRANTE' | 'FALTANTE';
  status: string;
  notes: string | null;
}
