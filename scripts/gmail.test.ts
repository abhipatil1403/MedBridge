import assert from "node:assert/strict";
import { test } from "node:test";
import nodemailer from "nodemailer";
import {
  gmailSettings,
  gmailTransportOptions,
  verifyGmail,
  mailFailure,
  GmailError,
} from "../src/lib/gmail";

test("Gmail values normalize Vercel whitespace and wrapping quotes without exposing credentials", () => {
  const settings = gmailSettings({
    SMTP_USER: ' "sender@example.invalid"\n',
    SMTP_APP_PASSWORD: '"abcd efgh ijkl mnop"',
  });
  assert.equal(settings.user, "sender@example.invalid");
  assert.equal(settings.pass, "abcdefghijklmnop");
  assert.equal(settings.configured, true);
  assert.equal(
    gmailSettings({ SMTP_USER: "  ", SMTP_APP_PASSWORD: "  " }).configured,
    false,
  );
  const diagnostic = mailFailure({
    code: "EAUTH",
    responseCode: 535,
    response: "secret-password sender@example.invalid",
  });
  assert.equal(diagnostic.code, "SMTP_AUTH_REJECTED");
  assert.ok(!JSON.stringify(diagnostic).includes("secret-password"));
  assert.ok(!JSON.stringify(diagnostic).includes("sender@example.invalid"));
});
test("SMTP verifies before use, falls back only for connection failures, and keeps TLS required", async () => {
  const original = nodemailer.createTransport;
  const previous = {
    user: process.env.SMTP_USER,
    password: process.env.SMTP_APP_PASSWORD,
    port: process.env.SMTP_PORT,
  };
  const ports: number[] = [];
  let closed = 0;
  process.env.SMTP_USER = "sender@example.invalid";
  process.env.SMTP_APP_PASSWORD = "abcdefghijklmnop";
  delete process.env.SMTP_PORT;
  try {
    (nodemailer as any).createTransport = (options: any) => {
      ports.push(options.port);
      assert.equal(options.auth.pass, "abcdefghijklmnop");
      return {
        verify: async () => {
          if (options.port === 465)
            throw Object.assign(Error("Connection timed out"), {
              code: "ETIMEDOUT",
            });
          return true;
        },
        close: () => closed++,
      };
    };
    assert.deepEqual(await verifyGmail(), { port: 587, verified: true });
    assert.deepEqual(ports, [465, 587]);
    assert.equal(closed, 2);
    const starttls = gmailTransportOptions(587);
    assert.equal(starttls.secure, false);
    assert.equal(starttls.requireTLS, true);
    assert.equal(starttls.tls?.rejectUnauthorized, undefined);
    ports.length = 0;
    (nodemailer as any).createTransport = (options: any) => {
      ports.push(options.port);
      return {
        verify: async () => {
          throw Object.assign(Error("bad password"), {
            code: "EAUTH",
            responseCode: 535,
          });
        },
        close: () => {},
      };
    };
    await assert.rejects(
      verifyGmail(),
      (e: any) =>
        e instanceof GmailError && e.diagnostic.code === "SMTP_AUTH_REJECTED",
    );
    assert.deepEqual(
      ports,
      [465],
      "Do not retry rejected credentials against another port",
    );
    delete process.env.SMTP_USER;
    delete process.env.SMTP_APP_PASSWORD;
    await assert.rejects(
      verifyGmail(),
      (e: any) => e.diagnostic.code === "SMTP_NOT_CONFIGURED",
    );
  } finally {
    nodemailer.createTransport = original;
    for (const [key, value] of [
      ["SMTP_USER", previous.user],
      ["SMTP_APP_PASSWORD", previous.password],
      ["SMTP_PORT", previous.port],
    ]) {
      if (value === undefined) delete process.env[key!];
      else process.env[key!] = value;
    }
  }
});
