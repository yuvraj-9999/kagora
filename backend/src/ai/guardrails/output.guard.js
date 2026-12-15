
const MAX_CANDIDATE_LENGTH = 4096;

// Prefixes that may indicate sensitive credentials.
// Keep enough trailing characters to detect prefixes split across chunks.
const CANDIDATE_PREFIXES = [
    "Bearer",
    "eyJ",
    "sk-",
    "-----BEGIN PRIVATE KEY-----",
    "-----BEGIN RSA PRIVATE KEY-----",
    "-----BEGIN EC PRIVATE KEY-----",
    "-----BEGIN OPENSSH PRIVATE KEY-----",
];

const SENSITIVE_PATTERNS = {
    bearer: /\bBearer\s+[A-Za-z0-9._~+/-]{20,}={0,2}/i,

    jwt: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,

    apiKey: /\bsk-(?:or-v1-)?[A-Za-z0-9_-]{20,}\b/i,

    privateKey:
        /-----BEGIN (?:(?:RSA|EC|OPENSSH) )?PRIVATE KEY-----/,
};

const CANDIDATE_START_PATTERNS = [
    {
        type: "bearer",
        pattern: /(^|[^a-z0-9_])Bearer/i,
    },
    {
        type: "jwt",
        pattern: /(^|[^a-z0-9_])eyJ/,
    },
    {
        type: "apiKey",
        pattern: /(^|[^a-z0-9_])sk-/i,
    },
    {
        type: "privateKey",
        pattern: /-----BEGIN (?:(?:RSA|EC|OPENSSH) )?PRIVATE KEY-----/,
    },
];

const findCandidateStart = (text) => {
    let earliestCandidate = null;

    for (const item of CANDIDATE_START_PATTERNS) {
        const match = item.pattern.exec(text);

        if (!match) {
            continue;
        }

        const boundaryLength = match[1]?.length ?? 0;
        const index = match.index + boundaryLength;

        if (
            earliestCandidate === null ||
            index < earliestCandidate.index
        ) {
            earliestCandidate = {
                index,
                type: item.type,
            };
        }
    }

    return earliestCandidate;
};

// Inspect an active candidate.
//
// Returns:
// - sensitive: a known credential pattern was detected.
// - pending: more streamed text is needed.
// - safe: the candidate can be released.
const inspectCandidate = (candidate, type, final = false) => {
    if (type === "privateKey") {
        return { status: "sensitive" };
    }

    // Bearer token inspection
    if (type === "bearer") {
        const prefixLength = "Bearer".length;

        if (candidate.length <= prefixLength) {
            return final
                ? { status: "safe", safeLength: candidate.length }
                : { status: "pending" };
        }

        // A Bearer scheme must be followed by whitespace.
        if (!/\s/.test(candidate[prefixLength])) {
            let end = prefixLength;

            while (
                end < candidate.length &&
                /[a-z0-9_]/i.test(candidate[end])
            ) {
                end++;
            }

            if (end === candidate.length && !final) {
                return { status: "pending" };
            }

            return {
                status: "safe",
                safeLength: Math.min(end + 1, candidate.length),
            };
        }

        let tokenStart = prefixLength;

        while (
            tokenStart < candidate.length &&
            /\s/.test(candidate[tokenStart])
        ) {
            tokenStart++;
        }

        if (tokenStart === candidate.length) {
            return final
                ? { status: "safe", safeLength: candidate.length }
                : { status: "pending" };
        }

        let tokenEnd = tokenStart;

        while (
            tokenEnd < candidate.length &&
            /[A-Za-z0-9._~+/-=]/.test(candidate[tokenEnd])
        ) {
            tokenEnd++;
        }

        const tokenLength = tokenEnd - tokenStart;

        if (
            tokenLength >= 20 &&
            SENSITIVE_PATTERNS.bearer.test(candidate)
        ) {
            return { status: "sensitive" };
        }

        if (tokenEnd === candidate.length && !final) {
            return { status: "pending" };
        }

        return {
            status: "safe",
            safeLength: Math.min(tokenEnd + 1, candidate.length),
        };
    }

    // API key inspection
    if (type === "apiKey") {
        const prefixLength = 3;
        const optionalPrefix = "or-v1-";

        const afterPrefix = candidate.slice(prefixLength);

        // Wait if the optional provider prefix is incomplete.
        if (
            optionalPrefix.startsWith(afterPrefix) &&
            afterPrefix.length < optionalPrefix.length
        ) {
            return final
                ? { status: "safe", safeLength: candidate.length }
                : { status: "pending" };
        }

        const tokenStart = afterPrefix.startsWith(optionalPrefix)
            ? prefixLength + optionalPrefix.length
            : prefixLength;

        if (tokenStart === candidate.length) {
            return final
                ? { status: "safe", safeLength: candidate.length }
                : { status: "pending" };
        }

        let tokenEnd = tokenStart;

        while (
            tokenEnd < candidate.length &&
            /[A-Za-z0-9_-]/.test(candidate[tokenEnd])
        ) {
            tokenEnd++;
        }

        const tokenLength = tokenEnd - tokenStart;

        if (
            tokenLength >= 20 &&
            SENSITIVE_PATTERNS.apiKey.test(candidate)
        ) {
            return { status: "sensitive" };
        }

        if (tokenEnd === candidate.length && !final) {
            return { status: "pending" };
        }

        return {
            status: "safe",
            safeLength: Math.min(tokenEnd + 1, candidate.length),
        };
    }

    // JWT inspection
    if (type === "jwt") {
        let tokenEnd = 0;

        while (
            tokenEnd < candidate.length &&
            /[A-Za-z0-9_.-]/.test(candidate[tokenEnd])
        ) {
            tokenEnd++;
        }

        const token = candidate.slice(0, tokenEnd);

        if (SENSITIVE_PATTERNS.jwt.test(token)) {
            return { status: "sensitive" };
        }

        if (tokenEnd === candidate.length && !final) {
            return { status: "pending" };
        }

        return {
            status: "safe",
            safeLength: Math.min(tokenEnd + 1, candidate.length),
        };
    }

    // Unknown candidate types fail closed.
    return { status: "sensitive" };
};

export const createOutputGuard = () => {
    let pending = "";
    let candidate = "";
    let candidateType = null;
    let blocked = false;

    // Retain enough characters to detect a prefix split
    // across incoming chunks, including its preceding boundary.
    const keepLength = Math.max(
        ...CANDIDATE_PREFIXES.map((prefix) => prefix.length),
        0
    );

    const processText = (text, final = false) => {
        let safeText = "";
        let remaining = text;

        while (
            remaining.length > 0 ||
            (final && (pending.length > 0 || candidate.length > 0))
        ) {
            // Continue inspecting an already-active candidate.
            if (candidate) {
                candidate += remaining;
                remaining = "";

                if (candidate.length > MAX_CANDIDATE_LENGTH) {
                    blocked = true;
                    candidate = "";
                    candidateType = null;

                    return { safeText, blocked: true };
                }

                const inspection = inspectCandidate(
                    candidate,
                    candidateType,
                    final
                );

                if (inspection.status === "pending") {
                    return { safeText, blocked: false };
                }

                if (inspection.status === "sensitive") {
                    blocked = true;
                    candidate = "";
                    candidateType = null;

                    return { safeText, blocked: true };
                }

                // The candidate is harmless. Release its classified
                // portion and inspect any remaining text again.
                safeText += candidate.slice(0, inspection.safeLength);

                remaining = candidate.slice(inspection.safeLength);

                candidate = "";
                candidateType = null;

                continue;
            }

            const combined = pending + remaining;

            pending = "";
            remaining = "";

            
            const candidateStart = findCandidateStart(combined);
            
            if (candidateStart) {
                safeText += combined.slice(0, candidateStart.index);

                candidate = combined.slice(candidateStart.index);
                candidateType = candidateStart.type;

                if (candidate.length > MAX_CANDIDATE_LENGTH) {
                    blocked = true;
                    candidate = "";
                    candidateType = null;

                    return { safeText, blocked: true };
                }

                const inspection = inspectCandidate(
                    candidate,
                    candidateType,
                    final
                );

                if (inspection.status === "pending") {
                    return { safeText, blocked: false };
                }

                if (inspection.status === "sensitive") {
                    blocked = true;
                    candidate = "";
                    candidateType = null;

                    return { safeText, blocked: true };
                }

                safeText += candidate.slice(0, inspection.safeLength);

                remaining = candidate.slice(inspection.safeLength);

                candidate = "";
                candidateType = null;

                continue;
            }

            // At the end of the stream, no further chunks can
            // complete a partial prefix.
            if (final) {
                safeText += combined;
                return { safeText, blocked: false };
            }

            // Retain the trailing characters needed to detect
            // a candidate prefix split across chunks.
            if (combined.length <= keepLength) {
                pending = combined;

                return { safeText, blocked: false };
            }

            safeText += combined.slice(0, -keepLength);
            pending = combined.slice(-keepLength);

            return { safeText, blocked: false };
        }

        return { safeText, blocked: false };
    };

    return {
        push(chunk) {
            if (blocked) {
                return { safeText: "", blocked: true };
            }

            if (typeof chunk !== "string" || chunk.length === 0) {
                return { safeText: "", blocked: false };
            }

            return processText(chunk);
        },

        flush() {
            if (blocked) {
                return { safeText: "", blocked: true };
            }

            return processText("", true);
        },

        isBlocked() {
            return blocked;
        },
    };
};
