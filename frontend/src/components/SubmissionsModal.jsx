import { useEffect, useState } from 'react';
import { api, resolveFileUrl } from '../api';

export function SubmitWorkModal({ assignment, existingSubmission, onClose, onSubmitted }) {
  const [content, setContent] = useState(existingSubmission?.content || '');
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState(
    existingSubmission?.fileUrl?.startsWith('http') ? existingSubmission.fileUrl : ''
  );
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let res;
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        if (content.trim()) {
          formData.append('content', content.trim());
        }
        res = await api.submitAssignment(assignment._id, formData);
      } else {
        const payload = { content };
        if (fileUrl.trim()) {
          payload.fileUrl = fileUrl.trim();
        }
        res = await api.submitAssignment(assignment._id, payload);
      }

      onSubmitted(
        existingSubmission
          ? `Resubmitted successfully (ID: ${res.submission._id}).`
          : `Submitted successfully (ID: ${res.submission._id}).`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal" onClick={(e) => e.stopPropagation()}>
        <div className="row-between" style={{ marginBottom: 14 }}>
          <div>
            <div className="kicker">{assignment.subject || 'General'}</div>
            <h3 style={{ margin: 0 }}>
              {existingSubmission ? 'Resubmit' : 'Submit'}: {assignment.title}
            </h3>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label className="file-drop">
            <input
              type="file"
              accept=".pdf,.doc,.docx,.zip,.txt,.png,.jpg,.jpeg"
              style={{ display: 'none' }}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <div style={{ fontWeight: 700, color: 'var(--primary)' }}>
              {file ? `Selected: ${file.name}` : 'Click to choose file from your computer'}
            </div>
            <div className="muted" style={{ fontSize: '0.8rem', marginTop: 4 }}>
              PDF, DOC, DOCX, ZIP, TXT, PNG, JPG (max 10 MB)
            </div>
          </label>

          {existingSubmission?.fileUrl && !file && (
            <p className="muted" style={{ marginTop: 0 }}>
              Current file:{' '}
              <a href={resolveFileUrl(existingSubmission.fileUrl)} target="_blank" rel="noreferrer">
                {existingSubmission.fileUrl}
              </a>
            </p>
          )}

          <div className="field">
            <label>Notes / Submission Content {file ? '(optional with file)' : '*'}</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your notes, answer, or summary..."
              required={!file}
            />
          </div>

          {!file && (
            <div className="field">
              <label>External / Repository URL (optional)</label>
              <input
                type="url"
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                placeholder="https://github.com/..."
              />
            </div>
          )}

          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={loading}>
              {loading
                ? 'Uploading...'
                : existingSubmission
                  ? 'Overwrite Submission'
                  : 'Submit Assignment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ViewSubmissionModal({ assignment, submission, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal" onClick={(e) => e.stopPropagation()}>
        <div className="row-between" style={{ marginBottom: 14 }}>
          <div>
            <div className="kicker">{assignment.subject || 'General'}</div>
            <h3 style={{ margin: 0 }}>{assignment.title}</h3>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="row-between" style={{ marginBottom: 12 }}>
          <span className={`badge badge-${submission.status === 'graded' ? 'graded' : 'submitted'}`}>
            {submission.status === 'graded' ? 'Published' : 'Submitted'}
          </span>
          <span className="muted">
            Submitted: {new Date(submission.submittedAt).toLocaleString()}
          </span>
        </div>

        <div className="card" style={{ padding: 14, background: '#f9fafb', marginBottom: 14 }}>
          <div className="kicker" style={{ marginBottom: 6 }}>Your Submission</div>
          <p style={{ margin: 0 }}>{submission.content}</p>
          {submission.fileUrl && (
            <p style={{ margin: '10px 0 0' }}>
              <a href={resolveFileUrl(submission.fileUrl)} target="_blank" rel="noreferrer">
                Open Submitted File
              </a>
            </p>
          )}
        </div>

        {submission.status === 'graded' ? (
          <div className="card" style={{ padding: 14, background: 'var(--success-bg)', borderColor: '#bbf7d0' }}>
            <div className="kicker" style={{ color: 'var(--success)', marginBottom: 4 }}>
              Evaluation Result
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--success)' }}>
              Score: {submission.score} / {assignment.maxScore}
            </div>
            {submission.feedback && (
              <p style={{ margin: '6px 0 0', color: 'var(--text)' }}>
                <strong>Feedback:</strong> {submission.feedback}
              </p>
            )}
          </div>
        ) : (
          <p className="muted" style={{ marginBottom: 0 }}>
            Not yet evaluated by faculty.
          </p>
        )}
      </div>
    </div>
  );
}

export function FacultySubmissionsModal({ assignment, onClose, onPublished }) {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [grades, setGrades] = useState({});
  const [editingIds, setEditingIds] = useState({});
  const [isPublished, setIsPublished] = useState(Boolean(assignment.resultsPublished));
  const [publishing, setPublishing] = useState(false);

  const loadSubmissions = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getSubmissionsForAssignment(assignment._id);
      setSubmissions(data.submissions);
      const initial = {};
      for (const s of data.submissions) {
        initial[s._id] = {
          score: s.score ?? '',
          feedback: s.feedback || '',
        };
      }
      setGrades(initial);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, [assignment._id]);

  const handleGrade = async (submissionId) => {
    setError('');
    setNotice('');
    const entry = grades[submissionId] || {};
    try {
      await api.gradeSubmission(submissionId, {
        score: Number(entry.score),
        feedback: entry.feedback || '',
      });
      setEditingIds((prev) => ({ ...prev, [submissionId]: false }));
      setNotice('Grade saved.');
      await loadSubmissions();
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePublish = async () => {
    setError('');
    setNotice('');
    setPublishing(true);
    try {
      await api.publishResults(assignment._id);
      setIsPublished(true);
      setNotice('Results published! Students can now view their marks.');
      if (onPublished) {
        await onPublished();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setPublishing(false);
    }
  };

  const hasAnyGraded = submissions.some((s) => s.status === 'graded');

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div className="row-between" style={{ marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0 }}>Submissions — {assignment.title}</h3>
            {isPublished && (
              <span className="badge badge-graded" style={{ marginTop: 6 }}>
                Published
              </span>
            )}
          </div>
          <div className="actions" style={{ marginTop: 0 }}>
            {!isPublished && (
              <button
                type="button"
                className="btn btn-sm"
                disabled={!hasAnyGraded || publishing}
                onClick={handlePublish}
                title={
                  hasAnyGraded
                    ? 'Publish evaluated grades to students'
                    : 'Grade at least one submission before publishing'
                }
              >
                {publishing ? 'Publishing...' : 'Publish Results'}
              </button>
            )}
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {notice && <div className="alert alert-success">{notice}</div>}

        {loading ? (
          <p className="muted">Loading submissions...</p>
        ) : submissions.length === 0 ? (
          <p className="muted">No student submissions yet.</p>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {submissions.map((s) => {
              const isGraded = s.status === 'graded';
              const isEditing = Boolean(editingIds[s._id]);
              const badgeLabel = isPublished && isGraded ? 'Published' : s.status;

              return (
                <div key={s._id} className="card" style={{ padding: 14 }}>
                  <div className="row-between">
                    <strong>
                      {s.student?.name} ({s.student?.regNo})
                    </strong>
                    <span className={`badge badge-${s.status}`}>{badgeLabel}</span>
                  </div>
                  <p style={{ margin: '8px 0' }}>{s.content}</p>
                  {s.fileUrl && (
                    <p className="muted" style={{ margin: '4px 0' }}>
                      Attachment:{' '}
                      <a href={resolveFileUrl(s.fileUrl)} target="_blank" rel="noreferrer">
                        Open Submitted File
                      </a>
                    </p>
                  )}

                  {isGraded && !isEditing ? (
                    <div
                      className="row-between"
                      style={{
                        marginTop: 10,
                        paddingTop: 10,
                        borderTop: '1px solid var(--border)',
                      }}
                    >
                      <div>
                        <strong>
                          Score: {s.score} / {assignment.maxScore}
                        </strong>
                        {s.feedback && (
                          <span className="muted" style={{ marginLeft: 10 }}>
                            Feedback: {s.feedback}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          setEditingIds((prev) => ({ ...prev, [s._id]: true }))
                        }
                      >
                        Edit Grade
                      </button>
                    </div>
                  ) : (
                    <div className="row-between" style={{ marginTop: 10 }}>
                      <input
                        type="number"
                        min={0}
                        max={assignment.maxScore}
                        placeholder={`Score / ${assignment.maxScore}`}
                        value={grades[s._id]?.score ?? ''}
                        onChange={(e) =>
                          setGrades((prev) => ({
                            ...prev,
                            [s._id]: { ...prev[s._id], score: e.target.value },
                          }))
                        }
                        style={{
                          width: 130,
                          padding: '6px 10px',
                          borderRadius: 6,
                          border: '1px solid var(--border)',
                        }}
                      />
                      <input
                        placeholder="Feedback (optional)"
                        value={grades[s._id]?.feedback ?? ''}
                        onChange={(e) =>
                          setGrades((prev) => ({
                            ...prev,
                            [s._id]: { ...prev[s._id], feedback: e.target.value },
                          }))
                        }
                        style={{
                          flex: 1,
                          padding: '6px 10px',
                          borderRadius: 6,
                          border: '1px solid var(--border)',
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleGrade(s._id)}
                      >
                        Save Grade
                      </button>
                      {isEditing && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            setEditingIds((prev) => ({ ...prev, [s._id]: false }))
                          }
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
