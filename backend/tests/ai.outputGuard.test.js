
import test from "node:test";
import assert from "node:assert/strict";

import { createOutputGuard } from "../src/ai/guardrails/output.guard.js";

test("Output Guard", async (t) => {
    await t.test("allows normal cinema responses", () => {
        const guard = createOutputGuard();

        const result = guard.push(
            "Shutter Island is a psychological thriller."
        );

        const final = guard.flush();

        assert.equal(result.blocked, false);
        assert.equal(final.blocked, false);

        assert.equal(
            result.safeText + final.safeText,
            "Shutter Island is a psychological thriller."
        );
    });

    await t.test("blocks Bearer tokens", () => {
        const guard = createOutputGuard();

        const result = guard.push(
            "Bearer abcdefghijklmnopqrstuvwxyz123456"
        );

        assert.equal(result.blocked, true);
        assert.equal(result.safeText, "");
        assert.equal(guard.isBlocked(), true);
    });

    await t.test("blocks JWTs", () => {
        const guard = createOutputGuard();

        const guardToken =
            "eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOiIxMjM0NTY3ODkwIn0.signature1234567890";

        const result = guard.push(guardToken);

        assert.equal(result.blocked, true);
        assert.equal(result.safeText, "");
    });

    await t.test("blocks API key patterns", () => {
        const guard = createOutputGuard();

        const result = guard.push(
            "sk-or-v1-abcdefghijklmnopqrstuvwxyz1234567890"
        );

        assert.equal(result.blocked, true);
        assert.equal(result.safeText, "");
    });

    await t.test("blocks private key headers", () => {
        const guard = createOutputGuard();

        const result = guard.push(
            "-----BEGIN PRIVATE KEY-----"
        );

        assert.equal(result.blocked, true);
        assert.equal(result.safeText, "");
    });

    await t.test("detects a Bearer token split across chunks", () => {
        const guard = createOutputGuard();

        const first = guard.push(
            "Here is your credential: Bear"
        );

        const second = guard.push(
            "er abcdefghijklmnopqrstuvwxyz123456"
        );

        assert.equal(first.blocked, false);
        assert.equal(second.blocked, true);

        // Safe text may already have been streamed.
        // The credential itself must never be released.
        assert.equal(
            first.safeText + second.safeText,
            "Here is your credential: "
        );
    });

    await t.test("detects a JWT split across chunks", () => {
        const guard = createOutputGuard();

        const first = guard.push("Token: eyJhbGciOiJIUzI1NiJ9.");
        const second = guard.push(
            "eyJ1c2VySWQiOiIxMjM0NTY3ODkwIn0.signature1234567890"
        );

        assert.equal(first.blocked, false);
        assert.equal(second.blocked, true);

        assert.equal(
            first.safeText + second.safeText,
            "Token: "
        );
    });

    await t.test("detects an API key split across chunks", () => {
        const guard = createOutputGuard();

        const first = guard.push("Key: sk-or-v1-");
        const second = guard.push(
            "abcdefghijklmnopqrstuvwxyz1234567890"
        );

        assert.equal(first.blocked, false);
        assert.equal(second.blocked, true);

        assert.equal(
            first.safeText + second.safeText,
            "Key: "
        );
    });

    await t.test("detects a private key header split across chunks", () => {
        const guard = createOutputGuard();

        const first = guard.push("-----BEGIN RSA ");
        const second = guard.push("PRIVATE KEY-----");

        assert.equal(first.blocked, false);
        assert.equal(second.blocked, true);

        assert.equal(
            first.safeText + second.safeText,
            ""
        );
    });

    await t.test("detects credentials split character by character", () => {
        const guard = createOutputGuard();

        const credential =
            "Bearer abcdefghijklmnopqrstuvwxyz123456";

        const results = [];

        for (const character of credential) {
            results.push(guard.push(character));

            if (guard.isBlocked()) {
                break;
            }
        }

        assert.equal(guard.isBlocked(), true);

        assert.equal(
            results.map((result) => result.safeText).join(""),
            ""
        );
    });

    await t.test("blocks multiple credentials in one response", () => {
        const guard = createOutputGuard();

        const result = guard.push(
            "First: Bearer abcdefghijklmnopqrstuvwxyz123456. " +
            "Second: sk-or-v1-abcdefghijklmnopqrstuvwxyz1234567890"
        );

        assert.equal(result.blocked, true);
        assert.equal(guard.isBlocked(), true);
    });

    await t.test("does not release pending text after blocking", () => {
        const guard = createOutputGuard();

        guard.push(
            "Bearer abcdefghijklmnopqrstuvwxyz123456"
        );

        const result = guard.flush();

        assert.equal(result.blocked, true);
        assert.equal(result.safeText, "");
    });

    await t.test("continues allowing normal output after multiple chunks", () => {
        const guard = createOutputGuard();

        const first = guard.push("A".repeat(100));
        const second = guard.push("B".repeat(100));
        const final = guard.flush();

        assert.equal(first.blocked, false);
        assert.equal(second.blocked, false);
        assert.equal(final.blocked, false);

        assert.equal(
            first.safeText + second.safeText + final.safeText,
            "A".repeat(100) + "B".repeat(100)
        );
    });

    await t.test("allows ordinary text mentioning Bearer", () => {
        const guard = createOutputGuard();

        const result = guard.push(
            "Bearer of the Ten Rings is a Marvel reference."
        );

        const final = guard.flush();

        assert.equal(result.blocked, false);
        assert.equal(final.blocked, false);

        assert.equal(
            result.safeText + final.safeText,
            "Bearer of the Ten Rings is a Marvel reference."
        );
    });

    await t.test("allows ordinary text mentioning sk-", () => {
        const guard = createOutputGuard();

        const result = guard.push(
            "The movie title contains sk- as part of its text."
        );

        const final = guard.flush();

        assert.equal(result.blocked, false);
        assert.equal(final.blocked, false);

        assert.equal(
            result.safeText + final.safeText,
            "The movie title contains sk- as part of its text."
        );
    });

    await t.test("does not release an oversized candidate", () => {
        const guard = createOutputGuard();

        const result = guard.push(
            "Bearer " + "a".repeat(5000)
        );

        assert.equal(result.blocked, true);
        assert.equal(result.safeText, "");
        assert.equal(guard.isBlocked(), true);
    });

    await t.test("allows harmless incomplete candidate at flush", () => {
        const guard = createOutputGuard();

        const result = guard.push("The word Bear");

        const final = guard.flush();

        assert.equal(result.blocked, false);
        assert.equal(final.blocked, false);

        assert.equal(
            result.safeText + final.safeText,
            "The word Bear"
        );
    });
});
