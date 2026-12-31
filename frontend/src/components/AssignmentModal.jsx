import { useState } from 'react';
import { api } from '../api';

function toLocalInputValue(isoDate) {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AssignmentModal({ assignment, defaultSubject, onClose, onSaved }) {
  const isEditing = Boolean(assignment);
  const [title, setTitle] = useState(assignment?.title || '');
  const [subject, setSubject] = useState(assignment?.subject || defaultSubject || 'General');
  const [description, setDescription] = useState(assignment?.description || '');
  const [deadline, setDeadline] = useState(
    assignment ? toLocalInputValue(assignment.deadline) : ''
  );
  const [maxScore, setMaxScore] = useState(assignment?.maxScore ?? 100);
  const [status, setStatus] = useState(assignment?.status || 'open');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        title,
        subject: subject.trim() || 'General',
        description,
        deadline: new Date(deadline).toISOString(),
        maxScore: Number(maxScore),
        status,
      };
      if (isEditing) {
        await api.updateAssignment(assignment._id, payload);
      } else {
        await api.createAssignment(payload);
      }
      onSaved(isEditing ? 'Assignment updated.' : 'Assignment created.');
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
          <h3 style={{ margin: 0 }}>{isEditing ? 'Edit Assignment' : 'New Assignment'}</h3>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. TE Lab Report-II"
              required
            />
          </div>

          <div className="field">
            <label>Subject</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. RPE / Backend / CS204"
            />
          </div>

          <div className="field">
            <label>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Assignment instructions..."
              required
            />
          </div>

          <div className="field">
            <label>Deadline</label>
            <input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              required
            />
          </div>

          <div className="row-between">
            <div className="field" style={{ flex: 1 }}>
              <label>Max Score</label>
              <input
                type="number"
                min={1}
                max={1000}
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
                required
              />
            </div>

            <div className="field" style={{ flex: 1 }}>
              <label>Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="open">open</option>
                <option value="closed">closed</option>
              </select>
            </div>
          </div>

          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={loading}>
              {loading ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Assignment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
