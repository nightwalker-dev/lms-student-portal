import "server-only";
import { randomUUID } from "crypto";

const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

// Cloudflare official testing secret (always passes) for local development only
const DEV_TEST_SECRET = "1x0000000000000000000000000000000AA";

export interface TurnstileVerificationResult {
  success: boolean;
  errorCodes: string[];
  hostname?: string;
  challengeTs?: string;
}

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]?.trim() || "127.0.0.1";
  return "127.0.0.1";
}

export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string
): Promise<TurnstileVerificationResult> {
  const secret =
    process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY ||
    (process.env.NODE_ENV !== "production" ? DEV_TEST_SECRET : "");

  if (!secret) {
    return {
      success: false,
      errorCodes: ["missing-input-secret"],
    };
  }

  if (!token || token.length > 2048) {
    return {
      success: false,
      errorCodes: ["missing-input-response"],
    };
  }

  try {
    const formData = new FormData();
    formData.append("secret", secret);
    formData.append("response", token);
    formData.append("idempotency_key", randomUUID());
    if (remoteIp) {
      formData.append("remoteip", remoteIp);
    }

    const res = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      return {
        success: false,
        errorCodes: [`http-${res.status}`],
      };
    }

    const data = (await res.json()) as {
      success: boolean;
      "error-codes"?: string[];
      hostname?: string;
      challenge_ts?: string;
    };

    return {
      success: Boolean(data.success),
      errorCodes: data["error-codes"] ?? [],
      hostname: data.hostname,
      challengeTs: data.challenge_ts,
    };
  } catch {
    return {
      success: false,
      errorCodes: ["verification-network-error"],
    };
  }
}
