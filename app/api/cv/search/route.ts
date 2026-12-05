import { NextResponse } from "next/server";
import {
  forwardJobRequest,
  getJobSessionToken,
  missingSessionResponse,
} from "@/app/api/jobs/proxy";

export async function POST(request: Request) {
  const token = await getJobSessionToken();
  if (!token) return missingSessionResponse();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "A valid JSON request is required" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json(
      { error: "A CV ID and question are required" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const payload = body as Record<string, unknown>;
  if (
    typeof payload.cv_id !== "string" ||
    !payload.cv_id.trim() ||
    typeof payload.query !== "string" ||
    !payload.query.trim()
  ) {
    return NextResponse.json(
      { error: "A CV ID and question are required" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  return forwardJobRequest("/cv/search", token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cv_id: payload.cv_id, query: payload.query.trim() }),
  });
}
