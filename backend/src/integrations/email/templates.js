const DISPLAY_FONT_STACK =
    "Georgia, 'Instrument Serif', 'Times New Roman', serif";
const SANS_FONT_STACK =
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const escapeHtml = (value) =>
    String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

const buildNocturneEmailHtml = ({
    preheader,
    eyebrow,
    heading,
    bodyParagraphs,
    ctaLabel,
    ctaUrl,
    expirationNote,
}) => {
    const safePreheader = escapeHtml(preheader);
    const safeEyebrow = escapeHtml(eyebrow);
    const safeHeading = escapeHtml(heading);
    const safeCtaLabel = escapeHtml(ctaLabel);
    const safeCtaUrl = escapeHtml(ctaUrl);
    const safeExpirationNote = escapeHtml(expirationNote);

    const paragraphsHtml = bodyParagraphs
        .map(
            (paragraph) => `
                                <tr>
                                    <td class="kagora-body-td" style="padding: 0 0 16px 0; font-family: ${SANS_FONT_STACK}; font-size: 15px; line-height: 1.68; color: #C7C3B8; text-align: left;">
                                        ${escapeHtml(paragraph)}
                                    </td>
                                </tr>`
        )
        .join("");

    return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="x-apple-disable-message-reformatting">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <meta name="color-scheme" content="dark light">
    <meta name="supported-color-schemes" content="dark light">
    <title>${safeHeading} | Kagora</title>
    <style type="text/css">
        html,
        body {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            height: 100% !important;
            background-color: #0A0B10 !important;
            -webkit-text-size-adjust: 100%;
            -ms-text-size-adjust: 100%;
        }
        table,
        td {
            mso-table-lspace: 0pt !important;
            mso-table-rspace: 0pt !important;
        }
        a[x-apple-data-detectors],
        u + #body a,
        #MessageViewBody a {
            color: inherit !important;
            text-decoration: none !important;
            font-size: inherit !important;
            font-family: inherit !important;
            font-weight: inherit !important;
            line-height: inherit !important;
        }
        @media screen and (max-width: 620px) {
            .kagora-shell-td {
                padding: 16px 10px !important;
            }
            .kagora-card-td {
                padding: 26px 20px 24px 20px !important;
            }
            .kagora-heading {
                font-size: 28px !important;
                line-height: 1.2 !important;
            }
            .kagora-cta-table {
                width: 100% !important;
            }
            .kagora-cta-link {
                display: block !important;
                width: 100% !important;
                box-sizing: border-box !important;
                text-align: center !important;
                padding: 14px 18px !important;
            }
        }
    </style>
</head>
<body id="body" width="100%" bgcolor="#0A0B10" style="margin: 0; padding: 0 !important; background-color: #0A0B10; color: #E9E6DF; font-family: ${SANS_FONT_STACK}; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%;">
    <!-- Inbox preheader copy + invisible padding to prevent body bleed in Gmail Android -->
    <div style="display: none; font-size: 1px; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden; mso-hide: all; color: #0A0B10;">
        ${safePreheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
    </div>

    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#0A0B10" style="width: 100%; background-color: #0A0B10; border-collapse: collapse; table-layout: fixed;">
        <tr>
            <td class="kagora-shell-td" align="center" valign="top" style="padding: 36px 16px;">
                <!--[if (gte mso 9)|(IE)]>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" align="center">
                <tr>
                <td align="center" valign="top" width="600">
                <![endif]-->
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#12161F" style="width: 100%; max-width: 600px; background-color: #12161F; border: 1px solid #262A36; border-radius: 8px; border-collapse: separate; table-layout: fixed;">
                    <!-- Verdant Haze top edge accent -->
                    <tr>
                        <td height="3" bgcolor="#1D4B45" style="height: 3px; line-height: 3px; font-size: 3px; background-color: #1D4B45; background-image: linear-gradient(#1D4B45, #1D4B45); border-top-left-radius: 8px; border-top-right-radius: 8px;">&nbsp;</td>
                    </tr>

                    <tr>
                        <td class="kagora-card-td" style="padding: 36px 34px 32px 34px;">
                            <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
                                <!-- Brand header -->
                                <tr>
                                    <td style="padding: 0 0 22px 0; border-bottom: 1px solid #242834; font-family: ${SANS_FONT_STACK}; font-size: 11px; line-height: 1.6; text-align: left;">
                                        <span style="font-size: 13px; font-weight: 700; letter-spacing: 0.24em; color: #E9E6DF; text-transform: uppercase;">KAGORA</span>
                                        <span style="padding: 0 6px; color: #3E6B64;">|</span>
                                        <span style="font-size: 11px; font-weight: 500; letter-spacing: 0.14em; color: #8FB4A8; text-transform: uppercase;">WHERE SHADOWS MEET</span>
                                    </td>
                                </tr>

                                <!-- Eyebrow and serif heading -->
                                <tr>
                                    <td style="padding: 26px 0 10px 0; font-family: ${SANS_FONT_STACK}; font-size: 11px; font-weight: 600; letter-spacing: 0.14em; color: #8FB4A8; text-transform: uppercase; text-align: left;">
                                        ${safeEyebrow}
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 0 0 18px 0; text-align: left;">
                                        <h1 class="kagora-heading" style="margin: 0; font-family: ${DISPLAY_FONT_STACK}; font-size: 32px; font-weight: 400; line-height: 1.18; color: #E9E6DF; letter-spacing: -0.01em;">
                                            ${safeHeading}
                                        </h1>
                                    </td>
                                </tr>

                                <!-- Supporting body paragraphs -->
                                ${paragraphsHtml}

                                <!-- Verdant Haze CTA button -->
                                <tr>
                                    <td align="left" style="padding: 10px 0 24px 0;">
                                        <table class="kagora-cta-table" role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse: separate;">
                                            <tr>
                                                <td align="center" bgcolor="#1D4B45" style="background-color: #1D4B45; background-image: linear-gradient(#1D4B45, #1D4B45); border: 1px solid #3E6B64; border-radius: 6px;">
                                                    <a class="kagora-cta-link" href="${safeCtaUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 14px 28px; font-family: ${SANS_FONT_STACK}; font-size: 14px; font-weight: 600; line-height: 1.2; color: #E9E6DF; -webkit-text-fill-color: #E9E6DF; text-decoration: none; letter-spacing: 0.02em;">
                                                        <span style="color: #E9E6DF; -webkit-text-fill-color: #E9E6DF;">${safeCtaLabel}</span>
                                                    </a>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>

                                <!-- Expiration and security information -->
                                <tr>
                                    <td style="padding: 0 0 20px 0; font-family: ${SANS_FONT_STACK}; font-size: 13px; line-height: 1.65; color: #9B968E; text-align: left;">
                                        ${safeExpirationNote}
                                    </td>
                                </tr>

                                <!-- Fallback plain-text URL container -->
                                <tr>
                                    <td bgcolor="#0A0B10" style="padding: 14px 16px; background-color: #0A0B10; border: 1px solid #242834; border-radius: 6px; text-align: left; word-break: break-all; overflow-wrap: anywhere;">
                                        <p style="margin: 0 0 6px 0; font-family: ${SANS_FONT_STACK}; font-size: 11px; font-weight: 500; letter-spacing: 0.08em; color: #9B968E; text-transform: uppercase;">
                                            Or copy and open this link in your browser
                                        </p>
                                        <p style="margin: 0; font-family: ${SANS_FONT_STACK}; font-size: 12px; line-height: 1.5; word-break: break-all; overflow-wrap: anywhere; word-wrap: break-word;">
                                            <a href="${safeCtaUrl}" target="_blank" rel="noopener noreferrer" style="color: #8FB4A8; text-decoration: underline; word-break: break-all; overflow-wrap: anywhere;">
                                                ${safeCtaUrl}
                                            </a>
                                        </p>
                                    </td>
                                </tr>

                                <!-- Spacer before footer -->
                                <tr>
                                    <td height="24" style="height: 24px; line-height: 24px; font-size: 24px;">&nbsp;</td>
                                </tr>

                                <!-- Footer brand signature -->
                                <tr>
                                    <td style="padding: 20px 0 0 0; border-top: 1px solid #242834; font-family: ${SANS_FONT_STACK}; font-size: 12px; line-height: 1.6; color: #9B968E; text-align: left;">
                                        <strong style="color: #C7C3B8; font-weight: 600; letter-spacing: 0.14em;">KAGORA</strong>
                                        <span style="padding: 0 6px; color: #3E6B64;">|</span>
                                        <span style="color: #8FB4A8; letter-spacing: 0.1em;">WHERE SHADOWS MEET</span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
                <!--[if (gte mso 9)|(IE)]>
                </td>
                </tr>
                </table>
                <![endif]-->
            </td>
        </tr>
    </table>
</body>
</html>`;
};

const buildNocturneEmailText = ({
    heading,
    bodyParagraphs,
    ctaLabel,
    ctaUrl,
    expirationNote,
}) => {
    return [
        "KAGORA | WHERE SHADOWS MEET",
        "",
        heading,
        "",
        ...bodyParagraphs,
        "",
        `${ctaLabel}: ${ctaUrl}`,
        "",
        expirationNote,
        "",
        "KAGORA | WHERE SHADOWS MEET",
    ].join("\n");
};

export const renderVerificationEmail = ({ name, verificationLink }) => {
    const cleanName = typeof name === "string" && name.trim() ? name.trim() : "there";
    const heading = "Your seat is waiting.";
    const bodyParagraphs = [
        `Hello, ${cleanName}.`,
        "There is a whole world of cinema to discover. From unforgettable stories to hidden gems, Kagora brings it all together in one place.",
        "Before you step inside, let's confirm your email address.",
    ];
    const ctaLabel = "Verify email";
    const expirationNote =
        "This link expires in 24 hours. If you didn't create a Kagora account, you can safely ignore this email.";

    return {
        subject: "Your seat is waiting | Kagora",
        html: buildNocturneEmailHtml({
            preheader: "Confirm your email and discover a world of cinema.",
            eyebrow: "EMAIL VERIFICATION",
            heading,
            bodyParagraphs,
            ctaLabel,
            ctaUrl: verificationLink,
            expirationNote,
        }),
        text: buildNocturneEmailText({
            heading,
            bodyParagraphs,
            ctaLabel,
            ctaUrl: verificationLink,
            expirationNote,
        }),
    };
};

export const renderPasswordResetEmail = ({ name, resetLink }) => {
    const cleanName = typeof name === "string" && name.trim() ? name.trim() : "there";
    const heading = "Return to your world of cinema.";
    const bodyParagraphs = [
        `Hello, ${cleanName}.`,
        "We received a request to reset your Kagora password. Use the link below to choose a new password and return to your films, collections and conversations.",
    ];
    const ctaLabel = "Reset password";
    const expirationNote =
        "This link expires in 15 minutes. If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged.";

    return {
        subject: "Return to your world of cinema | Kagora",
        html: buildNocturneEmailHtml({
            preheader: "Reset your password and return to your Kagora account.",
            eyebrow: "PASSWORD RESET",
            heading,
            bodyParagraphs,
            ctaLabel,
            ctaUrl: resetLink,
            expirationNote,
        }),
        text: buildNocturneEmailText({
            heading,
            bodyParagraphs,
            ctaLabel,
            ctaUrl: resetLink,
            expirationNote,
        }),
    };
};
