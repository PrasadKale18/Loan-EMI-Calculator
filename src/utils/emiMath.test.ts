import { describe, expect, it } from 'vitest';
import { calculateEmi, validateLoanInputs } from './emiMath';

describe('calculateEmi', () => {
  it('computes accurate monthly EMI and total interest for standard reducing-balance loan', () => {
    const result = calculateEmi(100_000, 12, 12);
    expect(result.monthlyEmi).toBeCloseTo(8884.88, 2);
    expect(result.actualTotalInterest).toBeCloseTo(6618.55, 2);
    expect(result.actualTotalPayment).toBeCloseTo(106618.55, 2);
    expect(result.schedule).toHaveLength(12);
    expect(result.schedule[11].closingBalance).toBeCloseTo(0, 2);
  });

  it('handles 0% interest rate without NaN or division by zero', () => {
    const result = calculateEmi(24_000, 0, 24);
    expect(result.monthlyEmi).toBeCloseTo(1000, 2);
    expect(result.actualTotalInterest).toBe(0);
    expect(result.actualTotalPayment).toBeCloseTo(24_000, 2);
    expect(result.principalRatio).toBeCloseTo(100, 4);
  });

  it('calculates interest and months saved when extra monthly prepayment is added', () => {
    const result = calculateEmi(250_000, 6.5, 240, 300);
    expect(result.interestSaved).toBeGreaterThan(30_000);
    expect(result.monthsSaved).toBeGreaterThan(35);
    expect(result.actualMonths).toBeLessThan(240);
  });
});

describe('validateLoanInputs', () => {
  it('accepts valid USD inputs including 0% rate', () => {
    const validation = validateLoanInputs(
      {
        amount: '25000',
        rate: '0',
        tenure: '36',
        tenureUnit: 'months',
        extraMonthlyPayment: '100',
      },
      'USD',
    );
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual({});
    expect(validation.tenureMonths).toBe(36);
  });

  it('rejects empty, out-of-range, and fractional-month values', () => {
    const validation = validateLoanInputs(
      {
        amount: '100',
        rate: '-2',
        tenure: '12.5',
        tenureUnit: 'months',
        extraMonthlyPayment: '-50',
      },
      'USD',
    );
    expect(validation.valid).toBe(false);
    expect(validation.errors.amount).toBeDefined();
    expect(validation.errors.rate).toBeDefined();
    expect(validation.errors.tenure).toBeDefined();
    expect(validation.errors.extraMonthlyPayment).toBeDefined();
  });
});
