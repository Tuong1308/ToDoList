const ApiError = require("../utils/ApiError");

const TITLE_MAX_LENGTH = 200;
const DESCRIPTION_MAX_LENGTH = 1000;

/**
 * Validates data when creating a new todo. Catches invalid cases such as:
 * - missing title / title not a string / title is all whitespace
 * - title / description exceeding the allowed length
 * - body is not an object (e.g. an array, null, string, etc. is sent)
 */
function validateCreate(req, res, next) {
  const errors = [];
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return next(ApiError.badRequest("Invalid request data."));
  }

  const { title, description } = body;

  if (title === undefined || title === null || typeof title !== "string" || title.trim().length === 0) {
    errors.push("Title is required and cannot be empty.");
  } else if (title.trim().length > TITLE_MAX_LENGTH) {
    errors.push(`Title cannot exceed ${TITLE_MAX_LENGTH} characters.`);
  }

  if (description !== undefined && description !== null) {
    if (typeof description !== "string") {
      errors.push("Description must be a string.");
    } else if (description.length > DESCRIPTION_MAX_LENGTH) {
      errors.push(`Description cannot exceed ${DESCRIPTION_MAX_LENGTH} characters.`);
    }
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest("Invalid data.", errors));
  }

  next();
}

/**
 * Validates a todo update: allows sending only one of the two fields,
 * but whichever is sent must still be valid. An entirely empty body is not allowed.
 */
function validateUpdate(req, res, next) {
  const errors = [];
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return next(ApiError.badRequest("Invalid request data."));
  }

  const { title, description } = body;

  if (title === undefined && description === undefined) {
    errors.push("At least one of title or description must be provided.");
  }

  if (title !== undefined) {
    if (typeof title !== "string" || title.trim().length === 0) {
      errors.push("Title cannot be empty.");
    } else if (title.trim().length > TITLE_MAX_LENGTH) {
      errors.push(`Title cannot exceed ${TITLE_MAX_LENGTH} characters.`);
    }
  }

  if (description !== undefined) {
    if (typeof description !== "string") {
      errors.push("Description must be a string.");
    } else if (description.length > DESCRIPTION_MAX_LENGTH) {
      errors.push(`Description cannot exceed ${DESCRIPTION_MAX_LENGTH} characters.`);
    }
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest("Invalid data.", errors));
  }

  next();
}

module.exports = { validateCreate, validateUpdate, TITLE_MAX_LENGTH, DESCRIPTION_MAX_LENGTH };
