import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { isFromDatabase } from "../src/lib/revalidateSignature.ts";

const now = 1_800_000_000_000;
const body = { table: "chat_topics", event: "archive", sent_at: "1800000000" };
const sign = (b: typeof body, secret = "s") => createHmac("sha256", secret).update(`${b.sent_at}.${b.table}.${b.event}`).digest("hex");

test("accepts the database's own message", () => assert.ok(isFromDatabase(body, sign(body), "s", now)));
test("refuses everything else", () => {
  assert.ok(!isFromDatabase(body, sign(body, "other"), "s", now), "another secret");
  assert.ok(!isFromDatabase({ ...body, event: "publish" }, sign(body), "s", now), "changed on the way");
  assert.ok(!isFromDatabase(body, sign(body), "s", now + 301_000), "sent again later");
  assert.ok(!isFromDatabase(body, null, "s", now), "no signature");
  assert.ok(!isFromDatabase(body, "abc", "s", now), "half a signature");
  assert.ok(!isFromDatabase(null, sign(body), "s", now), "no message");
  assert.ok(!isFromDatabase({ ...body, sent_at: 1800000000 }, sign(body), "s", now), "wrong kind of value");
});
