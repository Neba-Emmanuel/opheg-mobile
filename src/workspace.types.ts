import type { Answers, PublishedForm } from "./forms/contract";
export type Project = {
  id: string;
  code: string;
  name: string;
  programme: string;
  geography: string;
  budget: number;
  target: number;
  status: "Planned" | "Active" | "In review" | "Archived";
  owner_id: number;
  version: number;
  role: "viewer" | "collector" | "manager";
  updated_at: string;
};
export type Kind =
  | "dataset"
  | "form"
  | "import"
  | "lab"
  | "visit"
  | "indicator"
  | "expense"
  | "grant"
  | "partner"
  | "document"
  | "governance"
  | "research"
  | "learning";
export type WorkspaceRecord = {
  id: string;
  project_id: string;
  kind: Kind;
  title: string;
  data: Record<string, string>;
  status: string;
  version: number;
  created_by: number;
  updated_by: number;
  updated_at: string;
};
export type CollectionService = {
  id: string;
  project_id: string;
  visit_id: string;
  form_version_id: string;
  answers: Answers;
  status: "pending" | "approved" | "returned";
  version: number;
  created_by: number;
  created_at: string;
};
export type MutationRecord =
  | WorkspaceRecord
  | Project
  | PublishedForm
  | CollectionService;
export type Snapshot = {
  schemaVersion: 1;
  projects: Project[];
  access: { module: string; level: "reader" | "editor" | "approver" }[];
  encounters: {
    id: string;
    project_id: string | null;
    received_at: string;
    payload: Record<string, string>;
  }[];
  generatedAt: string;
  hasMoreProjects: boolean;
};
export const emptySnapshot = (): Snapshot => ({
  schemaVersion: 1,
  projects: [],
  access: [],
  encounters: [],
  generatedAt: "",
  hasMoreProjects: false,
});
export function isSnapshot(value: unknown): value is Snapshot {
  const x = value as Snapshot;
  return (
    !!x &&
    x.schemaVersion === 1 &&
    Array.isArray(x.projects) &&
    Array.isArray(x.access) &&
    Array.isArray(x.encounters) &&
    typeof x.generatedAt === "string"
  );
}
export const moduleFor = (kind: Kind) =>
  kind === "lab"
    ? "laboratory"
    : kind === "expense" || kind === "grant"
      ? "finance"
      : kind === "governance"
        ? "governance"
        : kind === "research"
          ? "research"
          : null;
