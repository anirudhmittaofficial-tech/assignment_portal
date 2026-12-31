const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { AppError } = require('../middleware/errorHandler');

const ensureCanModifyAssignment = (assignment, user) => {
  const isOwner = assignment.createdBy.toString() === user._id.toString();
  if (!isOwner) {
    throw new AppError('Forbidden: you do not have permission to modify this assignment', 403);
  }
};

/**
 * Role 4: List all assignments (optional ?status=open|closed filter).
 * GET /api/assignments
 */
const getAssignments = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }
    if (req.user.role === 'faculty') {
      filter.createdBy = req.user._id;
    }

    const assignments = await Assignment.find(filter)
      .populate('createdBy', 'name regNo role')
      .sort({ deadline: 1 });

    res.status(200).json({
      success: true,
      count: assignments.length,
      assignments,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Role 4: Get a single assignment by ID.
 * GET /api/assignments/:id
 */
const getAssignmentById = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id).populate(
      'createdBy',
      'name regNo role'
    );

    if (!assignment) {
      return next(new AppError('Assignment not found', 404));
    }

    if (
      req.user.role === 'faculty' &&
      assignment.createdBy._id.toString() !== req.user._id.toString()
    ) {
      return next(new AppError('Forbidden: you can only view your own assignments', 403));
    }

    res.status(200).json({
      success: true,
      assignment,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Role 4: Create a new assignment (faculty only).
 * POST /api/assignments
 */
const createAssignment = async (req, res, next) => {
  try {
    const { title, description, subject, deadline, maxScore, status } = req.body;

    const assignment = await Assignment.create({
      title,
      description,
      subject: (subject && subject.trim()) || req.user.subject || 'General',
      deadline,
      maxScore,
      status,
      createdBy: req.user._id,
    });

    await assignment.populate('createdBy', 'name regNo role');

    res.status(201).json({
      success: true,
      assignment,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Role 4: Update an existing assignment (creator faculty only).
 * PUT /api/assignments/:id
 */
const updateAssignment = async (req, res, next) => {
  try {
    const existing = await Assignment.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Assignment not found', 404));
    }

    ensureCanModifyAssignment(existing, req.user);

    const allowedFields = ['title', 'description', 'subject', 'deadline', 'maxScore', 'status'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const assignment = await Assignment.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('createdBy', 'name regNo role');

    res.status(200).json({
      success: true,
      assignment,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Role 4: Delete an assignment and its submissions (creator faculty only).
 * DELETE /api/assignments/:id
 */
const deleteAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return next(new AppError('Assignment not found', 404));
    }

    if (
      req.user.role === 'faculty' &&
      assignment.createdBy._id.toString() !== req.user._id.toString()
    ) {
      return next(new AppError('Forbidden: you can only view your own assignments', 403));
    }

    ensureCanModifyAssignment(assignment, req.user);

    await Submission.deleteMany({ assignment: assignment._id });
    await assignment.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Assignment and related submissions deleted',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Role 4 & 5: Publish evaluated grades for an assignment (creator faculty only).
 * PATCH /api/assignments/:id/publish
 */
const publishAssignmentResults = async (req, res, next) => {
  try {
    const existing = await Assignment.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Assignment not found', 404));
    }

    ensureCanModifyAssignment(existing, req.user);

    const assignment = await Assignment.findByIdAndUpdate(
      req.params.id,
      { resultsPublished: true },
      { new: true, runValidators: true }
    ).populate('createdBy', 'name regNo role');

    res.status(200).json({
      success: true,
      assignment,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  publishAssignmentResults,
};
