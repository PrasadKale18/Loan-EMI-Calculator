import { useEffect, useRef, useState } from 'react';
import type { CurrencyCode, EmiChangeDetail, ThemeMode } from './types/emi';
import { formatCurrency } from './utils/emiMath';

export function App() {
  const wcRef = useRef<HTMLElement | null>(null);
  const [hostCurrency, setHostCurrency] = useState<CurrencyCode>('USD');
  const [hostTheme, setHostTheme] = useState<ThemeMode>('light');
  const [hostAmount, setHostAmount] = useState<number>(250000);
  const [hostRate, setHostRate] = useState<number>(6.5);
  const [hostTenure, setHostTenure] = useState<number>(20);
  const [lastEvent, setLastEvent] = useState<EmiChangeDetail | null>(null);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  useEffect(() => {
    const el = wcRef.current;
    if (!el) return;

    const handleChange = (event: Event) => {
      const customEvent = event as CustomEvent<EmiChangeDetail>;
      setLastEvent(customEvent.detail);
    };

    el.addEventListener('emi-change', handleChange);
    return () => el.removeEventListener('emi-change', handleChange);
  }, []);

  const applyScenario = (
    currency: CurrencyCode,
    amount: number,
    rate: number,
    tenure: number,
    theme: ThemeMode,
  ) => {
    setHostCurrency(currency);
    setHostAmount(amount);
    setHostRate(rate);
    setHostTenure(tenure);
    setHostTheme(theme);
  };

  const embedSnippet = `<script type="module" src="./loan-emi-calculator.es.js"></script>\n<loan-emi-calculator\n  currency="${hostCurrency}"\n  amount="${hostAmount}"\n  rate="${hostRate}"\n  tenure="${hostTenure}"\n  theme="${hostTheme}"\n></loan-emi-calculator>`;

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(embedSnippet);
      setCopiedSnippet(true);
      window.setTimeout(() => setCopiedSnippet(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const eventPreview = lastEvent
    ? {
        valid: lastEvent.valid,
        currency: lastEvent.currency,
        amount: lastEvent.amount,
        rate: lastEvent.rate,
        tenureMonths: lastEvent.tenureMonths,
        extraMonthlyPayment: lastEvent.extraMonthlyPayment,
        monthlyEmi: lastEvent.result
          ? formatCurrency(lastEvent.result.monthlyEmi, lastEvent.currency, { decimals: 2 })
          : null,
        totalInterest: lastEvent.result
          ? formatCurrency(lastEvent.result.actualTotalInterest, lastEvent.currency)
          : null,
        interestSaved: lastEvent.result
          ? formatCurrency(lastEvent.result.interestSaved, lastEvent.currency)
          : null,
        errors: lastEvent.errors,
      }
    : null;

  return (
    <main className="host-page">
      <header className="host-header">
        <div>
          <span className="host-kicker">Custom Element &lt;loan-emi-calculator&gt;</span>
          <h1 className="host-h1">Portable Loan EMI Web Component</h1>
          <p className="host-lead">
            Built with React 19 inside an isolated Shadow DOM. Supports reactive HTML attributes,
            live validation, a prepayment savings simulator, and exportable amortization schedules.
          </p>
        </div>
        <div className="host-pill-row">
          <span className="host-chip">Shadow DOM Encapsulated</span>
          <span className="host-chip">Zero Chart Dependencies</span>
          <span className="host-chip">CustomEvent: emi-change</span>
        </div>
      </header>

      {/* Actual standards-compliant Custom Element rendered in Shadow DOM */}
      <loan-emi-calculator
        ref={wcRef}
        currency={hostCurrency}
        amount={hostAmount}
        rate={hostRate}
        tenure={hostTenure}
        tenure-unit="years"
        theme={hostTheme}
      />

      {/* Host Integration Inspector */}
      <section className="host-inspector" aria-label="Web Component Host Inspector">
        <div className="host-card">
          <h2 className="host-card-title">Host Attribute Controls &amp; Embed</h2>
          <p className="host-card-sub">
            Test external attribute updates from any host page into the Shadow DOM element.
          </p>
          <div className="host-controls">
            <button
              type="button"
              className="host-btn"
              onClick={() => applyScenario('USD', 350000, 6.4, 30, 'light')}
            >
              US Home Loan (Light)
            </button>
            <button
              type="button"
              className="host-btn"
              onClick={() => applyScenario('INR', 5000000, 8.5, 20, 'light')}
            >
              India Home Loan (INR)
            </button>
            <button
              type="button"
              className="host-btn"
              onClick={() => applyScenario('EUR', 200000, 0, 15, 'dark')}
            >
              0% Promo Home (Dark)
            </button>
            <button
              type="button"
              className="host-btn"
              onClick={copySnippet}
            >
              {copiedSnippet ? 'Copied HTML!' : 'Copy Embed Tag'}
            </button>
          </div>
          <pre className="host-code">{embedSnippet}</pre>
        </div>

        <div className="host-card">
          <h2 className="host-card-title">Live CustomEvent Stream (emi-change)</h2>
          <p className="host-card-sub">
            Listening via <code>element.addEventListener(&apos;emi-change&apos;, ...)</code> across Shadow DOM.
          </p>
          <pre className="host-code">
            {eventPreview ? JSON.stringify(eventPreview, null, 2) : 'Waiting for emi-change event...'}
          </pre>
        </div>
      </section>
    </main>
  );
}
