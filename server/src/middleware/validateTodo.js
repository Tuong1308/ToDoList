const ApiError = require("../utils/ApiError");

const TITLE_MAX_LENGTH = 200;
const DESCRIPTION_MAX_LENGTH = 1000;
const LABEL_MAX_LENGTH = 60; // for project / team

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateString(value) {
  if (typeof value !== "string" || !DATE_REGEX.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime());
}

function validateLabel(value, fieldName, errors) {
  if (value === undefined || value === null) return;
  if (typeof value !== "string") {
    errors.push(`${fieldName} must be a string.`);
  } else if (value.trim().length > LABEL_MAX_LENGTH) {
    errors.push(`${fieldName} must not exceed ${LABEL_MAX_LENGTH} characters.`);
  }
}

/**
 * A required date field: must be present and a valid "YYYY-MM-DD" string.
 */
function validateRequiredDate(value, fieldName, errors) {
  if (value === undefined || value === null || value === "") {
    errors.push(`${fieldName} is required.`);
  } else if (!isValidDateString(value)) {
    errors.push(`${fieldName} must be a valid date (YYYY-MM-DD).`);
  }
}

/**
 * Validate the request body when creating a new todo. Catches invalid
 * data such as:
 * - missing title / title not a string / title is only whitespace
 * - title / description / project / team exceeding the allowed length
 * - missing or invalid startDate / deadline, or deadline before startDate
 * - body not an object (e.g. an array, null, a string...)
 */
function validateCreate(req, res, next) {
  const errors = [];
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return next(ApiError.badRequest("Invalid request data."));
  }

  const { title, description, project, team, startDate, deadline } = body;

  if (title === undefined || title === null || typeof title !== "string" || title.trim().length === 0) {
    errors.push("Title is required and cannot be empty.");
  } else if (title.trim().length > TITLE_MAX_LENGTH) {
    errors.push(`Title must not exceed ${TITLE_MAX_LENGTH} characters.`);
  }

  if (description !== undefined && description !== null) {
    if (typeof description !== "string") {
      errors.push("Description must be a string.");
    } else if (description.length > DESCRIPTION_MAX_LENGTH) {
      errors.push(`Description must not exceed ${DESCRIPTION_MAX_LENGTH} characters.`);
    }
  }

  validateLabel(project, "Project", errors);
  validateLabel(team, "Team", errors);

  validateRequiredDate(startDate, "Start date", errors);
  validateRequiredDate(deadline, "Deadline", errors);
  if (isValidDateString(startDate) && isValidDateString(deadline) && deadline < startDate) {
    errors.push("Deadline cannot be earlier than the start date.");
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest("Invalid data.", errors));
  }

  next();
}

/**
 * Validate the request body when updating a todo: allows sending only a
 * subset of fields, but whatever is sent must be valid. An entirely
 * empty body is not allowed. startDate/deadline are required fields on
 * the task itself, so if either is included in the request it must be a
 * valid, non-empty date (you can't clear a required date to blank) — but
 * omitting one of them just keeps its existing value, so it does not by
 * itself trigger a "required" error.
 */
function validateUpdate(req, res, next) {
  const errors = [];
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return next(ApiError.badRequest("Invalid request data."));
  }

  const { title, description, project, team, startDate, deadline } = body;

  if (
    title === undefined &&
    description === undefined &&
    project === undefined &&
    team === undefined &&
    startDate === undefined &&
    deadline === undefined
  ) {
    errors.push("At least one field must be provided to update.");
  }

  if (title !== undefined) {
    if (typeof title !== "string" || title.trim().length === 0) {
      errors.push("Title cannot be empty.");
    } else if (title.trim().length > TITLE_MAX_LENGTH) {
      errors.push(`Title must not exceed ${TITLE_MAX_LENGTH} characters.`);
    }
  }

  if (description !== undefined) {
    if (typeof description !== "string") {
      errors.push("Description must be a string.");
    } else if (description.length > DESCRIPTION_MAX_LENGTH) {
      errors.push(`Description must not exceed ${DESCRIPTION_MAX_LENGTH} characters.`);
    }
  }

  validateLabel(project, "Project", errors);
  validateLabel(team, "Team", errors);

  if (startDate !== undefined) validateRequiredDate(startDate, "Start date", errors);
  if (deadline !== undefined) validateRequiredDate(deadline, "Deadline", errors);
  if (
    startDate !== undefined &&
    deadline !== undefined &&
    isValidDateString(startDate) &&
    isValidDateString(deadline) &&
    deadline < startDate
  ) {
    errors.push("Deadline cannot be earlier than the start date.");
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest("Invalid data.", errors));
  }

  next();
}

module.exports = {
  validateCreate,
  validateUpdate,
  TITLE_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  LABEL_MAX_LENGTH,
};