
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

        const result = guard.push(
            "eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOiIxMjM0NTY3ODkwIn0.signature1234567890"
        );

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

    await t.test("detects a sensitive pattern split across chunks", () => {
        const guard = createOutputGuard();

        const first = guard.push(
            "Here is your credential: Bear"
        );

        const second = guard.push(
            "er abcdefghijklmnopqrstuvwxyz123456"
        );

        assert.equal(first.blocked, false);
        assert.equal(second.blocked, true);

        assert.equal(
            first.safeText + second.safeText,
            ""
        );
    });

    await t.test("does not release pending text after blocking", () => {
        const guard = createOutputGuard();

        guard.push("Bearer abcdefghijklmnopqrstuvwxyz123456");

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
});
