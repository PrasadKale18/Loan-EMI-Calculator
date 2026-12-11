import { useEffect, useId, useMemo, useState } from 'react';
import type {
  CurrencyCode,
  EmiChangeDetail,
  LoanInputs,
  TenureUnit,
  ThemeMode,
} from '../types/emi';
import {
  CURRENCY_CONFIGS,
  RATE_MAX,
  RATE_MIN,
  TENURE_MAX_MONTHS,
  calculateEmi,
  formatCurrency,
  parsePositiveNumber,
  validateLoanInputs,
} from '../utils/emiMath';
import { DonutChart } from './DonutChart';
import { ScheduleView } from './ScheduleView';

export interface LoanEmiCalculatorProps {
  currency?: CurrencyCode;
  defaultAmount?: number;
  defaultRate?: number;
  defaultTenure?: number;
  defaultTenureUnit?: TenureUnit;
  theme?: ThemeMode;
  allowThemeToggle?: boolean;
  allowCurrencySwitch?: boolean;
  onEmiChange?: (detail: EmiChangeDetail) => void;
}

export function LoanEmiCalculator({
  currency: propCurrency = 'USD',
  defaultAmount,
  defaultRate = 6.5,
  defaultTenure = 20,
  defaultTenureUnit = 'years',
  theme: propTheme = 'light',
  allowThemeToggle = true,
  allowCurrencySwitch = true,
  onEmiChange,
}: LoanEmiCalculatorProps) {
  const uid = useId();
  const [currency, setCurrency] = useState<CurrencyCode>(propCurrency);
  const [theme, setTheme] = useState<ThemeMode>(propTheme);

  const initialCfg = CURRENCY_CONFIGS[propCurrency];
  const [inputs, setInputs] = useState<LoanInputs>(() => ({
    amount: String(defaultAmount ?? initialCfg.defaultAmount),
    rate: String(defaultRate),
    tenure: String(defaultTenure),
    tenureUnit: defaultTenureUnit,
    extraMonthlyPayment: '0',
  }));

  const [showPrepayment, setShowPrepayment] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activePreset, setActivePreset] = useState<string | null>('home');

  // Sync external Web Component attributes / React props when they change
  useEffect(() => {
    setCurrency(propCurrency);
    if (defaultAmount === undefined) {
      setInputs((prev) => ({
        ...prev,
        amount: String(CURRENCY_CONFIGS[propCurrency].defaultAmount),
      }));
    }
  }, [propCurrency, defaultAmount]);

  useEffect(() => {
    setTheme(propTheme);
  }, [propTheme]);

  useEffect(() => {
    if (defaultAmount !== undefined) {
      setInputs((prev) => ({ ...prev, amount: String(defaultAmount) }));
    }
  }, [defaultAmount]);

  useEffect(() => {
    setInputs((prev) => ({ ...prev, rate: String(defaultRate) }));
  }, [defaultRate]);

  useEffect(() => {
    setInputs((prev) => ({
      ...prev,
      tenure: String(defaultTenure),
      tenureUnit: defaultTenureUnit,
    }));
  }, [defaultTenure, defaultTenureUnit]);

  const cfg = CURRENCY_CONFIGS[currency];

  const validation = useMemo(
    () => validateLoanInputs(inputs, currency),
    [inputs, currency],
  );

  const calculation = useMemo(() => {
    if (!validation.valid || validation.tenureMonths === null) return null;
    const amount = parsePositiveNumber(inputs.amount)!;
    const rate = parsePositiveNumber(inputs.rate)!;
    const extra = parsePositiveNumber(inputs.extraMonthlyPayment) ?? 0;
    return calculateEmi(amount, rate, validation.tenureMonths, extra);
  }, [inputs, validation]);

  useEffect(() => {
    if (!onEmiChange) return;
    onEmiChange({
      valid: validation.valid,
      currency,
      amount: parsePositiveNumber(inputs.amount),
      rate: parsePositiveNumber(inputs.rate),
      tenureMonths: validation.tenureMonths,
      extraMonthlyPayment: parsePositiveNumber(inputs.extraMonthlyPayment) ?? 0,
      result: calculation,
      errors: validation.errors,
    });
  }, [validation, currency, inputs, calculation, onEmiChange]);

  const updateField = (field: keyof LoanInputs, value: string) => {
    setActivePreset(null);
    setInputs((prev) => ({ ...prev, [field]: value }));
  };

  const handleTenureUnitChange = (nextUnit: TenureUnit) => {
    if (nextUnit === inputs.tenureUnit) return;
    const current = parsePositiveNumber(inputs.tenure);
    let converted = inputs.tenure;

    if (current !== null && current > 0) {
      if (nextUnit === 'months') {
        converted = String(Math.min(TENURE_MAX_MONTHS, Math.max(1, Math.round(current * 12))));
      } else {
        const yrs = current / 12;
        converted = Number.isInteger(yrs) ? String(yrs) : yrs.toFixed(1);
      }
    }

    setActivePreset(null);
    setInputs((prev) => ({
      ...prev,
      tenureUnit: nextUnit,
      tenure: converted,
    }));
  };

  const handlePresetClick = (presetId: string) => {
    const preset = cfg.presets.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePreset(preset.id);
    setInputs({
      amount: String(preset.amount),
      rate: String(preset.rate),
      tenure:
        inputs.tenureUnit === 'years'
          ? String(preset.tenureYears)
          : String(preset.tenureYears * 12),
      tenureUnit: inputs.tenureUnit,
      extraMonthlyPayment: '0',
    });
  };

  const handleCurrencyChange = (nextCurrency: CurrencyCode) => {
    const nextCfg = CURRENCY_CONFIGS[nextCurrency];
    const homePreset = nextCfg.presets[0];
    setCurrency(nextCurrency);
    setActivePreset('home');
    setInputs((prev) => ({
      ...prev,
      amount: String(homePreset ? homePreset.amount : nextCfg.defaultAmount),
      rate: String(homePreset ? homePreset.rate : defaultRate),
      tenure: homePreset
        ? prev.tenureUnit === 'years'
          ? String(homePreset.tenureYears)
          : String(homePreset.tenureYears * 12)
        : prev.tenure,
      extraMonthlyPayment: '0',
    }));
  };

  const handleReset = () => {
    setActivePreset('home');
    setInputs({
      amount: String(defaultAmount ?? cfg.defaultAmount),
      rate: String(defaultRate),
      tenure: String(defaultTenure),
      tenureUnit: defaultTenureUnit,
      extraMonthlyPayment: '0',
    });
  };

  const handleCopySummary = async () => {
    if (!calculation) return;
    const amountNum = parsePositiveNumber(inputs.amount) ?? 0;
    const rateNum = parsePositiveNumber(inputs.rate) ?? 0;
    const summary = [
      `Loan Summary (${currency})`,
      `Principal: ${formatCurrency(amountNum, currency)}`,
      `Interest Rate: ${rateNum}% p.a.`,
      `Tenure: ${calculation.actualMonths} months`,
      `Monthly EMI: ${formatCurrency(calculation.monthlyEmi, currency, { decimals: 2 })}`,
      `Total Interest: ${formatCurrency(calculation.actualTotalInterest, currency)}`,
      `Total Payment: ${formatCurrency(calculation.actualTotalPayment, currency)}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts; fail silently
    }
  };

  const amountVal = parsePositiveNumber(inputs.amount) ?? cfg.minAmount;
  const clampedAmount = Math.min(cfg.maxAmount, Math.max(cfg.minAmount, amountVal));

  const rateVal = parsePositiveNumber(inputs.rate) ?? 0;
  const clampedRate = Math.min(RATE_MAX, Math.max(RATE_MIN, rateVal));

  const maxTenureInUnit = inputs.tenureUnit === 'years' ? TENURE_MAX_MONTHS / 12 : TENURE_MAX_MONTHS;
  const tenureVal = parsePositiveNumber(inputs.tenure) ?? 1;
  const clampedTenure = Math.min(maxTenureInUnit, Math.max(1, tenureVal));

  const maxExtra = Math.max(cfg.defaultExtraStep, Math.round(clampedAmount * 0.25));
  const extraVal = parsePositiveNumber(inputs.extraMonthlyPayment) ?? 0;
  const clampedExtra = Math.min(maxExtra, Math.max(0, extraVal));

  const sliderStyle = (val: number, min: number, max: number) => {
    const pct = max > min ? Math.min(100, Math.max(0, ((val - min) / (max - min)) * 100)) : 0;
    return {
      background: `linear-gradient(to right, var(--emi-accent) 0%, var(--emi-accent) ${pct}%, var(--emi-border) ${pct}%, var(--emi-border) 100%)`,
    };
  };

  return (
    <div className="emi-shell" data-theme={theme}>
      {/* Top Bar */}
      <header className="emi-topbar">
        <div className="emi-brand">
          <div className="emi-brand-mark" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <div>
            <h2 className="emi-title">Loan EMI Calculator</h2>
            <p className="emi-subtitle">Reducing-balance EMI, prepayment impact &amp; schedule</p>
          </div>
        </div>

        <div className="emi-topbar-actions">
          <div className="emi-presets" role="group" aria-label="Loan presets">
            {cfg.presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`emi-pill-btn ${activePreset === preset.id ? 'is-active' : ''}`}
                onClick={() => handlePresetClick(preset.id)}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {allowCurrencySwitch && (
            <select
              aria-label="Currency"
              className="emi-select"
              value={currency}
              onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
            >
              <option value="USD">USD ($)</option>
              <option value="INR">INR (₹)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          )}

          {allowThemeToggle && (
            <button
              type="button"
              className="emi-pill-btn"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            >
              {theme === 'light' ? 'Dark' : 'Light'}
            </button>
          )}
        </div>
      </header>

      {/* Main Split Grid */}
      <div className="emi-grid">
        {/* Left: Controls & Validation */}
        <div className="emi-inputs-col">
          {/* Loan Amount */}
          <div className={`emi-field ${validation.errors.amount ? 'has-error' : ''}`}>
            <div className="emi-field-header">
              <label className="emi-label" htmlFor={`${uid}-amount`}>
                Loan Amount
              </label>
              <div className="emi-input-wrap">
                <span className="emi-affix">{cfg.symbol}</span>
                <input
                  id={`${uid}-amount`}
                  type="number"
                  inputMode="decimal"
                  className="emi-num-input"
                  value={inputs.amount}
                  min={cfg.minAmount}
                  max={cfg.maxAmount}
                  step={cfg.stepAmount}
                  aria-invalid={Boolean(validation.errors.amount)}
                  aria-describedby={validation.errors.amount ? `${uid}-amount-err` : undefined}
                  onChange={(e) => updateField('amount', e.target.value)}
                />
              </div>
            </div>
            <input
              type="range"
              aria-label="Loan Amount Slider"
              className="emi-slider"
              min={cfg.minAmount}
              max={cfg.maxAmount}
              step={cfg.stepAmount}
              value={clampedAmount}
              style={sliderStyle(clampedAmount, cfg.minAmount, cfg.maxAmount)}
              onChange={(e) => updateField('amount', e.target.value)}
            />
            <div className="emi-range-meta">
              <span>{formatCurrency(cfg.minAmount, currency, { compact: true })}</span>
              <span>{formatCurrency(cfg.maxAmount, currency, { compact: true })}</span>
            </div>
            {validation.errors.amount && (
              <p id={`${uid}-amount-err`} className="emi-error" role="alert">
                {validation.errors.amount}
              </p>
            )}
          </div>

          {/* Annual Interest Rate */}
          <div className={`emi-field ${validation.errors.rate ? 'has-error' : ''}`}>
            <div className="emi-field-header">
              <label className="emi-label" htmlFor={`${uid}-rate`}>
                Interest Rate (p.a.)
              </label>
              <div className="emi-input-wrap">
                <input
                  id={`${uid}-rate`}
                  type="number"
                  inputMode="decimal"
                  className="emi-num-input"
                  value={inputs.rate}
                  min={RATE_MIN}
                  max={RATE_MAX}
                  step={0.1}
                  aria-invalid={Boolean(validation.errors.rate)}
                  aria-describedby={validation.errors.rate ? `${uid}-rate-err` : undefined}
                  onChange={(e) => updateField('rate', e.target.value)}
                />
                <span className="emi-affix">%</span>
              </div>
            </div>
            <input
              type="range"
              aria-label="Interest Rate Slider"
              className="emi-slider"
              min={RATE_MIN}
              max={RATE_MAX}
              step={0.1}
              value={clampedRate}
              style={sliderStyle(clampedRate, RATE_MIN, RATE_MAX)}
              onChange={(e) => updateField('rate', e.target.value)}
            />
            <div className="emi-range-meta">
              <span>0%</span>
              <span>{RATE_MAX}%</span>
            </div>
            {validation.errors.rate && (
              <p id={`${uid}-rate-err`} className="emi-error" role="alert">
                {validation.errors.rate}
              </p>
            )}
          </div>

          {/* Loan Tenure */}
          <div className={`emi-field ${validation.errors.tenure ? 'has-error' : ''}`}>
            <div className="emi-field-header">
              <label className="emi-label" htmlFor={`${uid}-tenure`}>
                Loan Tenure
              </label>
              <div className="emi-tenure-controls">
                <div className="emi-segmented" role="group" aria-label="Tenure unit">
                  <button
                    type="button"
                    className={inputs.tenureUnit === 'years' ? 'is-active' : ''}
                    onClick={() => handleTenureUnitChange('years')}
                  >
                    Yr
                  </button>
                  <button
                    type="button"
                    className={inputs.tenureUnit === 'months' ? 'is-active' : ''}
                    onClick={() => handleTenureUnitChange('months')}
                  >
                    Mo
                  </button>
                </div>
                <div className="emi-input-wrap" style={{ minWidth: '104px' }}>
                  <input
                    id={`${uid}-tenure`}
                    type="number"
                    inputMode="decimal"
                    className="emi-num-input"
                    value={inputs.tenure}
                    min={1}
                    max={maxTenureInUnit}
                    step={inputs.tenureUnit === 'years' ? 0.5 : 1}
                    aria-invalid={Boolean(validation.errors.tenure)}
                    aria-describedby={validation.errors.tenure ? `${uid}-tenure-err` : undefined}
                    onChange={(e) => updateField('tenure', e.target.value)}
                  />
                  <span className="emi-affix">{inputs.tenureUnit === 'years' ? 'yr' : 'mo'}</span>
                </div>
              </div>
            </div>
            <input
              type="range"
              aria-label="Loan Tenure Slider"
              className="emi-slider"
              min={1}
              max={maxTenureInUnit}
              step={1}
              value={clampedTenure}
              style={sliderStyle(clampedTenure, 1, maxTenureInUnit)}
              onChange={(e) => updateField('tenure', e.target.value)}
            />
            <div className="emi-range-meta">
              <span>1 {inputs.tenureUnit === 'years' ? 'yr' : 'mo'}</span>
              <span>
                {maxTenureInUnit} {inputs.tenureUnit === 'years' ? 'yrs' : 'mos'}
              </span>
            </div>
            {validation.errors.tenure && (
              <p id={`${uid}-tenure-err`} className="emi-error" role="alert">
                {validation.errors.tenure}
              </p>
            )}
          </div>

          {/* Prepayment Accelerator */}
          <div className={`emi-prepay-card ${validation.errors.extraMonthlyPayment ? 'has-error' : ''}`}>
            <button
              type="button"
              className="emi-prepay-toggle"
              aria-expanded={showPrepayment}
              onClick={() => setShowPrepayment((prev) => !prev)}
            >
              <span className="emi-prepay-title">
                Prepayment Simulator
                <span className="emi-badge">What-If</span>
              </span>
              <span className="emi-affix">{showPrepayment ? 'Hide' : 'Try it'}</span>
            </button>

            {showPrepayment && (
              <div className="emi-prepay-body">
                <div className="emi-field-header">
                  <label className="emi-label" htmlFor={`${uid}-extra`}>
                    Extra Monthly Payment
                  </label>
                  <div className="emi-input-wrap">
                    <span className="emi-affix">{cfg.symbol}</span>
                    <input
                      id={`${uid}-extra`}
                      type="number"
                      inputMode="decimal"
                      className="emi-num-input"
                      value={inputs.extraMonthlyPayment}
                      min={0}
                      max={maxExtra}
                      step={cfg.defaultExtraStep}
                      aria-invalid={Boolean(validation.errors.extraMonthlyPayment)}
                      onChange={(e) => updateField('extraMonthlyPayment', e.target.value)}
                    />
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Extra Monthly Payment Slider"
                  className="emi-slider"
                  min={0}
                  max={maxExtra}
                  step={cfg.defaultExtraStep}
                  value={clampedExtra}
                  style={sliderStyle(clampedExtra, 0, maxExtra)}
                  onChange={(e) => updateField('extraMonthlyPayment', e.target.value)}
                />
                {validation.errors.extraMonthlyPayment && (
                  <p className="emi-error" role="alert">
                    {validation.errors.extraMonthlyPayment}
                  </p>
                )}

                {calculation && calculation.interestSaved > 0 && (
                  <div className="emi-savings-banner" role="status">
                    <span>
                      Interest saved: {formatCurrency(calculation.interestSaved, currency)}
                    </span>
                    <span>
                      Time saved: {calculation.monthsSaved}{' '}
                      {calculation.monthsSaved === 1 ? 'month' : 'months'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Output Summary & Donut Breakdown */}
        <div className="emi-results-col" aria-live="polite">
          {calculation ? (
            <>
              <div className="emi-hero">
                <div className="emi-hero-label">Monthly EMI</div>
                <div className="emi-hero-value" data-testid="monthly-emi">
                  {formatCurrency(calculation.monthlyEmi, currency, { decimals: 2 })}
                </div>
                <div className="emi-hero-note">
                  {extraVal > 0
                    ? `With +${formatCurrency(extraVal, currency)}/mo extra, paid off in ${calculation.actualMonths} mos (vs ${calculation.totalMonths} mos)`
                    : `Fixed monthly installment over ${calculation.totalMonths} ${calculation.totalMonths === 1 ? 'month' : 'months'}`}
                </div>
              </div>

              <div className="emi-chart-row">
                <DonutChart
                  principalRatio={calculation.principalRatio}
                  interestRatio={calculation.interestRatio}
                />
                <div className="emi-legend">
                  <div className="emi-legend-item">
                    <span className="emi-legend-left">
                      <span className="emi-dot emi-dot--principal" />
                      Principal ({calculation.principalRatio.toFixed(1)}%)
                    </span>
                    <span className="emi-legend-val">
                      {formatCurrency(parsePositiveNumber(inputs.amount) ?? 0, currency)}
                    </span>
                  </div>
                  <div className="emi-legend-item">
                    <span className="emi-legend-left">
                      <span className="emi-dot emi-dot--interest" />
                      Interest ({calculation.interestRatio.toFixed(1)}%)
                    </span>
                    <span className="emi-legend-val" data-testid="total-interest">
                      {formatCurrency(calculation.actualTotalInterest, currency)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="emi-stats-grid">
                <div className="emi-stat-card">
                  <div className="emi-stat-label">Total Interest</div>
                  <div className="emi-stat-value emi-stat-value--interest">
                    {formatCurrency(calculation.actualTotalInterest, currency)}
                  </div>
                </div>
                <div className="emi-stat-card">
                  <div className="emi-stat-label">Total Payable</div>
                  <div className="emi-stat-value" data-testid="total-payment">
                    {formatCurrency(calculation.actualTotalPayment, currency)}
                  </div>
                </div>
                <div className="emi-stat-card">
                  <div className="emi-stat-label">Principal Amount</div>
                  <div className="emi-stat-value">
                    {formatCurrency(parsePositiveNumber(inputs.amount) ?? 0, currency)}
                  </div>
                </div>
                <div className="emi-stat-card">
                  <div className="emi-stat-label">Payoff Duration</div>
                  <div className="emi-stat-value">
                    {calculation.actualMonths} {calculation.actualMonths === 1 ? 'mo' : 'mos'}
                  </div>
                </div>
              </div>

              <div className="emi-actions-bar">
                <button
                  type="button"
                  className="emi-btn emi-btn--primary"
                  onClick={() => setShowSchedule((prev) => !prev)}
                >
                  {showSchedule ? 'Hide Schedule' : 'View Schedule'}
                </button>
                <button type="button" className="emi-btn" onClick={handleCopySummary}>
                  {copied ? 'Copied!' : 'Copy Summary'}
                </button>
                <button type="button" className="emi-btn" onClick={handleReset}>
                  Reset
                </button>
              </div>
            </>
          ) : (
            <div className="emi-hero-invalid" role="status">
              Fix the highlighted input fields on the left to calculate your monthly EMI and total
              interest.
            </div>
          )}
        </div>
      </div>

      {/* Expandable Amortization Schedule */}
      {calculation && showSchedule && <ScheduleView result={calculation} currency={currency} />}
    </div>
  );
}
