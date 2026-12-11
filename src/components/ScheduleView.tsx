import { useState } from 'react';
import type { CurrencyCode, EmiCalculationResult } from '../types/emi';
import { formatCurrency } from '../utils/emiMath';

interface ScheduleViewProps {
  result: EmiCalculationResult;
  currency: CurrencyCode;
}

export function ScheduleView({ result, currency }: ScheduleViewProps) {
  const [granularity, setGranularity] = useState<'yearly' | 'monthly'>('yearly');

  const exportCsv = () => {
    const header = ['Month', 'Opening Balance', 'EMI', 'Principal', 'Interest', 'Extra Payment', 'Closing Balance'];
    const lines = [
      header.join(','),
      ...result.schedule.map((row) =>
        [
          row.month,
          row.openingBalance.toFixed(2),
          row.emi.toFixed(2),
          row.principal.toFixed(2),
          row.interest.toFixed(2),
          row.extraPayment.toFixed(2),
          row.closingBalance.toFixed(2),
        ].join(','),
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `emi-amortization-${currency.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="emi-schedule" aria-label="Amortization Schedule">
      <div className="emi-schedule-header">
        <h3 className="emi-schedule-title">
          Amortization Breakdown ({result.actualMonths}{' '}
          {result.actualMonths === 1 ? 'month' : 'months'})
        </h3>
        <div className="emi-topbar-actions">
          <div className="emi-segmented" role="tablist" aria-label="Schedule granularity">
            <button
              type="button"
              role="tab"
              aria-selected={granularity === 'yearly'}
              className={granularity === 'yearly' ? 'is-active' : ''}
              onClick={() => setGranularity('yearly')}
            >
              Yearly
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={granularity === 'monthly'}
              className={granularity === 'monthly' ? 'is-active' : ''}
              onClick={() => setGranularity('monthly')}
            >
              Monthly
            </button>
          </div>
          <button type="button" className="emi-btn" onClick={exportCsv}>
            Export CSV
          </button>
        </div>
      </div>

      <div className="emi-table-wrap">
        <table className="emi-table">
          <thead>
            {granularity === 'yearly' ? (
              <tr>
                <th>Year</th>
                <th>Principal</th>
                <th>Interest</th>
                <th>Extra</th>
                <th>Split</th>
                <th>Ending Balance</th>
              </tr>
            ) : (
              <tr>
                <th>Month</th>
                <th>EMI</th>
                <th>Principal</th>
                <th>Interest</th>
                <th>Extra</th>
                <th>Balance</th>
              </tr>
            )}
          </thead>
          <tbody>
            {granularity === 'yearly'
              ? result.yearlySummary.map((row) => {
                  const totalOutflow = row.principalPaid + row.interestPaid;
                  const pShare =
                    totalOutflow > 0 ? (row.principalPaid / totalOutflow) * 100 : 100;
                  return (
                    <tr key={row.year}>
                      <td>Year {row.year}</td>
                      <td>{formatCurrency(row.principalPaid, currency)}</td>
                      <td>{formatCurrency(row.interestPaid, currency)}</td>
                      <td>{formatCurrency(row.extraPaid, currency)}</td>
                      <td>
                        <span
                          className="emi-bar-track"
                          title={`Principal ${pShare.toFixed(0)}%`}
                        >
                          <span
                            className="emi-bar-fill"
                            style={{ width: `${Math.min(100, Math.max(0, pShare))}%` }}
                          />
                        </span>
                      </td>
                      <td>{formatCurrency(row.endingBalance, currency)}</td>
                    </tr>
                  );
                })
              : result.schedule.map((row) => (
                  <tr key={row.month}>
                    <td>Mo {row.month}</td>
                    <td>{formatCurrency(row.emi, currency)}</td>
                    <td>{formatCurrency(row.principal, currency)}</td>
                    <td>{formatCurrency(row.interest, currency)}</td>
                    <td>{formatCurrency(row.extraPayment, currency)}</td>
                    <td>{formatCurrency(row.closingBalance, currency)}</td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
