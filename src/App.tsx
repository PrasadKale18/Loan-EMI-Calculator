export function App() {
  return (
    <main className="host-page">
      <header className="host-header">
        <h1 className="host-h1">
          Home Loan <span className="host-h1-accent">EMI Calculator</span>
        </h1>
        <div className="host-title-bar" aria-hidden="true" />
      </header>

      <loan-emi-calculator
        currency="INR"
        amount={2500000}
        rate={8.5}
        tenure={20}
        tenure-unit="years"
        theme="light"
      />
    </main>
  );
}
