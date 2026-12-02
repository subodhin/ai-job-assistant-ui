import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL = process.env.BACKEND_API_URL;

function logoutResponse(status = 200) {
  const response = NextResponse.json({ authenticated: false }, { status, headers: { "Cache-Control": "no-store" } });
  response.cookies.set("guest_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function POST() {
  const sessionToken = (await cookies()).get("guest_session")?.value;
  if (!sessionToken) return logoutResponse();
  if (!BACKEND_URL) {
    return NextResponse.json({ error: "Backend URL is not configured" }, { status: 500 });
  }

  try {
    const backendResponse = await fetch(`${BACKEND_URL}/sessions/current`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${sessionToken}` },
      cache: "no-store",
    });

    // An expired or revoked session is already unusable; clear its stale cookie as a successful logout.
    if (backendResponse.status === 401 || backendResponse.ok) return logoutResponse();
    return NextResponse.json({ error: "Unable to revoke guest session" }, { status: 502 });
  } catch {
    return NextResponse.json({ error: "Unable to revoke guest session" }, { status: 502 });
  }
}
