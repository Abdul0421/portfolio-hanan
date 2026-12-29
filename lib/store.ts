import fs from "fs";
import path from "path";
import { getStore } from "@netlify/blobs";
import { initialPortfolioState } from "./seed";
import type { Certificate, MessageItem, PortfolioState, ProfileData, Project } from "./types";

const STORE_NAME = "portfolio-cms";
const STATE_KEY = "state-v2";
const DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_FILE = path.join(DATA_DIR, "portfolio-v2.json");

type BlobsContextShape = {
  edgeURL?: string;
  uncachedEdgeURL?: string;
  apiURL?: string;
  siteID?: string;
  token?: string;
};

function decodeBlobsContext(): BlobsContextShape | null {
  const raw =
    (globalThis as { netlifyBlobsContext?: string }).netlifyBlobsContext ||
    process.env.NETLIFY_BLOBS_CONTEXT;
  if (!raw) return null;
  try {
    return JSON.parse(Buffer.from(raw, "base64").toString("utf-8")) as BlobsContextShape;
  } catch {
    return null;
  }
}

export function hasNetlifyBlobsRuntime(): boolean {
  const ctx = decodeBlobsContext();
  return Boolean(ctx && ctx.siteID && ctx.token);
}

/**
 * Custom fetch passed to @netlify/blobs so Next.js 16's patched global fetch
 * never caches Blobs API calls or stalls past 4.5s inside serverless functions.
 */
const blobsFetch: typeof fetch = async (input, init) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await globalThis.fetch(input, {
      ...init,
      cache: "no-store",
      signal: controller.signal,
    });
    if (res.status >= 400 && res.status !== 404) {
      console.warn(`[blobs] ${init?.method ?? "GET"} -> HTTP ${res.status}`);
    }
    return res;
  } finally {
    clearTimeout(timer);
  }
};

function openBlobsStore() {
  const ctx = decodeBlobsContext();
  const canStrong = Boolean(ctx?.uncachedEdgeURL || !ctx?.edgeURL);
  return getStore({
    name: STORE_NAME,
    consistency: canStrong ? "strong" : "eventual",
    fetch: blobsFetch,
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function cloneSeed(): PortfolioState {
  return structuredClone(initialPortfolioState);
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

function readLocalState(): PortfolioState {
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

// Short in-memory deduplication & TTL cache for concurrent SSR/API calls on the same Lambda instance
let memCache: { state: PortfolioState; expiresAt: number; source: "blobs" | "local" | "seed" } | null = null;
let inFlightRead: Promise<{ state: PortfolioState; source: "blobs" | "local" | "seed" }> | null = null;

async function loadStateUncached(): Promise<{ state: PortfolioState; source: "blobs" | "local" | "seed" }> {
  if (hasNetlifyBlobsRuntime()) {
    try {
      const store = openBlobsStore();
      const data = await withTimeout(store.get(STATE_KEY, { type: "json" }), 5000, "blobs.get");
      if (data && typeof data === "object") {
        return { state: mergeWithDefaults(data as Partial<PortfolioState>), source: "blobs" };
      }
      return { state: cloneSeed(), source: "seed" };
    } catch (err) {
      console.warn("[store] Netlify Blobs read fallback to seed:", err instanceof Error ? err.message : err);
      return { state: cloneSeed(), source: "seed" };
    }
  }
  const hasFile = fs.existsSync(LOCAL_FILE);
  return { state: readLocalState(), source: hasFile ? "local" : "seed" };
}

export async function getPortfolioStateWithMeta(): Promise<{
  state: PortfolioState;
  source: "blobs" | "local" | "seed";
  blobsContext: boolean;
  hasEdgeUrl: boolean;
  hasUncachedEdgeUrl: boolean;
}> {
  const ctx = decodeBlobsContext();
  if (memCache && Date.now() < memCache.expiresAt) {
    return {
      state: structuredClone(memCache.state),
      source: memCache.source,
      blobsContext: hasNetlifyBlobsRuntime(),
      hasEdgeUrl: Boolean(ctx?.edgeURL),
      hasUncachedEdgeUrl: Boolean(ctx?.uncachedEdgeURL),
    };
  }
  if (!inFlightRead) {
    inFlightRead = loadStateUncached().finally(() => {
      inFlightRead = null;
    });
  }
  const loaded = await inFlightRead;
  memCache = { state: loaded.state, source: loaded.source, expiresAt: Date.now() + 8000 };
  return {
    state: structuredClone(loaded.state),
    source: loaded.source,
    blobsContext: hasNetlifyBlobsRuntime(),
    hasEdgeUrl: Boolean(ctx?.edgeURL),
    hasUncachedEdgeUrl: Boolean(ctx?.uncachedEdgeURL),
  };
}

export async function getPortfolioState(): Promise<PortfolioState> {
  const { state } = await getPortfolioStateWithMeta();
  return state;
}

export async function savePortfolioState(state: PortfolioState): Promise<void> {
  memCache = { state: structuredClone(state), source: hasNetlifyBlobsRuntime() ? "blobs" : "local", expiresAt: Date.now() + 8000 };

  if (hasNetlifyBlobsRuntime()) {
    const store = openBlobsStore();
    await withTimeout(store.setJSON(STATE_KEY, state), 8000, "blobs.setJSON");
    return;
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
  if (hasNetlifyBlobsRuntime()) {
    const store = openBlobsStore();
    const key = `uploads/${filename}`;
    const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
    await withTimeout(
      store.set(key, arrayBuffer, { metadata: { contentType, originalName: filename } }),
      10000,
      "blobs.set",
    );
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
  if (hasNetlifyBlobsRuntime()) {
    try {
      const store = openBlobsStore();
      const entry = await withTimeout(
        store.getWithMetadata(`uploads/${safeName}`, { type: "arrayBuffer" }),
        6000,
        "blobs.getWithMetadata",
      );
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
