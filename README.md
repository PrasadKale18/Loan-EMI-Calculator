# `<loan-emi-calculator>` — React Web Component

A framework-agnostic, Shadow DOM-encapsulated **Loan EMI Calculator** built with **React 19 + TypeScript**. It can be embedded in any HTML page as a standard `<loan-emi-calculator>` Custom Element or imported directly as a `<LoanEmiCalculator />` React component.

## What Makes This Implementation Stand Out

- **True Standards-Compliant Web Component (`<loan-emi-calculator>`)**: Mounts React inside an open **Shadow DOM** with scoped CSS (`calculator.css?inline`), reactive `observedAttributes` (`currency`, `amount`, `rate`, `tenure`, `tenure-unit`, `theme`), and `emi-change` `CustomEvent` dispatching (`bubbles: true, composed: true`).
- **Prepayment "What-If" Simulator**: Optional extra monthly payment control that compares accelerated vs. baseline amortization to show exact **Interest Saved** and **Months Saved**.
- **Edge-Case Safe Financial Engine**: Handles `0%` promotional interest rates cleanly (without `0/0` `NaN`), supports `Years` / `Months` unit conversion, and validates empty, negative, out-of-range, and fractional-month inputs with `aria-invalid` + `role="alert"` feedback.
- **Zero Heavy Chart Dependencies**: Lightweight custom SVG Principal-vs-Interest donut chart, plus a collapsible **Yearly / Monthly Amortization Schedule** with **1-click CSV export** and **Copy Summary**.
- **Multi-Currency & Themeable**: Locale-aware formatting for `USD`, `INR`, `EUR`, and `GBP` plus Light/Dark themes.

## Quick Start

```bash
npm install
npm run dev
```

### Run Unit & Component Tests

```bash
npm test
```

### Build Host App & Standalone Web Component Bundle

```bash
npm run build       # Type-checks and builds the interactive host showcase (dist/)
npm run build:wc    # Builds standalone ES & UMD Web Component bundles (dist-wc/)
```

## Embedding as a Web Component

```html
<script type="module" src="./dist-wc/loan-emi-calculator.es.js"></script>

<loan-emi-calculator
  currency="USD"
  amount="250000"
  rate="6.5"
  tenure="20"
  tenure-unit="years"
  theme="light"
></loan-emi-calculator>

<script>
  document
    .querySelector('loan-emi-calculator')
    .addEventListener('emi-change', (e) => {
      console.log('EMI update:', e.detail);
    });
</script>
```

## Supported Attributes & Events

| Attribute | Values | Default | Description |
| --- | --- | --- | --- |
| `currency` | `USD` \| `INR` \| `EUR` \| `GBP` | `USD` | Currency symbol, locale formatting, and loan presets |
| `amount` | Number | Currency default | Initial principal loan amount |
| `rate` | Number (`0`–`45`) | `6.5` | Annual interest rate (%) |
| `tenure` | Number | `20` | Loan duration in `tenure-unit` |
| `tenure-unit` | `years` \| `months` | `years` | Unit for the `tenure` attribute |
| `theme` | `light` \| `dark` | `light` | Shadow DOM color theme |

**Event:** `emi-change` — Fires whenever inputs or validation state change with `{ valid, currency, amount, rate, tenureMonths, extraMonthlyPayment, result, errors }` in `event.detail`.
