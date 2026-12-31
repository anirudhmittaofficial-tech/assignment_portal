const mongoose = require('mongoose');

const SUBMISSION_STATUSES = ['submitted', 'late', 'graded'];

const submissionSchema = new mongoose.Schema(
  {
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assignment',
      required: [true, 'Assignment reference is required'],
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student reference is required'],
    },
    content: {
      type: String,
      required: [true, 'Submission content is required'],
      trim: true,
      maxlength: [10000, 'Submission content cannot exceed 10000 characters'],
    },
    fileUrl: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: SUBMISSION_STATUSES,
        message: 'Status must be submitted, late, or graded',
      },
      default: 'submitted',
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    score: {
      type: Number,
      min: [0, 'Score cannot be negative'],
      default: null,
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: [2000, 'Feedback cannot exceed 2000 characters'],
      default: '',
    },
    gradedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    gradedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate submissions by the same student for the same assignment.
submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

module.exports = mongoose.model('Submission', submissionSchema);
module.exports.SUBMISSION_STATUSES = SUBMISSION_STATUSES;
