export interface FinancialReports {
  totalRevenue: number;
  totalCostOfGoodsSold: number;
  grossProfit: number;
  profitMarginPercentage: string;
  totalTaxCollected: number;
  totalSalesCount: number;
  totalFiadoDebt: number;
  topProducts: Array<{
    name: string;
    quantity: number;
    revenue: number;
    margin: number;
  }>;
  dailySalesTrend: Array<{
    date: string;
    total: number;
    count: number;
  }>;
  debtors: Array<{
    id: string;
    name: string;
    document: string | null;
    creditLimit: number;
    currentDebt: number;
  }>;
}

export interface Supplier {
  id: string;
  nit_or_id: string;
  company_name: string;
  contact_name: string | null;
  phone: string;
  email: string | null;
  visit_days: string | null;
  payment_terms_days: number;
}

export interface PurchaseItem {
  id: string;
  invoiceNumber: string;
  supplier: string;
  totalCost: number;
  status: string;
  receivedAt: string;
  receivedBy: string;
  itemCount: number;
  items: Array<{
    product: string;
    quantity: number;
    unitCost: number;
    totalCost: number;
  }>;
}

export interface Employee {
  id: string;
  document_number: string;
  full_name: string;
  position: string;
  phone: string;
  hire_date: string;
  emergency_contact: string | null;
  is_active: boolean;
}

export interface CustomerRequest {
  id: string;
  ticket_code: string;
  customer_name: string;
  customer_contact: string;
  request_type: 'PETICION' | 'QUEJA' | 'RECLAMO' | 'SUGERENCIA';
  description: string;
  status: 'RECIBIDA' | 'EN_GESTION' | 'RESUELTA' | 'CERRADA';
  resolution_notes: string | null;
  created_at: string;
  users: {
    full_name: string;
    username: string;
  };
}
