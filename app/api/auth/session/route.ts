import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL = process.env.BACKEND_API_URL;

function clearSessionCookie(response: NextResponse) {
  response.cookies.set("guest_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function GET() {
  const sessionToken = (await cookies()).get("guest_session")?.value;
  if (!sessionToken) {
    return NextResponse.json({ authenticated: false }, { status: 200, headers: { "Cache-Control": "no-store" } });
  }
  if (!BACKEND_URL) {
    return NextResponse.json({ error: "Backend URL is not configured" }, { status: 500 });
  }

  try {
    const backendResponse = await fetch(`${BACKEND_URL}/sessions/current`, {
      method: "GET",
      headers: { Authorization: `Bearer ${sessionToken}` },
      cache: "no-store",
    });

    if (backendResponse.status === 401) {
      return clearSessionCookie(
        NextResponse.json({ authenticated: false }, { status: 200, headers: { "Cache-Control": "no-store" } })
      );
    }
    if (!backendResponse.ok) {
      return NextResponse.json({ error: "Unable to validate guest session" }, { status: 502 });
    }

    await backendResponse.json();
    return NextResponse.json(
      { authenticated: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "Unable to validate guest session" }, { status: 502 });
  }
}
