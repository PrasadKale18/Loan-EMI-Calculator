import { StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LoanEmiCalculator } from './components/LoanEmiCalculator';
import calculatorStyles from './styles/calculator.css?inline';
import type { CurrencyCode, EmiChangeDetail, TenureUnit, ThemeMode } from './types/emi';

const SUPPORTED_CURRENCIES: CurrencyCode[] = ['USD', 'INR', 'EUR', 'GBP'];

function parseNumberAttr(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseCurrencyAttr(value: string | null): CurrencyCode {
  if (!value) return 'USD';
  const upper = value.toUpperCase() as CurrencyCode;
  return SUPPORTED_CURRENCIES.includes(upper) ? upper : 'USD';
}

export class LoanEmiCalculatorElement extends HTMLElement {
  private root: Root | null = null;

  static get observedAttributes() {
    return ['currency', 'amount', 'rate', 'tenure', 'tenure-unit', 'theme'];
  }

  connectedCallback() {
    if (!this.shadowRoot) {
      const shadow = this.attachShadow({ mode: 'open' });

      const styleEl = document.createElement('style');
      styleEl.textContent = calculatorStyles;
      shadow.appendChild(styleEl);

      const container = document.createElement('div');
      shadow.appendChild(container);
      this.root = createRoot(container);
    }

    this.renderComponent();
  }

  attributeChangedCallback() {
    this.renderComponent();
  }

  disconnectedCallback() {
    this.root?.unmount();
    this.root = null;
  }

  private handleEmiChange = (detail: EmiChangeDetail) => {
    this.dispatchEvent(
      new CustomEvent<EmiChangeDetail>('emi-change', {
        detail,
        bubbles: true,
        composed: true,
      }),
    );
  };

  private renderComponent() {
    if (!this.root) return;

    const currency = parseCurrencyAttr(this.getAttribute('currency'));
    const defaultAmount = parseNumberAttr(this.getAttribute('amount'));
    const defaultRate = parseNumberAttr(this.getAttribute('rate')) ?? 6.5;
    const defaultTenure = parseNumberAttr(this.getAttribute('tenure')) ?? 20;
    const defaultTenureUnit: TenureUnit =
      this.getAttribute('tenure-unit') === 'months' ? 'months' : 'years';
    const theme: ThemeMode = this.getAttribute('theme') === 'dark' ? 'dark' : 'light';

    this.root.render(
      <StrictMode>
        <LoanEmiCalculator
          currency={currency}
          defaultAmount={defaultAmount}
          defaultRate={defaultRate}
          defaultTenure={defaultTenure}
          defaultTenureUnit={defaultTenureUnit}
          theme={theme}
          onEmiChange={this.handleEmiChange}
        />
      </StrictMode>,
    );
  }
}

if (typeof window !== 'undefined' && !customElements.get('loan-emi-calculator')) {
  customElements.define('loan-emi-calculator', LoanEmiCalculatorElement);
}

export { LoanEmiCalculator };
export type { CurrencyCode, EmiChangeDetail, TenureUnit, ThemeMode };
