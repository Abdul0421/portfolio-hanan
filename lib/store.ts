import fs from "fs";
import path from "path";
import { getStore } from "@netlify/blobs";
import { get as getVercelBlob, put as putVercelBlob } from "@vercel/blob";
import { initialPortfolioState } from "./seed";
import type {
  AcademicPaper,
  ActivityPost,
  Certificate,
  CreativeWork,
  MessageItem,
  PortfolioState,
  ProfileData,
  Project,
} from "./types";

const STORE_NAME = "portfolio-cms";
const STATE_KEY = "state-v3";
const PREV_STATE_KEY = "state-v2";
const DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_FILE = path.join(DATA_DIR, "portfolio-v3.json");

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

export function hasVercelBlobRuntime(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

const VERCEL_STATE_PATH = `cms/${STATE_KEY}.json`;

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
    gallery: Array.isArray(parsed.gallery) ? parsed.gallery : seed.gallery,
    activities: Array.isArray(parsed.activities) ? parsed.activities : seed.activities,
    papers: Array.isArray(parsed.papers) ? parsed.papers : seed.papers,
    certificates: Array.isArray(parsed.certificates) ? parsed.certificates : seed.certificates,
    messages: Array.isArray(parsed.messages) ? parsed.messages : seed.messages,
    appliedSeeds: Array.isArray(parsed.appliedSeeds) ? parsed.appliedSeeds : [],
  };
}

/** One-time idempotent seed additions that never resurrect items deleted later in Admin Studio. */
function applyOneTimeMigrations(state: PortfolioState): { state: PortfolioState; changed: boolean } {
  const applied = new Set(state.appliedSeeds ?? []);
  let changed = false;
  if (!applied.has("cert-cie-usahid-2026")) {
    const seedCert = initialPortfolioState.certificates.find((c) => c.id === "cert-cie-usahid-2026");
    if (seedCert && !state.certificates.some((c) => c.id === seedCert.id)) {
      state.certificates = [...state.certificates, structuredClone(seedCert)];
    }
    applied.add("cert-cie-usahid-2026");
    state.appliedSeeds = [...applied];
    changed = true;
  }
  if (!applied.has("papers-v1")) {
    const existingIds = new Set(state.papers.map((p) => p.id));
    const missing = initialPortfolioState.papers.filter((p) => !existingIds.has(p.id));
    if (missing.length > 0) {
      state.papers = [...state.papers, ...structuredClone(missing)];
    }
    applied.add("papers-v1");
    state.appliedSeeds = [...applied];
    changed = true;
  }
  return { state, changed };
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

type StoreSource = "vercel-blob" | "blobs" | "local" | "seed";

let memCache: { state: PortfolioState; expiresAt: number; source: StoreSource } | null = null;
let inFlightRead: Promise<{ state: PortfolioState; source: StoreSource }> | null = null;

async function loadStateUncached(): Promise<{ state: PortfolioState; source: StoreSource }> {
  if (hasVercelBlobRuntime()) {
    try {
      const res = await withTimeout(
        getVercelBlob(VERCEL_STATE_PATH, { access: "private", useCache: false }),
        5000,
        "vercelBlob.get",
      );
      if (res && res.statusCode === 200) {
        const data = (await new Response(res.stream).json()) as Partial<PortfolioState>;
        if (data && typeof data === "object") {
          const { state: migrated, changed } = applyOneTimeMigrations(mergeWithDefaults(data));
          if (changed) await savePortfolioState(migrated).catch(() => undefined);
          return { state: migrated, source: "vercel-blob" };
        }
      }
      return { state: cloneSeed(), source: "seed" };
    } catch (err) {
      console.warn("[store] Vercel Blob read fallback to seed:", err instanceof Error ? err.message : err);
      return { state: cloneSeed(), source: "seed" };
    }
  }
  if (hasNetlifyBlobsRuntime()) {
    try {
      const store = openBlobsStore();
      const data = await withTimeout(store.get(STATE_KEY, { type: "json" }), 5000, "blobs.get");
      if (data && typeof data === "object") {
        const { state: migrated, changed } = applyOneTimeMigrations(mergeWithDefaults(data as Partial<PortfolioState>));
        if (changed) await savePortfolioState(migrated).catch(() => undefined);
        return { state: migrated, source: "blobs" };
      }
      // Carry forward custom admin credentials & messages if state-v2 existed
      const prev = await withTimeout(store.get(PREV_STATE_KEY, { type: "json" }), 3500, "blobs.get-prev").catch(() => null);
      if (prev && typeof prev === "object") {
        const legacy = prev as Partial<PortfolioState>;
        const seeded = cloneSeed();
        if (legacy.admin?.email && legacy.admin?.passwordHash) seeded.admin = legacy.admin;
        if (Array.isArray(legacy.messages) && legacy.messages.length > 0) seeded.messages = legacy.messages;
        return { state: seeded, source: "seed" };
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
  source: StoreSource;
  vercelBlob: boolean;
  blobsContext: boolean;
  hasEdgeUrl: boolean;
  hasUncachedEdgeUrl: boolean;
}> {
  const ctx = decodeBlobsContext();
  if (memCache && Date.now() < memCache.expiresAt) {
    return {
      state: structuredClone(memCache.state),
      source: memCache.source,
      vercelBlob: hasVercelBlobRuntime(),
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
    vercelBlob: hasVercelBlobRuntime(),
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
  const activeSource: StoreSource = hasVercelBlobRuntime()
    ? "vercel-blob"
    : hasNetlifyBlobsRuntime()
      ? "blobs"
      : "local";
  memCache = {
    state: structuredClone(state),
    source: activeSource,
    expiresAt: Date.now() + 8000,
  };

  if (hasVercelBlobRuntime()) {
    await withTimeout(
      putVercelBlob(VERCEL_STATE_PATH, JSON.stringify(state), {
        access: "private",
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType: "application/json",
      }),
      8000,
      "vercelBlob.put",
    );
    return;
  }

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

/** Upload binary media (project screenshots, creative works, videos, certificates, CV PDFs). */
export async function saveUploadedBinary(
  filename: string,
  buffer: Buffer,
  contentType: string,
): Promise<string> {
  if (hasVercelBlobRuntime()) {
    await withTimeout(
      putVercelBlob(`uploads/${filename}`, buffer, {
        access: "private",
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType,
      }),
      15000,
      "vercelBlob.putBinary",
    );
    return `/api/media/${filename}`;
  }
  if (hasNetlifyBlobsRuntime()) {
    const store = openBlobsStore();
    const key = `uploads/${filename}`;
    const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
    await withTimeout(
      store.set(key, arrayBuffer, { metadata: { contentType, originalName: filename } }),
      12000,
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
  if (hasVercelBlobRuntime()) {
    try {
      const res = await withTimeout(
        getVercelBlob(`uploads/${safeName}`, { access: "private" }),
        8000,
        "vercelBlob.getBinary",
      );
      if (!res || res.statusCode !== 200) return null;
      const data = await new Response(res.stream).arrayBuffer();
      return { data, contentType: res.blob.contentType || "application/octet-stream" };
    } catch {
      return null;
    }
  }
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
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".pdf": "application/pdf",
  };
  return {
    data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer,
    contentType: mimeMap[ext] || "application/octet-stream",
  };
}

// --- Projects ---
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

// --- Creative Works (Gallery) ---
export async function getPublishedGallery(): Promise<CreativeWork[]> {
  const state = await getPortfolioState();
  return [...state.gallery].filter((w) => w.published).sort((a, b) => a.order - b.order);
}

export async function getAllGallery(): Promise<CreativeWork[]> {
  const state = await getPortfolioState();
  return [...state.gallery].sort((a, b) => a.order - b.order);
}

export async function createGalleryWork(input: Omit<CreativeWork, "id" | "createdAt">): Promise<CreativeWork> {
  const state = await getPortfolioState();
  const item: CreativeWork = {
    ...input,
    id: `work-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  state.gallery = [item, ...state.gallery];
  await savePortfolioState(state);
  return item;
}

export async function updateGalleryWork(id: string, updates: Partial<CreativeWork>): Promise<CreativeWork | null> {
  const state = await getPortfolioState();
  const idx = state.gallery.findIndex((w) => w.id === id);
  if (idx === -1) return null;
  state.gallery[idx] = { ...state.gallery[idx], ...updates, id: state.gallery[idx].id };
  await savePortfolioState(state);
  return state.gallery[idx];
}

export async function deleteGalleryWork(id: string): Promise<boolean> {
  const state = await getPortfolioState();
  const before = state.gallery.length;
  state.gallery = state.gallery.filter((w) => w.id !== id);
  if (state.gallery.length === before) return false;
  await savePortfolioState(state);
  return true;
}

// --- Activity Posts ---
export async function getPublishedActivities(): Promise<ActivityPost[]> {
  const state = await getPortfolioState();
  return [...state.activities].filter((a) => a.published).sort((a, b) => a.order - b.order);
}

export async function getAllActivities(): Promise<ActivityPost[]> {
  const state = await getPortfolioState();
  return [...state.activities].sort((a, b) => a.order - b.order);
}

export async function getActivityBySlug(slug: string): Promise<ActivityPost | undefined> {
  const state = await getPortfolioState();
  return state.activities.find((a) => a.slug === slug);
}

export async function createActivityPost(input: Omit<ActivityPost, "id" | "createdAt" | "updatedAt">): Promise<ActivityPost> {
  const state = await getPortfolioState();
  const now = new Date().toISOString();
  const post: ActivityPost = {
    ...input,
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: now,
    updatedAt: now,
  };
  state.activities = [post, ...state.activities];
  await savePortfolioState(state);
  return post;
}

export async function updateActivityPost(id: string, updates: Partial<ActivityPost>): Promise<ActivityPost | null> {
  const state = await getPortfolioState();
  const idx = state.activities.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  state.activities[idx] = {
    ...state.activities[idx],
    ...updates,
    id: state.activities[idx].id,
    updatedAt: new Date().toISOString(),
  };
  await savePortfolioState(state);
  return state.activities[idx];
}

export async function deleteActivityPost(id: string): Promise<boolean> {
  const state = await getPortfolioState();
  const before = state.activities.length;
  state.activities = state.activities.filter((a) => a.id !== id);
  if (state.activities.length === before) return false;
  await savePortfolioState(state);
  return true;
}

// --- Academic Papers (Essay & KTI, cover-only display) ---
export async function getPublishedPapers(): Promise<AcademicPaper[]> {
  const state = await getPortfolioState();
  return [...state.papers].filter((p) => p.published).sort((a, b) => a.order - b.order);
}

export async function getAllPapers(): Promise<AcademicPaper[]> {
  const state = await getPortfolioState();
  return [...state.papers].sort((a, b) => a.order - b.order);
}

export async function createPaper(input: Omit<AcademicPaper, "id" | "createdAt">): Promise<AcademicPaper> {
  const state = await getPortfolioState();
  const paper: AcademicPaper = {
    ...input,
    id: `paper-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  state.papers = [paper, ...state.papers];
  await savePortfolioState(state);
  return paper;
}

export async function updatePaper(id: string, updates: Partial<AcademicPaper>): Promise<AcademicPaper | null> {
  const state = await getPortfolioState();
  const idx = state.papers.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  state.papers[idx] = { ...state.papers[idx], ...updates, id: state.papers[idx].id };
  await savePortfolioState(state);
  return state.papers[idx];
}

export async function deletePaper(id: string): Promise<boolean> {
  const state = await getPortfolioState();
  const before = state.papers.length;
  state.papers = state.papers.filter((p) => p.id !== id);
  if (state.papers.length === before) return false;
  await savePortfolioState(state);
  return true;
}

// --- Profile, Certificates, Messages, Admin ---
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
