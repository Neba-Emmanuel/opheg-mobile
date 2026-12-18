import type { Kind } from "./workspace.types";
export type ModuleField = {
  key: string;
  label: string;
  multiline?: boolean;
  numeric?: boolean;
};
export const definitions: Record<
  Kind,
  { title: string; description: string; fields: ModuleField[] }
> = {
  dataset: {
    title: "Datasets & forms",
    description: "Project dataset definitions and collection grain.",
    fields: [
      { key: "description", label: "Description", multiline: true },
      { key: "grain", label: "Record grain (person, encounter or survey)" },
    ],
  },
  form: {
    title: "Form specifications",
    description:
      "Record proposed fields and rules for review. These specifications do not generate a collection form yet.",
    fields: [
      { key: "description", label: "Form description", multiline: true },
      {
        key: "fields",
        label: "Proposed fields and validation rules (notes)",
        multiline: true,
      },
    ],
  },
  import: {
    title: "Import preparation notes",
    description:
      "Save source and mapping notes for review. File upload, column detection, row validation and data import are not available yet. Approval here approves these notes only.",
    fields: [
      { key: "filename", label: "File name" },
      { key: "datasetId", label: "Dataset ID" },
      {
        key: "csv",
        label: "CSV content (up to 80,000 characters)",
        multiline: true,
      },
      {
        key: "mapping",
        label: "Column mapping and review notes",
        multiline: true,
      },
    ],
  },
  lab: {
    title: "Laboratory register",
    description:
      "Record specimen and result details with restricted review. Orders, linked participant visits, repeat tests, quality control and critical-result follow-up are not available yet.",
    fields: [
      { key: "participantCode", label: "Participant code" },
      { key: "specimen", label: "Specimen ID" },
      { key: "test", label: "Test" },
      { key: "result", label: "Entered result" },
      { key: "unit", label: "Unit" },
      { key: "reference", label: "Reference interval" },
      { key: "method", label: "Method" },
    ],
  },
  visit: {
    title: "Kumba District supervision",
    description:
      "Record facility visit notes and corrective actions. A structured district checklist and action follow-up workflow are not available yet.",
    fields: [
      { key: "facility", label: "Facility" },
      { key: "area", label: "Health area" },
      { key: "scheduled", label: "Visit date (YYYY-MM-DD)" },
      {
        key: "checklist",
        label: "Checklist and observations",
        multiline: true,
      },
      { key: "observations", label: "Evidence notes", multiline: true },
      {
        key: "actions",
        label: "Corrective actions and follow-up",
        multiline: true,
      },
    ],
  },
  indicator: {
    title: "MEAL & indicators",
    description:
      "Project baselines, targets, actual values and evidence references.",
    fields: [
      { key: "code", label: "Indicator code" },
      { key: "baseline", label: "Baseline", numeric: true },
      { key: "target", label: "Target", numeric: true },
      { key: "actual", label: "Actual", numeric: true },
      { key: "unit", label: "Unit" },
      { key: "evidence", label: "Evidence and source notes", multiline: true },
    ],
  },
  expense: {
    title: "Finance & grants",
    description:
      "Expense requests and recorded approvals in XAF. Approving a record does not make a payment.",
    fields: [
      { key: "amount", label: "Amount (XAF)", numeric: true },
      { key: "budgetLine", label: "Budget line" },
      { key: "grant", label: "Grant reference" },
      {
        key: "description",
        label: "Description and evidence references",
        multiline: true,
      },
    ],
  },
  grant: {
    title: "Grants",
    description: "Project grant register and review status.",
    fields: [
      { key: "amount", label: "Grant amount (XAF)", numeric: true },
      { key: "donor", label: "Donor" },
      { key: "endDate", label: "End date (YYYY-MM-DD)" },
      {
        key: "description",
        label: "Scope and reporting requirements",
        multiline: true,
      },
    ],
  },
  partner: {
    title: "Partners & MoUs",
    description: "Project partner assignments and agreement references.",
    fields: [
      { key: "organisation", label: "Organisation" },
      { key: "role", label: "Project role" },
      { key: "mou", label: "MoU reference" },
      { key: "training", label: "Training notes", multiline: true },
    ],
  },
  document: {
    title: "Document library",
    description:
      "Versioned project document metadata. This register stores references; file upload and PDF delivery are not enabled yet.",
    fields: [
      { key: "documentCode", label: "Document ID" },
      { key: "version", label: "Document version" },
      { key: "owner", label: "Document owner" },
      { key: "category", label: "Category (SOP, Policy, MoU, Donor pack)" },
      { key: "reviewDate", label: "Review date (YYYY-MM-DD)" },
      {
        key: "description",
        label: "Description and document reference",
        multiline: true,
      },
    ],
  },
  governance: {
    title: "Governance & risk",
    description:
      "Operational risks, board actions and compliance records. Do not enter safeguarding case details in this register.",
    fields: [
      { key: "category", label: "Category (Risk, Board action, Compliance)" },
      { key: "owner", label: "Responsible owner" },
      { key: "dueDate", label: "Due date (YYYY-MM-DD)" },
      { key: "description", label: "Operational description", multiline: true },
    ],
  },
  research: {
    title: "Research requests",
    description:
      "Research purpose, ethics references and approval tracking. This screen does not issue research extracts.",
    fields: [
      { key: "purpose", label: "Research purpose", multiline: true },
      { key: "ethicsReference", label: "Ethics approval reference" },
      {
        key: "description",
        label: "Requested data and consent requirements",
        multiline: true,
      },
    ],
  },
  learning: {
    title: "Learning & feedback",
    description: "Project learning notes and follow-up actions.",
    fields: [
      { key: "description", label: "Learning or feedback", multiline: true },
      { key: "followUp", label: "Follow-up action", multiline: true },
    ],
  },
};
