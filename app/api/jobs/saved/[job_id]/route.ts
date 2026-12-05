import {
  forwardJobRequest,
  getJobSessionToken,
  missingSessionResponse,
} from "@/app/api/jobs/proxy";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ job_id: string }> },
) {
  const token = await getJobSessionToken();
  if (!token) return missingSessionResponse();

  const { job_id } = await params;
  return forwardJobRequest(`/jobs/saved/${encodeURIComponent(job_id)}`, token, {
    method: "DELETE",
  });
}
