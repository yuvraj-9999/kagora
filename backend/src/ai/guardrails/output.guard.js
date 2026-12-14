
const OUTPUT_OVERLAP_LENGTH = 64;

const SENSITIVE_PATTERNS = [
    /\bBearer\s+[A-Za-z0-9._~+/-]{20,}={0,2}/i,
    /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,
    /\bsk-(?:or-v1-)?[A-Za-z0-9_-]{20,}\b/i,
    /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
];

const containsSensitiveContent = (text) => {
    return SENSITIVE_PATTERNS.some((pattern) => pattern.test(text));
};

export const createOutputGuard = () => {
    let pending = "";
    let blocked = false;

    return {
        push(chunk) {
            if (blocked) {
                return {
                    safeText: "",
                    blocked: true,
                };
            }

            const combined = pending + chunk;

            if (containsSensitiveContent(combined)) {
                blocked = true;
                pending = "";

                return {
                    safeText: "",
                    blocked: true,
                };
            }

            if (combined.length <= OUTPUT_OVERLAP_LENGTH) {
                pending = combined;

                return {
                    safeText: "",
                    blocked: false,
                };
            }

            const safeText = combined.slice(
                0,
                -OUTPUT_OVERLAP_LENGTH
            );

            pending = combined.slice(-OUTPUT_OVERLAP_LENGTH);

            return {
                safeText,
                blocked: false,
            };
        },

        flush() {
            if (blocked) {
                return {
                    safeText: "",
                    blocked: true,
                };
            }

            const safeText = pending;
            pending = "";

            if (containsSensitiveContent(safeText)) {
                blocked = true;

                return {
                    safeText: "",
                    blocked: true,
                };
            }

            return {
                safeText,
                blocked: false,
            };
        },

        isBlocked() {
            return blocked;
        },
    };
};
