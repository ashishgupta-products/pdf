import React, { useState, useMemo } from 'react';

const fmtMoney = (n: number) =>
  Number.isFinite(n) ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00';

/* ---------------- 1. COMPOUND INTEREST ---------------- */
export const CompoundInterestTool: React.FC = () => {
  const [principal, setPrincipal] = useState(10000);
  const [monthly, setMonthly] = useState(300);
  const [rate, setRate] = useState(8);
  const [years, setYears] = useState(15);
  const [freq, setFreq] = useState(12);

  const schedule = useMemo(() => {
    const rows: { year: number; contributed: number; interest: number; balance: number }[] = [];
    let balance = principal;
    let contributed = principal;
    const r = rate / 100;
    for (let y = 1; y <= Math.min(50, Math.max(1, years)); y++) {
      for (let m = 0; m < 12; m++) {
        balance += monthly;
        contributed += monthly;
        if (freq === 12) balance *= 1 + r / 12;
        else if (freq === 4 && (m + 1) % 3 === 0) balance *= 1 + r / 4;
      }
      if (freq === 1) balance *= 1 + r;
      rows.push({ year: y, contributed, interest: balance - contributed, balance });
    }
    return rows;
  }, [principal, monthly, rate, years, freq]);

  const final = schedule[schedule.length - 1] ?? { contributed: principal, interest: 0, balance: principal };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
        <label className="space-y-1"><span>Principal</span><input type="number" value={principal} onChange={(e) => setPrincipal(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>Monthly Add</span><input type="number" value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>Rate (%)</span><input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>Years</span><input type="number" min={1} max={50} value={years} onChange={(e) => setYears(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1">
          <span>Compounding</span>
          <select value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="glass-pill w-full rounded px-2.5 py-2 font-semibold bg-transparent">
            <option value={12} className="bg-white dark:bg-slate-900">Monthly</option>
            <option value={4} className="bg-white dark:bg-slate-900">Quarterly</option>
            <option value={1} className="bg-white dark:bg-slate-900">Annually</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">FINAL BALANCE</div><div className="mt-1 text-xl font-bold text-[var(--accent)]">${fmtMoney(final.balance)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">TOTAL CONTRIBUTED</div><div className="mt-1 text-xl font-bold">${fmtMoney(final.contributed)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">INTEREST EARNED</div><div className="mt-1 text-xl font-bold text-[var(--led-green)]">${fmtMoney(final.interest)}</div></div>
      </div>

      <div className="glass-recessed rounded-lg max-h-64 overflow-auto">
        <table className="w-full text-left font-mono text-xs">
          <thead className="sticky top-0 bg-[var(--surface-plate)] border-b border-[var(--border-plate)] text-[10px] uppercase text-[var(--text-muted)]">
            <tr><th className="px-3 py-2">Year</th><th className="px-3 py-2">Contributed</th><th className="px-3 py-2">Interest</th><th className="px-3 py-2">Balance</th></tr>
          </thead>
          <tbody className="divide-y divide-[var(--hairline)]">
            {schedule.map((r) => (
              <tr key={r.year}>
                <td className="px-3 py-1.5">Year {r.year}</td>
                <td className="px-3 py-1.5">${fmtMoney(r.contributed)}</td>
                <td className="px-3 py-1.5 text-[var(--led-green)]">${fmtMoney(r.interest)}</td>
                <td className="px-3 py-1.5 font-bold">${fmtMoney(r.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ---------------- 2. INVESTMENT & GROWTH CALCULATORS ---------------- */
export const InvestmentCalcSuite: React.FC<{
  mode: 'simple' | 'cagr' | 'sip' | 'inflation' | 'savings' | 'rule72' | 'roi';
}> = ({ mode }) => {
  const [a, setA] = useState(mode === 'sip' ? 500 : mode === 'rule72' ? 8 : 10000);
  const [b, setB] = useState(mode === 'cagr' ? 18500 : mode === 'roi' ? 14500 : mode === 'savings' ? 25000 : 10);
  const [c, setC] = useState(mode === 'sip' ? 12 : mode === 'savings' ? 600 : 5);

  if (mode === 'rule72') {
    const yrs = a > 0 ? 72 / a : 0;
    return (
      <div className="space-y-4">
        <label className="block space-y-1 text-xs"><span>Annual Return Rate (%)</span><input type="number" step="0.1" value={a} onChange={(e) => setA(Number(e.target.value))} className="glass-recessed w-48 rounded px-3 py-2 font-mono text-sm" /></label>
        <div className="glass-recessed rounded-lg p-4 font-mono">
          <div className="text-[10px] text-[var(--text-muted)]">YEARS TO DOUBLE</div>
          <div className="mt-1 text-2xl font-bold text-[var(--accent)]">{yrs.toFixed(2)} years</div>
        </div>
      </div>
    );
  }

  if (mode === 'cagr') {
    const yrs = Math.max(0.1, c);
    const cagr = a > 0 && b > 0 ? ((b / a) ** (1 / yrs) - 1) * 100 : 0;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 text-xs">
          <label className="space-y-1"><span>Start Value</span><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>End Value</span><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Years</span><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="glass-recessed rounded-lg p-4 font-mono"><div className="text-[10px] text-[var(--text-muted)]">CAGR</div><div className="mt-1 text-2xl font-bold text-[var(--accent)]">{cagr.toFixed(2)}% / yr</div></div>
      </div>
    );
  }

  if (mode === 'roi') {
    const net = b - a;
    const roi = a !== 0 ? (net / a) * 100 : 0;
    const yrs = Math.max(0.1, c);
    const ann = a > 0 && b > 0 ? ((b / a) ** (1 / yrs) - 1) * 100 : 0;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 text-xs">
          <label className="space-y-1"><span>Invested</span><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Returned</span><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Years Held</span><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="grid grid-cols-3 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">ROI</div><div className="text-xl font-bold text-[var(--accent)]">{roi.toFixed(2)}%</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">NET GAIN</div><div className="text-xl font-bold">${fmtMoney(net)}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">ANNUALIZED</div><div className="text-xl font-bold">{ann.toFixed(2)}%</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'sip') {
    const months = Math.max(1, Math.round(b * 12));
    const i = c / 100 / 12;
    const fv = i > 0 ? a * (((1 + i) ** months - 1) / i) * (1 + i) : a * months;
    const invested = a * months;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 text-xs">
          <label className="space-y-1"><span>Monthly SIP</span><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Years</span><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Expected Return (%)</span><input type="number" step="0.1" value={c} onChange={(e) => setC(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="grid grid-cols-3 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">FUTURE VALUE</div><div className="text-xl font-bold text-[var(--accent)]">${fmtMoney(fv)}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">INVESTED</div><div className="text-xl font-bold">${fmtMoney(invested)}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">EST. GAINS</div><div className="text-xl font-bold text-[var(--led-green)]">${fmtMoney(fv - invested)}</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'inflation') {
    const r = c === 5 ? 3 : c;
    const future = a * (1 + r / 100) ** b;
    const power = a / (1 + r / 100) ** b;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 text-xs">
          <label className="space-y-1"><span>Amount Today</span><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Years</span><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Inflation (%/yr)</span><input type="number" step="0.1" value={r} onChange={(e) => setC(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="grid grid-cols-2 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">FUTURE EQUIVALENT COST</div><div className="text-xl font-bold text-[var(--accent)]">${fmtMoney(future)}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">TODAY'S PURCHASING POWER</div><div className="text-xl font-bold">${fmtMoney(power)}</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'savings') {
    const needed = Math.max(0, b - a);
    const months = c > 0 ? Math.ceil(needed / c) : 0;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 text-xs">
          <label className="space-y-1"><span>Current Savings</span><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Goal Target</span><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Monthly Deposit</span><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="glass-recessed rounded-lg p-4 font-mono">
          <div className="text-[10px] text-[var(--text-muted)]">TIME TO TARGET</div>
          <div className="mt-1 text-2xl font-bold text-[var(--accent)]">
            {months} months ({(months / 12).toFixed(1)} years)
          </div>
        </div>
      </div>
    );
  }

  // Simple Interest
  const interest = (a * b * c) / 100;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 text-xs">
        <label className="space-y-1"><span>Principal</span><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>Annual Rate (%)</span><input type="number" step="0.1" value={b} onChange={(e) => setB(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>Years</span><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
      </div>
      <div className="grid grid-cols-2 gap-3 font-mono">
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">SIMPLE INTEREST</div><div className="text-xl font-bold text-[var(--accent)]">${fmtMoney(interest)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">TOTAL AMOUNT</div><div className="text-xl font-bold">${fmtMoney(a + interest)}</div></div>
      </div>
    </div>
  );
};

/* ---------------- 3. LOAN / EMI / MORTGAGE ---------------- */
export const LoanCalcSuite: React.FC<{ mode: 'loan' | 'emi' | 'mortgage' }> = ({ mode }) => {
  const [amount, setAmount] = useState(mode === 'mortgage' ? 350000 : 25000);
  const [rate, setRate] = useState(mode === 'mortgage' ? 6.5 : 8.5);
  const [years, setYears] = useState(mode === 'mortgage' ? 30 : 5);

  const months = Math.max(1, Math.round(years * 12));
  const r = rate / 100 / 12;
  const monthly = r > 0 ? (amount * r * (1 + r) ** months) / ((1 + r) ** months - 1) : amount / months;
  const totalPay = monthly * months;
  const totalInterest = totalPay - amount;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 text-xs">
        <label className="space-y-1"><span>{mode === 'mortgage' ? 'Home Loan Amount' : 'Loan Principal'}</span><input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>Annual Rate (%)</span><input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>Term (Years)</span><input type="number" min={1} max={40} value={years} onChange={(e) => setYears(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">MONTHLY PAYMENT</div><div className="mt-1 text-xl font-bold text-[var(--accent)]">${fmtMoney(monthly)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">TOTAL INTEREST</div><div className="mt-1 text-xl font-bold">${fmtMoney(totalInterest)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">TOTAL PAYMENT</div><div className="mt-1 text-xl font-bold">${fmtMoney(totalPay)}</div></div>
      </div>
    </div>
  );
};

/* ---------------- 4. SHOPPING, TIP, SPLIT BILL & VAT ---------------- */
export const ShoppingTaxSuite: React.FC<{
  mode: 'discount' | 'tip' | 'split' | 'unit-price' | 'vat';
}> = ({ mode }) => {
  const [price, setPrice] = useState(120);
  const [pct, setPct] = useState(mode === 'discount' ? 25 : mode === 'vat' ? 18 : 15);
  const [extraPct, setExtraPct] = useState(0);
  const [people, setPeople] = useState(4);
  const [vatMode, setVatMode] = useState<'add' | 'remove'>('add');
  const [packA, setPackA] = useState({ price: 4.99, qty: 500 });
  const [packB, setPackB] = useState({ price: 8.49, qty: 1000 });

  if (mode === 'unit-price') {
    const uA = packA.qty > 0 ? packA.price / packA.qty : 0;
    const uB = packB.qty > 0 ? packB.price / packB.qty : 0;
    const winner = uA < uB ? 'Pack A' : uB < uA ? 'Pack B' : 'Tie';
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="glass-recessed rounded-lg p-3.5 space-y-2">
            <div className="font-bold">Pack A</div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1"><span>Price</span><input type="number" step="0.01" value={packA.price} onChange={(e) => setPackA((p) => ({ ...p, price: Number(e.target.value) }))} className="glass-panel w-full rounded px-2 py-1.5 font-mono" /></label>
              <label className="space-y-1"><span>Qty (g/ml/pcs)</span><input type="number" value={packA.qty} onChange={(e) => setPackA((p) => ({ ...p, qty: Number(e.target.value) }))} className="glass-panel w-full rounded px-2 py-1.5 font-mono" /></label>
            </div>
            <div className="font-mono text-sm font-bold">${uA.toFixed(4)} / unit</div>
          </div>
          <div className="glass-recessed rounded-lg p-3.5 space-y-2">
            <div className="font-bold">Pack B</div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1"><span>Price</span><input type="number" step="0.01" value={packB.price} onChange={(e) => setPackB((p) => ({ ...p, price: Number(e.target.value) }))} className="glass-panel w-full rounded px-2 py-1.5 font-mono" /></label>
              <label className="space-y-1"><span>Qty (g/ml/pcs)</span><input type="number" value={packB.qty} onChange={(e) => setPackB((p) => ({ ...p, qty: Number(e.target.value) }))} className="glass-panel w-full rounded px-2 py-1.5 font-mono" /></label>
            </div>
            <div className="font-mono text-sm font-bold">${uB.toFixed(4)} / unit</div>
          </div>
        </div>
        <div className="glass-recessed rounded-lg p-3.5 font-mono text-sm font-bold text-[var(--accent)]">
          Best Value: {winner}
        </div>
      </div>
    );
  }

  if (mode === 'vat') {
    const net = vatMode === 'add' ? price : price / (1 + pct / 100);
    const tax = vatMode === 'add' ? price * (pct / 100) : price - net;
    const gross = net + tax;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setVatMode('add')} className={`rounded px-3 py-1.5 text-xs font-semibold ${vatMode === 'add' ? 'hw-primary' : 'glass-pill'}`}>Add Tax</button>
          <button type="button" onClick={() => setVatMode('remove')} className={`rounded px-3 py-1.5 text-xs font-semibold ${vatMode === 'remove' ? 'hw-primary' : 'glass-pill'}`}>Remove Tax (Reverse)</button>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="space-y-1"><span>{vatMode === 'add' ? 'Net Price' : 'Gross Price'}</span><input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Tax Rate (%)</span><input type="number" value={pct} onChange={(e) => setPct(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="grid grid-cols-3 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">NET</div><div className="text-lg font-bold">${fmtMoney(net)}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">TAX</div><div className="text-lg font-bold">${fmtMoney(tax)}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">GROSS TOTAL</div><div className="text-lg font-bold text-[var(--accent)]">${fmtMoney(gross)}</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'discount') {
    const afterFirst = price * (1 - pct / 100);
    const final = afterFirst * (1 - extraPct / 100);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 text-xs">
          <label className="space-y-1"><span>Original Price</span><input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Discount (%)</span><input type="number" value={pct} onChange={(e) => setPct(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Extra Off (%)</span><input type="number" value={extraPct} onChange={(e) => setExtraPct(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="grid grid-cols-2 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">FINAL PRICE</div><div className="text-xl font-bold text-[var(--accent)]">${fmtMoney(final)}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">YOU SAVE</div><div className="text-xl font-bold text-[var(--led-green)]">${fmtMoney(price - final)}</div></div>
        </div>
      </div>
    );
  }

  // Tip & Split Bill
  const tipAmt = price * (pct / 100);
  const total = price + tipAmt;
  const perPerson = total / Math.max(1, people);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 text-xs">
        <label className="space-y-1"><span>Bill Subtotal</span><input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>Tip (%)</span><input type="number" value={pct} onChange={(e) => setPct(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>People</span><input type="number" min={1} value={people} onChange={(e) => setPeople(Math.max(1, Number(e.target.value)))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
      </div>
      <div className="grid grid-cols-3 gap-3 font-mono">
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">TIP</div><div className="text-lg font-bold">${fmtMoney(tipAmt)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">TOTAL</div><div className="text-lg font-bold">${fmtMoney(total)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">PER PERSON</div><div className="text-lg font-bold text-[var(--accent)]">${fmtMoney(perPerson)}</div></div>
      </div>
    </div>
  );
};

/* ---------------- 5. SALARY & FREELANCE RATE ---------------- */
export const SalaryFreelanceSuite: React.FC<{ mode: 'salary' | 'freelance' }> = ({ mode }) => {
  const [hourly, setHourly] = useState(50);
  const [hoursPerWeek, setHoursPerWeek] = useState(40);
  const [weeksPerYear, setWeeksPerYear] = useState(52);
  const [targetIncome, setTargetIncome] = useState(110000);
  const [expenses, setExpenses] = useState(12000);
  const [taxPct, setTaxPct] = useState(25);
  const [billableHrsWk, setBillableHrsWk] = useState(30);

  if (mode === 'freelance') {
    const grossNeeded = (targetIncome + expenses) / Math.max(0.1, 1 - taxPct / 100);
    const billableHoursYear = Math.max(1, billableHrsWk * 48);
    const hrRate = grossNeeded / billableHoursYear;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <label className="space-y-1"><span>Net Income Goal</span><input type="number" value={targetIncome} onChange={(e) => setTargetIncome(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Annual Expenses</span><input type="number" value={expenses} onChange={(e) => setExpenses(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Tax Reserve (%)</span><input type="number" value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Billable Hrs/Wk</span><input type="number" value={billableHrsWk} onChange={(e) => setBillableHrsWk(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="grid grid-cols-3 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">HOURLY RATE</div><div className="text-xl font-bold text-[var(--accent)]">${fmtMoney(hrRate)}/hr</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">DAY RATE (8H)</div><div className="text-xl font-bold">${fmtMoney(hrRate * 8)}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">GROSS REVENUE</div><div className="text-xl font-bold">${fmtMoney(grossNeeded)}</div></div>
        </div>
      </div>
    );
  }

  const annual = hourly * hoursPerWeek * weeksPerYear;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 text-xs">
        <label className="space-y-1"><span>Hourly Pay ($)</span><input type="number" value={hourly} onChange={(e) => setHourly(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>Hours / Week</span><input type="number" value={hoursPerWeek} onChange={(e) => setHoursPerWeek(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>Weeks / Year</span><input type="number" value={weeksPerYear} onChange={(e) => setWeeksPerYear(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">WEEKLY</div><div className="text-lg font-bold">${fmtMoney(hourly * hoursPerWeek)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">BIWEEKLY</div><div className="text-lg font-bold">${fmtMoney(hourly * hoursPerWeek * 2)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">MONTHLY</div><div className="text-lg font-bold">${fmtMoney(annual / 12)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">ANNUAL</div><div className="text-lg font-bold text-[var(--accent)]">${fmtMoney(annual)}</div></div>
      </div>
    </div>
  );
};

/* ---------------- 6. BMI, CALORIE (TDEE), PACE, FUEL, ELECTRICITY ---------------- */
export const HealthEverydaySuite: React.FC<{
  mode: 'bmi' | 'calorie' | 'pace' | 'fuel' | 'electricity';
}> = ({ mode }) => {
  const [weightKg, setWeightKg] = useState(70);
  const [heightCm, setHeightCm] = useState(175);
  const [age, setAge] = useState(28);
  const [sex, setSex] = useState<'m' | 'f'>('m');
  const [activity, setActivity] = useState(1.55);
  const [distKm, setDistKm] = useState(10);
  const [timeMin, setTimeMin] = useState(50);
  const [tripKm, setTripKm] = useState(400);
  const [lPer100, setLPer100] = useState(7.5);
  const [fuelPrice, setFuelPrice] = useState(1.65);
  const [watts, setWatts] = useState(65);
  const [hoursDay, setHoursDay] = useState(8);
  const [kwhPrice, setKwhPrice] = useState(0.16);

  if (mode === 'bmi') {
    const hm = Math.max(0.5, heightCm / 100);
    const bmi = weightKg / (hm * hm);
    const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal weight' : bmi < 30 ? 'Overweight' : 'Obese';
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="space-y-1"><span>Weight (kg)</span><input type="number" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Height (cm)</span><input type="number" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="grid grid-cols-2 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">BMI</div><div className="text-2xl font-bold text-[var(--accent)]">{bmi.toFixed(1)} — {cat}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">HEALTHY RANGE</div><div className="text-lg font-bold">{(18.5 * hm * hm).toFixed(1)} – {(24.9 * hm * hm).toFixed(1)} kg</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'calorie') {
    const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'm' ? 5 : -161);
    const tdee = Math.round(bmr * activity);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          <label className="space-y-1"><span>Weight (kg)</span><input type="number" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="glass-recessed w-full rounded px-2.5 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Height (cm)</span><input type="number" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="glass-recessed w-full rounded px-2.5 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Age</span><input type="number" value={age} onChange={(e) => setAge(Number(e.target.value))} className="glass-recessed w-full rounded px-2.5 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Sex</span><select value={sex} onChange={(e) => setSex(e.target.value as 'm' | 'f')} className="glass-pill w-full rounded px-2 py-2 bg-transparent"><option value="m" className="bg-white dark:bg-slate-900">Male</option><option value="f" className="bg-white dark:bg-slate-900">Female</option></select></label>
          <label className="space-y-1"><span>Activity</span><select value={activity} onChange={(e) => setActivity(Number(e.target.value))} className="glass-pill w-full rounded px-2 py-2 bg-transparent"><option value={1.2} className="bg-white dark:bg-slate-900">Sedentary</option><option value={1.375} className="bg-white dark:bg-slate-900">Light</option><option value={1.55} className="bg-white dark:bg-slate-900">Moderate</option><option value={1.725} className="bg-white dark:bg-slate-900">Active</option></select></label>
        </div>
        <div className="grid grid-cols-3 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">LOSE WEIGHT</div><div className="text-lg font-bold">{tdee - 450} kcal</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">MAINTAIN (TDEE)</div><div className="text-lg font-bold text-[var(--accent)]">{tdee} kcal</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">GAIN WEIGHT</div><div className="text-lg font-bold">{tdee + 400} kcal</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'pace') {
    const paceKm = timeMin / Math.max(0.1, distKm);
    const fmtPace = (m: number) => `${Math.floor(m)}:${String(Math.round((m % 1) * 60)).padStart(2, '0')}`;
    const speedKph = distKm / (timeMin / 60);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="space-y-1"><span>Distance (km)</span><input type="number" step="0.1" value={distKm} onChange={(e) => setDistKm(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Time (minutes)</span><input type="number" step="0.5" value={timeMin} onChange={(e) => setTimeMin(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="grid grid-cols-3 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">PACE / KM</div><div className="text-lg font-bold text-[var(--accent)]">{fmtPace(paceKm)} /km</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">PACE / MILE</div><div className="text-lg font-bold">{fmtPace(paceKm * 1.60934)} /mi</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">SPEED</div><div className="text-lg font-bold">{speedKph.toFixed(2)} km/h</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'fuel') {
    const liters = (tripKm / 100) * lPer100;
    const cost = liters * fuelPrice;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 text-xs">
          <label className="space-y-1"><span>Distance (km)</span><input type="number" value={tripKm} onChange={(e) => setTripKm(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Consumption (L/100km)</span><input type="number" step="0.1" value={lPer100} onChange={(e) => setLPer100(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Price / Liter ($)</span><input type="number" step="0.01" value={fuelPrice} onChange={(e) => setFuelPrice(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="grid grid-cols-2 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">FUEL USED</div><div className="text-xl font-bold">{liters.toFixed(2)} L</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">TRIP COST</div><div className="text-xl font-bold text-[var(--accent)]">${fmtMoney(cost)}</div></div>
        </div>
      </div>
    );
  }

  // Electricity Cost
  const dayKwh = (watts / 1000) * hoursDay;
  const dayCost = dayKwh * kwhPrice;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 text-xs">
        <label className="space-y-1"><span>Device Power (Watts)</span><input type="number" value={watts} onChange={(e) => setWatts(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>Hours / Day</span><input type="number" value={hoursDay} onChange={(e) => setHoursDay(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>Rate ($/kWh)</span><input type="number" step="0.01" value={kwhPrice} onChange={(e) => setKwhPrice(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
      </div>
      <div className="grid grid-cols-3 gap-3 font-mono">
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">DAILY</div><div className="text-lg font-bold">${dayCost.toFixed(3)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">MONTHLY (30D)</div><div className="text-lg font-bold">${fmtMoney(dayCost * 30)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">ANNUAL (365D)</div><div className="text-lg font-bold text-[var(--accent)]">${fmtMoney(dayCost * 365)}</div></div>
      </div>
    </div>
  );
};
