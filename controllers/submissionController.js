const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { AppError } = require('../middleware/errorHandler');

/**
 * Role 4: Student submits work for an assignment.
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

    const result = await Submission.findOneAndUpdate(
      {
        assignment: assignment._id,
        student: req.user._id,
      },
      {
        $set: {
          content: req.body.content,
          fileUrl: req.body.fileUrl,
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
      { path: 'student', select: 'name email' },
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
 * Role 4: View submissions for a specific assignment.
 * Instructors/admins see all submissions; students see only their own.
 * GET /api/assignments/:id/submissions
 */
const getSubmissionsForAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return next(new AppError('Assignment not found', 404));
    }

    const query = { assignment: assignment._id };
    if (req.user.role === 'student') {
      query.student = req.user._id;
    }

    const submissions = await Submission.find(query)
      .populate('student', 'name email')
      .populate('gradedBy', 'name email')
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

/**
 * Role 4: Student views all of their own submissions across assignments.
 * GET /api/assignments/submissions/me
 */
const getMySubmissions = async (req, res, next) => {
  try {
    const submissions = await Submission.find({ student: req.user._id })
      .populate('assignment', 'title deadline maxScore status')
      .populate('gradedBy', 'name email')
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

/**
 * Roles 4 & 5: Get a single submission by ID (owner student, instructor, or admin).
 * GET /api/assignments/submissions/:submissionId
 */
const getSubmissionById = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.submissionId)
      .populate('assignment', 'title deadline maxScore status')
      .populate('student', 'name email')
      .populate('gradedBy', 'name email');

    if (!submission) {
      return next(new AppError('Submission not found', 404));
    }

    const isOwner = submission.student._id.toString() === req.user._id.toString();
    if (req.user.role === 'student' && !isOwner) {
      return next(new AppError('Forbidden: you can only view your own submissions', 403));
    }

    res.status(200).json({
      success: true,
      submission,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Role 5: Instructor or admin grades a student's submission.
 * PATCH /api/assignments/submissions/:submissionId/grade
 */
const gradeSubmission = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.submissionId).populate('assignment');
    if (!submission) {
      return next(new AppError('Submission not found', 404));
    }

    const { score, feedback } = req.body;
    const maxScore = submission.assignment ? submission.assignment.maxScore : 100;

    if (score > maxScore) {
      return next(
        new AppError(`Score (${score}) cannot exceed assignment maxScore (${maxScore})`, 400)
      );
    }

    submission.score = score;
    submission.feedback = feedback !== undefined ? feedback : submission.feedback;
    submission.status = 'graded';
    submission.gradedBy = req.user._id;
    submission.gradedAt = new Date();

    await submission.save();
    await submission.populate([
      { path: 'assignment', select: 'title deadline maxScore status' },
      { path: 'student', select: 'name email' },
      { path: 'gradedBy', select: 'name email' },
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
