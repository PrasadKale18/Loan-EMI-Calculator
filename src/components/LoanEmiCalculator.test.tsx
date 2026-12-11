import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LoanEmiCalculator } from './LoanEmiCalculator';
import '../web-component';

describe('LoanEmiCalculator', () => {
  it('renders monthly EMI and total interest for default values', () => {
    render(<LoanEmiCalculator currency="USD" defaultAmount={100000} defaultRate={12} defaultTenure={1} />);
    expect(screen.getByTestId('monthly-emi')).toHaveTextContent('$8,884.88');
    expect(screen.getByTestId('total-interest')).toHaveTextContent('$6,619');
  });

  it('shows accessible validation errors and hides invalid calculations', () => {
    const onEmiChange = vi.fn();
    render(<LoanEmiCalculator onEmiChange={onEmiChange} />);

    const amountInput = screen.getByLabelText('Loan Amount');
    fireEvent.change(amountInput, { target: { value: '10' } });

    expect(screen.getByRole('alert')).toHaveTextContent(/minimum loan amount/i);
    expect(screen.queryByTestId('monthly-emi')).not.toBeInTheDocument();

    const lastCall = onEmiChange.mock.calls.at(-1)?.[0];
    expect(lastCall?.valid).toBe(false);
  });

  it('registers the <loan-emi-calculator> custom element in Shadow DOM', () => {
    expect(customElements.get('loan-emi-calculator')).toBeDefined();
    const el = document.createElement('loan-emi-calculator');
    el.setAttribute('currency', 'USD');
    el.setAttribute('amount', '50000');
    el.setAttribute('rate', '8');
    el.setAttribute('tenure', '5');

    act(() => {
      document.body.appendChild(el);
    });
    expect(el.shadowRoot).not.toBeNull();
    expect(el.shadowRoot?.textContent).toContain('Loan EMI Calculator');

    act(() => {
      el.remove();
    });
  });
});
