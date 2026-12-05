import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  LayoutGrid,
  Search,
  Sparkles,
  Table2,
  Trash2,
  Upload,
  Users
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Button } from '../components/Button';
import { Page } from '../components/Navbar';
import {
  AnalysisRecord,
  ComparisonCandidate,
  compareResumes,
  User
} from '../services/api';

interface ComparePageProps {
  go: (p: Page) => void;
  onSelectAnalysis: (a: AnalysisRecord) => void;
  currentUser: User | null;
  onOpenAuthModal: () => void;
  onLogout: () => void;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function ComparePage({
  go,
  onSelectAnalysis,
  currentUser,
  onOpenAuthModal,
  onLogout
}: ComparePageProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [jobDescription, setJobDescription] = useState<string>(
    'We are seeking a Senior Full Stack Engineer proficient in Python, FastAPI, React, TypeScript, and PostgreSQL. Experience with Docker, REST APIs, and automated testing is strongly preferred.'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [results, setResults] = useState<ComparisonCandidate[]>([]);
  const [batchErrors, setBatchErrors] = useState<{ file_name: string; error: string }[]>([]);
  const [sortBy, setSortBy] = useState<'match' | 'ats'>('match');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [skillFilter, setSkillFilter] = useState('');

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const selected = Array.from(e.target.files);
    setFiles(prev => {
      const existingNames = new Set(prev.map(f => f.name));
      const merged = [...prev, ...selected.filter(f => !existingNames.has(f.name))];
      return merged.slice(0, 10);
    });
    setErrorMsg('');
  };

  const removeFile = (name: string) => {
    setFiles(prev => prev.filter(f => f.name !== name));
  };

  const handleCompare = async () => {
    if (files.length < 2) {
      setErrorMsg('Please select at least 2 resume files (PDF or DOCX) to compare.');
      return;
    }
    if (!jobDescription.trim()) {
      setErrorMsg('Please provide a target Job Description.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    setBatchErrors([]);

    try {
      const response = await compareResumes(files, jobDescription);
      setResults(response.results);
      setBatchErrors(response.errors || []);
      if (response.results.length === 0) {
        setErrorMsg('No resumes could be parsed successfully. Check the file errors below.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to compare resumes.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayedResults = useMemo(() => {
    const query = skillFilter.trim().toLowerCase();
    const filtered = query
      ? results.filter(c => {
          const haystack = [
            c.candidate_name,
            c.candidate_email,
            c.file_name,
            ...c.matching_skills,
            ...c.skills
          ]
            .join(' ')
            .toLowerCase();
          return haystack.includes(query);
        })
      : [...results];

    filtered.sort((a, b) =>
      sortBy === 'match'
        ? b.match_percentage - a.match_percentage || b.ats_score - a.ats_score
        : b.ats_score - a.ats_score || b.match_percentage - a.match_percentage
    );

    return filtered;
  }, [results, sortBy, skillFilter]);

  const exportComparisonCsv = () => {
    if (displayedResults.length === 0) return;

    const headers = [
      'Rank',
      'Candidate Name',
      'Email',
      'File Name',
      'JD Match (%)',
      'ATS Score (%)',
      'ATS Level',
      'Matched Skills',
      'Missing Skills'
    ];

    const rows = displayedResults.map((c, idx) => [
      idx + 1,
      c.candidate_name || 'Candidate',
      c.candidate_email || '',
      c.file_name,
      c.match_percentage.toFixed(1),
      c.ats_score.toFixed(1),
      c.ats_level,
      c.matching_skills.join('; '),
      c.missing_skills.join('; ')
    ]);

    const csv = [headers, ...rows]
      .map(row => row.map(escapeCsvCell).join(','))
      .join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hirewise_candidate_comparison.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      go={go}
      active="Compare Candidates"
      currentUser={currentUser}
      onOpenAuthModal={onOpenAuthModal}
      onLogout={onLogout}
    >
      <div className="crumb">
        Workspace <ChevronRight size={13} /> Compare Candidates
      </div>

      <div className="analyzeHead">
        <span className="eyebrow">
          <Users size={14} /> Recruiter Screening Mode
        </span>
        <h2>Side-by-Side Candidate Comparison</h2>
        <p>
          Upload 2 to 10 resumes against a single Job Description to rank candidates by JD match and ATS readiness.
        </p>
      </div>

      {errorMsg && (
        <div
          style={{
            background: '#ef444415',
            border: '1px solid #ef444455',
            color: '#fca5a5',
            padding: '12px 16px',
            borderRadius: 10,
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}
        >
          <AlertCircle size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="uploadColumns">
        <section className="uploadCard">
          <span className="step">01</span>
          <h3>Upload Candidate Resumes (2–10)</h3>
          <p>Select multiple PDF or DOCX files to rank side by side</p>
          <label className={'dropzone ' + (files.length >= 2 ? 'done' : '')}>
            <input type="file" accept=".pdf,.docx,.doc" multiple onChange={handleFilesChange} />
            <span className="uploadIcon">
              <Upload size={24} />
            </span>
            <b>
              {files.length > 0
                ? `${files.length} resume${files.length === 1 ? '' : 's'} selected`
                : 'Click to browse or drop multiple resumes'}
            </b>
            <span>Supports .pdf and .docx (max 10 files)</span>
          </label>

          {files.length > 0 && (
            <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {files.map(f => (
                <div
                  key={f.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    fontSize: 13
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={15} />
                    {f.name} ({(f.size / 1024).toFixed(1)} KB)
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFile(f.name)}
                    aria-label={`Remove ${f.name}`}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#fca5a5',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="uploadCard">
          <span className="step">02</span>
          <h3>Target Job Description</h3>
          <p>All uploaded candidates will be scored and ranked against this role</p>
          <textarea
            aria-label="Target job description"
            value={jobDescription}
            onChange={e => setJobDescription(e.target.value)}
            placeholder="Paste target job requirements, skills, and qualifications here..."
          />
          <span className="characters">{jobDescription.length} characters</span>
        </section>
      </div>

      <div className="analyzeAction">
        <div>
          <Sparkles size={20} />
          <span>
            <b>Batch Ranking Engine Ready</b>
            <small>Scores ATS compliance & TF-IDF + skill taxonomy fit for every candidate</small>
          </span>
        </div>
        <Button onClick={handleCompare} disabled={isSubmitting || files.length < 2}>
          {isSubmitting ? 'Comparing Candidates...' : `Compare ${files.length} Resumes`} <Sparkles size={16} />
        </Button>
      </div>

      {batchErrors.length > 0 && (
        <div
          style={{
            marginTop: 20,
            background: '#f59e0b15',
            border: '1px solid #f59e0b55',
            borderRadius: 10,
            padding: 14,
            color: '#fcd34d',
            fontSize: 13
          }}
        >
          <strong>Skipped files:</strong>
          <ul style={{ margin: '6px 0 0 18px' }}>
            {batchErrors.map(be => (
              <li key={be.file_name}>
                {be.file_name}: {be.error}
              </li>
            ))}
          </ul>
        </div>
      )}

      {results.length > 0 && (
        <section style={{ marginTop: 28 }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              marginBottom: 16
            }}
          >
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Award size={20} style={{ color: '#60a5fa' }} />
              Ranked Comparison ({displayedResults.length} of {results.length} Candidates)
            </h3>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, opacity: 0.6 }} />
                <input
                  type="text"
                  value={skillFilter}
                  onChange={e => setSkillFilter(e.target.value)}
                  placeholder="Filter by skill or name..."
                  aria-label="Filter candidates by skill or name"
                  style={{
                    padding: '7px 10px 7px 30px',
                    borderRadius: 8,
                    border: '1px solid rgba(255,255,255,0.14)',
                    background: 'rgba(255,255,255,0.04)',
                    color: 'inherit',
                    fontSize: 13
                  }}
                />
              </div>

              <Button
                kind="ghost"
                onClick={() => setSortBy(prev => (prev === 'match' ? 'ats' : 'match'))}
              >
                Sort: {sortBy === 'match' ? 'JD Match %' : 'ATS Score %'}
              </Button>

              <Button
                kind="ghost"
                onClick={() => setViewMode(prev => (prev === 'cards' ? 'table' : 'cards'))}
              >
                {viewMode === 'cards' ? <Table2 size={15} /> : <LayoutGrid size={15} />}
                {viewMode === 'cards' ? 'Table' : 'Cards'}
              </Button>

              <Button onClick={exportComparisonCsv} disabled={displayedResults.length === 0}>
                <Download size={15} /> Export CSV
              </Button>
            </div>
          </div>

          {viewMode === 'table' ? (
            <div className="uploadCard" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.12)', textAlign: 'left' }}>
                    <th style={{ padding: '10px 8px' }}>Rank</th>
                    <th style={{ padding: '10px 8px' }}>Candidate</th>
                    <th style={{ padding: '10px 8px' }}>JD Match</th>
                    <th style={{ padding: '10px 8px' }}>ATS Score</th>
                    <th style={{ padding: '10px 8px' }}>Matched Skills</th>
                    <th style={{ padding: '10px 8px' }}>Missing Skills</th>
                    <th style={{ padding: '10px 8px' }}>Report</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedResults.map((candidate, idx) => (
                    <tr
                      key={candidate.analysis_id}
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
                    >
                      <td style={{ padding: '10px 8px', fontWeight: 700 }}>#{idx + 1}</td>
                      <td style={{ padding: '10px 8px' }}>
                        <div style={{ fontWeight: 600 }}>{candidate.candidate_name || 'Candidate'}</div>
                        <div style={{ fontSize: 11, opacity: 0.7 }}>{candidate.file_name}</div>
                      </td>
                      <td style={{ padding: '10px 8px', fontWeight: 700, color: '#60a5fa' }}>
                        {candidate.match_percentage.toFixed(1)}%
                      </td>
                      <td style={{ padding: '10px 8px', fontWeight: 700, color: '#4ade80' }}>
                        {candidate.ats_score.toFixed(1)}%
                      </td>
                      <td style={{ padding: '10px 8px', maxWidth: 220 }}>
                        {candidate.matching_skills.slice(0, 6).join(', ') || 'None'}
                      </td>
                      <td style={{ padding: '10px 8px', maxWidth: 220, color: '#fca5a5' }}>
                        {candidate.missing_skills.slice(0, 6).join(', ') || 'None'}
                      </td>
                      <td style={{ padding: '10px 8px' }}>
                        <Button
                          kind="ghost"
                          onClick={() => {
                            onSelectAnalysis(candidate.analysis);
                            go('results');
                          }}
                        >
                          Open <ChevronRight size={14} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                gap: 16
              }}
            >
              {displayedResults.map((candidate, idx) => (
                <div
                  key={candidate.analysis_id}
                  className="uploadCard"
                  style={{
                    border:
                      idx === 0
                        ? '1px solid rgba(59, 130, 246, 0.7)'
                        : '1px solid rgba(255,255,255,0.08)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 10
                    }}
                  >
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 999,
                        background: idx === 0 ? '#2563eb' : 'rgba(255,255,255,0.08)',
                        color: '#fff'
                      }}
                    >
                      Rank #{idx + 1}
                    </span>
                    <span style={{ fontSize: 12, opacity: 0.75 }}>{candidate.file_name}</span>
                  </div>

                  <h4 style={{ margin: '4px 0' }}>{candidate.candidate_name || 'Candidate'}</h4>
                  <p style={{ fontSize: 12, opacity: 0.75, marginBottom: 14 }}>
                    {candidate.candidate_email || 'No email detected'}
                  </p>

                  <div style={{ display: 'flex', gap: 16, marginBottom: 14 }}>
                    <div>
                      <div style={{ fontSize: 11, opacity: 0.7 }}>JD Match</div>
                      <div style={{ fontSize: 22, fontWeight: 700, color: '#60a5fa' }}>
                        {candidate.match_percentage.toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, opacity: 0.7 }}>ATS Score</div>
                      <div style={{ fontSize: 22, fontWeight: 700, color: '#4ade80' }}>
                        {candidate.ats_score.toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: 12, marginBottom: 8 }}>
                    <strong style={{ color: '#4ade80' }}>
                      <CheckCircle2 size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      Matched ({candidate.matching_skills.length}):
                    </strong>{' '}
                    {candidate.matching_skills.length > 0
                      ? candidate.matching_skills.slice(0, 8).join(', ')
                      : 'None'}
                  </div>

                  <div style={{ fontSize: 12, marginBottom: 16 }}>
                    <strong style={{ color: '#fca5a5' }}>
                      Missing ({candidate.missing_skills.length}):
                    </strong>{' '}
                    {candidate.missing_skills.length > 0
                      ? candidate.missing_skills.slice(0, 8).join(', ')
                      : 'None'}
                  </div>

                  <Button
                    kind="ghost"
                    onClick={() => {
                      onSelectAnalysis(candidate.analysis);
                      go('results');
                    }}
                  >
                    View Full Report <ChevronRight size={15} />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </AppShell>
  );
}
