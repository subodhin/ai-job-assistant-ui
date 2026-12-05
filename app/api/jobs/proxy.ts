import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL = process.env.BACKEND_API_URL;
const REQUEST_TIMEOUT_MS = 15_000;

export async function getJobSessionToken() {
  return (await cookies()).get("guest_session")?.value;
}

export function missingSessionResponse() {
  return NextResponse.json(
    {
      error: "Your guest session has ended. Start a new session to continue.",
      code: "SESSION_REQUIRED",
    },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  );
}

export function backendNotConfiguredResponse() {
  return NextResponse.json(
    { error: "Backend URL is not configured" },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

export async function forwardJobRequest(
  path: string,
  token: string,
  init: RequestInit = {},
) {
  if (!BACKEND_URL) return backendNotConfiguredResponse();

  try {
    const response = await fetch(`${BACKEND_URL}${path}`, {
      ...init,
      headers: {
        ...init.headers,
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    const body = await response.text();
    const forwarded = new NextResponse(body, {
      status: response.status,
      headers: {
        "Content-Type": response.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });

    if (response.status === 401) {
      forwarded.cookies.set("guest_session", "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    }

    return forwarded;
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json(
      {
        error: timedOut
          ? "The job service took too long to respond"
          : "Unable to connect to the job service",
      },
      {
        status: timedOut ? 504 : 502,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
