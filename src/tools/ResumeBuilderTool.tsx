import React, { useState } from 'react';
import { Printer, Plus, Trash2, Copy, Check, RotateCcw, Download } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';

interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  bullets: string;
}

interface EducationItem {
  id: string;
  degree: string;
  school: string;
  period: string;
}

interface ResumeDraft {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  summary: string;
  skills: string;
  experience: ExperienceItem[];
  education: EducationItem[];
}

const DEFAULT_DRAFT: ResumeDraft = {
  name: 'Alex Morgan',
  title: 'Senior Frontend Engineer',
  email: 'alex.morgan@example.com',
  phone: '+1 (555) 234-5678',
  location: 'Bengaluru, IN',
  website: 'github.com/alexmorgan',
  summary:
    'Frontend engineer with 6+ years building fast, accessible web applications in TypeScript and React. Focused on performance optimization, design systems, and privacy-first browser tooling.',
  skills: 'TypeScript, React, Next.js, Tailwind CSS, Web Workers, Canvas, Accessibility, Testing',
  experience: [
    {
      id: 'exp-1',
      role: 'Senior Software Engineer',
      company: 'Acme Studio',
      period: '2023 – Present',
      bullets:
        'Led migration to Vite and TypeScript strict mode, cutting production bundle size by 34%.\nBuilt client-side document and image tools processing 50k+ daily operations with zero server uploads.',
    },
    {
      id: 'exp-2',
      role: 'Frontend Developer',
      company: 'Northstar Labs',
      period: '2020 – 2023',
      bullets:
        'Designed a reusable accessible component library adopted across 4 product teams.\nImproved Core Web Vitals LCP from 3.4s to 1.6s through route-level code splitting.',
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'B.Tech in Computer Science',
      school: 'National Institute of Technology',
      period: '2016 – 2020',
    },
  ],
};

function toMarkdown(draft: ResumeDraft): string {
  const contactParts = [draft.email, draft.phone, draft.location, draft.website]
    .map((s) => s.trim())
    .filter(Boolean);
  const lines: string[] = [
    `# ${draft.name.trim() || 'Your Name'}`,
    draft.title.trim() ? `**${draft.title.trim()}**` : '',
    contactParts.join(' · '),
    '',
  ];

  if (draft.summary.trim()) {
    lines.push('## Summary', draft.summary.trim(), '');
  }

  if (draft.experience.length > 0) {
    lines.push('## Experience');
    for (const exp of draft.experience) {
      lines.push(`### ${exp.role} — ${exp.company}${exp.period ? ` (${exp.period})` : ''}`);
      exp.bullets
        .split('\n')
        .map((b) => b.trim())
        .filter(Boolean)
        .forEach((b) => lines.push(`- ${b.replace(/^[-•]\s*/, '')}`));
      lines.push('');
    }
  }

  if (draft.education.length > 0) {
    lines.push('## Education');
    for (const edu of draft.education) {
      lines.push(`- **${edu.degree}**, ${edu.school}${edu.period ? ` (${edu.period})` : ''}`);
    }
    lines.push('');
  }

  if (draft.skills.trim()) {
    lines.push('## Skills', draft.skills.trim());
  }

  return lines.filter((l, idx, arr) => !(l === '' && arr[idx - 1] === '')).join('\n');
}

export const ResumeBuilderTool: React.FC = () => {
  const [draft, setDraft] = useLocalStorage<ResumeDraft>('jellykit-resume-draft', DEFAULT_DRAFT);
  const [copied, setCopied] = useState(false);

  const updateField = <K extends keyof ResumeDraft>(key: K, value: ResumeDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const addExperience = () => {
    updateField('experience', [
      ...draft.experience,
      {
        id: `exp-${Date.now()}`,
        role: 'Role Title',
        company: 'Company Name',
        period: '2024 – Present',
        bullets: 'Describe measurable impact and key deliverables.',
      },
    ]);
  };

  const updateExperience = (id: string, patch: Partial<ExperienceItem>) => {
    updateField(
      'experience',
      draft.experience.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const removeExperience = (id: string) => {
    updateField(
      'experience',
      draft.experience.filter((item) => item.id !== id)
    );
  };

  const addEducation = () => {
    updateField('education', [
      ...draft.education,
      {
        id: `edu-${Date.now()}`,
        degree: 'Degree / Program',
        school: 'Institution Name',
        period: '2020 – 2024',
      },
    ]);
  };

  const updateEducation = (id: string, patch: Partial<EducationItem>) => {
    updateField(
      'education',
      draft.education.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const removeEducation = (id: string) => {
    updateField(
      'education',
      draft.education.filter((item) => item.id !== id)
    );
  };

  const handleCopyMarkdown = async () => {
    await navigator.clipboard.writeText(toMarkdown(draft));
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const handleDownloadMarkdown = () => {
    const md = toMarkdown(draft);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(draft.name || 'resume').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const skillList = draft.skills
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-soft)] pb-3">
        <p className="text-xs text-[var(--ink-2)]">
          Draft auto-saves locally in your browser. Use <strong>Save / Print PDF</strong> for an
          ATS-friendly single-page PDF.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_DRAFT)}
            className="glass-pill inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--ink)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset sample</span>
          </button>
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="glass-pill inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[var(--success)]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Markdown'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="glass-pill inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export .md</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="hw-primary inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-1.5 text-xs font-bold"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Save / Print PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Editor Form */}
        <div className="no-print lg:col-span-5 space-y-4">
          <div className="glass-recessed rounded-[10px] p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-2)]">
              Personal Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--ink-2)]">Full name</span>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  className="w-full rounded-[7px] border border-[var(--edge)] bg-[var(--field)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--ink-2)]">Target role</span>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  className="w-full rounded-[7px] border border-[var(--edge)] bg-[var(--field)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--ink-2)]">Email</span>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  className="w-full rounded-[7px] border border-[var(--edge)] bg-[var(--field)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--ink-2)]">Phone</span>
                <input
                  type="text"
                  value={draft.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  className="w-full rounded-[7px] border border-[var(--edge)] bg-[var(--field)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--ink-2)]">Location</span>
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  className="w-full rounded-[7px] border border-[var(--edge)] bg-[var(--field)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--ink-2)]">Portfolio / Link</span>
                <input
                  type="text"
                  value={draft.website}
                  onChange={(e) => updateField('website', e.target.value)}
                  className="w-full rounded-[7px] border border-[var(--edge)] bg-[var(--field)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink-2)]">Professional summary</span>
              <textarea
                rows={3}
                value={draft.summary}
                onChange={(e) => updateField('summary', e.target.value)}
                className="w-full rounded-[7px] border border-[var(--edge)] bg-[var(--field)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink-2)]">Skills (comma-separated)</span>
              <input
                type="text"
                value={draft.skills}
                onChange={(e) => updateField('skills', e.target.value)}
                className="w-full rounded-[7px] border border-[var(--edge)] bg-[var(--field)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
              />
            </label>
          </div>

          <div className="glass-recessed rounded-[10px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-2)]">
                Experience
              </h2>
              <button
                type="button"
                onClick={addExperience}
                className="glass-pill inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)]"
              >
                <Plus className="h-3 w-3" />
                <span>Add role</span>
              </button>
            </div>

            <div className="space-y-3">
              {draft.experience.map((exp) => (
                <div
                  key={exp.id}
                  className="rounded-[8px] border border-[var(--edge)] bg-[var(--surface)] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      aria-label="Job role"
                      value={exp.role}
                      onChange={(e) => updateExperience(exp.id, { role: e.target.value })}
                      placeholder="Role"
                      className="flex-1 rounded-[6px] border border-[var(--edge)] bg-[var(--field)] px-2 py-1 text-xs font-semibold text-[var(--ink)]"
                    />
                    <button
                      type="button"
                      onClick={() => removeExperience(exp.id)}
                      aria-label="Remove experience"
                      className="p-1 text-[var(--ink-3)] hover:text-[var(--ink)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      aria-label="Company"
                      value={exp.company}
                      onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                      placeholder="Company"
                      className="rounded-[6px] border border-[var(--edge)] bg-[var(--field)] px-2 py-1 text-xs text-[var(--ink)]"
                    />
                    <input
                      type="text"
                      aria-label="Dates"
                      value={exp.period}
                      onChange={(e) => updateExperience(exp.id, { period: e.target.value })}
                      placeholder="2023 – Present"
                      className="rounded-[6px] border border-[var(--edge)] bg-[var(--field)] px-2 py-1 text-xs text-[var(--ink)]"
                    />
                  </div>
                  <textarea
                    rows={3}
                    aria-label="Bullet points"
                    value={exp.bullets}
                    onChange={(e) => updateExperience(exp.id, { bullets: e.target.value })}
                    placeholder="One accomplishment per line"
                    className="w-full rounded-[6px] border border-[var(--edge)] bg-[var(--field)] px-2 py-1 text-xs text-[var(--ink)]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="glass-recessed rounded-[10px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-2)]">
                Education
              </h2>
              <button
                type="button"
                onClick={addEducation}
                className="glass-pill inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)]"
              >
                <Plus className="h-3 w-3" />
                <span>Add education</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {draft.education.map((edu) => (
                <div
                  key={edu.id}
                  className="rounded-[8px] border border-[var(--edge)] bg-[var(--surface)] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      aria-label="Degree"
                      value={edu.degree}
                      onChange={(e) => updateEducation(edu.id, { degree: e.target.value })}
                      placeholder="Degree"
                      className="flex-1 rounded-[6px] border border-[var(--edge)] bg-[var(--field)] px-2 py-1 text-xs font-semibold text-[var(--ink)]"
                    />
                    <button
                      type="button"
                      onClick={() => removeEducation(edu.id)}
                      aria-label="Remove education"
                      className="p-1 text-[var(--ink-3)] hover:text-[var(--ink)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      aria-label="School"
                      value={edu.school}
                      onChange={(e) => updateEducation(edu.id, { school: e.target.value })}
                      placeholder="School"
                      className="rounded-[6px] border border-[var(--edge)] bg-[var(--field)] px-2 py-1 text-xs text-[var(--ink)]"
                    />
                    <input
                      type="text"
                      aria-label="Graduation period"
                      value={edu.period}
                      onChange={(e) => updateEducation(edu.id, { period: e.target.value })}
                      placeholder="2016 – 2020"
                      className="rounded-[6px] border border-[var(--edge)] bg-[var(--field)] px-2 py-1 text-xs text-[var(--ink)]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live A4 ATS Paper Preview */}
        <div className="lg:col-span-7">
          <div className="resume-print-sheet rounded-[10px] border border-[var(--edge-strong)] bg-white text-[#111110] p-6 sm:p-8 shadow-[var(--sh)] space-y-5">
            <header className="border-b border-[#d4d4d0] pb-3.5 space-y-1">
              <h2 className="text-[22px] font-extrabold tracking-tight text-[#111110]">
                {draft.name || 'Your Name'}
              </h2>
              {draft.title && (
                <div className="text-[13.5px] font-semibold text-[#3f3e3a]">{draft.title}</div>
              )}
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-[#5c5a54]">
                {[draft.email, draft.phone, draft.location, draft.website]
                  .map((v) => v.trim())
                  .filter(Boolean)
                  .map((item) => (
                    <span key={item}>{item}</span>
                  ))}
              </div>
            </header>

            {draft.summary.trim() && (
              <section className="space-y-1">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#4a4843]">
                  Summary
                </h3>
                <p className="text-[12.5px] leading-relaxed text-[#22211e]">{draft.summary}</p>
              </section>
            )}

            {draft.experience.length > 0 && (
              <section className="space-y-2.5">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#4a4843]">
                  Experience
                </h3>
                <div className="space-y-3">
                  {draft.experience.map((exp) => {
                    const bullets = exp.bullets
                      .split('\n')
                      .map((b) => b.trim().replace(/^[-•]\s*/, ''))
                      .filter(Boolean);
                    return (
                      <div key={exp.id} className="space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="text-[13px] font-bold text-[#111110]">
                            {exp.role}
                            {exp.company ? ` · ${exp.company}` : ''}
                          </div>
                          {exp.period && (
                            <div className="text-[11.5px] font-medium text-[#5c5a54]">
                              {exp.period}
                            </div>
                          )}
                        </div>
                        {bullets.length > 0 && (
                          <ul className="list-disc pl-4 space-y-0.5 text-[12px] leading-snug text-[#22211e]">
                            {bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {draft.education.length > 0 && (
              <section className="space-y-1.5">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#4a4843]">
                  Education
                </h3>
                <div className="space-y-1">
                  {draft.education.map((edu) => (
                    <div key={edu.id} className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="text-[12.5px] font-semibold text-[#111110]">
                        {edu.degree}
                        {edu.school ? `, ${edu.school}` : ''}
                      </div>
                      {edu.period && (
                        <div className="text-[11.5px] text-[#5c5a54]">{edu.period}</div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {skillList.length > 0 && (
              <section className="space-y-1.5">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#4a4843]">
                  Skills
                </h3>
                <p className="text-[12px] leading-relaxed text-[#22211e]">
                  {skillList.join(' · ')}
                </p>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
