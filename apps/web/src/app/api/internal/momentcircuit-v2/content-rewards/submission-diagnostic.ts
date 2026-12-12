/** Internal submit diagnostics only. Never change acceptance, retries or the bridge response contract. */
export function submissionDiagnostic(
  status: number,
  error: { code?: unknown; message?: unknown } | null,
  secrets: readonly (string | undefined)[],
) {
  if (status < 400 || status >= 500 || [401, 403, 409].includes(status)) return null;
  const redact = (value: string) => {
    for (const secret of secrets) {
      if (secret) value = value.split(secret).join("[REDACTED]");
    }
    return Array.from(value, (char) => {
      const code = char.charCodeAt(0);
      return code < 32 || code === 127 ? " " : char;
    }).join("").slice(0, 512);
  };
  return {
    event: "CONTENT_REWARDS_SUBMIT_REJECTED",
    http_status: status,
    native_code: redact(typeof error?.code === "string" ? error.code : "UNKNOWN"),
    native_message: typeof error?.message === "string" ? redact(error.message) : null,
  };
}
