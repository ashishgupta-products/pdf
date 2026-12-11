import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Play, Pause, RotateCcw, Flag, Volume2, VolumeX } from 'lucide-react';

function playBeep(freq = 880, durationMs = 220) {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
    setTimeout(() => void ctx.close(), durationMs + 100);
  } catch {
    // Ignore if audio context blocked
  }
}

/* ---------------- 1. TIME & DURATION CALCULATORS ---------------- */
function parseDurationSeconds(token: string): number {
  const t = token.trim().toLowerCase();
  if (!t) return 0;
  if (/^\d+:\d{1,2}(:\d{1,2})?$/.test(t)) {
    const parts = t.split(':').map(Number);
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  let sec = 0;
  for (const m of t.matchAll(/(\d+(?:\.\d+)?)\s*(h|hr|hrs|m|min|mins|s|sec|secs|d|day|days)/g)) {
    const v = Number(m[1]);
    const u = m[2][0];
    if (u === 'd') sec += v * 86400;
    else if (u === 'h') sec += v * 3600;
    else if (u === 'm') sec += v * 60;
    else sec += v;
  }
  return sec;
}

function fmtHms(totalSec: number): string {
  const neg = totalSec < 0;
  let s = Math.abs(Math.round(totalSec));
  const h = Math.floor(s / 3600);
  s %= 3600;
  const m = Math.floor(s / 60);
  s %= 60;
  return `${neg ? '-' : ''}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TimeDurationTool: React.FC<{ mode: 'time' | 'duration' }> = ({ mode }) => {
  const [expr, setExpr] = useState(mode === 'time' ? '02:45:30 + 01:25:45 - 00:15:00' : '1h 30m + 2:20:00 + 45s');

  const totalSec = useMemo(() => {
    const tokens = expr.split(/([+-])/).map((s) => s.trim()).filter(Boolean);
    let acc = 0;
    let sign = 1;
    for (const tok of tokens) {
      if (tok === '+') sign = 1;
      else if (tok === '-') sign = -1;
      else acc += sign * parseDurationSeconds(tok);
    }
    return acc;
  }, [expr]);

  const abs = Math.abs(Math.round(totalSec));
  const ih = Math.floor(abs / 3600);
  const im = Math.floor((abs % 3600) / 60);
  const is = abs % 60;
  const iso = `PT${ih ? `${ih}H` : ''}${im ? `${im}M` : ''}${is || (!ih && !im) ? `${is}S` : ''}`;

  return (
    <div className="space-y-4">
      <input
        type="text"
        value={expr}
        onChange={(e) => setExpr(e.target.value)}
        placeholder="e.g. 1h 30m + 2:20:00 - 15m"
        className="glass-recessed w-full rounded-lg px-4 py-3 font-mono text-sm"
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">HH:MM:SS</div><div className="mt-1 text-xl font-bold text-[var(--accent)]">{fmtHms(totalSec)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">TOTAL SECONDS</div><div className="mt-1 text-xl font-bold">{Math.round(totalSec).toLocaleString()}s</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">ISO 8601</div><div className="mt-1 text-xl font-bold">{iso}</div></div>
      </div>
    </div>
  );
};

/* ---------------- 2. DATE DIFF, WORKING DAYS, ADD DAYS, AGE ---------------- */
export const DateDiffWorkingAgeSuite: React.FC<{
  mode: 'diff' | 'working' | 'add' | 'age';
}> = ({ mode }) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [d1, setD1] = useState(mode === 'age' ? '1998-06-15' : todayStr);
  const [d2, setD2] = useState('2026-12-31');
  const [deltaDays, setDeltaDays] = useState(30);
  const [holidays, setHolidays] = useState('2026-12-25');

  if (mode === 'add') {
    const base = new Date(`${d1}T00:00:00`);
    const target = new Date(base.getTime() + deltaDays * 86400000);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1"><span>Start Date</span><input type="date" value={d1} onChange={(e) => setD1(e.target.value)} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Days to Add / Subtract (use negative to subtract)</span><input type="number" value={deltaDays} onChange={(e) => setDeltaDays(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="glass-recessed rounded-lg p-4 font-mono">
          <div className="text-[10px] text-[var(--text-muted)]">RESULT DATE</div>
          <div className="mt-1 text-xl font-bold text-[var(--accent)]">
            {Number.isNaN(target.getTime()) ? 'Invalid date' : target.toDateString()}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'age') {
    const birth = new Date(`${d1}T00:00:00`);
    const now = new Date();
    let years = now.getFullYear() - birth.getFullYear();
    let months = now.getMonth() - birth.getMonth();
    let days = now.getDate() - birth.getDate();
    if (days < 0) {
      months--;
      days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }
    const nextBday = new Date(now.getFullYear(), birth.getMonth(), birth.getDate());
    if (nextBday < now) nextBday.setFullYear(now.getFullYear() + 1);
    const daysToBday = Math.ceil((nextBday.getTime() - now.getTime()) / 86400000);
    return (
      <div className="space-y-4">
        <label className="block space-y-1 text-xs"><span>Date of Birth</span><input type="date" value={d1} onChange={(e) => setD1(e.target.value)} className="glass-recessed w-56 rounded px-3 py-2 font-mono" /></label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-4"><div className="text-[10px] text-[var(--text-muted)]">EXACT AGE</div><div className="mt-1 text-xl font-bold text-[var(--accent)]">{years}y {months}m {days}d</div></div>
          <div className="glass-recessed rounded-lg p-4"><div className="text-[10px] text-[var(--text-muted)]">NEXT BIRTHDAY</div><div className="mt-1 text-xl font-bold">In {daysToBday} days</div></div>
        </div>
      </div>
    );
  }

  // Diff & Working Days
  const start = new Date(`${d1}T00:00:00`);
  const end = new Date(`${d2}T00:00:00`);
  const diffDays = Math.round((end.getTime() - start.getTime()) / 86400000);
  const holidaySet = new Set(holidays.split(/[\s,]+/).filter(Boolean));
  let biz = 0;
  if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
    const lo = start <= end ? new Date(start) : new Date(end);
    const hi = start <= end ? end : start;
    const cur = new Date(lo);
    let guard = 0;
    while (cur <= hi && guard < 20000) {
      const dow = cur.getDay();
      const iso = cur.toISOString().slice(0, 10);
      if (dow !== 0 && dow !== 6 && !holidaySet.has(iso)) biz++;
      cur.setDate(cur.getDate() + 1);
      guard++;
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <label className="space-y-1"><span>Start Date</span><input type="date" value={d1} onChange={(e) => setD1(e.target.value)} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        <label className="space-y-1"><span>End Date</span><input type="date" value={d2} onChange={(e) => setD2(e.target.value)} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
      </div>
      {mode === 'working' && (
        <input type="text" value={holidays} onChange={(e) => setHolidays(e.target.value)} placeholder="Holidays YYYY-MM-DD (comma-separated)" className="glass-recessed w-full rounded px-3 py-2 font-mono text-xs" />
      )}
      <div className="grid grid-cols-3 gap-3 font-mono">
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">CALENDAR DAYS</div><div className="text-xl font-bold">{Math.abs(diffDays)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">WEEKS</div><div className="text-xl font-bold">{(Math.abs(diffDays) / 7).toFixed(1)}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">BUSINESS DAYS</div><div className="text-xl font-bold text-[var(--accent)]">{biz}</div></div>
      </div>
    </div>
  );
};

/* ---------------- 3. WEEK NUMBER, ISO 8601, RELATIVE TIME, COUNTDOWN ---------------- */
function getIsoWeek(date: Date): { week: number; year: number; dayOfYear: number } {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const startOfActualYear = new Date(date.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((date.getTime() - startOfActualYear.getTime()) / 86400000) + 1;
  return { week, year: d.getUTCFullYear(), dayOfYear };
}

export const DateFormatWeekRelativeSuite: React.FC<{
  mode: 'week' | 'iso' | 'relative' | 'countdown';
}> = ({ mode }) => {
  const [dtStr, setDtStr] = useState(() => {
    const d = new Date(Date.now() + (mode === 'countdown' ? 86400000 * 7 : 0));
    return d.toISOString().slice(0, 16);
  });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (mode !== 'countdown' && mode !== 'relative') return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [mode]);

  const d = new Date(dtStr);
  const valid = !Number.isNaN(d.getTime());

  if (mode === 'week' && valid) {
    const info = getIsoWeek(d);
    return (
      <div className="space-y-4">
        <input type="date" value={dtStr.slice(0, 10)} onChange={(e) => setDtStr(`${e.target.value}T00:00`)} className="glass-recessed rounded-lg px-3.5 py-2 font-mono text-sm" />
        <div className="grid grid-cols-3 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">ISO WEEK</div><div className="text-xl font-bold text-[var(--accent)]">{info.year}-W{String(info.week).padStart(2, '0')}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">DAY OF YEAR</div><div className="text-xl font-bold">{info.dayOfYear}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">WEEKDAY</div><div className="text-xl font-bold">{d.toLocaleDateString(undefined, { weekday: 'long' })}</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'iso' && valid) {
    return (
      <div className="space-y-4">
        <input type="datetime-local" value={dtStr} onChange={(e) => setDtStr(e.target.value)} className="glass-recessed rounded-lg px-3.5 py-2 font-mono text-sm" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
          {[
            ['ISO 8601 (UTC)', d.toISOString()],
            ['RFC 2822 / HTTP', d.toUTCString()],
            ['Unix Seconds', String(Math.floor(d.getTime() / 1000))],
            ['Unix Milliseconds', String(d.getTime())],
          ].map(([k, v]) => (
            <div key={k} className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">{k}</div><div className="mt-1 font-bold break-all">{v}</div></div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'relative' && valid) {
    const diffSec = Math.round((d.getTime() - now) / 1000);
    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    const abs = Math.abs(diffSec);
    const text =
      abs < 60
        ? rtf.format(diffSec, 'second')
        : abs < 3600
          ? rtf.format(Math.round(diffSec / 60), 'minute')
          : abs < 86400
            ? rtf.format(Math.round(diffSec / 3600), 'hour')
            : rtf.format(Math.round(diffSec / 86400), 'day');
    return (
      <div className="space-y-4">
        <input type="datetime-local" value={dtStr} onChange={(e) => setDtStr(e.target.value)} className="glass-recessed rounded-lg px-3.5 py-2 font-mono text-sm" />
        <div className="glass-recessed rounded-lg p-5 font-mono text-2xl font-bold text-[var(--accent)]">{text}</div>
      </div>
    );
  }

  // Countdown
  const remMs = valid ? d.getTime() - now : 0;
  const past = remMs < 0;
  let rem = Math.abs(Math.floor(remMs / 1000));
  const days = Math.floor(rem / 86400); rem %= 86400;
  const hrs = Math.floor(rem / 3600); rem %= 3600;
  const mins = Math.floor(rem / 60);
  const secs = rem % 60;
  return (
    <div className="space-y-4">
      <input type="datetime-local" value={dtStr} onChange={(e) => setDtStr(e.target.value)} className="glass-recessed rounded-lg px-3.5 py-2 font-mono text-sm" />
      <div className="glass-recessed rounded-lg p-6 text-center font-mono">
        <div className="text-[10px] uppercase text-[var(--text-muted)]">{past ? 'Time Elapsed Since Target' : 'Time Remaining'}</div>
        <div className="mt-2 text-3xl font-bold text-[var(--accent)]">
          {days}d : {String(hrs).padStart(2, '0')}h : {String(mins).padStart(2, '0')}m : {String(secs).padStart(2, '0')}s
        </div>
      </div>
    </div>
  );
};

/* ---------------- 4. WORLD CLOCK & TIMEZONE CONVERTER ---------------- */
const ZONES = [
  { city: 'UTC', tz: 'UTC' },
  { city: 'New York', tz: 'America/New_York' },
  { city: 'San Francisco', tz: 'America/Los_Angeles' },
  { city: 'London', tz: 'Europe/London' },
  { city: 'Berlin', tz: 'Europe/Berlin' },
  { city: 'Mumbai / Delhi', tz: 'Asia/Kolkata' },
  { city: 'Singapore', tz: 'Asia/Singapore' },
  { city: 'Tokyo', tz: 'Asia/Tokyo' },
  { city: 'Sydney', tz: 'Australia/Sydney' },
];

export const WorldClockTimezoneSuite: React.FC<{ mode: 'world-clock' | 'timezone' }> = ({ mode }) => {
  const [dtStr, setDtStr] = useState(() => new Date().toISOString().slice(0, 16));
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (mode !== 'world-clock') return;
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [mode]);

  const targetDate = mode === 'world-clock' ? now : new Date(dtStr);

  return (
    <div className="space-y-4">
      {mode === 'timezone' && (
        <input type="datetime-local" value={dtStr} onChange={(e) => setDtStr(e.target.value)} className="glass-recessed rounded-lg px-3.5 py-2 font-mono text-sm" />
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {ZONES.map((z) => {
          const str = new Intl.DateTimeFormat('en-US', {
            timeZone: z.tz,
            dateStyle: 'medium',
            timeStyle: 'medium',
          }).format(Number.isNaN(targetDate.getTime()) ? new Date() : targetDate);
          return (
            <div key={z.tz} className="glass-recessed rounded-lg p-3.5">
              <div className="font-semibold text-xs text-[var(--text-primary)]">{z.city}</div>
              <div className="font-mono text-[10px] text-[var(--text-muted)]">{z.tz}</div>
              <div className="mt-1.5 font-mono text-xs font-bold text-[var(--accent)]">{str}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- 5. STOPWATCH, COUNTDOWN TIMER, POMODORO ---------------- */
export const StopwatchTimerPomodoroSuite: React.FC<{
  mode: 'stopwatch' | 'timer' | 'pomodoro';
}> = ({ mode }) => {
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const [timerMins, setTimerMins] = useState(mode === 'pomodoro' ? 25 : 5);
  const [remSec, setRemSec] = useState(mode === 'pomodoro' ? 25 * 60 : 5 * 60);
  const [pomoRound, setPomoRound] = useState<'focus' | 'short' | 'long'>('focus');
  const lastTickRef = useRef<number>(0);

  useEffect(() => {
    if (!running) return;
    lastTickRef.current = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = now - lastTickRef.current;
      lastTickRef.current = now;
      if (mode === 'stopwatch') {
        setElapsedMs((v) => v + dt);
      } else {
        setRemSec((s) => {
          if (s <= 1) {
            setRunning(false);
            playBeep(880, 450);
            return 0;
          }
          return s - 1;
        });
      }
    }, mode === 'stopwatch' ? 50 : 1000);
    return () => clearInterval(id);
  }, [running, mode]);

  if (mode === 'stopwatch') {
    const mins = Math.floor(elapsedMs / 60000);
    const secs = Math.floor((elapsedMs % 60000) / 1000);
    const cs = Math.floor((elapsedMs % 1000) / 10);
    return (
      <div className="space-y-4">
        <div className="glass-recessed rounded-xl p-6 text-center font-mono text-4xl font-bold text-[var(--text-primary)]">
          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}.{String(cs).padStart(2, '0')}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setRunning((r) => !r)} className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold">
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button type="button" disabled={!running} onClick={() => setLaps((l) => [elapsedMs, ...l])} className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold disabled:opacity-40">
            <Flag className="h-3.5 w-3.5" /> Lap
          </button>
          <button type="button" onClick={() => { setRunning(false); setElapsedMs(0); setLaps([]); }} className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold">
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
        {laps.length > 0 && (
          <div className="glass-recessed rounded-lg divide-y divide-[var(--hairline)] font-mono text-xs max-h-48 overflow-y-auto">
            {laps.map((l, i) => (
              <div key={i} className="flex justify-between px-4 py-2">
                <span>Lap {laps.length - i}</span>
                <span className="font-bold">{(l / 1000).toFixed(2)}s</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const mm = Math.floor(remSec / 60);
  const ss = remSec % 60;
  return (
    <div className="space-y-4">
      {mode === 'pomodoro' ? (
        <div className="flex flex-wrap justify-center gap-2">
          {(
            [
              ['focus', 'Focus (25m)', 25],
              ['short', 'Short Break (5m)', 5],
              ['long', 'Long Break (15m)', 15],
            ] as const
          ).map(([id, lbl, m]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setRunning(false);
                setPomoRound(id);
                setTimerMins(m);
                setRemSec(m * 60);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${pomoRound === id ? 'hw-primary' : 'glass-pill'}`}
            >
              {lbl}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex justify-center items-center gap-2 text-xs">
          <span>Minutes:</span>
          <input
            type="number"
            min={1}
            max={180}
            value={timerMins}
            onChange={(e) => {
              const v = Math.max(1, Number(e.target.value));
              setRunning(false);
              setTimerMins(v);
              setRemSec(v * 60);
            }}
            className="glass-recessed w-20 rounded px-2.5 py-1.5 font-mono text-center"
          />
        </div>
      )}

      <div className="glass-recessed rounded-xl p-6 text-center font-mono text-5xl font-bold text-[var(--accent)]">
        {String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}
      </div>

      <div className="flex justify-center gap-2">
        <button type="button" onClick={() => setRunning((r) => !r)} className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold">
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {running ? 'Pause' : 'Start'}
        </button>
        <button type="button" onClick={() => { setRunning(false); setRemSec(timerMins * 60); }} className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold">
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>
    </div>
  );
};

/* ---------------- 6. WEB AUDIO: TONE, NOISE & METRONOME ---------------- */
export const WebAudioToolsSuite: React.FC<{ mode: 'tone' | 'noise' | 'metronome' }> = ({ mode }) => {
  const [playing, setPlaying] = useState(false);
  const [freq, setFreq] = useState(440);
  const [wave, setWave] = useState<OscillatorType>('sine');
  const [noiseColor, setNoiseColor] = useState<'white' | 'pink' | 'brown'>('pink');
  const [bpm, setBpm] = useState(120);
  const [beat, setBeat] = useState(0);
  const audioRef = useRef<{ ctx: AudioContext; stop: () => void } | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.stop();
    };
  }, []);

  const stopAudio = () => {
    audioRef.current?.stop();
    audioRef.current = null;
    setPlaying(false);
  };

  useEffect(() => {
    if (!playing) return;
    if (mode === 'metronome') {
      const intervalMs = (60 / Math.max(30, bpm)) * 1000;
      let count = 0;
      const tick = () => {
        const accent = count % 4 === 0;
        setBeat((count % 4) + 1);
        playBeep(accent ? 1046 : 784, 65);
        count++;
      };
      tick();
      const id = setInterval(tick, intervalMs);
      return () => clearInterval(id);
    }
    return undefined;
  }, [playing, mode, bpm]);

  const togglePlay = () => {
    if (playing) {
      stopAudio();
      return;
    }
    if (mode === 'metronome') {
      setPlaying(true);
      return;
    }
    const ctx = new AudioContext();
    const gain = ctx.createGain();
    gain.gain.value = 0.15;
    gain.connect(ctx.destination);

    if (mode === 'tone') {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start();
      audioRef.current = {
        ctx,
        stop: () => {
          osc.stop();
          void ctx.close();
        },
      };
    } else {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, lastOut = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (noiseColor === 'white') data[i] = w * 0.4;
        else if (noiseColor === 'pink') {
          b0 = 0.99765 * b0 + w * 0.099046;
          b1 = 0.963 * b1 + w * 0.2965164;
          b2 = 0.57 * b2 + w * 1.0526913;
          data[i] = (b0 + b1 + b2 + w * 0.1848) * 0.12;
        } else {
          lastOut = (lastOut + 0.02 * w) / 1.02;
          data[i] = lastOut * 2.5;
        }
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(gain);
      src.start();
      audioRef.current = {
        ctx,
        stop: () => {
          src.stop();
          void ctx.close();
        },
      };
    }
    setPlaying(true);
  };

  return (
    <div className="space-y-4">
      {mode === 'tone' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(['sine', 'square', 'sawtooth', 'triangle'] as const).map((w) => (
              <button key={w} type="button" onClick={() => { stopAudio(); setWave(w); }} className={`rounded px-3 py-1.5 text-xs font-semibold capitalize ${wave === w ? 'hw-primary' : 'glass-pill'}`}>
                {w}
              </button>
            ))}
          </div>
          <label className="block text-xs space-y-1">
            <div className="flex justify-between"><span>Frequency</span><span className="font-mono font-bold">{freq} Hz</span></div>
            <input type="range" min={20} max={2000} value={freq} onChange={(e) => { stopAudio(); setFreq(Number(e.target.value)); }} className="w-full" />
          </label>
        </div>
      )}

      {mode === 'noise' && (
        <div className="flex gap-2">
          {(['white', 'pink', 'brown'] as const).map((n) => (
            <button key={n} type="button" onClick={() => { stopAudio(); setNoiseColor(n); }} className={`rounded-md px-4 py-2 text-xs font-semibold capitalize ${noiseColor === n ? 'hw-primary' : 'glass-pill'}`}>
              {n} Noise
            </button>
          ))}
        </div>
      )}

      {mode === 'metronome' && (
        <div className="space-y-3">
          <label className="block text-xs space-y-1">
            <div className="flex justify-between"><span>Tempo</span><span className="font-mono text-base font-bold text-[var(--accent)]">{bpm} BPM</span></div>
            <input type="range" min={30} max={260} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-full" />
          </label>
          <div className="flex justify-center gap-3 py-2">
            {[1, 2, 3, 4].map((b) => (
              <div
                key={b}
                className={`h-6 w-6 rounded-full border transition ${
                  playing && beat === b ? 'bg-[var(--accent)] border-[var(--accent)] scale-110' : 'bg-[var(--surface-well)] border-[var(--border-plate)]'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      <button type="button" onClick={togglePlay} className="hw-primary inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-xs font-semibold">
        {playing ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        {playing ? 'Stop Audio' : 'Start Audio'}
      </button>
    </div>
  );
};
