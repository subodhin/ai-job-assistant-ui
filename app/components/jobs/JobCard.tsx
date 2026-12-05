"use client";

import { useRef, useState } from "react";
import {
  BankOutlined,
  CalendarOutlined,
  CheckOutlined,
  EnvironmentOutlined,
  LinkOutlined,
  SaveOutlined,
} from "@ant-design/icons";
import { Button, Card, Space, Tag, Tooltip, Typography, message } from "antd";
import type { Job } from "@/app/types/job";

const { Paragraph, Text, Title } = Typography;

type JobCardProps = {
  job: Job;
  initiallySaved?: boolean;
  onSavedChange?: (saved: boolean, job: Job) => void;
};

function displayDate(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(parsed);
}

async function responseError(response: Response) {
  try {
    const payload: unknown = await response.json();
    if (typeof payload === "object" && payload !== null) {
      const details = payload as Record<string, unknown>;
      if (typeof details.detail === "string") return details.detail;
      if (typeof details.error === "string") return details.error;
    }
  } catch {
    // Use the status-based message if the response has no JSON body.
  }

  return `The request failed (${response.status}). Please try again.`;
}

export default function JobCard({
  job,
  initiallySaved = false,
  onSavedChange,
}: JobCardProps) {
  const [saved, setSaved] = useState(initiallySaved);
  const [saving, setSaving] = useState(false);
  const requestInFlight = useRef(false);
  const [messageApi, contextHolder] = message.useMessage();

  const canSave =
    job.id !== undefined &&
    job.id !== null &&
    typeof job.title === "string" &&
    job.title.length > 0 &&
    typeof job.job_url === "string" &&
    job.job_url.length > 0;

  async function handleSaveToggle() {
    if (!canSave || requestInFlight.current) return;

    requestInFlight.current = true;
    setSaving(true);

    try {
      const response = saved
        ? await fetch(`/api/jobs/saved/${encodeURIComponent(String(job.id))}`, {
            method: "DELETE",
          })
        : await fetch("/api/jobs/saved", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: job.id,
              title: job.title,
              job_url: job.job_url,
            }),
          });

      if (!response.ok) throw new Error(await responseError(response));

      const nextSaved = !saved;
      setSaved(nextSaved);
      onSavedChange?.(nextSaved, job);
      messageApi.success(nextSaved ? "Job saved" : "Job removed from saved jobs");
    } catch (error) {
      messageApi.error(
        error instanceof Error ? error.message : "Unable to update this saved job.",
      );
    } finally {
      requestInFlight.current = false;
      setSaving(false);
    }
  }

  const description = job.description?.trim();
  const salary =
    typeof job.salary === "string" || typeof job.salary === "number"
      ? String(job.salary).trim()
      : "";

  return (
    <>
      {contextHolder}
      <Card
        className="job-card"
        style={{ borderRadius: 12, borderColor: "var(--border)" }}
        styles={{ body: { padding: 20 } }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <Title level={4} style={{ margin: "0 0 6px", color: "var(--text)" }}>
              {job.title || "Title unavailable"}
            </Title>
            {job.company && (
              <Text strong style={{ color: "var(--muted)" }}>
                {job.company}
              </Text>
            )}
          </div>

          <Button
            icon={saved ? <CheckOutlined /> : <SaveOutlined />}
            loading={saving}
            disabled={!canSave || saving}
            aria-label={saved ? "Remove job from saved jobs" : "Save job"}
            aria-pressed={saved}
            onClick={handleSaveToggle}
          >
            {saved ? "Saved" : "Save"}
          </Button>
        </div>

        <Space wrap size={[8, 8]} style={{ marginTop: 14 }}>
          {job.location && (
            <Tag icon={<EnvironmentOutlined />}>{job.location}</Tag>
          )}
          {job.employment_type && <Tag>{job.employment_type}</Tag>}
          {salary && <Tag color="green">{salary}</Tag>}
          {job.posted_at && (
            <Tag icon={<CalendarOutlined />}>{displayDate(job.posted_at)}</Tag>
          )}
        </Space>

        {description && (
          <Paragraph
            type="secondary"
            ellipsis={{ rows: 3 }}
            style={{ margin: "14px 0 0", whiteSpace: "pre-line" }}
          >
            {description}
          </Paragraph>
        )}

        {!!job.skills?.length && (
          <div aria-label="Job skills" style={{ marginTop: 12 }}>
            {job.skills.map((skill) => (
              <Tag key={skill} style={{ marginBottom: 6 }}>
                {skill}
              </Tag>
            ))}
          </div>
        )}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginTop: 12,
          }}
        >
          {job.source ? (
            <Text type="secondary">
              <BankOutlined aria-hidden="true" /> {job.source}
            </Text>
          ) : (
            <span />
          )}

          {job.job_url && (
            <Tooltip title="Opens the original provider listing in a new tab">
              <Button
                type="primary"
                icon={<LinkOutlined />}
                href={job.job_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Apply externally to ${job.title || "this job"}; opens the provider listing in a new tab`}
              >
                Apply externally
              </Button>
            </Tooltip>
          )}
        </div>
      </Card>
    </>
  );
}
