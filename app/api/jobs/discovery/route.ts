import {
  backendNotConfiguredResponse,
  forwardJobRequest,
  getJobSessionToken,
  missingSessionResponse,
} from "@/app/api/jobs/proxy";

export async function GET(request: Request) {
  const token = await getJobSessionToken();
  if (!token) return missingSessionResponse();

  const backendUrl = process.env.BACKEND_API_URL;
  if (!backendUrl) return backendNotConfiguredResponse();

  const search = new URL(request.url).searchParams.get("search");
  const query = new URLSearchParams();
  if (search !== null) query.set("search", search);

  const path = `/jobs/discovery${query.size ? `?${query.toString()}` : ""}`;
  return forwardJobRequest(path, token);
}
