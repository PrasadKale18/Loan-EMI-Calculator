# Loan EMI Calculator (`<loan-emi-calculator>`)

A lightweight Loan EMI Calculator packaged as a Shadow DOM Web Component using React 19 and TypeScript.

## Features

- Inputs for loan amount, annual interest rate, and tenure (Years / Months toggle) with range sliders and validation
- Monthly EMI, total interest, total payable amount, and an SVG principal-vs-interest breakdown chart
- Optional extra monthly prepayment simulator showing interest and months saved
- Yearly and monthly amortization schedule with CSV export
- Multi-currency formatting (`INR`, `USD`, `EUR`, `GBP`) and Light / Dark themes
- Works both as a `<loan-emi-calculator>` HTML custom element (with `emi-change` events) and as a `<LoanEmiCalculator />` React component

## Running Locally

```bash
npm install
npm run dev
```

## Scripts

```bash
npm test         # Run unit and component tests (Vitest)
npm run build    # Type-check and build the app (dist/)
npm run build:wc # Build standalone ES & UMD web component bundles (dist-wc/)
```

## Web Component Usage

```html
<script type="module" src="./dist-wc/loan-emi-calculator.es.js"></script>

<loan-emi-calculator
  currency="INR"
  amount="2500000"
  rate="8.5"
  tenure="20"
  tenure-unit="years"
  theme="light"
></loan-emi-calculator>

<script>
  document
    .querySelector('loan-emi-calculator')
    .addEventListener('emi-change', (e) => {
      console.log(e.detail);
    });
</script>
```

| Attribute | Values | Default |
| --- | --- | --- |
| `currency` | `USD` \| `INR` \| `EUR` \| `GBP` | `USD` |
| `amount` | Number | Currency default |
| `rate` | Number (`0`–`45`) | `6.5` |
| `tenure` | Number | `20` |
| `tenure-unit` | `years` \| `months` | `years` |
| `theme` | `light` \| `dark` | `light` |
