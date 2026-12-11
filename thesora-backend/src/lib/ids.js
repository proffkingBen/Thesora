import { HttpError } from "./httpError.js";

// Turns an id from the URL into a number, or answers 400 if it is not valid.
// If your Prisma ids are strings (uuid), return the string instead of a number.
export function parseId(value, label = "id") {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, `Invalid ${label}`);
  }
  return id;
}
