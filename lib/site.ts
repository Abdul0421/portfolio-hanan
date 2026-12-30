import type { IconName } from "./icons";

export const nav = [
  { id: "about", label: "About", href: "/#about" },
  { id: "skills", label: "Skills", href: "/#skills" },
  { id: "work", label: "Work", href: "/#work" },
  { id: "gallery", label: "Karya", href: "/gallery" },
  { id: "activities", label: "Kegiatan", href: "/activities" },
  { id: "journey", label: "Journey", href: "/#journey" },
] as const;

export const facts = [
  { label: "Studied", value: "Industrial Engineering, Telkom University Purwokerto (GPA 3.65)" },
  { label: "Internships", value: "PT Sinar Tambang Arthalestari (Safety) & PT KAI Daop 5 (Maintenance)" },
  { label: "Recognition", value: "1st Place INPC 2026 & National Finalist CIE USAHID 2026" },
] as const;

export type SkillGroup = {
  title: string;
  line: string;
  sheet: "page" | "api" | "data" | "all";
  tools: IconName[];
  also: string;
  seen: string[];
};

export const skills: SkillGroup[] = [
  {
    title: "Information Systems & Web",
    line: "Interfaces, dashboards, and full-stack software people actually use.",
    sheet: "page",
    tools: ["nextjs", "react", "typescript", "laravel", "database", "tailwind", "gsap"],
    also: "Full-Stack Web Development, REST APIs, MySQL, PostgreSQL, responsive systems, Git & GitHub",
    seen: ["safetywatch", "dekukude-petshop", "avis-arm"],
  },
  {
    title: "AI Automation, Agents & IoT",
    line: "Agentic coding workflows, multi-model AI routing, computer vision, and sensor telemetry.",
    sheet: "api",
    tools: [
      "automation",
      "ai",
      "claudeCode",
      "hermes",
      "codex",
      "antigravityCli",
      "antigravityIde",
      "museAi",
      "nineRouter",
      "python",
      "vision",
      "iot",
    ],
    also: "AI Automation Engineering, Agent AI orchestration, Claude Code, Hermes Agent, Codex, Antigravity CLI, Antigravity IDE, Muse AI, 9 Router multi-model routing, YOLOv8 object detection, OpenCV, Face Recognition, Machine Learning, ESP32 sensor fusion",
    seen: ["prodsens", "safetywatch", "nexthread"],
  },
  {
    title: "Industrial Engineering & HSE",
    line: "The plant-floor logic behind safer, faster, measurable operations.",
    sheet: "data",
    tools: ["factory", "safety", "ergo"],
    also: "OEE & Stoppage Analysis, Value Stream Mapping (VSM), Pareto & Fishbone Root Cause Analysis, K3 / HIRADC, workplace & design ergonomics, manufacturing processes, hardware prototyping, scientific paper writing",
    seen: ["prodsens", "depo-sarana-kai", "visionsafe"],
  },
  {
    title: "Design, 3D & Media Production",
    line: "Communicating complex engineering ideas clearly across visuals, 3D, and live broadcast.",
    sheet: "all",
    tools: ["figma", "canva", "blender", "video", "obs", "git", "github"],
    also: "UI/UX design (Figma, FigCraft, Canva), 3D modeling (Blender), video editing (CapCut, Remotion), videography & camera operation, OBS Studio live streaming, public speaking",
    seen: [],
  },
];

export const journeySheets = [
  {
    kind: "University Degree",
    title: "Industrial Engineering",
    from: "School of Industrial Engineering, Telkom University Purwokerto (GPA 3.65)",
    when: "2024 to 2028 (Expected)",
    parts: [
      { label: "S1 Teknik Industri · 4 years", count: 4 },
      { label: "SMA N 1 Baturraden (2021-2024)", count: 3 },
    ],
    points: [
      "Head of Media & Information, HMTI Telkom University Purwokerto (2026/2027; previously Staff 2025/2026).",
      "Technical Support Staff, Satria Muda Telkom University (2026), handling OBS Studio live streaming and production.",
      "1st Place, Industrial National Paper Competition (INPC) 2026 with ProdSens.",
      "National Finalist, Creative Industrial Engineering (CIE) Scientific Paper Competition 2026 at Universitas Sahid Jakarta (TI 24 Team).",
    ],
  },
  {
    kind: "Industry Internships",
    title: "Safety & Maintenance",
    from: "PT Sinar Tambang Arthalestari (Semen Bima) & PT Kereta Api Indonesia (Persero) Daop 5 Purwokerto",
    when: "June to September 2026",
    parts: [
      { label: "PT KAI Depo Sarana (Jun-Jul)", count: 2 },
      { label: "Semen Bima Safety (Aug-Sep)", count: 2 },
    ],
    points: [
      "Safety Division Intern at PT Sinar Tambang Arthalestari (10 Aug to 17 Sep 2026): built SafetyWatch (YOLO + CCTV PPE monitoring) and cut patrol lead time from 2,160s to 260s via VSM.",
      "Maintenance & Operations Intern at UPT Depo Sarana Kereta PT KAI Daop 5 Purwokerto (29 Jun to 31 Jul 2026): analyzed train downtime from undercarriage faults using Pareto and Fishbone methods.",
    ],
  },
] as const;

const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.URL || "https://fadhilah-hanan.vercel.app");

export const siteUrl = new URL(rawSiteUrl);
