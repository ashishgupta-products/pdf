import React, { useState, useMemo, useEffect } from 'react';
import { Plus, Trash2, Printer, Copy, Check } from 'lucide-react';

function useCopyFlag() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };
  return { copiedKey, copy };
}

const fmt = (n: number) =>
  Number.isFinite(n) ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00';

/* ---------------- 1. BUSINESS DOCUMENT STUDIO (9 DOCUMENT TYPES) ---------------- */
export type BusinessDocKind =
  | 'receipt'
  | 'quote'
  | 'bill'
  | 'expense'
  | 'packing-slip'
  | 'timesheet'
  | 'purchase-order'
  | 'proforma'
  | 'credit-note';

const DOC_META: Record<
  BusinessDocKind,
  {
    title: string;
    prefix: string;
    fromLabel: string;
    toLabel: string;
    date2Label: string;
    qtyLabel: string;
    rateLabel: string;
    defaultItems: { desc: string; qty: number; rate: number; extra?: string }[];
  }
> = {
  receipt: {
    title: 'PAYMENT RECEIPT',
    prefix: 'RCPT-2026-001',
    fromLabel: 'Issued By',
    toLabel: 'Received From',
    date2Label: 'Payment Method',
    qtyLabel: 'Qty',
    rateLabel: 'Amount',
    defaultItems: [
      { desc: 'Pro Workbench Annual Plan', qty: 1, rate: 240 },
      { desc: 'Onboarding & Setup', qty: 1, rate: 60 },
    ],
  },
  quote: {
    title: 'PRICE QUOTE / ESTIMATE',
    prefix: 'QUO-2026-014',
    fromLabel: 'Prepared By',
    toLabel: 'Prepared For',
    date2Label: 'Valid Until',
    qtyLabel: 'Qty',
    rateLabel: 'Unit Price',
    defaultItems: [
      { desc: 'Design System & UI Audit', qty: 1, rate: 1800 },
      { desc: 'Frontend Implementation (hours)', qty: 20, rate: 95 },
    ],
  },
  bill: {
    title: 'CUSTOMER BILL',
    prefix: 'BILL-2026-08',
    fromLabel: 'Biller',
    toLabel: 'Customer',
    date2Label: 'Due Date',
    qtyLabel: 'Qty',
    rateLabel: 'Rate',
    defaultItems: [
      { desc: 'Monthly Retainer Services', qty: 1, rate: 850 },
      { desc: 'Cloud Hosting Pass-Through', qty: 1, rate: 45 },
    ],
  },
  expense: {
    title: 'EXPENSE REPORT',
    prefix: 'EXP-2026-11',
    fromLabel: 'Employee / Claimant',
    toLabel: 'Department / Approver',
    date2Label: 'Period',
    qtyLabel: 'Count',
    rateLabel: 'Cost',
    defaultItems: [
      { desc: 'Flight — Client Workshop', qty: 1, rate: 420, extra: 'Travel' },
      { desc: 'Hotel (2 nights)', qty: 2, rate: 165, extra: 'Lodging' },
      { desc: 'Team Working Lunch', qty: 1, rate: 78, extra: 'Meals' },
    ],
  },
  'packing-slip': {
    title: 'PACKING SLIP',
    prefix: 'ORD-2026-409',
    fromLabel: 'Ship From',
    toLabel: 'Ship To',
    date2Label: 'Carrier / Tracking',
    qtyLabel: 'Qty Shipped',
    rateLabel: 'Weight (kg)',
    defaultItems: [
      { desc: 'Mechanical Keycap Set — SKU-KC01', qty: 2, rate: 0.45 },
      { desc: 'Braided USB-C Cable — SKU-CB04', qty: 3, rate: 0.12 },
    ],
  },
  timesheet: {
    title: 'TIMESHEET INVOICE',
    prefix: 'TS-2026-019',
    fromLabel: 'Contractor',
    toLabel: 'Client',
    date2Label: 'Billing Period',
    qtyLabel: 'Hours',
    rateLabel: 'Hourly Rate',
    defaultItems: [
      { desc: 'API Architecture & Auth Review', qty: 12.5, rate: 110 },
      { desc: 'UI Component Library Build', qty: 18, rate: 110 },
    ],
  },
  'purchase-order': {
    title: 'PURCHASE ORDER',
    prefix: 'PO-2026-205',
    fromLabel: 'Buyer',
    toLabel: 'Supplier / Vendor',
    date2Label: 'Expected Delivery',
    qtyLabel: 'Qty',
    rateLabel: 'Unit Cost',
    defaultItems: [
      { desc: '27" 4K Reference Monitors', qty: 4, rate: 499 },
      { desc: 'Ergonomic Desk Arms', qty: 4, rate: 89 },
    ],
  },
  proforma: {
    title: 'PROFORMA INVOICE',
    prefix: 'PI-2026-033',
    fromLabel: 'Exporter / Seller',
    toLabel: 'Consignee / Buyer',
    date2Label: 'Incoterms / Validity',
    qtyLabel: 'Qty',
    rateLabel: 'Unit Value',
    defaultItems: [
      { desc: 'Custom Hardware Enclosure (HS 8473.30)', qty: 50, rate: 38 },
      { desc: 'Export Packaging & Documentation', qty: 1, rate: 140 },
    ],
  },
  'credit-note': {
    title: 'CREDIT NOTE',
    prefix: 'CN-2026-004',
    fromLabel: 'Issuer',
    toLabel: 'Customer',
    date2Label: 'Ref. Invoice #',
    qtyLabel: 'Qty',
    rateLabel: 'Credit Amount',
    defaultItems: [
      { desc: 'Returned Item Refund — Order #INV-2026-001', qty: 1, rate: 180 },
      { desc: 'Billing Overcharge Adjustment', qty: 1, rate: 45 },
    ],
  },
};

export const BusinessDocumentStudio: React.FC<{ kind: BusinessDocKind }> = ({ kind }) => {
  const meta = DOC_META[kind];
  const [docNum, setDocNum] = useState(meta.prefix);
  const [from, setFrom] = useState('Jellykit Studio\nSan Francisco, CA');
  const [to, setTo] = useState('Acme Corporation\nNew York, NY');
  const [docDate, setDocDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [extraField, setExtraField] = useState(
    kind === 'receipt'
      ? 'Credit Card (Paid)'
      : kind === 'packing-slip'
        ? 'DHL Express · TRK-902184'
        : kind === 'credit-note'
          ? 'INV-2026-001'
          : kind === 'proforma'
            ? 'FOB · Valid 30 days'
            : new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [currency, setCurrency] = useState('$');
  const [taxPct, setTaxPct] = useState(kind === 'packing-slip' || kind === 'expense' ? 0 : 10);
  const [discountPct, setDiscountPct] = useState(0);
  const [notes, setNotes] = useState(
    kind === 'credit-note'
      ? 'Credit applied toward future invoices or original payment method.'
      : kind === 'packing-slip'
        ? 'Please inspect shipment upon delivery and report discrepancies within 48 hours.'
        : 'Thank you for your business.'
  );
  const [items, setItems] = useState(meta.defaultItems);

  const isPacking = kind === 'packing-slip';
  const subtotal = items.reduce((s, it) => s + it.qty * it.rate, 0);
  const discountAmt = subtotal * (discountPct / 100);
  const taxable = Math.max(0, subtotal - discountAmt);
  const taxAmt = taxable * (taxPct / 100);
  const total = taxable + taxAmt;
  const totalQty = items.reduce((s, it) => s + it.qty, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 no-print text-xs">
        <label className="space-y-1">
          <span className="text-[var(--text-muted)]">Document #</span>
          <input type="text" value={docNum} onChange={(e) => setDocNum(e.target.value)} className="glass-recessed w-full rounded px-3 py-2 font-mono font-semibold" />
        </label>
        <label className="space-y-1">
          <span className="text-[var(--text-muted)]">Date</span>
          <input type="date" value={docDate} onChange={(e) => setDocDate(e.target.value)} className="glass-recessed w-full rounded px-3 py-2 font-mono" />
        </label>
        <label className="space-y-1">
          <span className="text-[var(--text-muted)]">{meta.date2Label}</span>
          <input type="text" value={extraField} onChange={(e) => setExtraField(e.target.value)} className="glass-recessed w-full rounded px-3 py-2 font-mono" />
        </label>
        {!isPacking && (
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">Currency / Tax % / Disc %</span>
            <div className="flex gap-1.5">
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="glass-pill rounded px-2 py-2 font-mono font-bold bg-transparent">
                {['$', '€', '£', '₹'].map((c) => <option key={c} value={c} className="bg-white dark:bg-slate-900">{c}</option>)}
              </select>
              <input type="number" min={0} value={taxPct} onChange={(e) => setTaxPct(Math.max(0, Number(e.target.value)))} className="glass-recessed w-16 rounded px-2 py-2 font-mono text-center" title="Tax %" />
              <input type="number" min={0} max={100} value={discountPct} onChange={(e) => setDiscountPct(Math.max(0, Number(e.target.value)))} className="glass-recessed w-16 rounded px-2 py-2 font-mono text-center" title="Discount %" />
            </div>
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 no-print text-xs">
        <label className="space-y-1">
          <span className="text-[var(--text-muted)]">{meta.fromLabel}</span>
          <textarea rows={2} value={from} onChange={(e) => setFrom(e.target.value)} className="glass-recessed w-full rounded px-3 py-2" />
        </label>
        <label className="space-y-1">
          <span className="text-[var(--text-muted)]">{meta.toLabel}</span>
          <textarea rows={2} value={to} onChange={(e) => setTo(e.target.value)} className="glass-recessed w-full rounded px-3 py-2" />
        </label>
      </div>

      {/* Live Document Sheet */}
      <div className="glass-recessed rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-plate)] pb-4">
          <div>
            <div className="text-lg font-bold tracking-tight text-[var(--text-primary)]">{meta.title}</div>
            <div className="font-mono text-xs text-[var(--accent)] font-semibold">{docNum}</div>
          </div>
          <div className="text-right font-mono text-xs text-[var(--text-secondary)]">
            <div>Date: {docDate}</div>
            <div>{meta.date2Label}: {extraField}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{meta.fromLabel}</div>
            <div className="mt-1 whitespace-pre-line font-semibold text-[var(--text-primary)]">{from}</div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{meta.toLabel}</div>
            <div className="mt-1 whitespace-pre-line font-semibold text-[var(--text-primary)]">{to}</div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-2 font-mono text-[10px] uppercase text-[var(--text-muted)] px-1">
            <span className="col-span-6">Description</span>
            <span className="col-span-2 text-center">{meta.qtyLabel}</span>
            <span className="col-span-3 text-right">{meta.rateLabel}</span>
            <span className="col-span-1 no-print" />
          </div>
          {items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center text-xs">
              <input
                type="text"
                value={item.desc}
                onChange={(e) =>
                  setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, desc: e.target.value } : it)))
                }
                className="col-span-6 glass-panel rounded-md px-3 py-2 focus:outline-none"
              />
              <input
                type="number"
                step="any"
                min={0}
                value={item.qty}
                onChange={(e) =>
                  setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, qty: Math.max(0, Number(e.target.value)) } : it)))
                }
                className="col-span-2 glass-panel rounded-md px-2 py-2 font-mono text-center focus:outline-none"
              />
              <input
                type="number"
                step="any"
                min={0}
                value={item.rate}
                onChange={(e) =>
                  setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, rate: Math.max(0, Number(e.target.value)) } : it)))
                }
                className="col-span-3 glass-panel rounded-md px-2 py-2 font-mono text-right focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                className="col-span-1 flex justify-center text-rose-500 no-print"
                aria-label="Remove line"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[var(--border-plate)] pt-4">
          <div className="space-y-2 flex-1 min-w-[200px]">
            <button
              type="button"
              onClick={() => setItems((prev) => [...prev, { desc: 'New item', qty: 1, rate: isPacking ? 0.5 : 100 }])}
              className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold no-print"
            >
              <Plus className="h-3.5 w-3.5" /> Add Line Item
            </button>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-transparent text-xs text-[var(--text-secondary)] focus:outline-none"
            />
          </div>

          {isPacking ? (
            <div className="text-right font-mono text-xs space-y-0.5">
              <div>Total Items: <strong>{totalQty}</strong></div>
              <div>Total Weight: <strong>{subtotal.toFixed(2)} kg</strong></div>
            </div>
          ) : (
            <div className="text-right font-mono text-xs space-y-1">
              <div className="text-[var(--text-muted)]">Subtotal: {currency}{fmt(subtotal)}</div>
              {discountPct > 0 && (
                <div className="text-[var(--text-muted)]">Discount ({discountPct}%): -{currency}{fmt(discountAmt)}</div>
              )}
              {taxPct > 0 && (
                <div className="text-[var(--text-muted)]">Tax ({taxPct}%): {currency}{fmt(taxAmt)}</div>
              )}
              <div className="text-base font-bold text-[var(--accent)]">
                {kind === 'credit-note' ? 'Total Credit: ' : 'Total: '}
                {currency}{fmt(total)}
              </div>
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => window.print()}
        className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold no-print"
      >
        <Printer className="h-3.5 w-3.5" />
        Print / Save PDF
      </button>
    </div>
  );
};

/* ---------------- 2. BUSINESS & MARKETING CALCULATORS (10 TOOLS) ---------------- */
export type BusinessCalcMode =
  | 'profit-margin'
  | 'markup'
  | 'break-even'
  | 'revenue'
  | 'commission'
  | 'roas'
  | 'conversion'
  | 'ctr'
  | 'cpm'
  | 'cpc';

function getBusinessDefaults(mode: BusinessCalcMode): [number, number, number] {
  const a =
    mode === 'break-even' ? 5000 :
    mode === 'revenue' ? 15000 :
    mode === 'commission' ? 50000 :
    mode === 'roas' ? 12600 :
    mode === 'conversion' ? 4200 :
    mode === 'ctr' || mode === 'cpm' ? 50000 :
    mode === 'cpc' ? 1200 :
    60;
  const b =
    mode === 'markup' ? 40 :
    mode === 'revenue' ? 8 :
    mode === 'commission' ? 10 :
    mode === 'roas' ? 3000 :
    mode === 'conversion' ? 147 :
    mode === 'ctr' ? 1250 :
    mode === 'cpm' ? 350 :
    mode === 'cpc' ? 800 :
    100;
  const c = mode === 'break-even' ? 40 : mode === 'revenue' ? 12 : 0;
  return [a, b, c];
}

export const BusinessMathSuite: React.FC<{ mode: BusinessCalcMode }> = ({ mode }) => {
  const [a, setA] = useState(() => getBusinessDefaults(mode)[0]);
  const [b, setB] = useState(() => getBusinessDefaults(mode)[1]);
  const [c, setC] = useState(() => getBusinessDefaults(mode)[2]);
  const { copiedKey, copy } = useCopyFlag();

  useEffect(() => {
    const [na, nb, nc] = getBusinessDefaults(mode);
    setA(na);
    setB(nb);
    setC(nc);
  }, [mode]);

  const computed = useMemo(() => {
    switch (mode) {
      case 'profit-margin': {
        const profit = b - a;
        const margin = b !== 0 ? (profit / b) * 100 : 0;
        const markup = a !== 0 ? (profit / a) * 100 : 0;
        return {
          labels: ['Cost ($)', 'Selling Price ($)'],
          formula: 'Margin = (Price − Cost) / Price',
          results: [
            { label: 'Gross Profit', val: `$${fmt(profit)}` },
            { label: 'Profit Margin', val: `${margin.toFixed(2)}%` },
            { label: 'Markup %', val: `${markup.toFixed(2)}%` },
          ],
        };
      }
      case 'markup': {
        const price = a * (1 + b / 100);
        const profit = price - a;
        const margin = price !== 0 ? (profit / price) * 100 : 0;
        return {
          labels: ['Cost ($)', 'Markup (%)'],
          formula: 'Price = Cost × (1 + Markup / 100)',
          results: [
            { label: 'Selling Price', val: `$${fmt(price)}` },
            { label: 'Profit per Unit', val: `$${fmt(profit)}` },
            { label: 'Gross Margin', val: `${margin.toFixed(2)}%` },
          ],
        };
      }
      case 'break-even': {
        const contrib = b - c;
        const units = contrib > 0 ? a / contrib : 0;
        const rev = units * b;
        return {
          labels: ['Fixed Costs ($)', 'Price per Unit ($)', 'Variable Cost per Unit ($)'],
          formula: 'Break-even Units = Fixed Costs / (Price − Variable Cost)',
          results: [
            { label: 'Break-even Units', val: contrib > 0 ? `${Math.ceil(units)} (${units.toFixed(2)} exact)` : 'N/A' },
            { label: 'Break-even Revenue', val: `$${fmt(rev)}` },
            { label: 'Contribution Margin / Unit', val: `$${fmt(contrib)}` },
          ],
        };
      }
      case 'revenue': {
        const months = Math.max(1, Math.round(c));
        const g = b / 100;
        let cur = a;
        let cumulative = 0;
        for (let m = 0; m < months; m++) {
          cumulative += cur;
          cur *= 1 + g;
        }
        return {
          labels: ['Starting Monthly Revenue ($)', 'Monthly Growth (%)', 'Months'],
          formula: 'Projected_t = Revenue_0 × (1 + g)^t',
          results: [
            { label: `Month ${months} Revenue`, val: `$${fmt(a * (1 + g) ** months)}` },
            { label: `Cumulative (${months} mo)`, val: `$${fmt(cumulative)}` },
            { label: 'Annualized Run Rate (ARR)', val: `$${fmt(a * (1 + g) ** months * 12)}` },
          ],
        };
      }
      case 'commission': {
        const comm = a * (b / 100);
        return {
          labels: ['Total Sales ($)', 'Commission Rate (%)', 'Base Pay ($)'],
          formula: 'Total Earnings = Base + Sales × Rate',
          results: [
            { label: 'Commission Earned', val: `$${fmt(comm)}` },
            { label: 'Total Earnings', val: `$${fmt(comm + c)}` },
          ],
        };
      }
      case 'roas': {
        const roas = b > 0 ? a / b : 0;
        const net = a - b;
        return {
          labels: ['Ad Revenue ($)', 'Ad Spend ($)'],
          formula: 'ROAS = Ad Revenue / Ad Spend',
          results: [
            { label: 'ROAS Multiplier', val: `${roas.toFixed(2)}x` },
            { label: 'ROAS %', val: `${(roas * 100).toFixed(0)}%` },
            { label: 'Net Ad Profit', val: `$${fmt(net)}` },
          ],
        };
      }
      case 'conversion': {
        const rate = a > 0 ? (b / a) * 100 : 0;
        return {
          labels: ['Total Visitors', 'Conversions'],
          formula: 'CVR = (Conversions / Visitors) × 100',
          results: [
            { label: 'Conversion Rate', val: `${rate.toFixed(2)}%` },
            { label: 'Visitors per Conversion', val: b > 0 ? (a / b).toFixed(1) : '—' },
          ],
        };
      }
      case 'ctr': {
        const ctr = a > 0 ? (b / a) * 100 : 0;
        return {
          labels: ['Impressions', 'Clicks'],
          formula: 'CTR = (Clicks / Impressions) × 100',
          results: [
            { label: 'Click-Through Rate (CTR)', val: `${ctr.toFixed(2)}%` },
            { label: 'Impressions per Click', val: b > 0 ? (a / b).toFixed(1) : '—' },
          ],
        };
      }
      case 'cpm': {
        const cpm = a > 0 ? (b / a) * 1000 : 0;
        return {
          labels: ['Total Impressions', 'Total Ad Spend ($)'],
          formula: 'CPM = (Spend / Impressions) × 1,000',
          results: [
            { label: 'CPM (Cost per 1,000)', val: `$${fmt(cpm)}` },
            { label: 'Cost per Impression', val: a > 0 ? `$${(b / a).toFixed(5)}` : '$0' },
          ],
        };
      }
      case 'cpc': {
        const cpc = b > 0 ? a / b : 0;
        return {
          labels: ['Total Ad Spend ($)', 'Total Clicks'],
          formula: 'CPC = Total Spend / Clicks',
          results: [
            { label: 'Cost per Click (CPC)', val: `$${fmt(cpc)}` },
            { label: 'Clicks per $100', val: cpc > 0 ? (100 / cpc).toFixed(1) : '—' },
          ],
        };
      }
    }
  }, [mode, a, b, c]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-5 glass-recessed rounded-lg p-4 space-y-3 text-xs">
        <label className="block space-y-1">
          <span>{computed.labels[0]}</span>
          <input type="number" step="any" value={a} onChange={(e) => setA(Number(e.target.value))} className="glass-panel w-full rounded px-3 py-2 font-mono text-sm" />
        </label>
        <label className="block space-y-1">
          <span>{computed.labels[1]}</span>
          <input type="number" step="any" value={b} onChange={(e) => setB(Number(e.target.value))} className="glass-panel w-full rounded px-3 py-2 font-mono text-sm" />
        </label>
        {computed.labels[2] && (
          <label className="block space-y-1">
            <span>{computed.labels[2]}</span>
            <input type="number" step="any" value={c} onChange={(e) => setC(Number(e.target.value))} className="glass-panel w-full rounded px-3 py-2 font-mono text-sm" />
          </label>
        )}
        <div className="pt-2 border-t border-[var(--border-plate)] font-mono text-[11px] text-[var(--text-muted)]">
          {computed.formula}
        </div>
      </div>

      <div className="lg:col-span-7 space-y-2.5">
        {computed.results.map((r) => (
          <div key={r.label} className="glass-recessed rounded-lg p-4 flex items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{r.label}</div>
              <div className="mt-1 font-mono text-xl font-bold text-[var(--accent)]">{r.val}</div>
            </div>
            <button
              type="button"
              onClick={() => void copy(r.val, r.label)}
              className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-xs font-semibold"
            >
              {copiedKey === r.label ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === r.label ? 'Copied' : 'Copy'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
