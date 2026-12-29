import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { authenticateAdmin, COOKIE_NAME, createSessionToken, getAdminSession } from "@/lib/auth";
import { getPortfolioState, updateAdminCredentials } from "@/lib/store";

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      currentPassword?: string;
      newEmail?: string;
      newPassword?: string;
    };

    const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
    if (!currentPassword) {
      return NextResponse.json({ error: "Current password is required." }, { status: 400 });
    }

    const verified = await authenticateAdmin(session.email, currentPassword);
    if (!verified) {
      return NextResponse.json({ error: "Current password does not match." }, { status: 403 });
    }

    const state = await getPortfolioState();
    const nextEmail =
      typeof body.newEmail === "string" && body.newEmail.trim().includes("@")
        ? body.newEmail.trim().toLowerCase()
        : state.admin.email;

    let nextHash = state.admin.passwordHash;
    if (typeof body.newPassword === "string" && body.newPassword.length > 0) {
      if (body.newPassword.length < 8) {
        return NextResponse.json({ error: "New password must be at least 8 characters." }, { status: 400 });
      }
      nextHash = await bcrypt.hash(body.newPassword, 10);
    }

    await updateAdminCredentials(nextEmail, nextHash);

    const updatedSession = {
      userId: state.admin.id,
      email: nextEmail,
      name: state.admin.name,
    };
    const token = await createSessionToken(updatedSession);
    const isHttps = request.headers.get("x-forwarded-proto") === "https" || request.url.startsWith("https://");
    const response = NextResponse.json({ ok: true, email: nextEmail });
    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Failed to update admin credentials." }, { status: 400 });
  }
}
