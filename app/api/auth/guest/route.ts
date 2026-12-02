import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL = process.env.BACKEND_API_URL;

export async function POST() {
  try {
    if (!BACKEND_URL) {
      return NextResponse.json(
        { error: "Backend URL is not configured" },
        { status: 500 }
      );
    }

    // 1. Create guest session in FastAPI
    const backendResponse = await fetch(
      `${BACKEND_URL}/sessions/guest`,
      {
        method: "POST",
        cache: "no-store",
      }
    );

    if (!backendResponse.ok) {
      return NextResponse.json(
        { error: "Could not create guest session" },
        { status: backendResponse.status }
      );
    }

    const session = await backendResponse.json();

    if (!session.session_token) {
      return NextResponse.json(
        { error: "Backend did not return a session token" },
        { status: 502 }
      );
    }

    // 2. Store token in HttpOnly cookie
    const cookieStore = await cookies();

    cookieStore.set(
      "guest_session",
      session.session_token,
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        expires: new Date(session.expires_at),
      }
    );

    // 3. Never expose the raw token to the browser
    return NextResponse.json(
      { authenticated: true },
      { headers: { "Cache-Control": "no-store" } }
    );

  } catch {
    console.error("Guest session creation failed");

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}