import { NextResponse } from "next/server";
import {
  forwardJobRequest,
  getJobSessionToken,
  missingSessionResponse,
} from "@/app/api/jobs/proxy";

export async function POST(request: Request) {
  const token = await getJobSessionToken();
  if (!token) return missingSessionResponse();

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "A valid multipart form is required" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Choose a PDF file to upload" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (file.type !== "application/pdf") {
    return NextResponse.json(
      { error: "Only PDF files are supported" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const backendForm = new FormData();
  backendForm.set("file", file, file.name);

  return forwardJobRequest("/cv/upload", token, {
    method: "POST",
    body: backendForm,
  });
}
