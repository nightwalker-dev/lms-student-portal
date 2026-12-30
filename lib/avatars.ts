export interface ProfileAvatarOption {
  id: string;
  label: string;
  roleTag: string;
  src: string;
}

export const PROFILE_AVATAR_OPTIONS: readonly ProfileAvatarOption[] = [
  {
    id: "cyber-specialist",
    label: "Cybersecurity Specialist (3D)",
    roleTag: "Security & Defense",
    src: "/avatars/cyber-specialist.jpg",
  },
  {
    id: "ai-engineer",
    label: "AI & Robotics Engineer (3D)",
    roleTag: "AI Automation",
    src: "/avatars/ai-engineer.jpg",
  },
  {
    id: "creative-director",
    label: "Creative Designer & Filmmaker (3D)",
    roleTag: "Design & Media",
    src: "/avatars/creative-director.jpg",
  },
  {
    id: "executive-mentor",
    label: "Executive HR & OD Mentor (3D)",
    roleTag: "Leadership & HR",
    src: "/avatars/executive-mentor.jpg",
  },
  {
    id: "titanbot-companion",
    label: "TitanBot Companion (3D)",
    roleTag: "Tech Titans Mascot",
    src: "/brand/titanbot-mascot.jpg",
  },
  {
    id: "techtitans-emblem",
    label: "Tech Titans Official Emblem",
    roleTag: "Official Crest",
    src: "/brand/tech-titans-icon.png",
  },
] as const;

const ALLOWED_LOCAL_AVATARS = new Set(
  PROFILE_AVATAR_OPTIONS.map((a) => a.src)
);

export function isAllowedAvatarPath(val: string | null | undefined): boolean {
  if (!val) return false;
  if (ALLOWED_LOCAL_AVATARS.has(val)) return true;
  try {
    const parsed = new URL(val);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "images.unsplash.com" ||
        parsed.hostname === "upload.wikimedia.org" ||
        parsed.hostname === "lh3.googleusercontent.com" ||
        parsed.hostname.endsWith(".supabase.co"))
    );
  } catch {
    return false;
  }
}

export function resolveProfileAvatar(
  avatarPath: string | null | undefined
): string | null {
  if (!avatarPath) return null;
  return isAllowedAvatarPath(avatarPath) ? avatarPath : null;
}
