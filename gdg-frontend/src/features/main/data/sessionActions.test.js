import test from "node:test";
import assert from "node:assert/strict";
import { logoutWithLocalState } from "./sessionActions.js";

test("a failed local write never prevents signing out", async () => {
  let signedOut = false;
  const warning = await logoutWithLocalState({
    remember: () => {
      throw Error("quota");
    },
    onLogout: async () => {
      signedOut = true;
    },
  });
  assert.equal(signedOut, true);
  assert.match(warning, /quota/);
});
test("actual authentication sign-out failures remain failures", async () => {
  await assert.rejects(
    () =>
      logoutWithLocalState({
        remember: () => {},
        onLogout: async () => {
          throw Error("auth failure");
        },
      }),
    /auth failure/,
  );
});
