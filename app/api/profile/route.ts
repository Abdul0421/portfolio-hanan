import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { getPortfolioState, updateProfile } from "@/lib/store";
import type { ProfileData } from "@/lib/types";

const ALLOWED_FIELDS: Array<keyof ProfileData> = [
  "firstName",
  "lastName",
  "fullName",
  "role",
  "pitch",
  "aboutStatement",
  "city",
  "email",
  "phone",
  "whatsapp",
  "linkedin",
  "github",
  "instagram",
  "cvUrl",
];

export async function GET() {
  const state = await getPortfolioState();
  return NextResponse.json({ profile: state.profile });
}

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const updates: Partial<ProfileData> = {};
    for (const key of ALLOWED_FIELDS) {
      if (typeof body[key] === "string") {
        updates[key] = body[key].trim();
      }
    }

    const profile = await updateProfile(updates);
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/work", "layout");
    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json({ error: "Unable to update profile." }, { status: 400 });
  }
}
