const express = require('express');
const {
  getAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  deleteAssignment,
} = require('../controllers/assignmentController');
const {
  submitAssignment,
  getSubmissionsForAssignment,
  getMySubmissions,
  getSubmissionById,
  gradeSubmission,
} = require('../controllers/submissionController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const {
  validateObjectId,
  validateCreateAssignment,
  validateUpdateAssignment,
  validateCreateSubmission,
  validateGradeSubmission,
} = require('../middleware/validate');

const router = express.Router();

// All assignment & submission routes require authentication
router.use(protect);

// Student's own submissions (placed before /:id to avoid route collision)
router.get('/submissions/me', authorize('student'), getMySubmissions);

// Single submission lookup and grading (Roles 4 & 5)
router.get('/submissions/:submissionId', validateObjectId('submissionId'), getSubmissionById);
router.patch(
  '/submissions/:submissionId/grade',
  authorize('faculty', 'admin'),
  validateObjectId('submissionId'),
  validateGradeSubmission,
  gradeSubmission
);

// Assignment CRUD (Role 4)
router
  .route('/')
  .get(getAssignments)
  .post(authorize('faculty', 'admin'), validateCreateAssignment, createAssignment);

router
  .route('/:id')
  .get(validateObjectId('id'), getAssignmentById)
  .put(
    authorize('faculty', 'admin'),
    validateObjectId('id'),
    validateUpdateAssignment,
    updateAssignment
  )
  .delete(authorize('faculty', 'admin'), validateObjectId('id'), deleteAssignment);

// Nested assignment submissions (Role 4)
router
  .route('/:id/submissions')
  .get(validateObjectId('id'), getSubmissionsForAssignment)
  .post(
    authorize('student'),
    validateObjectId('id'),
    validateCreateSubmission,
    submitAssignment
  );

module.exports = router;
