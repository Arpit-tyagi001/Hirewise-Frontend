import React, { useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ChevronRight,
  FileText,
  Sparkles,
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
          <h3 style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={20} style={{ color: '#60a5fa' }} />
            Ranked Comparison ({results.length} Candidates)
          </h3>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: 16
            }}
          >
            {results.map(candidate => (
              <div
                key={candidate.analysis_id}
                className="uploadCard"
                style={{
                  border:
                    candidate.rank === 1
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
                      background: candidate.rank === 1 ? '#2563eb' : 'rgba(255,255,255,0.08)',
                      color: '#fff'
                    }}
                  >
                    Rank #{candidate.rank}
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
        </section>
      )}
    </AppShell>
  );
}
