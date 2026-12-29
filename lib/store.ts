import fs from "fs";
import path from "path";
import { getStore } from "@netlify/blobs";
import { initialPortfolioState } from "./seed";
import type { Certificate, MessageItem, PortfolioState, ProfileData, Project } from "./types";

const STORE_NAME = "portfolio-cms";
const STATE_KEY = "state-v2";
const DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_FILE = path.join(DATA_DIR, "portfolio-v2.json");

function isNetlifyRuntime(): boolean {
  return Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT || process.env.SITE_ID);
}

function cloneSeed(): PortfolioState {
  return structuredClone(initialPortfolioState);
}

async function readLocalState(): Promise<PortfolioState> {
  try {
    if (fs.existsSync(LOCAL_FILE)) {
      const raw = fs.readFileSync(LOCAL_FILE, "utf-8");
      const parsed = JSON.parse(raw) as Partial<PortfolioState>;
      return mergeWithDefaults(parsed);
    }
  } catch {
    // fallback to seed
  }
  return cloneSeed();
}

function mergeWithDefaults(parsed: Partial<PortfolioState>): PortfolioState {
  const seed = cloneSeed();
  return {
    admin: parsed.admin?.email && parsed.admin?.passwordHash ? parsed.admin : seed.admin,
    profile: { ...seed.profile, ...(parsed.profile ?? {}) },
    projects: Array.isArray(parsed.projects) && parsed.projects.length > 0 ? parsed.projects : seed.projects,
    certificates: Array.isArray(parsed.certificates) ? parsed.certificates : seed.certificates,
    messages: Array.isArray(parsed.messages) ? parsed.messages : seed.messages,
  };
}

export async function getPortfolioState(): Promise<PortfolioState> {
  if (isNetlifyRuntime()) {
    try {
      const store = getStore({ name: STORE_NAME, consistency: "strong" });
      const data = await store.get(STATE_KEY, { type: "json" });
      if (data && typeof data === "object") {
        return mergeWithDefaults(data as Partial<PortfolioState>);
      }
      const seeded = cloneSeed();
      await store.setJSON(STATE_KEY, seeded);
      return seeded;
    } catch (err) {
      console.warn("Netlify Blobs read fallback to local/seed:", err);
    }
  }
  return readLocalState();
}

export async function savePortfolioState(state: PortfolioState): Promise<void> {
  if (isNetlifyRuntime()) {
    try {
      const store = getStore({ name: STORE_NAME, consistency: "strong" });
      await store.setJSON(STATE_KEY, state);
      return;
    } catch (err) {
      console.warn("Netlify Blobs write fallback:", err);
    }
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmp = `${LOCAL_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), "utf-8");
  fs.renameSync(tmp, LOCAL_FILE);
}

/** Upload binary media (project screenshots, certificates, CV PDFs) persistently to Netlify Blobs or local public/uploads. */
export async function saveUploadedBinary(
  filename: string,
  buffer: Buffer,
  contentType: string,
): Promise<string> {
  if (isNetlifyRuntime()) {
    const store = getStore({ name: STORE_NAME, consistency: "strong" });
    const key = `uploads/${filename}`;
    const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
    await store.set(key, arrayBuffer, { metadata: { contentType, originalName: filename } });
    return `/api/media/${filename}`;
  }
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  fs.writeFileSync(path.join(uploadDir, filename), buffer);
  return `/api/media/${filename}`;
}

export async function readUploadedBinary(filename: string): Promise<{ data: ArrayBuffer; contentType: string } | null> {
  const safeName = path.basename(filename);
  if (isNetlifyRuntime()) {
    try {
      const store = getStore({ name: STORE_NAME, consistency: "strong" });
      const entry = await store.getWithMetadata(`uploads/${safeName}`, { type: "arrayBuffer" });
      if (!entry) return null;
      const contentType = String(entry.metadata?.contentType || "application/octet-stream");
      return { data: entry.data as ArrayBuffer, contentType };
    } catch {
      return null;
    }
  }
  const localPath = path.join(process.cwd(), "public", "uploads", safeName);
  if (!fs.existsSync(localPath)) return null;
  const buf = fs.readFileSync(localPath);
  const ext = path.extname(safeName).toLowerCase();
  const mimeMap: Record<string, string> = {
    ".webp": "image/webp",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".pdf": "application/pdf",
  };
  return {
    data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer,
    contentType: mimeMap[ext] || "application/octet-stream",
  };
}

export async function getPublishedProjects(): Promise<Project[]> {
  const state = await getPortfolioState();
  return [...state.projects].filter((p) => p.published).sort((a, b) => a.order - b.order);
}

export async function getAllProjects(): Promise<Project[]> {
  const state = await getPortfolioState();
  return [...state.projects].sort((a, b) => a.order - b.order);
}

export async function getProjectBySlug(slug: string): Promise<Project | undefined> {
  const state = await getPortfolioState();
  return state.projects.find((p) => p.slug === slug);
}

export async function createProject(input: Omit<Project, "id" | "createdAt" | "updatedAt">): Promise<Project> {
  const state = await getPortfolioState();
  const now = new Date().toISOString();
  const project: Project = {
    ...input,
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: now,
    updatedAt: now,
  };
  state.projects = [project, ...state.projects];
  await savePortfolioState(state);
  return project;
}

export async function updateProject(id: string, updates: Partial<Project>): Promise<Project | null> {
  const state = await getPortfolioState();
  const idx = state.projects.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  state.projects[idx] = {
    ...state.projects[idx],
    ...updates,
    id: state.projects[idx].id,
    updatedAt: new Date().toISOString(),
  };
  await savePortfolioState(state);
  return state.projects[idx];
}

export async function deleteProject(id: string): Promise<boolean> {
  const state = await getPortfolioState();
  const before = state.projects.length;
  state.projects = state.projects.filter((p) => p.id !== id);
  if (state.projects.length === before) return false;
  await savePortfolioState(state);
  return true;
}

export async function updateProfile(updates: Partial<ProfileData>): Promise<ProfileData> {
  const state = await getPortfolioState();
  state.profile = { ...state.profile, ...updates };
  await savePortfolioState(state);
  return state.profile;
}

export async function createCertificate(input: Omit<Certificate, "id">): Promise<Certificate> {
  const state = await getPortfolioState();
  const cert: Certificate = {
    ...input,
    id: `cert-${Date.now()}`,
  };
  state.certificates = [cert, ...state.certificates];
  await savePortfolioState(state);
  return cert;
}

export async function deleteCertificate(id: string): Promise<boolean> {
  const state = await getPortfolioState();
  const before = state.certificates.length;
  state.certificates = state.certificates.filter((c) => c.id !== id);
  if (state.certificates.length === before) return false;
  await savePortfolioState(state);
  return true;
}

export async function createMessage(input: Omit<MessageItem, "id" | "isRead" | "createdAt">): Promise<MessageItem> {
  const state = await getPortfolioState();
  const msg: MessageItem = {
    ...input,
    id: `msg-${Date.now()}`,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  state.messages = [msg, ...state.messages];
  await savePortfolioState(state);
  return msg;
}

export async function updateMessageRead(id: string, isRead: boolean): Promise<boolean> {
  const state = await getPortfolioState();
  const msg = state.messages.find((m) => m.id === id);
  if (!msg) return false;
  msg.isRead = isRead;
  await savePortfolioState(state);
  return true;
}

export async function deleteMessage(id: string): Promise<boolean> {
  const state = await getPortfolioState();
  const before = state.messages.length;
  state.messages = state.messages.filter((m) => m.id !== id);
  if (state.messages.length === before) return false;
  await savePortfolioState(state);
  return true;
}

export async function updateAdminCredentials(email: string, passwordHash: string): Promise<void> {
  const state = await getPortfolioState();
  state.admin.email = email.trim().toLowerCase();
  state.admin.passwordHash = passwordHash;
  await savePortfolioState(state);
}
