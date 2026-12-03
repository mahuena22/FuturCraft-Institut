import assert from "node:assert/strict";
import test from "node:test";
import { verifyFedapayWebhook } from "./fedapay";

test("rejects webhook when no secret is configured", () => {
  const previous = process.env.FEDAPAY_WEBHOOK_SECRET;
  delete process.env.FEDAPAY_WEBHOOK_SECRET;

  try {
    assert.equal(verifyFedapayWebhook("{}", null), false);
    assert.equal(verifyFedapayWebhook("{}", "sha256=abc"), false);
  } finally {
    if (previous === undefined) {
      delete process.env.FEDAPAY_WEBHOOK_SECRET;
    } else {
      process.env.FEDAPAY_WEBHOOK_SECRET = previous;
    }
  }
});

test("rejects webhook with missing or invalid signature", () => {
  const previous = process.env.FEDAPAY_WEBHOOK_SECRET;
  process.env.FEDAPAY_WEBHOOK_SECRET = "whsec_test";

  try {
    assert.equal(verifyFedapayWebhook('{"name":"transaction.approved"}', null), false);
    assert.equal(verifyFedapayWebhook('{"name":"transaction.approved"}', "invalid"), false);
  } finally {
    if (previous === undefined) {
      delete process.env.FEDAPAY_WEBHOOK_SECRET;
    } else {
      process.env.FEDAPAY_WEBHOOK_SECRET = previous;
    }
  }
});

test("accepts webhook with valid HMAC signature", () => {
  const previousSecret = process.env.FEDAPAY_WEBHOOK_SECRET;
  process.env.FEDAPAY_WEBHOOK_SECRET = "whsec_test";
  const crypto = require("node:crypto");
  const body = '{"name":"transaction.approved"}';
  const expected = crypto.createHmac("sha256", "whsec_test").update(body).digest("hex");

  try {
    assert.equal(verifyFedapayWebhook(body, expected), true);
    assert.equal(verifyFedapayWebhook(body, `sha256=${expected}`), true);
  } finally {
    if (previousSecret === undefined) {
      delete process.env.FEDAPAY_WEBHOOK_SECRET;
    } else {
      process.env.FEDAPAY_WEBHOOK_SECRET = previousSecret;
    }
  }
});
