import { useEffect, useState } from 'react';
import { api, getStoredToken, resolveFileUrl, setStoredToken } from './api';
import AuthForm from './components/AuthForm';
import AssignmentModal from './components/AssignmentModal';
import {
  FacultySubmissionsModal,
  SubmitWorkModal,
  ViewSubmissionModal,
} from './components/SubmissionsModal';

function formatShortDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(Boolean(getStoredToken()));
  const [nav, setNav] = useState('assessments');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [assignments, setAssignments] = useState([]);
  const [mySubmissions, setMySubmissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editingAssignment, setEditingAssignment] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitTarget, setSubmitTarget] = useState(null);
  const [viewTarget, setViewTarget] = useState(null);
  const [submissionsTarget, setSubmissionsTarget] = useState(null);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;
    api
      .getMe()
      .then((res) => setUser(res.user))
      .catch(() => setStoredToken(''))
      .finally(() => setCheckingAuth(false));
  }, []);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const assignData = await api.getAssignments();
      setAssignments(assignData.assignments);
      if (user.role === 'student') {
        const subData = await api.getMySubmissions();
        setMySubmissions(subData.submissions);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleAuthSuccess = (token, loggedInUser) => {
    setStoredToken(token);
    setUser(loggedInUser);
    setNotice('');
    setError('');
  };

  const handleLogout = () => {
    setStoredToken('');
    setUser(null);
    setSelectedSubject('');
    setAssignments([]);
    setMySubmissions([]);
  };

  const handleDeleteAssignment = async (id) => {
    setError('');
    setNotice('');
    try {
      await api.deleteAssignment(id);
      setNotice('Assignment deleted.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (checkingAuth) {
    return (
      <div className="content">
        <p className="muted">Restoring session...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthForm onAuthSuccess={handleAuthSuccess} />;
  }

  const isFaculty = user.role === 'faculty';
  const mySubmissionByAssignment = Object.fromEntries(
    mySubmissions.map((s) => [s.assignment?._id || s.assignment, s])
  );

  const subjects = Array.from(
    new Set(assignments.map((a) => a.subject || 'General'))
  ).sort();

  const getRowStatusKey = (a) => {
    const pastDeadline = new Date() > new Date(a.deadline);
    const canSubmit = a.status === 'open' && !pastDeadline;
    const mySub = mySubmissionByAssignment[a._id];

    if (isFaculty) {
      if (a.resultsPublished) return 'published';
      return canSubmit ? 'open' : 'closed';
    }
    if (mySub) {
      return 'submitted';
    }
    return canSubmit ? 'ongoing' : 'missed';
  };

  const filteredAssignments = assignments.filter((a) => {
    const subj = a.subject || 'General';
    if (!isFaculty && selectedSubject && subj !== selectedSubject) return false;
    if (statusFilter && getRowStatusKey(a) !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      subj.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand-title">ASSIGNMENT PORTAL</div>
          <div className="sidebar-brand-sub">Academics &amp; Submissions</div>
        </div>

        <nav className="nav-list">
          <button
            type="button"
            className={`nav-item ${nav === 'assessments' ? 'active' : ''}`}
            onClick={() => {
              setNav('assessments');
              setSearch('');
            }}
          >
            {isFaculty ? 'My Assessments' : 'Assessments'}
          </button>
          {!isFaculty && (
            <button
              type="button"
              className={`nav-item ${nav === 'gradebook' ? 'active' : ''}`}
              onClick={() => setNav('gradebook')}
            >
              Gradebook
            </button>
          )}
        </nav>

        <button type="button" className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="kicker">
            Academics / {nav === 'assessments' ? 'Assessments' : 'Gradebook'}
          </div>
          <div className="user-bar">
            <span>
              <strong>{user.name}</strong> ({user.regNo})
            </span>
            <span className={`badge badge-${user.role}`}>{user.role}</span>
          </div>
        </header>

        <main className="content">
          {error && <div className="alert alert-error">{error}</div>}
          {notice && <div className="alert alert-success">{notice}</div>}

          <div className="card header-card row-between">
            <div>
              <div className="kicker">
                {isFaculty ? `Faculty · ${user.subject || 'Assigned Subject'}` : 'Academics'}
              </div>
              <h2 style={{ margin: '2px 0 0' }}>
                {nav === 'assessments'
                  ? isFaculty
                    ? 'My Assessments'
                    : 'Assessments'
                  : 'Gradebook'}
              </h2>
            </div>
            {isFaculty && (
              <button
                type="button"
                className="btn"
                onClick={() => setShowCreateModal(true)}
              >
                + New Assignment
              </button>
            )}
          </div>

          {nav === 'assessments' ? (
            <>
              <div className="toolbar">
                <input
                  className="search-input"
                  placeholder={
                    isFaculty ? 'Search my assignments...' : 'Search assessments or subjects...'
                  }
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {!isFaculty && (
                  <select
                    className="select-input"
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                  >
                    <option value="">All subjects</option>
                    {subjects.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  className="select-input"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  {isFaculty ? (
                    <>
                      <option value="">All statuses</option>
                      <option value="open">Open</option>
                      <option value="closed">Closed / Past Due</option>
                      <option value="published">Published</option>
                    </>
                  ) : (
                    <>
                      <option value="">All statuses</option>
                      <option value="ongoing">Ongoing</option>
                      <option value="submitted">Submitted</option>
                      <option value="missed">Not submitted / Missed</option>
                    </>
                  )}
                </select>
              </div>

              <div className="card table-card">
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Assessment</th>
                        <th>Subject</th>
                        <th>Start</th>
                        <th>Due</th>
                        <th>Points</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={7} className="muted">
                            Loading assessments...
                          </td>
                        </tr>
                      ) : filteredAssignments.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="muted">
                            No assessments found.
                          </td>
                        </tr>
                      ) : (
                        filteredAssignments.map((a) => {
                          const pastDeadline = new Date() > new Date(a.deadline);
                          const mySub = mySubmissionByAssignment[a._id];
                          const isOwner =
                            a.createdBy?._id === user.id || a.createdBy === user.id;

                          const canSubmit = a.status === 'open' && !pastDeadline;

                          let statusLabel = 'Ongoing';
                          let statusClass = 'badge-ongoing';
                          if (isFaculty) {
                            statusLabel = a.resultsPublished
                              ? 'Published'
                              : canSubmit
                                ? 'Open'
                                : 'Closed';
                            statusClass = a.resultsPublished
                              ? 'badge-graded'
                              : canSubmit
                                ? 'badge-open'
                                : 'badge-closed';
                          } else if (mySub?.status === 'graded') {
                            statusLabel = 'Published';
                            statusClass = 'badge-graded';
                          } else if (mySub) {
                            statusLabel = 'Submitted';
                            statusClass = 'badge-submitted';
                          } else if (!canSubmit) {
                            statusLabel = 'Not submitted / Missed';
                            statusClass = 'badge-closed';
                          }

                          return (
                            <tr key={a._id}>
                              <td>
                                <div className="assessment-title">{a.title}</div>
                                <div className="assessment-sub">FILE UPLOAD</div>
                              </td>
                              <td>{a.subject || 'General'}</td>
                              <td>{formatShortDate(a.createdAt)}</td>
                              <td>{formatShortDate(a.deadline)}</td>
                              <td>{a.maxScore}</td>
                              <td>
                                <span className={`badge ${statusClass}`}>{statusLabel}</span>
                              </td>
                              <td>
                                <div className="actions">
                                  {!isFaculty ? (
                                    <>
                                      {mySub && (
                                        <button
                                          type="button"
                                          className="icon-btn"
                                          onClick={() =>
                                            setViewTarget({ assignment: a, submission: mySub })
                                          }
                                        >
                                          {mySub.status === 'graded' ? 'Result' : 'View'}
                                        </button>
                                      )}
                                      {canSubmit && mySub?.status !== 'graded' && (
                                        <button
                                          type="button"
                                          className="icon-btn icon-btn-upload"
                                          onClick={() =>
                                            setSubmitTarget({ assignment: a, existing: mySub })
                                          }
                                        >
                                          {mySub ? 'Resubmit' : 'Upload'}
                                        </button>
                                      )}
                                      {!mySub && !canSubmit && (
                                        <span className="muted">—</span>
                                      )}
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        className="icon-btn"
                                        onClick={() => setSubmissionsTarget(a)}
                                      >
                                        Submissions
                                      </button>
                                      {isOwner && (
                                        <>
                                          <button
                                            type="button"
                                            className="icon-btn"
                                            onClick={() => setEditingAssignment(a)}
                                          >
                                            Edit
                                          </button>
                                          <button
                                            type="button"
                                            className="btn btn-danger btn-sm"
                                            onClick={() => handleDeleteAssignment(a._id)}
                                          >
                                            Delete
                                          </button>
                                        </>
                                      )}
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="card table-card">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Assessment</th>
                      <th>Submitted</th>
                      <th>Attachment</th>
                      <th>Score</th>
                      <th>Status</th>
                      <th>Feedback</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isFaculty ? (
                      <tr>
                        <td colSpan={6} className="muted">
                          Select &ldquo;Submissions&rdquo; on any assignment in the Assessments tab
                          to review and grade student uploads.
                        </td>
                      </tr>
                    ) : mySubmissions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="muted">
                          No submissions yet.
                        </td>
                      </tr>
                    ) : (
                      mySubmissions.map((s) => (
                        <tr key={s._id}>
                          <td className="assessment-title">
                            {s.assignment?.title || 'Assignment'}
                          </td>
                          <td>{formatShortDate(s.submittedAt)}</td>
                          <td>
                            {s.fileUrl ? (
                              <a href={resolveFileUrl(s.fileUrl)} target="_blank" rel="noreferrer">
                                View File
                              </a>
                            ) : (
                              <span className="muted">Text only</span>
                            )}
                          </td>
                          <td>
                            {s.status === 'graded'
                              ? `${s.score} / ${s.assignment?.maxScore ?? 100}`
                              : '—'}
                          </td>
                          <td>
                            <span className={`badge badge-${s.status}`}>
                              {s.status === 'graded' ? 'Published' : s.status}
                            </span>
                          </td>
                          <td>{s.feedback || '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {(showCreateModal || editingAssignment) && (
        <AssignmentModal
          assignment={editingAssignment}
          defaultSubject={selectedSubject || user.subject}
          onClose={() => {
            setShowCreateModal(false);
            setEditingAssignment(null);
          }}
          onSaved={async (msg) => {
            setShowCreateModal(false);
            setEditingAssignment(null);
            setNotice(msg);
            await loadData();
          }}
        />
      )}

      {submitTarget && (
        <SubmitWorkModal
          assignment={submitTarget.assignment}
          existingSubmission={submitTarget.existing}
          onClose={() => setSubmitTarget(null)}
          onSubmitted={async (msg) => {
            setSubmitTarget(null);
            setNotice(msg);
            await loadData();
          }}
        />
      )}

      {viewTarget && (
        <ViewSubmissionModal
          assignment={viewTarget.assignment}
          submission={viewTarget.submission}
          onClose={() => setViewTarget(null)}
        />
      )}

      {submissionsTarget && (
        <FacultySubmissionsModal
          assignment={submissionsTarget}
          onClose={() => setSubmissionsTarget(null)}
          onPublished={loadData}
        />
      )}
    </div>
  );
}
