export type TenureUnit = 'years' | 'months';
export type CurrencyCode = 'USD' | 'INR' | 'EUR' | 'GBP';
export type ThemeMode = 'light' | 'dark';

export interface LoanInputs {
  amount: string;
  rate: string;
  tenure: string;
  tenureUnit: TenureUnit;
  extraMonthlyPayment: string;
}

export interface ValidationErrors {
  amount?: string;
  rate?: string;
  tenure?: string;
  extraMonthlyPayment?: string;
}

export interface AmortizationRow {
  month: number;
  openingBalance: number;
  emi: number;
  principal: number;
  interest: number;
  extraPayment: number;
  closingBalance: number;
}

export interface YearlySummaryRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  extraPaid: number;
  endingBalance: number;
}

export interface EmiCalculationResult {
  monthlyEmi: number;
  baseTotalInterest: number;
  baseTotalPayment: number;
  actualTotalInterest: number;
  actualTotalPayment: number;
  interestSaved: number;
  monthsSaved: number;
  totalMonths: number;
  actualMonths: number;
  principalRatio: number;
  interestRatio: number;
  schedule: AmortizationRow[];
  yearlySummary: YearlySummaryRow[];
}

export interface EmiChangeDetail {
  valid: boolean;
  currency: CurrencyCode;
  amount: number | null;
  rate: number | null;
  tenureMonths: number | null;
  extraMonthlyPayment: number;
  result: EmiCalculationResult | null;
  errors: ValidationErrors;
}

export interface LoanPreset {
  id: string;
  label: string;
  amount: number;
  rate: number;
  tenureYears: number;
}
