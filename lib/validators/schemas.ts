import { z } from "zod";

export const onboardingSchema = z
  .object({
    full_name: z.string().trim().min(2, "Full name is required").max(120),
    phone: z
      .string()
      .trim()
      .min(7, "Enter a valid phone number")
      .max(24),
    city: z.string().trim().min(2, "City is required").max(80),
    accepted_terms: z.literal(true, {
      errorMap: () => ({ message: "You must accept the Terms & Privacy Policy" }),
    }),
  })
  .strict();

export const profileUpdateSchema = z
  .object({
    full_name: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(7).max(24).nullable().optional(),
    city: z.string().trim().min(2).max(80).nullable().optional(),
    bio: z.string().trim().max(500).nullable().optional(),
    theme_preference: z.enum(["light", "dark", "system"]).optional(),
  })
  .strict();

export const invitationCreateSchema = z
  .object({
    email: z.string().trim().email().toLowerCase(),
    role: z.enum(["admin", "teacher", "student"]),
    course_id: z.string().uuid().nullable().optional(),
    cohort_id: z.string().uuid().nullable().optional(),
  })
  .strict();

export const cohortCreateSchema = z
  .object({
    course_id: z.string().uuid(),
    name: z.string().trim().min(2).max(120),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    capacity: z.number().int().min(1).max(500),
  })
  .strict();

export const attendanceMarkSchema = z
  .object({
    session_id: z.string().uuid(),
    student_id: z.string().uuid(),
    status: z.enum(["present", "absent", "late", "excused"]),
    reason: z.string().trim().max(300).optional(),
  })
  .strict();

export const announcementCreateSchema = z
  .object({
    title: z.string().trim().min(3).max(180),
    body: z.string().trim().min(5).max(4000),
    pinned: z.boolean().default(false),
    audience_scope: z.enum(["all", "course", "cohort", "role"]).default("all"),
  })
  .strict();

export const reviewCreateSchema = z
  .object({
    target_type: z.enum(["course", "teacher"]),
    target_id: z.string().uuid(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().max(1500).default(""),
  })
  .strict();

export const emailLoginSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address").toLowerCase(),
    password: z.string().min(8, "Password must be at least 8 characters").max(128),
    turnstileToken: z.string().min(1, "Complete the Cloudflare verification").max(2048),
  })
  .strict();

export const emailSignupSchema = z
  .object({
    full_name: z.string().trim().min(2, "Full name is required").max(120),
    email: z.string().trim().email("Enter a valid email address").toLowerCase(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128)
      .regex(/[A-Za-z]/, "Password must include at least one letter")
      .regex(/[0-9]/, "Password must include at least one number"),
    turnstileToken: z.string().min(1, "Complete the Cloudflare verification").max(2048),
  })
  .strict();

export const verifyOtpSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address").toLowerCase(),
    token: z
      .string()
      .trim()
      .regex(/^\d{6,8}$/, "Enter the 6-digit verification code from your email"),
  })
  .strict();

export const emailOnlyTurnstileSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address").toLowerCase(),
    turnstileToken: z.string().min(1, "Complete the Cloudflare verification").max(2048),
  })
  .strict();

export const adminCreateUserSchema = z
  .object({
    full_name: z.string().trim().min(2, "Full name is required").max(120),
    email: z.string().trim().email("Enter a valid email address").toLowerCase(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128)
      .regex(/[A-Za-z]/, "Password must include at least one letter")
      .regex(/[0-9]/, "Password must include at least one number"),
    role: z.enum(["student", "teacher", "admin", "super_admin"]),
    phone: z.string().trim().max(24).optional().nullable(),
    city: z.string().trim().max(80).optional().nullable(),
  })
  .strict();

export const adminUpdateUserSchema = z
  .object({
    role: z.enum(["student", "teacher", "admin", "super_admin"]).optional(),
    status: z
      .enum(["pending", "active", "suspended", "withdrawn", "completed"])
      .optional(),
    restore: z.boolean().optional(),
  })
  .strict();

export const adminDeleteUserSchema = z
  .object({
    reason: z.string().trim().max(300).optional(),
  })
  .strict();
