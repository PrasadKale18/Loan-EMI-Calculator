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

function parseTenureUnitAttr(value: string | null): TenureUnit {
  return value === 'months' ? 'months' : 'years';
}

function parseThemeAttr(value: string | null): ThemeMode {
  return value === 'dark' ? 'dark' : 'light';
}

export class LoanEmiCalculatorElement extends HTMLElement {
  private root: Root | null = null;
  private mountPoint: HTMLDivElement | null = null;

  static get observedAttributes() {
    return ['currency', 'amount', 'rate', 'tenure', 'tenure-unit', 'theme'];
  }

  connectedCallback() {
    if (!this.shadowRoot) {
      const shadow = this.attachShadow({ mode: 'open' });

      const styleEl = document.createElement('style');
      styleEl.textContent = calculatorStyles;
      shadow.appendChild(styleEl);

      this.mountPoint = document.createElement('div');
      shadow.appendChild(this.mountPoint);
      this.root = createRoot(this.mountPoint);
    }

    this.renderComponent();
  }

  attributeChangedCallback() {
    this.renderComponent();
  }

  disconnectedCallback() {
    if (this.root) {
      this.root.unmount();
      this.root = null;
    }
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
    const defaultTenureUnit = parseTenureUnitAttr(this.getAttribute('tenure-unit'));
    const theme = parseThemeAttr(this.getAttribute('theme'));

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

export function registerLoanEmiCalculator(tagName = 'loan-emi-calculator') {
  if (typeof window !== 'undefined' && 'customElements' in window) {
    if (!customElements.get(tagName)) {
      customElements.define(tagName, LoanEmiCalculatorElement);
    }
  }
}

registerLoanEmiCalculator();

export { LoanEmiCalculator };
export type { CurrencyCode, EmiChangeDetail, TenureUnit, ThemeMode };
