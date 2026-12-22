# OPHEG Central requirements alignment

Reviewed 18 December 2026 against the [shared planning conversation](https://chatgpt.com/share/6ac9ca2f-c370-83e9-a8ba-2240070b9ec8), the mobile source and the shared backend source.

**Assessment: partially aligned. The current implementation includes standard field encounters, project records and a new versioned custom-form collection workflow. The full outreach data management and analysis platform is still in progress.** Having all 20 screen routes does not establish that their underlying workflows are complete. This review does not certify production readiness.

## Requirements that govern implementation

The shared conversation's final instructions call for a separate Kumba District supervision section, analysis by outreach/programme and by items across programmes, flexible project creation, and uploading columns through the app. Its detailed design connects bulk imports, individual data entry, participant histories, service records, review and analytics in one system.

Later decisions in the current implementation conversation take precedence over earlier options:

- Deliver Android **and** iOS using the existing backend; keep the app in `opheg-central`.
- Every active volunteer may create projects and becomes the project's manager. Project creation does not require a staff grant. Restricted laboratory, finance, governance and research privileges remain separate.
- Use local encrypted storage and reconnect synchronization for field collection.
- Preserve the website branding, animated splash and onboarding.

## Findings and source evidence

“Implemented locally” means source and local checks exist. It does not mean the migration, deployment or native field acceptance has been completed. “Partial” means material behavior remains missing.

| Requirement | Assessment | Evidence and gap |
| --- | --- | --- |
| Native mobile app, separate folder, same backend | Implemented locally | `package.json`, `App.tsx`, `src/api.ts`; the app targets the existing API and volunteer identity system. No parallel backend or embedded service key. |
| Local storage and reconnect sync | Partial; substantial foundation | `src/store.ts`, `src/sync.ts`, `src/CentralContext.tsx`, `src/forms/FormsScreen.tsx`: per-account SQLCipher, SecureStore key, atomic standard/custom-form queue, pinned form-version cache/drafts, matching acknowledgments, retry backoff, auth pause and review state. Standard encounter drafts autosave after 650 ms and attempt a background flush, with saved/error status. Published custom-form drafts still save manually. New metadata edits require connectivity. Native interruption, device protection and recovery checks remain. |
| Splash, onboarding and existing assets | Implemented locally | `src/intro/*`, `assets/README.md`: animated introduction, reduced motion, local branding, replay. Release-device launch checks remain. |
| Every active volunteer creates projects | Implemented locally | Backend `src/services/central-workspace.validation.ts` and `supabase/migrations/20261218_central_workspace.sql`: active identity creates project and receives manager membership. Assignments and restricted grants are independent. |
| Complete outreach/project registry | Partial | `src/screens/ProgrammeScreens.tsx` and `central_projects`: code, name, programme, geography, budget, target and status. Missing explicit event dates, objectives, activity configuration and complete links to partners/funding. Programme is text rather than a managed programme entity. |
| Upload Excel/CSV and source columns in app | Missing | `src/screens/DataScreens.tsx`, `src/moduleDefinitions.ts`: import notes are ordinary JSON record fields. No file picker, upload storage, workbook parser, sheet selector, detected columns, preview, row ingestion or download templates. Pasting CSV is not this requirement. |
| Confirm mapping, validate and review imports | Missing | Import `mapping` is free text. No typed mapping, row errors, accepted/rejected counts, duplicate resolution, source-row lineage or safe corrected re-import. Generic approval changes the note's status only. |
| Wide/long layouts and multiple workbook sheets | Missing | No ingestion model links workbook rows using participant and visit identifiers. Import metadata cannot create linked services. |
| Configurable forms and custom columns | Partial; working initial workflow locally | `src/forms/FormsScreen.tsx`, `contract.ts`, backend `central-forms.*` and `20261219_central_forms.sql`: managers publish immutable versions with text, bounded numeric/unit, date, boolean and single-choice fields; collectors render/validate those versions offline and submit for review. Conditional sections, repeatable groups, published-schema retirement and column-file upload remain open. Earlier free-text specifications remain accessible separately. |
| Participant → visits → services | Partial; normalized custom collections locally | New participant, visit, consent and service tables link custom form submissions. Confirmed exact project/code reuses a participant across visits; one visit may contain multiple services. No demographic merging. Cross-project identity reconciliation, programme entities, clinical-service specialization and reviewed legacy encounter backfill remain open. |
| Repeated vital observations | Partial | `src/encounter/EncounterScreen.tsx`, backend `central.validation.ts`: separate systolic/diastolic numeric entry, pulse, temperature and weight with optional measurement capture and format checks; persisted values remain strings in the legacy encounter contract. Missing repeat observations, structured values/units/context and optional programme-specific measurements. |
| Structured clerking and consultations | Partial | Encounter sections are text. Missing structured history, allergies, examination, attributed diagnoses and treatments, amendment history and clinical sign-off. |
| Laboratory workflow | Partial | Permission-controlled generic laboratory records support result review. Missing linked orders/specimens/results, test catalogue and panels, repeats, QC, specimen lifecycle, result amendments and tracked critical-result follow-up. A status named `verified` alone does not provide this workflow. |
| Referrals and outcome follow-up | Missing as a workflow | A referral text field exists in the encounter. No separate referrals with destination, reason, urgency, due date, outcome and attendance evidence. |
| Consent and permitted secondary use | Partial | Standard encounters retain their consent checkbox. Custom collections store the published consent statement/version, collector, timestamp and collection-only scope separately for each service. Consent withdrawal, care-specific scope and research-use eligibility remain open. Collection consent does not authorize research. |
| Outreach/programme/cross-programme analytics | Missing at required scope | `src/screens/DataScreens.tsx`, backend `central-workspace.service.ts`: charts group up to 100 own recent confirmed encounters by community/activity, optionally selected project. They exclude team-wide approved rows, historical full totals, arbitrary variables and shared canonical measures. |
| Reliable indicator definitions | Missing | Indicator records contain manual baseline/target/actual values, not executable approved definitions with numerator, denominator, inclusion, period and version. No reconciliation engine. |
| Attendance, people, visits and services remain distinct | Partial | Custom collections distinguish participant registrations, visits and services; database tests cover repeat visits and multiple services without duplicating the participant. Current charts still count only standard encounters. Cross-project unique identity, aggregate school-session attendance and complete aggregate reporting remain open. |
| Research exports and reporting | Missing | Research screen tracks requests only. No generated de-identified CSV/Excel extract, approved variable selection, consent filtering, disclosure controls or export audit. |
| Separate Kumba supervision | Partial | Dedicated route and generic facility/checklist/action notes exist. No structured checklist, item scores/evidence, responsible owner, due dates or follow-up state. The shared conversation requests the section but does not supply a complete approved district instrument. |
| NGO operations modules | Partial | Generic expense/grant, partner, document, governance and learning records exist. File delivery, procurement, payments, controlled document retention and safeguarding case workflows are absent. Do not enter safeguarding case details in the operational risk register. |
| Permission enforcement | Partial; tested foundation | Project membership, explicit restricted grants, disabled-account checks, expected versions, replay handling, RLS and service-only writes have local tests. Privileged MFA, sensitive field/clinical-role policies and production denial checks are not established by these tests. |
| Complete audit and recovery | Partial | `central_audit` logs actor, operation, version and time. New custom-collection review additionally records immutable before/after/reason history in `central_service_reviews`. Full history for older generic modules and read/export auditing remain open. Retention, account offboarding/device cleanup, key-loss recovery and tested backup restoration remain outstanding. |
| Live backend | Pending rollout | Central tables were absent at the last production REST check. `../opheg-backend/supabase/setup-central.sql` and final API deployment remain necessary. A successful preview build is not a completed production rollout. |

## Implementation order and acceptance gates

These are outstanding requirements, not promises that the current screens already provide them.

### First implementation milestone — local code complete, rollout pending

- [x] Typed form contract shared by matching mobile/backend copies with a consistency test.
- [x] Manager publication with immutable version IDs and optimistic version checks.
- [x] Native field rendering, version-specific encrypted cached forms and manually saved drafts.
- [x] Atomic custom-form queue insertion/draft clearing and duplicate-safe reconnect upload.
- [x] Participant → visit → service relationships within a project, with separate collection consent records.
- [x] Uploaded collection review with manager authorization, required reason, version checks and before/after history.
- [x] Local tests for schema validation, unknown values, queue interruption/replay, identity links, permission denial and immutable versions.
- [ ] Apply `20261219_central_forms.sql` (or the updated combined setup) and deploy the current API.
- [ ] Signed-in Android/iOS acceptance with airplane mode, process termination, restart, schema updates and review across two accounts.

This closes an initial part of items 1 and 3 below. The larger acceptance gates remain open until their remaining requirements and device/live checks pass. No automatic legacy encounter migration or cross-project person matching has been performed.

Validation for this milestone: **104 tests passed**, both TypeScript projects passed, and Android/iOS/web Metro exports passed. SQLite atomicity tests use the actual queue-save implementation; native SQLCipher runtime and authenticated device acceptance remain pending.

1. **Define shared data contracts and published schemas.** Add stable participant, visit and service IDs; separate consent and repeatable observations; model outreach under programmes. A project selects a versioned form schema. Preserve legacy immutable encounter payloads and references during migration. Acceptance: one participant can have two visits and multiple services without inflating unique-person counts; aggregate attendance remains separate.
2. **Build real spreadsheet ingestion.** Select CSV/XLSX in the app; store the original privately with a batch ID; select sheets; detect columns; map to typed canonical/custom fields; validate; preview rows and errors; explicitly resolve IDs and duplicate candidates; approve; ingest atomically with source lineage. Support wide/long and multi-sheet records. Acceptance: a workbook with hundreds of rows and different headings imports after confirmed mapping; retry and corrected re-import do not create duplicates; rejected rows remain identifiable. Preserve missing values as unknown. Methods, units and timing require confirmation, including when headings look similar.
3. **Render actual configurable field forms.** Build typed field controls and validation from a published schema, including required/optional and repeatable sections; pin each draft and submitted row to its schema version. Acceptance: a manager publishes a new custom column and collectors can complete it offline without an app release; later schema edits do not reinterpret old rows.
4. **Complete clinical workflows.** Add laboratory catalogue/specimens/results/review, structured clinical records and referral follow-up on the shared identities. Have appropriate clinical leads approve test definitions and interpretation rules. Acceptance: repeated tests remain distinct, amendments retain history, and referral completion requires recorded evidence. No automatic diagnosis from a screening result.
5. **Build server-side analysis over approved data.** Aggregate the full authorized dataset by outreach, programme and common item across programmes; apply date, demographic, service and custom-field filters. Define indicator versions and eligibility. Acceptance: totals reconcile with approved source rows beyond 100 records and across multiple team members. Unique people, visits, services, valid results, positives, diagnoses and referral outcomes are separate measures. Positivity uses valid results as denominator and is not labelled community prevalence.
6. **Complete supervision and operations.** Obtain the actual district checklist, then implement structured Kumba visits, findings, actions, owners, deadlines and evidence. Add private document transfer and other operations workflows as required, without treating metadata approval as execution of a payment or clinical action.
7. **Complete export, access and field acceptance.** Gate de-identified exports by approved purpose, variables and consent; audit export/access and edits with reasons/history; establish retention and recovery; test backup restoration. On Android and iOS, test airplane mode, process termination, reconnect interruption, session expiry, assignment revocation and uncertain acknowledgments. Check the saved draft indicator before leaving; published custom-form drafts still require an explicit save. Apply migrations and deploy the final API before authenticated production acceptance.

## Changes made during this review

- Renamed the visible import/form functions to **Import preparation** and **Form specifications**, preserving internal route IDs and existing data.
- Clarified that approving import notes does not validate or ingest rows, and that proposed form definitions do not generate collection forms.
- Updated module navigation to describe the actual laboratory register, expense requests, document references, research requests and operational risk records.
- Removed the leftover campaign-specific fallback title from the general project route.
- Linked this assessment from the README and screen inventory so screen completion cannot be mistaken for full platform completion.

The initial review changed copy only. The subsequent milestone above adds the custom-schema and normalized collection implementation. Spreadsheet ingestion, the remaining schema features, clinical workflows and programme analytics remain open.

## Language support — 20 December 2026

English and French are available throughout the app interface, including all seven standard encounter stages. Language selection appears in onboarding, sign-in and Settings, persists on the device and works offline. Changing it preserves in-progress input. Authored project/form content and collected data retain their original language, and backend status/role codes remain unchanged. Email templates and unrecognized server messages retain their source language. Regional reporting remains Africa/Douala and XAF.
