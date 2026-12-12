import { describe, expect, it } from "vitest";
import { submissionDiagnostic } from "./submission-diagnostic";

describe("submission diagnostics", () => {
  it("preserves the native 422 explanation without guessing its cause", () => {
    expect(submissionDiagnostic(422, { code: "VALIDATION_ERROR", message: "The Instagram account must be connected to this campaign." }, [])).toEqual({
      event: "CONTENT_REWARDS_SUBMIT_REJECTED", http_status: 422, native_code: "VALIDATION_ERROR",
      native_message: "The Instagram account must be connected to this campaign.",
    });
  });

  it("redacts known credentials before bounding messages and removes control characters", () => {
    const secret = "fixture-private-cookie";
    const result = submissionDiagnostic(422, { code: secret, message: secret + "\n" + "x".repeat(1000) }, [secret, undefined, ""]);
    expect(result?.native_message).toHaveLength(512);
    expect(JSON.stringify(result)).not.toContain(secret);
    expect(result?.native_code).toBe("[REDACTED]");
    expect(result?.native_message?.startsWith("[REDACTED] ")).toBe(true);
  });

  it("does not log authentication, conflicts, server errors, successes or arbitrary response fields", () => {
    for (const status of [200, 401, 403, 409, 500]) expect(submissionDiagnostic(status, null, [])).toBeNull();
    const result = submissionDiagnostic(422, { message: { token: "private-body-value" } }, []);
    expect(result?.native_message).toBeNull();
    expect(JSON.stringify(result)).not.toContain("private-body-value");
  });
});
