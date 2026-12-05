import { NextResponse } from "next/server";
import {
  forwardJobRequest,
  getJobSessionToken,
  missingSessionResponse,
} from "@/app/api/jobs/proxy";

export async function GET() {
  const token = await getJobSessionToken();
  if (!token) return missingSessionResponse();

  return forwardJobRequest("/jobs/saved", token);
}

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
      { error: "A job object is required" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const job = body as Record<string, unknown>;
  const validId =
    (typeof job.id === "string" && job.id.length > 0) ||
    (typeof job.id === "number" && Number.isSafeInteger(job.id));

  if (
    !validId ||
    typeof job.title !== "string" ||
    job.title.length === 0 ||
    typeof job.job_url !== "string" ||
    job.job_url.length === 0
  ) {
    return NextResponse.json(
      { error: "Job must include an integer or string id, title, and job_url" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  return forwardJobRequest("/jobs/saved", token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: job.id, title: job.title, job_url: job.job_url }),
  });
}
