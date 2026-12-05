import { NextResponse } from "next/server";
import {
  forwardJobRequest,
  getJobSessionToken,
  missingSessionResponse,
} from "@/app/api/jobs/proxy";

export async function GET() {
  const token = await getJobSessionToken();
  if (!token) return missingSessionResponse();
  return forwardJobRequest("/context/me/profile", token);
}

export async function PUT(request: Request) {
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
      { error: "A profile object is required" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const profile = body as Record<string, unknown>;
  const allowedFields = ["target_role", "experience_level", "skills"] as const;
  const valid = allowedFields.every((field) =>
    profile[field] === undefined || profile[field] === null || typeof profile[field] === "string",
  );
  if (!valid) {
    return NextResponse.json(
      { error: "Profile fields must be strings or null" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  return forwardJobRequest("/context/me/profile", token, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      target_role: profile.target_role ?? null,
      experience_level: profile.experience_level ?? null,
      skills: profile.skills ?? null,
    }),
  });
}
