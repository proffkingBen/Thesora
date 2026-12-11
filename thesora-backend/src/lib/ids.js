import { HttpError } from "./httpError.js";

// Turns an id from the URL into a number, or answers 400 if it is not valid.
// If your Prisma ids are strings (uuid), return the string instead of a number.
export function parseId(value, label = "id") {
  if (
    typeof value !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  ) {
    throw new HttpError(400, `Invalid ${label}`);
  }
  return value;
}
