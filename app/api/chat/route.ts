import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL = process.env.BACKEND_API_URL;
const MAX_QUERY_LENGTH = 4000;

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

export async function POST(request: Request) {
  if (!BACKEND_URL) {
    return NextResponse.json({ error: "Backend URL is not configured" }, { status: 500 });
  }

  const sessionToken = (await cookies()).get("guest_session")?.value;
  if (!sessionToken) {
    return NextResponse.json(
      { error: "Your guest session has ended. Start a new session to continue.", code: "SESSION_REQUIRED" },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "A valid JSON request is required" }, { status: 400 });
  }

  const query =
    typeof body === "object" && body !== null && "query" in body &&
    typeof body.query === "string"
      ? body.query.trim()
      : "";

  if (!query) {
    return NextResponse.json({ error: "A valid query is required" }, { status: 400 });
  }
  if (query.length > MAX_QUERY_LENGTH) {
    return NextResponse.json(
      { error: `Queries must be ${MAX_QUERY_LENGTH} characters or fewer` },
      { status: 413 }
    );
  }

  try {
    const backendResponse = await fetch(`${BACKEND_URL}/ai-agent-context`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify({ query }),
      cache: "no-store",
    });

    if (backendResponse.status === 401) {
      return clearSessionCookie(
        NextResponse.json(
          { error: "Your guest session expired. Start a new session to continue.", code: "SESSION_EXPIRED" },
          { status: 401, headers: { "Cache-Control": "no-store" } }
        )
      );
    }

    const responseBody = await backendResponse.text();
    return new NextResponse(responseBody, {
      status: backendResponse.status,
      headers: {
        "Content-Type": backendResponse.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to connect to the assistant" }, { status: 502 });
  }
}
