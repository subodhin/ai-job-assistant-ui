/** A job normalized by the backend's provider registry. */
export interface Job {
  id?: string | number | null;
  source?: string | null;
  source_id?: string | null;
  title?: string | null;
  company?: string | null;
  description?: string | null;
  skills?: string[] | null;
  salary?: string | number | null;
  location?: string | null;
  /** The original URL returned by the job provider. */
  job_url?: string | null;
  employment_type?: string | null;
  posted_at?: string | null;
  required_skills?: string[] | null;
  optional_skills?: string[] | null;
}

/** Maps each unavailable provider name to its backend-reported failure. */
export type ProviderFailureInfo = Record<string, string>;

export interface JobDiscoveryResponse {
  jobs: Job[];
  total: number;
  successful_providers: string[];
  failed_providers: ProviderFailureInfo;
}
