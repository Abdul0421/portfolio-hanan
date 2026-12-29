import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { getPortfolioState } from "./store";

const JWT_SECRET = process.env.JWT_SECRET || "af-hanan-portfolio-v2-jwt-secret-key-2026";
const secretKey = new TextEncoder().encode(JWT_SECRET);
export const COOKIE_NAME = "ah_admin_session";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey);
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function authenticateAdmin(emailAttempt: string, passwordAttempt: string): Promise<SessionPayload | null> {
  const normalized = emailAttempt.trim().toLowerCase();

  // Optional environment-variable override for secure Netlify dashboard management
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    if (normalized === process.env.ADMIN_EMAIL.trim().toLowerCase() && passwordAttempt === process.env.ADMIN_PASSWORD) {
      return { userId: "admin-env", email: normalized, name: "Abdul Rasyid Fadhilah Hanan" };
    }
  }

  const state = await getPortfolioState();
  const admin = state.admin;
  if (!admin) return null;
  if (admin.email.toLowerCase() !== normalized) return null;

  const valid = await bcrypt.compare(passwordAttempt, admin.passwordHash);
  if (!valid) return null;

  return {
    userId: admin.id,
    email: admin.email,
    name: admin.name,
  };
}
