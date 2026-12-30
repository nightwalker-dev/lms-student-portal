export type AppRole = "super_admin" | "admin" | "teacher" | "student";
export type UserStatus =
  | "pending"
  | "active"
  | "suspended"
  | "withdrawn"
  | "completed";

export interface UserProfile {
  id: string;
  student_code: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  city: string | null;
  bio: string | null;
  avatar_path: string | null;
  role: AppRole;
  status: UserStatus;
  onboarding_completed: boolean;
  theme_preference: "light" | "dark" | "system";
  created_at: string;
}

export function isStaffRole(role: AppRole | null | undefined): boolean {
  return role === "super_admin" || role === "admin";
}

export function isTeacherOrStaff(role: AppRole | null | undefined): boolean {
  return role === "super_admin" || role === "admin" || role === "teacher";
}

export function homePathForRole(role: AppRole): string {
  switch (role) {
    case "super_admin":
    case "admin":
      return "/admin";
    case "teacher":
      return "/teach";
    case "student":
    default:
      return "/app";
  }
}
