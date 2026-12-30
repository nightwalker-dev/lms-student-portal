export interface CourseMediaMeta {
  imageUrl: string;
  alt: string;
  category: string;
  accent: string;
}

const COURSE_MEDIA_BY_SLUG: Record<string, CourseMediaMeta> = {
  cybersecurity: {
    imageUrl:
      "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80",
    alt: "Cybersecurity operations and network defense visualization",
    category: "Security & Defense",
    accent: "#0090D0",
  },
  "ai-automation": {
    imageUrl:
      "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80",
    alt: "Artificial intelligence and workflow automation neural network",
    category: "AI & Engineering",
    accent: "#17996A",
  },
  "graphic-designing": {
    imageUrl:
      "https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=1200&q=80",
    alt: "Graphic design studio workspace with color palettes and typography",
    category: "Creative Design",
    accent: "#0090D0",
  },
  "video-editing": {
    imageUrl:
      "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1200&q=80",
    alt: "Professional video editing timeline and color grading monitor",
    category: "Media Production",
    accent: "#106E4D",
  },
  chrmp: {
    imageUrl:
      "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80",
    alt: "Human resource management professionals collaborating on strategy",
    category: "HR Certification",
    accent: "#0090D0",
  },
  codp: {
    imageUrl:
      "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80",
    alt: "Organizational development workshop and leadership planning team",
    category: "Org Development",
    accent: "#17996A",
  },
  "certified-international-recruitment-professional": {
    imageUrl:
      "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=80",
    alt: "Global talent acquisition and international recruitment interview",
    category: "Global Talent",
    accent: "#0090D0",
  },
  "certified-marketing-professional": {
    imageUrl:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80",
    alt: "Digital marketing analytics dashboard and campaign planning",
    category: "Growth & Marketing",
    accent: "#17996A",
  },
};

const FALLBACK_IMAGES: CourseMediaMeta[] = [
  {
    imageUrl:
      "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80",
    alt: "Tech Titans Pakistan modern cohort learning classroom",
    category: "Tech Titans Program",
    accent: "#0090D0",
  },
  {
    imageUrl:
      "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80",
    alt: "Students building projects in a collaborative tech lab",
    category: "Tech Titans Program",
    accent: "#17996A",
  },
];

export const WEB_COURSE_IMAGE_GALLERY = [
  {
    label: "3D Innovation Campus",
    url: "/campus/innovation-campus-3d.jpg",
  },
  {
    label: "3D Cyber & AI Lab",
    url: "/campus/cyber-ai-lab-3d.jpg",
  },
  {
    label: "3D Grand Auditorium",
    url: "/campus/grand-auditorium-3d.jpg",
  },
  {
    label: "Cybersecurity SOC",
    url: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "AI & Neural Systems",
    url: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Design Studio",
    url: "https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Cinema & Editing",
    url: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Executive Strategy",
    url: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Team Collaboration",
    url: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Global Leadership",
    url: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Growth Analytics",
    url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Software Engineering",
    url: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Cloud Infrastructure",
    url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
  },
] as const;

export function getCourseMedia(
  slug: string,
  title = "",
  customImageUrl?: string | null
): CourseMediaMeta {
  const base = resolveBaseCourseMedia(slug, title);
  if (
    customImageUrl &&
    (customImageUrl.startsWith("https://") ||
      customImageUrl.startsWith("/campus/"))
  ) {
    return {
      ...base,
      imageUrl: customImageUrl,
      alt: `${title || slug} cover image`,
    };
  }
  return base;
}

function resolveBaseCourseMedia(slug: string, title = ""): CourseMediaMeta {
  const normalized = slug.toLowerCase().trim();
  if (COURSE_MEDIA_BY_SLUG[normalized]) {
    return COURSE_MEDIA_BY_SLUG[normalized];
  }
  const lowerTitle = title.toLowerCase();
  if (lowerTitle.includes("cyber")) return COURSE_MEDIA_BY_SLUG.cybersecurity!;
  if (lowerTitle.includes("ai") || lowerTitle.includes("automation")) {
    return COURSE_MEDIA_BY_SLUG["ai-automation"]!;
  }
  if (lowerTitle.includes("graphic") || lowerTitle.includes("design")) {
    return COURSE_MEDIA_BY_SLUG["graphic-designing"]!;
  }
  if (lowerTitle.includes("video")) {
    return COURSE_MEDIA_BY_SLUG["video-editing"]!;
  }
  if (lowerTitle.includes("chrmp") || lowerTitle.includes("hr")) {
    return COURSE_MEDIA_BY_SLUG.chrmp!;
  }
  if (lowerTitle.includes("codp") || lowerTitle.includes("od")) {
    return COURSE_MEDIA_BY_SLUG.codp!;
  }
  if (lowerTitle.includes("recruit")) {
    return COURSE_MEDIA_BY_SLUG[
      "certified-international-recruitment-professional"
    ]!;
  }
  if (lowerTitle.includes("market")) {
    return COURSE_MEDIA_BY_SLUG["certified-marketing-professional"]!;
  }

  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_IMAGES[hash % FALLBACK_IMAGES.length]!;
}
