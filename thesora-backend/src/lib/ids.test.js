import assert from "node:assert/strict";
import test from "node:test";
import { HttpError } from "./httpError.js";
import { parseId } from "./ids.js";

test("parseId preserves UUID string ids", () => {
  const id = "d0d848d3-a3a7-4d73-846e-74c490b72976";
  assert.equal(parseId(id), id);
});

test("parseId rejects numeric ids", () => {
  assert.throws(() => parseId(42), (error) => error instanceof HttpError && error.status === 400);
});

test("parseId rejects malformed UUIDs", () => {
  assert.throws(() => parseId("not-a-uuid"), (error) => error instanceof HttpError && error.status === 400);
});
