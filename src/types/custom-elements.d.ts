import type { DetailedHTMLProps, HTMLAttributes } from 'react';

export interface LoanEmiCalculatorAttributes extends HTMLAttributes<HTMLElement> {
  currency?: 'USD' | 'INR' | 'EUR' | 'GBP';
  amount?: string | number;
  rate?: string | number;
  tenure?: string | number;
  'tenure-unit'?: 'years' | 'months';
  theme?: 'light' | 'dark';
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'loan-emi-calculator': DetailedHTMLProps<LoanEmiCalculatorAttributes, HTMLElement>;
    }
  }
}
