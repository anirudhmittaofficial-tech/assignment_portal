const { AppError } = require('./errorHandler');

/**
 * Role 3: Restrict route access to users whose role is in allowedRoles.
 */
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Not authorized: authentication required', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError(
        `Forbidden: role '${req.user.role}' is not permitted to access this resource`,
        403
      )
    );
  }

  next();
};

module.exports = authorize;
