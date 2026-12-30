import type { CSSProperties } from "react";

export type Shot = {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
};

export type ProjectLook = {
  bg: string;
  fg: string;
  glow: string;
  dark: boolean;
};

export type Project = {
  id: string;
  slug: string;
  title: string;
  kind: string;
  summary: string;
  intro: string;
  stack: string[];
  code?: string;
  live?: string;
  featured: boolean;
  published: boolean;
  order: number;
  interactive?: "prodsens" | null;
  look: ProjectLook;
  shots: Shot[];
  did: string[];
  createdAt: string;
  updatedAt: string;
};

export type CreativeCategory =
  | "Design Grafis"
  | "Motion Bumper"
  | "Fotografi"
  | "CAD"
  | "3D Model"
  | "Lainnya";

export const CREATIVE_CATEGORIES: CreativeCategory[] = [
  "Design Grafis",
  "Motion Bumper",
  "Fotografi",
  "CAD",
  "3D Model",
  "Lainnya",
];

export type CreativeWork = {
  id: string;
  title: string;
  category: CreativeCategory;
  description: string;
  tools: string[];
  year: string;
  mediaType: "image" | "video";
  thumbnail: string;
  mediaUrl: string;
  width: number;
  height: number;
  externalUrl?: string;
  published: boolean;
  order: number;
  createdAt: string;
};

export type ActivityCategory =
  | "Pengabdian Masyarakat"
  | "Kepanitiaan"
  | "Organisasi"
  | "Kompetisi"
  | "Magang"
  | "Lainnya";

export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  "Pengabdian Masyarakat",
  "Kepanitiaan",
  "Organisasi",
  "Kompetisi",
  "Magang",
  "Lainnya",
];

export type ActivityPost = {
  id: string;
  slug: string;
  title: string;
  category: ActivityCategory;
  role: string;
  organization: string;
  location: string;
  date: string;
  excerpt: string;
  content: string;
  coverImage?: string;
  gallery: Shot[];
  tags: string[];
  published: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
};

export type PaperCategory = "Essay" | "KTI" | "Resume";

export const PAPER_CATEGORIES: PaperCategory[] = ["Essay", "KTI", "Resume"];

export type AcademicPaper = {
  id: string;
  title: string;
  category: PaperCategory;
  event: string;
  badge?: string;
  authors: string;
  year: string;
  summary: string;
  cover: { src: string; width: number; height: number };
  published: boolean;
  order: number;
  createdAt: string;
};

export type Certificate = {
  id: string;
  title: string;
  from: string;
  when: string;
  image?: { src: string; width: number; height: number };
  link?: string;
  order: number;
};

export type ProfileData = {
  firstName: string;
  lastName: string;
  fullName: string;
  role: string;
  pitch: string;
  aboutStatement: string;
  city: string;
  email: string;
  phone: string;
  whatsapp: string;
  linkedin: string;
  github: string;
  instagram: string;
  cvUrl: string;
};

export type MessageItem = {
  id: string;
  name: string;
  email?: string;
  need: string;
  timeline: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

export type AdminAccount = {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
};

export type PortfolioState = {
  admin: AdminAccount;
  profile: ProfileData;
  projects: Project[];
  gallery: CreativeWork[];
  activities: ActivityPost[];
  papers: AcademicPaper[];
  certificates: Certificate[];
  messages: MessageItem[];
  appliedSeeds?: string[];
};

export const lookOf = ({ look }: Pick<Project, "look">) =>
  ({ "--bg": look.bg, "--fg": look.fg, "--accent": look.glow }) as CSSProperties;
