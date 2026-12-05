"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Input,
  Space,
  Tag,
  Typography,
  Upload,
} from "antd";
import type { UploadFile } from "antd";
import {
  FilePdfOutlined,
  SearchOutlined,
  SaveOutlined,
  UploadOutlined,
} from "@ant-design/icons";

const { Text, Title } = Typography;
const { TextArea } = Input;

type Profile = {
  target_role: string | null;
  experience_level: string | null;
  skills: string | null;
};

type UploadedCv = {
  cv_id: string;
  filename?: string | null;
  pages: number;
  chunks: number;
  stored: boolean;
  status: string;
};

type CvSearchResult = {
  text: string;
  page: number;
  chunk_index: number;
  score: number;
};

type CvSearchResponse = {
  cv_id: string;
  query: string;
  results: CvSearchResult[];
};

async function readError(response: Response) {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null) {
      const payload = body as Record<string, unknown>;
      if (typeof payload.detail === "string") return payload.detail;
      if (typeof payload.error === "string") return payload.error;
    }
  } catch {
    // Fall through to a generic status message.
  }
  return `Request failed (${response.status}). Please try again.`;
}

export default function CareerProfile() {
  const [profile, setProfile] = useState<Profile>({
    target_role: "",
    experience_level: "",
    skills: "",
  });
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSaved, setProfileSaved] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadedCv, setUploadedCv] = useState<UploadedCv | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [cvQuestion, setCvQuestion] = useState("");
  const [cvSearch, setCvSearch] = useState<CvSearchResponse | null>(null);
  const [searchingCv, setSearchingCv] = useState(false);
  const [cvError, setCvError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/context/profile", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error(await readError(response));
        return (await response.json()) as Profile;
      })
      .then((result) => {
        if (active && result) {
          setProfile({
            target_role: result.target_role ?? "",
            experience_level: result.experience_level ?? "",
            skills: result.skills ?? "",
          });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setProfileError(
            error instanceof Error ? error.message : "Unable to load your profile.",
          );
        }
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function updateProfile(field: keyof Profile, value: string) {
    setProfile((current) => ({ ...current, [field]: value }));
    setProfileSaved(false);
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileSaving(true);
    setProfileError("");
    setProfileSaved(false);
    try {
      const response = await fetch("/api/context/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (!response.ok) throw new Error(await readError(response));
      const saved = (await response.json()) as Profile;
      setProfile({
        target_role: saved.target_role ?? "",
        experience_level: saved.experience_level ?? "",
        skills: saved.skills ?? "",
      });
      setProfileSaved(true);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Unable to save profile.");
    } finally {
      setProfileSaving(false);
    }
  }

  async function uploadCv() {
    if (!uploadFile || uploading) return;
    setUploading(true);
    setUploadError("");
    setUploadedCv(null);
    setCvSearch(null);
    setCvError("");

    try {
      const body = new FormData();
      body.set("file", uploadFile);
      const response = await fetch("/api/cv/upload", { method: "POST", body });
      if (!response.ok) throw new Error(await readError(response));
      const result = (await response.json()) as UploadedCv | { error?: string };
      if ("error" in result && result.error) throw new Error(result.error);
      if (!("cv_id" in result)) throw new Error("The CV service returned an unexpected response.");
      setUploadedCv(result);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Unable to upload this CV.");
    } finally {
      setUploading(false);
    }
  }

  async function searchCv(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!uploadedCv || !cvQuestion.trim() || searchingCv) return;
    setSearchingCv(true);
    setCvError("");
    setCvSearch(null);

    try {
      const response = await fetch("/api/cv/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cv_id: uploadedCv.cv_id, query: cvQuestion.trim() }),
      });
      if (!response.ok) throw new Error(await readError(response));
      setCvSearch((await response.json()) as CvSearchResponse);
    } catch (error) {
      setCvError(error instanceof Error ? error.message : "Unable to search this CV.");
    } finally {
      setSearchingCv(false);
    }
  }

  const selectedFile: UploadFile[] = uploadFile
    ? [{ uid: "cv-upload", name: uploadFile.name, status: "done" }]
    : [];

  return (
    <section className="career-profile" aria-labelledby="career-profile-title">
      <div style={{ marginBottom: 20 }}>
        <Title id="career-profile-title" level={2} style={{ margin: "0 0 6px" }}>
          CV &amp; Skills
        </Title>
        <Text type="secondary">
          Add a profile and search the contents of an uploaded CV.
        </Text>
      </div>

      <Alert
        type="info"
        showIcon
        message="Skill extraction and job-to-skill matching are not available in the current CV API."
        description="The backend indexes PDF content for question answering. Skills below are entered and saved in your profile manually."
        style={{ marginBottom: 16 }}
      />

      <Card title="Career profile" style={{ marginBottom: 16 }} loading={profileLoading}>
        {profileError && (
          <Alert type="error" showIcon message={profileError} style={{ marginBottom: 14 }} />
        )}
        <form onSubmit={saveProfile}>
          <Space direction="vertical" size={14} style={{ display: "flex" }}>
            <label>
              <Text strong>Target role</Text>
              <Input
                value={profile.target_role ?? ""}
                placeholder="For example, Backend Engineer"
                onChange={(event) => updateProfile("target_role", event.target.value)}
                style={{ marginTop: 6 }}
              />
            </label>
            <label>
              <Text strong>Experience level</Text>
              <Input
                value={profile.experience_level ?? ""}
                placeholder="For example, Mid-level"
                onChange={(event) => updateProfile("experience_level", event.target.value)}
                style={{ marginTop: 6 }}
              />
            </label>
            <label>
              <Text strong>Skills</Text>
              <TextArea
                value={profile.skills ?? ""}
                placeholder="Enter your skills as text, separated by commas"
                autoSize={{ minRows: 3, maxRows: 6 }}
                onChange={(event) => updateProfile("skills", event.target.value)}
                style={{ marginTop: 6 }}
              />
            </label>
            <Space>
              <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={profileSaving}>
                Save profile
              </Button>
              {profileSaved && <Tag color="success">Saved</Tag>}
            </Space>
          </Space>
        </form>
      </Card>

      <Card title="CV document" style={{ marginBottom: 16 }}>
        {uploadError && (
          <Alert type="error" showIcon message={uploadError} style={{ marginBottom: 14 }} />
        )}
        <Space direction="vertical" size={14} style={{ display: "flex" }}>
          <Upload
            accept="application/pdf,.pdf"
            maxCount={1}
            fileList={selectedFile}
            beforeUpload={(file) => {
              if (file.type !== "application/pdf") {
                setUploadError("Only PDF files are supported.");
                setUploadFile(null);
                return Upload.LIST_IGNORE;
              }
              setUploadError("");
              setUploadFile(file);
              return false;
            }}
            onRemove={() => {
              setUploadFile(null);
              return true;
            }}
          >
            <Button icon={<FilePdfOutlined />}>Choose a PDF</Button>
          </Upload>
          <Button
            type="primary"
            icon={<UploadOutlined />}
            onClick={uploadCv}
            disabled={!uploadFile || uploading}
            loading={uploading}
          >
            Upload and index CV
          </Button>
        </Space>

        {uploadedCv && (
          <div style={{ marginTop: 16 }}>
            <Alert
              type="success"
              showIcon
              message={`${uploadedCv.filename || "CV"} indexed`}
              description={`${uploadedCv.pages} pages · ${uploadedCv.chunks} searchable sections`}
            />

            <form onSubmit={searchCv} style={{ marginTop: 16 }}>
              <Space.Compact style={{ display: "flex", width: "100%" }}>
                <Input
                  aria-label="Ask a question about the uploaded CV"
                  value={cvQuestion}
                  onChange={(event) => setCvQuestion(event.target.value)}
                  placeholder="Ask a question about this CV"
                  maxLength={500}
                  disabled={searchingCv}
                />
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SearchOutlined />}
                  loading={searchingCv}
                  disabled={!cvQuestion.trim() || searchingCv}
                >
                  Search CV
                </Button>
              </Space.Compact>
            </form>
          </div>
        )}

        {cvError && <Alert type="error" showIcon message={cvError} style={{ marginTop: 14 }} />}

        {cvSearch && (
          <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
            <Text type="secondary">Results for “{cvSearch.query}”</Text>
            {cvSearch.results.length ? (
              cvSearch.results.map((result) => (
                <Card
                  key={`${result.page}-${result.chunk_index}`}
                  size="small"
                  title={`Page ${result.page}`}
                >
                  <Typography.Paragraph style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}>
                    {result.text}
                  </Typography.Paragraph>
                </Card>
              ))
            ) : (
              <Text type="secondary">No matching CV passages were returned.</Text>
            )}
          </div>
        )}
      </Card>
    </section>
  );
}
