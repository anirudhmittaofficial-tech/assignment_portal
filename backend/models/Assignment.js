const mongoose = require('mongoose');

const ASSIGNMENT_STATUSES = ['open', 'closed'];

const assignmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Assignment title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Assignment description is required'],
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    subject: {
      type: String,
      trim: true,
      maxlength: [100, 'Subject cannot exceed 100 characters'],
      default: 'General',
    },
    deadline: {
      type: Date,
      required: [true, 'Deadline is required'],
    },
    maxScore: {
      type: Number,
      default: 100,
      min: [1, 'Max score must be at least 1'],
      max: [1000, 'Max score cannot exceed 1000'],
    },
    status: {
      type: String,
      enum: {
        values: ASSIGNMENT_STATUSES,
        message: 'Status must be open or closed',
      },
      default: 'open',
    },
    resultsPublished: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator is required'],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Assignment', assignmentSchema);
module.exports.ASSIGNMENT_STATUSES = ASSIGNMENT_STATUSES;
