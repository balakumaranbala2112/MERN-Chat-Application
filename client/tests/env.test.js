import test from "node:test";
import assert from "node:assert";

function removeTrailingSlash(value) {
  return (value || "").replace(/\/$/, "");
}

test("removeTrailingSlash helper strips final slash correctly", () => {
  assert.strictEqual(removeTrailingSlash("http://localhost:5000/"), "http://localhost:5000");
  assert.strictEqual(removeTrailingSlash("http://localhost:5000"), "http://localhost:5000");
  assert.strictEqual(removeTrailingSlash(""), "");
});
