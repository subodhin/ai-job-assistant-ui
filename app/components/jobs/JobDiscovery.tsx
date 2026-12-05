"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Empty,
  Input,
  Select,
  Row,
  Col,
  Space,
  Spin,
  Tag,
  Typography,
} from "antd";
import {
  ReloadOutlined,
  SearchOutlined,
  CloseCircleOutlined,
} from "@ant-design/icons";
import JobCard from "@/app/components/jobs/JobCard";
import type {
  JobDiscoveryResponse,
  ProviderFailureInfo,
} from "@/app/types/job";

const { Text, Title } = Typography;
const MAX_SEARCH_LENGTH = 200;

async function readError(response: Response): Promise<{
  message: string;
  failedProviders: ProviderFailureInfo;
}> {
  try {
    const payload: unknown = await response.json();
    if (typeof payload === "object" && payload !== null) {
      const body = payload as Record<string, unknown>;
      if (typeof body.detail === "string") {
        return { message: body.detail, failedProviders: {} };
      }
      if (typeof body.error === "string") {
        return { message: body.error, failedProviders: {} };
      }
      if (typeof body.detail === "object" && body.detail !== null) {
        const detail = body.detail as Record<string, unknown>;
        const failed = detail.failed_providers;
        const failedProviders =
          typeof failed === "object" && failed !== null
            ? (failed as ProviderFailureInfo)
            : {};
        if (typeof detail.message === "string") {
          return { message: detail.message, failedProviders };
        }
      }
    }
  } catch {
    // Fall through to the status-based message for non-JSON responses.
  }

  return {
    message: `Job search failed (${response.status}). Please try again.`,
    failedProviders: {},
  };
}

export default function JobDiscovery() {
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [data, setData] = useState<JobDiscoveryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [requestFailedProviders, setRequestFailedProviders] = useState<ProviderFailureInfo>({});
  const [locationFilter, setLocationFilter] = useState<string>();
  const [employmentFilter, setEmploymentFilter] = useState<string>();
  const requestInFlight = useRef(false);
  const initialRequestStarted = useRef(false);

  const loadJobs = useCallback(async (query: string, resetFilters = true) => {
    if (requestInFlight.current) return;

    requestInFlight.current = true;
    setLoading(true);
    setError("");
    setRequestFailedProviders({});
    setData(null);
    setActiveSearch(query);
    if (resetFilters) {
      setLocationFilter(undefined);
      setEmploymentFilter(undefined);
    }

    try {
      const params = new URLSearchParams();
      if (query) params.set("search", query);

      const response = await fetch(
        `/api/jobs/discovery${params.size ? `?${params.toString()}` : ""}`,
        { cache: "no-store" },
      );

      if (!response.ok) {
        const failure = await readError(response);
        setError(failure.message);
        setRequestFailedProviders(failure.failedProviders);
        return;
      }

      const result: JobDiscoveryResponse = await response.json();
      setData(result);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load jobs. Please try again.",
      );
    } finally {
      requestInFlight.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialRequestStarted.current) return;
    initialRequestStarted.current = true;
    void loadJobs("");
  }, [loadJobs]);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim().slice(0, MAX_SEARCH_LENGTH);
    setSearch(query);
    void loadJobs(query);
  }

  function handleReset() {
    setSearch("");
    void loadJobs("");
  }

  function handleRefresh() {
    void loadJobs(activeSearch, false);
  }

  const failedProviders: ProviderFailureInfo =
    data?.failed_providers ?? requestFailedProviders;
  const failedProviderNames = Object.keys(failedProviders);
  const successfulProviders = data?.successful_providers ?? [];
  const locations = Array.from(
    new Set(data?.jobs.map((job) => job.location?.trim()).filter((value): value is string => Boolean(value)) ?? []),
  ).sort((a, b) => a.localeCompare(b));
  const employmentTypes = Array.from(
    new Set(data?.jobs.map((job) => job.employment_type?.trim()).filter((value): value is string => Boolean(value)) ?? []),
  ).sort((a, b) => a.localeCompare(b));
  const visibleJobs = data?.jobs.filter((job) =>
    (!locationFilter || job.location?.trim() === locationFilter) &&
    (!employmentFilter || job.employment_type?.trim() === employmentFilter),
  ) ?? [];

  return (
    <section aria-labelledby="job-discovery-title" className="job-discovery">
      <div style={{ marginBottom: 20 }}>
        <Title id="job-discovery-title" level={2} style={{ margin: "0 0 6px" }}>
          Discover jobs
        </Title>
        <Text type="secondary">
          Search roles and technologies across connected job providers.
        </Text>
      </div>

      <Card
        style={{ borderRadius: 14, borderColor: "var(--border)", marginBottom: 18 }}
        styles={{ body: { padding: 16 } }}
      >
        <form onSubmit={handleSearch}>
          <Space.Compact style={{ display: "flex", width: "100%" }}>
            <Input
              aria-label="Search jobs by role or technology"
              placeholder="Try “Product Designer” or “Python”"
              prefix={<SearchOutlined aria-hidden="true" />}
              value={search}
              maxLength={MAX_SEARCH_LENGTH}
              onChange={(event) => setSearch(event.target.value)}
              onPressEnter={(event) => {
                event.preventDefault();
                const query = search.trim().slice(0, MAX_SEARCH_LENGTH);
                setSearch(query);
                void loadJobs(query);
              }}
              disabled={loading}
            />
            <Button
              type="primary"
              htmlType="submit"
              icon={<SearchOutlined />}
              loading={loading}
              disabled={loading}
            >
              Search
            </Button>
          </Space.Compact>
        </form>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            marginTop: 10,
          }}
        >
          <Text type="secondary" style={{ fontSize: 12 }}>
            Search by job title, role, or technology keyword.
          </Text>
          <Space size={8}>
            <Button
              type="text"
              icon={<CloseCircleOutlined />}
              disabled={loading || (!search && !activeSearch)}
              onClick={handleReset}
            >
              Clear search
            </Button>
            <Button
              type="text"
              icon={<ReloadOutlined />}
              disabled={loading}
              onClick={handleRefresh}
            >
              Refresh
            </Button>
          </Space>
        </div>
      </Card>

      {data && (
        <Card
          size="small"
          style={{ borderRadius: 12, borderColor: "var(--border)", marginBottom: 16 }}
          styles={{ body: { padding: "12px 16px" } }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <Text strong>
              {data.total} {data.total === 1 ? "job" : "jobs"} found
              {activeSearch ? ` for “${activeSearch}”` : ""}
            </Text>
            <Space wrap size={[6, 6]}>
              {successfulProviders.map((provider) => (
                <Tag color="success" key={`ok-${provider}`}>
                  {provider} available
                </Tag>
              ))}
              {failedProviderNames.map((provider) => (
                <Tag color="warning" key={`failed-${provider}`}>
                  {provider} unavailable
                </Tag>
              ))}
              {!successfulProviders.length && !failedProviderNames.length && (
                <Text type="secondary">Provider status unavailable</Text>
              )}
            </Space>
          </div>

          {!!failedProviderNames.length && (
            <Alert
              type="warning"
              showIcon
              message="Some job providers could not be reached"
              description={
                <Space wrap size={[8, 4]}>
                  {failedProviderNames.map((provider) => (
                    <Text key={provider}>
                      <strong>{provider}:</strong> {failedProviders[provider]}
                    </Text>
                  ))}
                </Space>
              }
              style={{ marginTop: 12 }}
            />
          )}
        </Card>
      )}

      {data && data.jobs.length > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 14,
          }}
        >
          <Text type="secondary">
            Showing {visibleJobs.length} of {data.total} jobs
          </Text>
          <Space wrap>
            <Select
              aria-label="Filter jobs by location"
              allowClear
              placeholder="All locations"
              value={locationFilter}
              options={locations.map((location) => ({ value: location, label: location }))}
              onChange={setLocationFilter}
              style={{ width: 190 }}
            />
            <Select
              aria-label="Filter jobs by employment type"
              allowClear
              placeholder="All employment types"
              value={employmentFilter}
              options={employmentTypes.map((type) => ({ value: type, label: type }))}
              onChange={setEmploymentFilter}
              style={{ width: 200 }}
            />
          </Space>
        </div>
      )}

      {error && (
        <Alert
          type="error"
          showIcon
          message="Unable to load job listings"
          description={error}
          action={
            <Button size="small" onClick={handleRefresh} disabled={loading}>
              Try again
            </Button>
          }
          style={{ marginBottom: 16 }}
        />
      )}

      {!data && error && failedProviderNames.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message="Provider status"
          description={
            <Space direction="vertical" size={4}>
              {failedProviderNames.map((provider) => (
                <Text key={provider}>
                  <strong>{provider}:</strong> {failedProviders[provider]}
                </Text>
              ))}
            </Space>
          }
          style={{ marginBottom: 16 }}
        />
      )}

      {loading && (
        <div
          role="status"
          aria-live="polite"
          style={{ display: "grid", placeItems: "center", minHeight: 180 }}
        >
          <Spin size="large" tip="Searching job providers..." />
        </div>
      )}

      {!loading && data && visibleJobs.length > 0 && (
        <div style={{ display: "grid", gap: 14 }}>
          {visibleJobs.map((job, index) => (
            <JobCard
              key={
                job.id === undefined || job.id === null
                  ? `${job.source ?? "job"}-${job.title ?? "listing"}-${index}`
                  : String(job.id)
              }
              job={job}
            />
          ))}
        </div>
      )}

      {!loading && data && visibleJobs.length === 0 && (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            data.total === 0
              ? activeSearch
                ? `No jobs matched “${activeSearch}”. Try another role or keyword.`
                : "No jobs are available right now. Try again later."
              : "No jobs match the selected filters. Clear a filter to see more results."
          }
          style={{ padding: "32px 12px" }}
        />
      )}

      {!loading && !data && !error && (
        <Row gutter={[16, 16]}>
          <Col span={24}>
            <Card loading style={{ borderRadius: 12 }} />
          </Col>
        </Row>
      )}
    </section>
  );
}
