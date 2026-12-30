import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = ["/app", "/teach", "/admin", "/pending"];
const RATE_LIMITED_PREFIXES = ["/api/", "/auth/", "/verify/"];

// Bounded tiered sliding-window edge shield (prevents OTP brute-force, LLM burn & OOM map growth)
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_TRACKED_BUCKETS = 4_000;
const ipHits = new Map<string, { count: number; resetAt: number }>();

function pruneExpiredBuckets(now: number) {
  if (ipHits.size < MAX_TRACKED_BUCKETS) return;
  for (const [key, val] of ipHits) {
    if (now > val.resetAt) {
      ipHits.delete(key);
    }
  }
  if (ipHits.size >= MAX_TRACKED_BUCKETS) {
    const oldestKey = ipHits.keys().next().value;
    if (oldestKey) ipHits.delete(oldestKey);
  }
}

function resolveTierLimit(pathname: string): { tier: string; max: number } {
  if (pathname.startsWith("/api/auth/")) {
    return { tier: "auth", max: 14 };
  }
  if (pathname.startsWith("/api/chat") || pathname.startsWith("/verify/")) {
    return { tier: "sensitive", max: 25 };
  }
  return { tier: "general", max: 90 };
}

function extractTrustedClientIp(request: NextRequest): string {
  if (process.env.TRUST_CLOUDFLARE_HEADERS === "true") {
    const cfIp = request.headers.get("cf-connecting-ip")?.trim();
    if (cfIp) return cfIp;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const parts = xff.split(",").map((s) => s.trim()).filter(Boolean);
    return parts[parts.length - 1] || "127.0.0.1";
  }
  return "127.0.0.1";
}

function checkRateLimit(
  bucketKey: string,
  maxRequests: number
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  pruneExpiredBuckets(now);
  const entry = ipHits.get(bucketKey);

  if (!entry || now > entry.resetAt) {
    ipHits.set(bucketKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, remaining: maxRequests - 1 };
  }

  if (entry.count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  entry.count += 1;
  return { allowed: true, remaining: maxRequests - entry.count };
}

function applyShieldHeaders(res: NextResponse, requestId: string) {
  res.headers.set("X-Cloudflare-Protection", "ttsp-active");
  res.headers.set("X-TTSP-Security-Shield", "enforced-v2");
  res.headers.set("X-Request-Id", requestId);
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const requestId = crypto.randomUUID();

  if (RATE_LIMITED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    const clientIp = extractTrustedClientIp(request);
    const { tier, max } = resolveTierLimit(pathname);
    const rate = checkRateLimit(`${tier}:${clientIp}`, max);

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message:
              "Security shield rate limit reached. Please wait 60 seconds before retrying.",
            requestId,
          },
        },
        {
          status: 429,
          headers: {
            "X-Cloudflare-Protection": "ttsp-active",
            "X-TTSP-Security-Shield": "enforced-v2",
            "X-Request-Id": requestId,
            "X-RateLimit-Limit": String(max),
            "X-RateLimit-Remaining": "0",
            "Retry-After": "60",
          },
        }
      );
    }
  }

  let response = NextResponse.next({ request });
  applyShieldHeaders(response, requestId);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return response;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: Array<{
          name: string;
          value: string;
          options?: CookieOptions;
        }>
      ) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        applyShieldHeaders(response, requestId);
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Always verify session via getUser(), never getSession()
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (isProtected && !user) {
    const loginUrl = new URL("/", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4)$).*)",
  ],
};
