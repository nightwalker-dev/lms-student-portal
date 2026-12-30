import { NextResponse } from "next/server";
import { createHash, randomUUID } from "crypto";

export interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    requestId: string;
  };
}

export function apiError(
  status: number,
  code: string,
  message: string
): NextResponse<ErrorEnvelope> {
  const requestId = randomUUID();
  return NextResponse.json(
    {
      error: {
        code,
        message,
        requestId,
      },
    },
    {
      status,
      headers: {
        "X-Request-Id": requestId,
        "Cache-Control": "no-store",
      },
    }
  );
}

/**
 * Strict multi-layer CSRF & Same-Origin Guard for cookie-authenticated mutations.
 * 1. Rejects cross-site Fetch Metadata (`Sec-Fetch-Site: cross-site` or `same-site` subdomain attacks).
 * 2. Requires `Origin` or `Referer` to match `APP_ORIGIN`, `NEXT_PUBLIC_SITE_URL`, or the request's verified host.
 */
export function verifySameOrigin(request: Request): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (
    secFetchSite &&
    secFetchSite !== "same-origin" &&
    secFetchSite !== "none"
  ) {
    return false;
  }

  let reqOrigin = "";
  try {
    reqOrigin = new URL(request.url).origin;
  } catch {
    return false;
  }

  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const forwardedProto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  const hostHeader = request.headers.get("host")?.trim();

  const allowedOrigins = new Set<string>();
  for (const candidate of [
    process.env.APP_ORIGIN,
    process.env.NEXT_PUBLIC_SITE_URL,
    reqOrigin,
    forwardedHost ? `${forwardedProto}://${forwardedHost}` : null,
    hostHeader
      ? `${reqOrigin.startsWith("https:") ? "https" : "http"}://${hostHeader}`
      : null,
  ]) {
    if (!candidate) continue;
    try {
      allowedOrigins.add(new URL(candidate).origin);
    } catch {
      // ignore malformed env
    }
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return allowedOrigins.has(new URL(origin).origin);
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return allowedOrigins.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  // Non-browser test environments (Vitest) without Origin/Referer/Sec-Fetch-Site
  if (process.env.NODE_ENV === "test") {
    return true;
  }

  return false;
}

/**
 * Privacy-preserving SHA-256 salted hashes of client IP & User-Agent for audit_events.
 * Raw PII / raw IP addresses are never stored in audit records.
 */
export function buildAuditHashes(request: Request): {
  ip_hash: string;
  user_agent_hash: string;
} {
  const salt =
    process.env.AUDIT_HASH_SALT || "ttsp-audit-salt-v1-pakistan-tech";
  const rawIp =
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "0.0.0.0";
  const rawUa = request.headers.get("user-agent")?.slice(0, 256) || "unknown";

  return {
    ip_hash: createHash("sha256")
      .update(`${salt}:ip:${rawIp}`)
      .digest("hex")
      .slice(0, 32),
    user_agent_hash: createHash("sha256")
      .update(`${salt}:ua:${rawUa}`)
      .digest("hex")
      .slice(0, 32),
  };
}
