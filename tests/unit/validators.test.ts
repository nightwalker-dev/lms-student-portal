import { describe, expect, it } from "vitest";
import {
  onboardingSchema,
  invitationCreateSchema,
  attendanceMarkSchema,
  emailLoginSchema,
  emailSignupSchema,
  verifyOtpSchema,
  adminCreateUserSchema,
  cohortCreateSchema,
} from "../../lib/validators/schemas";
import { DEFAULT_PORTAL_PREFERENCES } from "../../lib/preferences";
import { getCourseMedia, WEB_COURSE_IMAGE_GALLERY } from "../../lib/course-media";
import { sanitizeNextPath } from "../../lib/utils";
import { homePathForRole, isStaffRole } from "../../lib/rbac/roles";
import { isAllowedAvatarPath, resolveProfileAvatar } from "../../lib/avatars";
import { verifySameOrigin, buildAuditHashes } from "../../lib/api/response";

describe("TTSP Security & Validation Guards", () => {
  it("rejects extra/mass-assignment fields on onboarding (Zod .strict())", () => {
    const res = onboardingSchema.safeParse({
      full_name: "Ayesha Khan",
      phone: "+923001234567",
      city: "Lahore",
      accepted_terms: true,
      role: "super_admin", // attempted privilege escalation!
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid onboarding payload", () => {
    const res = onboardingSchema.safeParse({
      full_name: "Ayesha Khan",
      phone: "+923001234567",
      city: "Lahore",
      accepted_terms: true,
    });
    expect(res.success).toBe(true);
  });

  it("blocks open-redirect payloads including control-character tab stripping in sanitizeNextPath", () => {
    expect(sanitizeNextPath("https://evil.example")).toBe("/app");
    expect(sanitizeNextPath("//evil.example")).toBe("/app");
    expect(sanitizeNextPath("/\\evil.example")).toBe("/app");
    expect(sanitizeNextPath("/\t/evil.example")).toBe("/app");
    expect(sanitizeNextPath("/\n/evil.example")).toBe("/app");
    expect(sanitizeNextPath("javascript:alert(1)")).toBe("/app");
    expect(sanitizeNextPath("/app/courses")).toBe("/app/courses");
  });

  it("blocks cross-site Sec-Fetch-Site and mismatched Origin headers in verifySameOrigin", () => {
    const crossSiteReq = new Request("https://portal.techtitans.pk/api/settings", {
      method: "PATCH",
      headers: {
        "sec-fetch-site": "cross-site",
        origin: "https://portal.techtitans.pk",
      },
    });
    expect(verifySameOrigin(crossSiteReq)).toBe(false);

    const badOriginReq = new Request("https://portal.techtitans.pk/api/settings", {
      method: "PATCH",
      headers: {
        "sec-fetch-site": "same-origin",
        origin: "https://attacker.example",
      },
    });
    expect(verifySameOrigin(badOriginReq)).toBe(false);

    const validSameOriginReq = new Request(
      "https://portal.techtitans.pk/api/settings",
      {
        method: "PATCH",
        headers: {
          "sec-fetch-site": "same-origin",
          origin: "https://portal.techtitans.pk",
        },
      }
    );
    expect(verifySameOrigin(validSameOriginReq)).toBe(true);

    const hashes = buildAuditHashes(validSameOriginReq);
    expect(hashes.ip_hash).toHaveLength(32);
    expect(hashes.user_agent_hash).toHaveLength(32);
  });

  it("validates 3D specialist avatar allowlist and blocks unsafe URIs", () => {
    expect(isAllowedAvatarPath("/avatars/cyber-specialist.jpg")).toBe(true);
    expect(isAllowedAvatarPath("/avatars/ai-engineer.jpg")).toBe(true);
    expect(isAllowedAvatarPath("javascript:alert(1)")).toBe(false);
    expect(isAllowedAvatarPath("http://insecure.example/a.jpg")).toBe(false);
    expect(resolveProfileAvatar("/avatars/executive-mentor.jpg")).toBe(
      "/avatars/executive-mentor.jpg"
    );
    expect(resolveProfileAvatar("data:text/html,<script>")).toBeNull();
  });

  it("enforces role routing and staff checks", () => {
    expect(homePathForRole("super_admin")).toBe("/admin");
    expect(homePathForRole("admin")).toBe("/admin");
    expect(homePathForRole("teacher")).toBe("/teach");
    expect(homePathForRole("student")).toBe("/app");
    expect(isStaffRole("student")).toBe(false);
    expect(isStaffRole("teacher")).toBe(false);
    expect(isStaffRole("admin")).toBe(true);
  });

  it("rejects super_admin self-invitation through standard invitation schema", () => {
    const res = invitationCreateSchema.safeParse({
      email: "user@example.com",
      role: "super_admin",
    });
    expect(res.success).toBe(false);
  });

  it("validates attendance status enum strictly", () => {
    const valid = attendanceMarkSchema.safeParse({
      session_id: "550e8400-e29b-41d4-a716-446655440000",
      student_id: "550e8400-e29b-41d4-a716-446655440001",
      status: "present",
    });
    expect(valid.success).toBe(true);
  });

  it("enforces strong password and Turnstile token on signup", () => {
    const weak = emailSignupSchema.safeParse({
      full_name: "Ali Raza",
      email: "ali@example.com",
      password: "onlyletters",
      turnstileToken: "tok_123",
    });
    expect(weak.success).toBe(false);

    const strong = emailSignupSchema.safeParse({
      full_name: "Ali Raza",
      email: "ali@example.com",
      password: "Password123",
      turnstileToken: "tok_123",
    });
    expect(strong.success).toBe(true);
  });

  it("validates email login and 6-digit OTP verification strictly", () => {
    expect(
      emailLoginSchema.safeParse({
        email: "student@techtitans.pk",
        password: "Password123",
        turnstileToken: "tok_abc",
      }).success
    ).toBe(true);

    expect(
      verifyOtpSchema.safeParse({
        email: "student@techtitans.pk",
        token: "123456",
      }).success
    ).toBe(true);

    expect(
      verifyOtpSchema.safeParse({
        email: "student@techtitans.pk",
        token: "abc",
      }).success
    ).toBe(false);
  });

  it("validates admin user creation and cohort creation strictly", () => {
    expect(
      adminCreateUserSchema.safeParse({
        full_name: "Instructor One",
        email: "teacher@techtitans.pk",
        password: "Password123",
        role: "teacher",
      }).success
    ).toBe(true);

    expect(
      cohortCreateSchema.safeParse({
        course_id: "550e8400-e29b-41d4-a716-446655440000",
        name: "CyberSec Batch 01",
        start_date: "2027-01-15",
        end_date: "2027-04-15",
        capacity: 50,
      }).success
    ).toBe(true);
  });

  it("provides complete synchronized default portal preferences", () => {
    expect(DEFAULT_PORTAL_PREFERENCES.timezone).toBe("Asia/Karachi");
    expect(DEFAULT_PORTAL_PREFERENCES.accent).toBe("#0090d0");
    expect(DEFAULT_PORTAL_PREFERENCES.density).toBe("comfortable");
    expect(DEFAULT_PORTAL_PREFERENCES.fontSize).toBe("medium");
    expect(DEFAULT_PORTAL_PREFERENCES.soundEffects).toBe(true);
    expect(DEFAULT_PORTAL_PREFERENCES.glassEffect).toBe(true);
    expect(DEFAULT_PORTAL_PREFERENCES.ambientMotion).toBe(true);
  });

  it("resolves default and custom web cover imagery for courses", () => {
    expect(WEB_COURSE_IMAGE_GALLERY.length).toBeGreaterThanOrEqual(10);
    const cyber = getCourseMedia("cybersecurity", "Cybersecurity");
    expect(cyber.imageUrl.startsWith("https://")).toBe(true);
    const custom = getCourseMedia(
      "custom-track",
      "Custom Track",
      "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80"
    );
    expect(custom.imageUrl).toContain("photo-1555066931");
  });
});
