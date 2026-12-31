const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { AppError } = require('../middleware/errorHandler');

/**
 * Role 4 & 5: Student submits or resubmits work for an assignment.
 * POST /api/assignments/:id/submissions
 */
const submitAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return next(new AppError('Assignment not found', 404));
    }

    if (assignment.status !== 'open') {
      return next(new AppError('This assignment is closed and no longer accepts submissions', 400));
    }

    const now = new Date();
    if (now > assignment.deadline) {
      return next(new AppError('Submission deadline has passed', 403));
    }

    const content =
      (req.body.content && req.body.content.trim()) ||
      (req.file ? `Uploaded file: ${req.file.originalname}` : '');
    const fileUrl = req.file ? `/uploads/${req.file.filename}` : req.body.fileUrl;

    const result = await Submission.findOneAndUpdate(
      {
        assignment: assignment._id,
        student: req.user._id,
      },
      {
        $set: {
          content,
          fileUrl,
          status: 'submitted',
          submittedAt: now,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
        includeResultMetadata: true,
      }
    );

    const submission = result.value;
    const isResubmission = Boolean(
      result.lastErrorObject && result.lastErrorObject.updatedExisting
    );

    await submission.populate([
      { path: 'assignment', select: 'title deadline maxScore status' },
      { path: 'student', select: 'name regNo' },
    ]);

    res.status(isResubmission ? 200 : 201).json({
      success: true,
      submission,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Role 4: Faculty views all submissions for a specific assignment.
 * GET /api/assignments/:id/submissions
 */
const getSubmissionsForAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return next(new AppError('Assignment not found', 404));
    }

    if (assignment.createdBy.toString() !== req.user._id.toString()) {
      return next(
        new AppError('Forbidden: you can only view submissions for your own assignments', 403)
      );
    }

    const submissions = await Submission.find({ assignment: assignment._id })
      .populate('student', 'name regNo')
      .populate('gradedBy', 'name regNo')
      .sort({ submittedAt: -1 });

    res.status(200).json({
      success: true,
      count: submissions.length,
      submissions,
    });
  } catch (err) {
    next(err);
  }
};

const maskUnpublishedForStudent = (submission) => {
  const obj = submission.toObject();
  if (obj.status === 'graded' && !obj.assignment?.resultsPublished) {
    obj.status = 'submitted';
    obj.score = null;
    obj.feedback = '';
    obj.gradedBy = null;
    obj.gradedAt = null;
  }
  return obj;
};

/**
 * Role 4: Student views all of their own submissions across assignments.
 * GET /api/assignments/submissions/me
 */
const getMySubmissions = async (req, res, next) => {
  try {
    const submissions = await Submission.find({ student: req.user._id })
      .populate('assignment', 'title deadline maxScore status resultsPublished')
      .populate('gradedBy', 'name regNo')
      .sort({ submittedAt: -1 });

    const sanitized = submissions.map(maskUnpublishedForStudent);

    res.status(200).json({
      success: true,
      count: sanitized.length,
      submissions: sanitized,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Roles 4 & 5: Get a single submission by ID (owner student or faculty).
 * GET /api/assignments/submissions/:submissionId
 */
const getSubmissionById = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.submissionId)
      .populate('assignment', 'title deadline maxScore status resultsPublished')
      .populate('student', 'name regNo')
      .populate('gradedBy', 'name regNo');

    if (!submission) {
      return next(new AppError('Submission not found', 404));
    }

    const isOwner = submission.student._id.toString() === req.user._id.toString();
    if (req.user.role === 'student' && !isOwner) {
      return next(new AppError('Forbidden: you can only view your own submissions', 403));
    }

    const result =
      req.user.role === 'student' ? maskUnpublishedForStudent(submission) : submission;

    res.status(200).json({
      success: true,
      submission: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Role 5: Faculty grades a student's submission.
 * PATCH /api/assignments/submissions/:submissionId/grade
 */
const gradeSubmission = async (req, res, next) => {
  try {
    const existing = await Submission.findById(req.params.submissionId).populate('assignment');
    if (!existing) {
      return next(new AppError('Submission not found', 404));
    }

    const { score, feedback } = req.body;
    const maxScore = existing.assignment ? existing.assignment.maxScore : 100;

    if (score > maxScore) {
      return next(
        new AppError(`Score (${score}) cannot exceed assignment maxScore (${maxScore})`, 400)
      );
    }

    const updates = {
      score,
      status: 'graded',
      gradedBy: req.user._id,
      gradedAt: new Date(),
    };
    if (feedback !== undefined) {
      updates.feedback = feedback;
    }

    const submission = await Submission.findByIdAndUpdate(req.params.submissionId, updates, {
      new: true,
      runValidators: true,
    }).populate([
      { path: 'assignment', select: 'title deadline maxScore status' },
      { path: 'student', select: 'name regNo' },
      { path: 'gradedBy', select: 'name regNo' },
    ]);

    res.status(200).json({
      success: true,
      submission,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  submitAssignment,
  getSubmissionsForAssignment,
  getMySubmissions,
  getSubmissionById,
  gradeSubmission,
};
