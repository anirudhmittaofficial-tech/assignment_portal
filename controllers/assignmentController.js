const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { AppError } = require('../middleware/errorHandler');

const ensureCanModifyAssignment = (assignment, user) => {
  const isOwner = assignment.createdBy.toString() === user._id.toString();
  if (!isOwner && user.role !== 'admin') {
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

    const assignments = await Assignment.find(filter)
      .populate('createdBy', 'name email role')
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
      'name email role'
    );

    if (!assignment) {
      return next(new AppError('Assignment not found', 404));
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
 * Role 4: Create a new assignment (instructor or admin).
 * POST /api/assignments
 */
const createAssignment = async (req, res, next) => {
  try {
    const { title, description, deadline, maxScore, status } = req.body;

    const assignment = await Assignment.create({
      title,
      description,
      deadline,
      maxScore,
      status,
      createdBy: req.user._id,
    });

    await assignment.populate('createdBy', 'name email role');

    res.status(201).json({
      success: true,
      assignment,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Role 4: Update an existing assignment (creator or admin).
 * PUT /api/assignments/:id
 */
const updateAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return next(new AppError('Assignment not found', 404));
    }

    ensureCanModifyAssignment(assignment, req.user);

    const allowedFields = ['title', 'description', 'deadline', 'maxScore', 'status'];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        assignment[field] = req.body[field];
      }
    }

    await assignment.save();
    await assignment.populate('createdBy', 'name email role');

    res.status(200).json({
      success: true,
      assignment,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Role 4: Delete an assignment and its submissions (creator or admin).
 * DELETE /api/assignments/:id
 */
const deleteAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return next(new AppError('Assignment not found', 404));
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

module.exports = {
  getAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  deleteAssignment,
};
