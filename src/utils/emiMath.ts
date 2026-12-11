import type {
  AmortizationRow,
  CurrencyCode,
  EmiCalculationResult,
  LoanInputs,
  LoanPreset,
  TenureUnit,
  ValidationErrors,
  YearlySummaryRow,
} from '../types/emi';

export interface CurrencyConfig {
  code: CurrencyCode;
  locale: string;
  symbol: string;
  minAmount: number;
  maxAmount: number;
  stepAmount: number;
  defaultAmount: number;
  defaultExtraStep: number;
  presets: LoanPreset[];
}

export const CURRENCY_CONFIGS: Record<CurrencyCode, CurrencyConfig> = {
  USD: {
    code: 'USD',
    locale: 'en-US',
    symbol: '$',
    minAmount: 500,
    maxAmount: 5_000_000,
    stepAmount: 500,
    defaultAmount: 250_000,
    defaultExtraStep: 50,
    presets: [
      { id: 'home', label: 'Home', amount: 350_000, rate: 6.5, tenureYears: 30 },
      { id: 'auto', label: 'Auto', amount: 32_000, rate: 5.9, tenureYears: 5 },
      { id: 'personal', label: 'Personal', amount: 15_000, rate: 10.5, tenureYears: 3 },
      { id: 'student', label: 'Education', amount: 45_000, rate: 5.2, tenureYears: 10 },
    ],
  },
  INR: {
    code: 'INR',
    locale: 'en-IN',
    symbol: '₹',
    minAmount: 10_000,
    maxAmount: 100_000_000,
    stepAmount: 10_000,
    defaultAmount: 2_500_000,
    defaultExtraStep: 1_000,
    presets: [
      { id: 'home', label: 'Home', amount: 5_000_000, rate: 8.5, tenureYears: 20 },
      { id: 'auto', label: 'Car', amount: 900_000, rate: 9.1, tenureYears: 5 },
      { id: 'personal', label: 'Personal', amount: 400_000, rate: 12.2, tenureYears: 3 },
      { id: 'student', label: 'Education', amount: 1_200_000, rate: 9.5, tenureYears: 8 },
    ],
  },
  EUR: {
    code: 'EUR',
    locale: 'de-DE',
    symbol: '€',
    minAmount: 500,
    maxAmount: 5_000_000,
    stepAmount: 500,
    defaultAmount: 200_000,
    defaultExtraStep: 50,
    presets: [
      { id: 'home', label: 'Home', amount: 280_000, rate: 3.9, tenureYears: 25 },
      { id: 'auto', label: 'Auto', amount: 28_000, rate: 4.8, tenureYears: 5 },
      { id: 'personal', label: 'Personal', amount: 12_000, rate: 7.4, tenureYears: 3 },
      { id: 'student', label: 'Education', amount: 30_000, rate: 3.5, tenureYears: 10 },
    ],
  },
  GBP: {
    code: 'GBP',
    locale: 'en-GB',
    symbol: '£',
    minAmount: 500,
    maxAmount: 5_000_000,
    stepAmount: 500,
    defaultAmount: 220_000,
    defaultExtraStep: 50,
    presets: [
      { id: 'home', label: 'Mortgage', amount: 300_000, rate: 4.8, tenureYears: 25 },
      { id: 'auto', label: 'Auto', amount: 24_000, rate: 6.2, tenureYears: 4 },
      { id: 'personal', label: 'Personal', amount: 10_000, rate: 8.9, tenureYears: 3 },
      { id: 'student', label: 'Education', amount: 35_000, rate: 5.5, tenureYears: 10 },
    ],
  },
};

export const RATE_MIN = 0;
export const RATE_MAX = 45;
export const TENURE_MIN_MONTHS = 1;
export const TENURE_MAX_MONTHS = 480; // 40 years

export function formatCurrency(
  value: number,
  currency: CurrencyCode,
  options?: { compact?: boolean; decimals?: number },
): string {
  const cfg = CURRENCY_CONFIGS[currency];
  const safeVal = Number.isFinite(value) ? value : 0;

  if (options?.compact) {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.code,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(safeVal);
  }

  const decimals = options?.decimals ?? 0;
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.code,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeVal);
}

export function toTenureMonths(value: number, unit: TenureUnit): number {
  return unit === 'years' ? Math.round(value * 12) : Math.round(value);
}

export function parsePositiveNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return parsed;
}

export function validateLoanInputs(
  inputs: LoanInputs,
  currency: CurrencyCode,
): { valid: boolean; errors: ValidationErrors; tenureMonths: number | null } {
  const cfg = CURRENCY_CONFIGS[currency];
  const errors: ValidationErrors = {};

  // Validate loan amount
  const amount = parsePositiveNumber(inputs.amount);
  if (inputs.amount.trim() === '') {
    errors.amount = 'Loan amount is required.';
  } else if (amount === null) {
    errors.amount = 'Enter a valid numeric loan amount.';
  } else if (amount < cfg.minAmount) {
    errors.amount = `Minimum loan amount is ${formatCurrency(cfg.minAmount, currency)}.`;
  } else if (amount > cfg.maxAmount) {
    errors.amount = `Maximum loan amount is ${formatCurrency(cfg.maxAmount, currency)}.`;
  }

  // Validate interest rate (0% is valid for interest-free financing)
  const rate = parsePositiveNumber(inputs.rate);
  if (inputs.rate.trim() === '') {
    errors.rate = 'Annual interest rate is required.';
  } else if (rate === null) {
    errors.rate = 'Enter a valid numeric interest rate.';
  } else if (rate < RATE_MIN) {
    errors.rate = 'Interest rate cannot be negative.';
  } else if (rate > RATE_MAX) {
    errors.rate = `Interest rate cannot exceed ${RATE_MAX}%.`;
  }

  // Validate tenure
  const tenureRaw = parsePositiveNumber(inputs.tenure);
  let tenureMonths: number | null = null;
  if (inputs.tenure.trim() === '') {
    errors.tenure = 'Loan tenure is required.';
  } else if (tenureRaw === null) {
    errors.tenure = 'Enter a valid numeric tenure.';
  } else if (tenureRaw <= 0) {
    errors.tenure = 'Tenure must be greater than zero.';
  } else if (inputs.tenureUnit === 'months' && !Number.isInteger(tenureRaw)) {
    errors.tenure = 'Tenure in months must be a whole number.';
  } else {
    const computedMonths = toTenureMonths(tenureRaw, inputs.tenureUnit);
    if (computedMonths < TENURE_MIN_MONTHS) {
      errors.tenure = 'Minimum tenure is 1 month.';
    } else if (computedMonths > TENURE_MAX_MONTHS) {
      errors.tenure =
        inputs.tenureUnit === 'years'
          ? `Maximum tenure is ${TENURE_MAX_MONTHS / 12} years.`
          : `Maximum tenure is ${TENURE_MAX_MONTHS} months.`;
    } else {
      tenureMonths = computedMonths;
    }
  }

  // Validate optional extra monthly prepayment
  const extraRaw = inputs.extraMonthlyPayment.trim();
  if (extraRaw !== '') {
    const extra = Number(extraRaw);
    if (!Number.isFinite(extra)) {
      errors.extraMonthlyPayment = 'Enter a valid numeric prepayment amount.';
    } else if (extra < 0) {
      errors.extraMonthlyPayment = 'Extra monthly payment cannot be negative.';
    } else if (amount !== null && extra > amount) {
      errors.extraMonthlyPayment = 'Extra payment cannot exceed the loan principal.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    tenureMonths,
  };
}

function simulateSchedule(
  principal: number,
  monthlyRate: number,
  monthlyEmi: number,
  totalMonths: number,
  extraMonthlyPayment: number,
): AmortizationRow[] {
  const rows: AmortizationRow[] = [];
  let balance = principal;

  for (let month = 1; month <= totalMonths && balance > 0.005; month++) {
    const openingBalance = balance;
    const interest = monthlyRate === 0 ? 0 : openingBalance * monthlyRate;
    const basePrincipal = Math.min(openingBalance, Math.max(0, monthlyEmi - interest));
    const remainingAfterBase = Math.max(0, openingBalance - basePrincipal);
    const extraPayment = Math.min(remainingAfterBase, extraMonthlyPayment);
    const totalPrincipalPaid = basePrincipal + extraPayment;
    const closingBalance = Math.max(0, openingBalance - totalPrincipalPaid);

    rows.push({
      month,
      openingBalance,
      emi: basePrincipal + interest,
      principal: basePrincipal,
      interest,
      extraPayment,
      closingBalance,
    });

    balance = closingBalance;
  }

  return rows;
}

function buildYearlySummary(schedule: AmortizationRow[]): YearlySummaryRow[] {
  const years = new Map<number, YearlySummaryRow>();

  for (const row of schedule) {
    const year = Math.ceil(row.month / 12);
    const existing = years.get(year) ?? {
      year,
      principalPaid: 0,
      interestPaid: 0,
      extraPaid: 0,
      endingBalance: row.closingBalance,
    };

    existing.principalPaid += row.principal;
    existing.interestPaid += row.interest;
    existing.extraPaid += row.extraPayment;
    existing.endingBalance = row.closingBalance;
    years.set(year, existing);
  }

  return Array.from(years.values());
}

/**
 * Calculates reducing-balance loan EMI, total interest, optional prepayment savings,
 * and full monthly + yearly amortization schedules.
 */
export function calculateEmi(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
  extraMonthlyPayment = 0,
): EmiCalculationResult {
  const safePrincipal = Math.max(0, principal);
  const safeMonths = Math.max(1, Math.round(tenureMonths));
  const safeExtra = Math.max(0, extraMonthlyPayment);
  const monthlyRate = annualRatePercent / 12 / 100;

  let monthlyEmi: number;
  if (monthlyRate === 0) {
    monthlyEmi = safePrincipal / safeMonths;
  } else {
    const factor = Math.pow(1 + monthlyRate, safeMonths);
    monthlyEmi = (safePrincipal * monthlyRate * factor) / (factor - 1);
  }

  const baseSchedule = simulateSchedule(safePrincipal, monthlyRate, monthlyEmi, safeMonths, 0);
  const baseTotalInterest = baseSchedule.reduce((sum, r) => sum + r.interest, 0);
  const baseTotalPayment = safePrincipal + baseTotalInterest;

  const actualSchedule =
    safeExtra > 0
      ? simulateSchedule(safePrincipal, monthlyRate, monthlyEmi, safeMonths, safeExtra)
      : baseSchedule;

  const actualTotalInterest = actualSchedule.reduce((sum, r) => sum + r.interest, 0);
  const actualTotalPayment = safePrincipal + actualTotalInterest;
  const interestSaved = Math.max(0, baseTotalInterest - actualTotalInterest);
  const monthsSaved = Math.max(0, baseSchedule.length - actualSchedule.length);

  const denominator = actualTotalPayment > 0 ? actualTotalPayment : 1;
  const principalRatio = (safePrincipal / denominator) * 100;
  const interestRatio = 100 - principalRatio;

  return {
    monthlyEmi,
    baseTotalInterest,
    baseTotalPayment,
    actualTotalInterest,
    actualTotalPayment,
    interestSaved,
    monthsSaved,
    totalMonths: safeMonths,
    actualMonths: actualSchedule.length,
    principalRatio,
    interestRatio,
    schedule: actualSchedule,
    yearlySummary: buildYearlySummary(actualSchedule),
  };
}
