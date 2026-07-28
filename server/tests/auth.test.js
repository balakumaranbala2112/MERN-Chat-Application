const test = require("node:test");
const assert = require("node:assert");
const { OAuth2Client } = require("google-auth-library");

test("Google OAuth client initiates successfully", () => {
  const client = new OAuth2Client();
  assert.ok(client);
});

test("Google OAuth client parses clientId correctly", () => {
  const mockClientId = "12345-abcde.apps.googleusercontent.com";
  const client = new OAuth2Client(mockClientId);
  assert.strictEqual(client._clientId, mockClientId);
});
