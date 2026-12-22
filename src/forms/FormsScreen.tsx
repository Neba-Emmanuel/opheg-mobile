import { useI18n } from "../i18n";
import { FeatureCard, Eyebrow } from "../WorkspaceDesign";
import React, { useEffect, useState } from "react";
import { Switch, Text, View } from "react-native";
import * as Crypto from "expo-crypto";
import { useCentral } from "../CentralContext";
import { useWorkspace } from "../WorkspaceContext";
import { request } from "../api";
import { saveFormSubmission } from "../store";
import {
  Action,
  Badge,
  Body,
  Card,
  Chips,
  Field,
  Heading,
  Row,
  Title,
  s,
} from "../ui";
import {
  ModuleScreen,
  ProjectPicker,
  WorkspaceGate,
} from "../screens/WorkspaceModule";
import {
  answersFromInputs,
  validateFields,
  type FormField,
  type PublishedForm,
} from "./contract";

export function FormsScreen() {
  const c = useCentral(),
    w = useWorkspace();
  if (!c.session || !w.selected || !c.db) return <WorkspaceGate />;
  return (
    <FormsWorkspace
      key={`${c.session.owner}:${c.session.token}:${w.selected.id}`}
    />
  );
}
function FormsWorkspace() {
  const { t } = useI18n();

  const c = useCentral(),
    w = useWorkspace(),
    project = w.selected!;
  const [forms, setForms] = useState<PublishedForm[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [selected, setSelected] = useState<PublishedForm | null>(null),
    [editing, setEditing] = useState<PublishedForm | "new" | null>(null),
    [legacy, setLegacy] = useState(false),
    [reviewing, setReviewing] = useState(false);
  async function load(signal?: AbortSignal) {
    setLoading(true);
    try {
      if (!c.online) {
        const cache = await c.db!.getFirstAsync<{ payload: string }>(
          "SELECT payload FROM forms_cache WHERE project_id=?",
          project.id,
        );
        if (!signal?.aborted) {
          setForms(cache ? JSON.parse(cache.payload) : []);
          setError(
            cache
              ? "Showing forms saved on this device."
              : "Connect once to download published forms for this project.",
          );
        }
        return;
      }
      const all: PublishedForm[] = [];
      let cursor: string | null = null;
      do {
        const page: { items: PublishedForm[]; nextCursor: string | null } =
          await request(
            `/central/forms?projectId=${project.id}${cursor ? `&cursor=${cursor}` : ""}`,
            { token: c.session!.token, signal },
          );
        all.push(...page.items);
        cursor = page.nextCursor;
      } while (cursor);
      if (signal?.aborted) return;
      await c.db!.runAsync(
        "INSERT OR REPLACE INTO forms_cache(project_id,payload) VALUES(?,?)",
        project.id,
        JSON.stringify(all),
      );
      if (!signal?.aborted) {
        setForms(all);
        setError("");
      }
    } catch (e) {
      if (!signal?.aborted) setError((e as Error).message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [c.online]);
  if (selected)
    return (
      <CollectForm
        key={selected.id}
        form={selected}
        onBack={() => setSelected(null)}
      />
    );
  if (reviewing)
    return <SubmissionReviews onBack={() => setReviewing(false)} />;
  if (editing)
    return (
      <FormEditor
        key={editing === "new" ? "new" : editing.id}
        previous={editing === "new" ? undefined : editing}
        onBack={() => setEditing(null)}
        onPublished={async () => {
          setEditing(null);
          await load();
        }}
      />
    );
  const latest = [
    ...new Map(
      [...forms]
        .sort((a, b) => a.version - b.version)
        .map((f) => [f.form_key, f]),
    ).values(),
  ];
  return (
    <>
      <Eyebrow>{t("TOOLS FOR THE WAY YOU WORK")}</Eyebrow>
      <FeatureCard
        eyebrow={t("DESIGNED BY YOUR TEAM")}
        title={t("Define once.\\nCollect anywhere.")}
        description={t(
          "Thoughtful forms for real conversations. Published versions travel with you, even offline.",
        )}
        icon="▤"
      />
      <Heading
        title={t("Collection forms")}
        subtitle={t(
          "Published versions stay fixed. Download forms before travelling offline.",
        )}
      />
      <ProjectPicker />
      {!!error && (
        <Card>
          <Body>{t(error)}</Body>
        </Card>
      )}
      {loading && <Body>{t("Loading published forms…")}</Body>}
      <Action
        label={t("Refresh forms")}
        secondary
        disabled={loading || !c.online}
        onPress={() => void load()}
      />
      {["collector", "manager"].includes(project.role) && (
        <Action
          label={
            project.role === "manager"
              ? t("Review uploaded collections")
              : t("View my uploaded collections")
          }
          secondary
          disabled={!c.online}
          onPress={() => setReviewing(true)}
        />
      )}
      {project.role === "manager" && (
        <Action
          label={t("＋ Build a collection form")}
          disabled={!c.online || loading || !!error || !!w.pending}
          onPress={() => setEditing("new")}
        />
      )}
      {!loading && !forms.length && (
        <Card>
          <Title>{t("No published forms")}</Title>
          <Body>
            {t(
              "A project manager can define fields and publish the first version here.",
            )}
          </Body>
        </Card>
      )}
      {latest.map((form) => (
        <Card key={form.id}>
          <Heading
            compact
            title={form.title}
            action={<Badge label={t("Version {v0}", { v0: form.version })} />}
          />
          <Body>
            {form.fields.length} {" " + t("fields ·") + " "}
            {form.form_key}
          </Body>
          <Body>
            {forms.filter((f) => f.form_key === form.form_key).length}{" "}
            {" " + t("published versions retained")}
          </Body>
          <Action
            label={t("Collect with this form")}
            disabled={!["manager", "collector"].includes(project.role)}
            onPress={() => setSelected(form)}
          />
          {project.role === "manager" && (
            <Action
              label={t("Create next version")}
              secondary
              disabled={!c.online || loading || !!error || !!w.pending}
              onPress={() => setEditing(form)}
            />
          )}
        </Card>
      ))}
      {forms.length > latest.length && (
        <Card>
          <Title>{t("Earlier versions")}</Title>
          {forms
            .filter((f) => !latest.some((x) => x.id === f.id))
            .map((form) => (
              <Row
                key={form.id}
                title={form.title}
                subtitle={t("Version {v0} · continue an earlier saved draft", {
                  v0: form.version,
                })}
                onPress={() => setSelected(form)}
              />
            ))}
        </Card>
      )}
      <Action
        label={
          legacy
            ? t("Hide specification notes")
            : t("Open earlier specification notes")
        }
        secondary
        onPress={() => setLegacy(!legacy)}
      />
      {legacy && <ModuleScreen kind="form" />}
    </>
  );
}
type SubmittedCollection = {
  id: string;
  version: number;
  status: string;
  created_at: string;
  answers: Record<string, string | number | boolean | null>;
  form: { title: string; fields: FormField[] };
  visit: { participant: { code: string } };
};
function SubmissionReviews({ onBack }: { onBack: () => void }) {
  const { t, intlLocale } = useI18n();

  const c = useCentral(),
    w = useWorkspace();
  const [rows, setRows] = useState<SubmittedCollection[]>([]),
    [cursor, setCursor] = useState<string | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [reasons, setReasons] = useState<Record<string, string>>({});
  async function load(more = false, signal?: AbortSignal) {
    setLoading(true);
    try {
      const result = await request<{
        items: SubmittedCollection[];
        nextCursor: string | null;
      }>(
        `/central/submissions?projectId=${w.selected!.id}${more && cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
        { token: c.session!.token, signal },
      );
      if (signal?.aborted) return;
      setRows((old) =>
        more
          ? [
              ...old,
              ...result.items.filter(
                (item) => !old.some((x) => x.id === item.id),
              ),
            ]
          : result.items,
      );
      setCursor(result.nextCursor);
      setError("");
    } catch (e) {
      if (!signal?.aborted) setError((e as Error).message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    void load(false, controller.signal);
    return () => controller.abort();
  }, []);
  async function review(
    row: SubmittedCollection,
    status: "approved" | "returned",
  ) {
    if (!reasons[row.id]?.trim())
      throw new Error("Enter a reason for this review decision.");
    const result = await w.mutate({
      operation: "review_form",
      id: row.id,
      expectedVersion: row.version,
      status,
      reason: reasons[row.id].trim(),
    });
    setRows((old) =>
      old.map((x) =>
        x.id === row.id ? ({ ...x, ...result } as SubmittedCollection) : x,
      ),
    );
    c.setMessage("Collection review saved with its reason and history.");
  }
  return (
    <>
      <Heading
        title={t("Uploaded collections")}
        subtitle={
          w.selected?.role === "manager"
            ? t(
                "Project collection review. Approval here is not clinical result verification or research permission.",
              )
            : t("Your uploaded collections and review states.")
        }
      />
      <Action label={t("Back to forms")} secondary onPress={onBack} />
      <Action
        label={t("Refresh collections")}
        secondary
        disabled={loading || !c.online || w.saving}
        onPress={() => void load()}
      />
      {!!error && <Body>{t(error)}</Body>}
      {loading && <Body>{t("Loading collections…")}</Body>}
      {!loading && !rows.length && !error && (
        <Body>
          {t(
            "No uploaded collections yet. Saved device records appear here after upload.",
          )}
        </Body>
      )}
      {rows.map((row) => (
        <Card key={row.id}>
          <Heading
            title={row.visit.participant.code}
            action={<Badge label={t(row.status)} />}
          />
          <Body>
            {row.form.title} {" " + t("· received")}{" "}
            {new Date(row.created_at).toLocaleString(intlLocale)}
          </Body>
          {row.form.fields.map((field) => (
            <Body key={field.key}>
              {field.label}
              {field.unit ? ` (${field.unit})` : ""}:{" "}
              {row.answers[field.key] === null ||
              row.answers[field.key] === undefined
                ? t("Not recorded")
                : typeof row.answers[field.key] === "boolean"
                  ? row.answers[field.key]
                    ? t("Yes")
                    : t("No")
                  : String(row.answers[field.key])}
            </Body>
          ))}
          {row.status === "pending" && w.selected?.role === "manager" && (
            <>
              <Field
                label={t("Review reason")}
                value={reasons[row.id] || ""}
                onChangeText={(v) =>
                  setReasons((old) => ({ ...old, [row.id]: v }))
                }
                multiline
                maxLength={1000}
              />
              <Action
                label={t("Approve collection")}
                disabled={
                  w.saving || c.busy || !!w.pending || loading || !c.online
                }
                onPress={() => void c.action(() => review(row, "approved"))}
              />
              <Action
                label={t("Return for follow-up")}
                secondary
                disabled={
                  w.saving || c.busy || !!w.pending || loading || !c.online
                }
                onPress={() => void c.action(() => review(row, "returned"))}
              />
            </>
          )}
        </Card>
      ))}
      {cursor && (
        <Action
          label={t("Load more collections")}
          secondary
          disabled={loading || w.saving || !c.online}
          onPress={() => void load(true)}
        />
      )}
    </>
  );
}
function FormEditor({
  previous,
  onBack,
  onPublished,
}: {
  previous?: PublishedForm;
  onBack: () => void;
  onPublished: () => Promise<void>;
}) {
  const { t } = useI18n();

  const c = useCentral(),
    w = useWorkspace();
  const [title, setTitle] = useState(previous?.title || ""),
    [key, setKey] = useState(previous?.form_key || ""),
    [consent, setConsent] = useState(previous?.consent_text || ""),
    [fields, setFields] = useState<FormField[]>(previous?.fields || []);
  const [fieldKey, setFieldKey] = useState(""),
    [label, setLabel] = useState(""),
    [type, setType] = useState<FormField["type"]>("text"),
    [required, setRequired] = useState(false),
    [unit, setUnit] = useState(""),
    [min, setMin] = useState(""),
    [max, setMax] = useState(""),
    [options, setOptions] = useState("");
  function addField() {
    const field: FormField = {
      key: fieldKey.trim(),
      label: label.trim(),
      type,
      required,
      ...(type === "number"
        ? {
            unit,
            ...(min.trim() ? { min: Number(min.replace(",", ".")) } : {}),
            ...(max.trim() ? { max: Number(max.replace(",", ".")) } : {}),
          }
        : {}),
      ...(type === "choice"
        ? {
            options: options
              .split("\n")
              .map((x) => x.trim())
              .filter(Boolean),
          }
        : {}),
    };
    setFields(validateFields([...fields, field]));
    setFieldKey("");
    setLabel("");
    setUnit("");
    setMin("");
    setMax("");
    setOptions("");
  }
  async function publish() {
    if (
      !title.trim() ||
      !/^[a-z][a-z0-9_]*$/.test(key.trim()) ||
      !consent.trim()
    )
      throw new Error(
        "Enter a title, lowercase form key and collection consent statement.",
      );
    await w.mutate({
      operation: "publish_form",
      id: Crypto.randomUUID(),
      projectId: w.selected!.id,
      formKey: key.trim(),
      title: title.trim(),
      consentText: consent.trim(),
      expectedVersion: previous?.version || 0,
      fields: validateFields(fields),
    });
    c.setMessage(
      "Form published. Existing versions and saved records are preserved.",
    );
    await onPublished();
  }
  return (
    <>
      <Heading
        title={
          previous
            ? t("Publish version {v0}", { v0: previous.version + 1 })
            : t("Build a collection form")
        }
        subtitle={t(
          "Use anonymous codes. Clinical verification and research consent have separate workflows.",
        )}
      />
      <Action
        label={t("Back to forms")}
        secondary
        disabled={w.saving}
        onPress={onBack}
      />
      <Card>
        <Field
          label={t("Form title")}
          value={title}
          onChangeText={setTitle}
          maxLength={200}
        />
        <Field
          label={t("Stable form key (e.g. community_survey)")}
          value={key}
          onChangeText={setKey}
          editable={!previous}
          autoCapitalize="none"
          maxLength={50}
        />
        <Field
          label={t("Collection consent statement read to the participant")}
          value={consent}
          onChangeText={setConsent}
          multiline
          maxLength={2000}
        />
      </Card>
      <Card>
        <Title>{t("Fields in this version")}</Title>
        {fields.length === 0 && <Body>{t("Add at least one field.")}</Body>}
        {fields.map((f, i) => (
          <View key={f.key} style={{ gap: 6 }}>
            <Body>
              {i + 1}. {f.label} · {t(f.type)}
              {f.required ? t(" · required") : t(" · optional")}
              {f.unit ? ` · ${f.unit}` : ""}
            </Body>
            <Action
              small
              label={t("Remove {v0}", { v0: f.label })}
              secondary
              onPress={() =>
                setFields(fields.filter((_, index) => index !== i))
              }
            />
          </View>
        ))}
      </Card>
      <Card>
        <Title>{t("Add a field")}</Title>
        <Field
          label={t("Field key (e.g. household_size)")}
          value={fieldKey}
          onChangeText={setFieldKey}
          autoCapitalize="none"
          maxLength={50}
        />
        <Field
          label={t("Field label")}
          value={label}
          onChangeText={setLabel}
          maxLength={120}
        />
        <Chips
          items={["text", "number", "date", "boolean", "choice"]}
          value={type}
          onChange={(v) => setType(v as FormField["type"])}
          getLabel={t}
        />
        <View style={s.two}>
          <Text style={s.label}>{t("Required answer")}</Text>
          <Switch value={required} onValueChange={setRequired} />
        </View>
        {type === "number" && (
          <>
            <Field
              label={t("Unit (optional)")}
              value={unit}
              onChangeText={setUnit}
              maxLength={40}
            />
            <Field
              label={t("Minimum (optional)")}
              value={min}
              onChangeText={setMin}
              keyboardType="numbers-and-punctuation"
            />
            <Field
              label={t("Maximum (optional)")}
              value={max}
              onChangeText={setMax}
              keyboardType="numbers-and-punctuation"
            />
          </>
        )}
        {type === "choice" && (
          <Field
            label={t("Choices (one per line, at least two)")}
            value={options}
            onChangeText={setOptions}
            multiline
          />
        )}
        <Action
          label={t("Add field")}
          secondary
          onPress={() => void c.action(async () => addField())}
        />
      </Card>
      <Body>
        {t(
          "Publication fixes these fields, units and consent statement for this version. Publish another version to change them.",
        )}
      </Body>
      <Action
        label={w.saving ? t("Publishing…") : t("Publish collection form")}
        disabled={w.saving || c.busy || !c.online || !!w.pending}
        onPress={() => void c.action(publish)}
      />
    </>
  );
}
function CollectForm({
  form,
  onBack,
}: {
  form: PublishedForm;
  onBack: () => void;
}) {
  const { t } = useI18n();

  const c = useCentral();
  const [code, setCode] = useState(""),
    [values, setValues] = useState<Record<string, string>>({}),
    [consent, setConsent] = useState(false),
    [confirmedCode, setConfirmedCode] = useState(false),
    [visitStarted, setVisitStarted] = useState(false),
    [ready, setReady] = useState(false),
    [draftError, setDraftError] = useState(""),
    [visitId, setVisitId] = useState(() => Crypto.randomUUID()),
    [participantId, setParticipantId] = useState(() => Crypto.randomUUID());
  useEffect(() => {
    let active = true;
    void c
      .db!.getFirstAsync<{ payload: string }>(
        "SELECT payload FROM form_drafts WHERE form_version_id=?",
        form.id,
      )
      .then((row) => {
        if (!active) return;
        if (row) {
          const d = JSON.parse(row.payload);
          setCode(d.code);
          setValues(d.values);
          setConsent(d.consent);
          setVisitId(d.visitId);
          setParticipantId(d.participantId);
          setVisitStarted(d.visitStarted === true);
        }
        setReady(true);
      })
      .catch(() => {
        if (active)
          setDraftError(
            "Unable to read this form's saved draft. Return to forms and reopen it before saving.",
          );
      });
    return () => {
      active = false;
    };
  }, [form.id]);
  async function saveDraft() {
    await c.db!.runAsync(
      "INSERT OR REPLACE INTO form_drafts(form_version_id,payload) VALUES(?,?)",
      form.id,
      JSON.stringify({
        code,
        values,
        consent,
        visitId,
        participantId,
        visitStarted,
      }),
    );
    c.setMessage(
      `Version ${form.version} draft saved securely on this device.`,
    );
  }
  async function complete(continueVisit = false) {
    if (!consent || !confirmedCode || !code.trim() || code.length > 80)
      throw new Error(
        "Confirm the participant code and record collection consent.",
      );
    const answers = answersFromInputs(form.fields, values);
    await saveFormSubmission(c.db!, {
      id: Crypto.randomUUID(),
      schemaVersion: 2,
      projectId: form.project_id,
      formVersionId: form.id,
      visitId,
      participantId,
      participantCode: code.trim(),
      collectedAt: new Date().toISOString(),
      consent: true,
      answers,
    });
    setValues({});
    setConsent(false);
    setVisitStarted(continueVisit);
    if (!continueVisit) {
      setCode("");
      setConfirmedCode(false);
      setVisitId(Crypto.randomUUID());
      setParticipantId(Crypto.randomUUID());
    }
    c.setMessage(
      "Form saved on device and queued for upload. Uploaded forms await review.",
    );
  }
  if (!ready)
    return (
      <>
        <Heading
          title={form.title}
          subtitle={t("Version {v0}", { v0: form.version })}
        />
        <Body>{draftError || t("Opening the saved draft…")}</Body>
        <Action label={t("Back to forms")} secondary onPress={onBack} />
      </>
    );
  return (
    <>
      <Heading
        title={form.title}
        subtitle={t("Version {v0} · {v1}", {
          v0: form.version,
          v1: c.online ? t("Online") : t("Offline collection"),
        })}
      />
      <Action label={t("Back to forms")} secondary onPress={onBack} />
      {!!draftError && (
        <Card>
          <Body>{draftError}</Body>
        </Card>
      )}
      <Card>
        <Field
          label={t("Anonymous participant code")}
          value={code}
          editable={!visitStarted && ready && !c.busy}
          onChangeText={(v) => {
            setCode(v);
            setConfirmedCode(false);
          }}
          maxLength={80}
          autoCapitalize="none"
        />
        {visitStarted && (
          <Body>
            {t("Adding another service to the current participant's visit.")}
          </Body>
        )}
        <Body>
          {t(
            "Reuse a code only for the same participant in this project. Codes are case sensitive; names and demographics are never used to merge records.",
          )}
        </Body>
        <View style={s.two}>
          <Text style={[s.label, { flex: 1 }]}>
            {t("I checked this participant's code")}
          </Text>
          <Switch
            disabled={c.busy}
            value={confirmedCode}
            onValueChange={setConfirmedCode}
          />
        </View>
        <Body>{form.consent_text}</Body>
        <View style={s.two}>
          <Text style={[s.label, { flex: 1 }]}>
            {t("Participant agreed to this collection")}
          </Text>
          <Switch
            disabled={c.busy}
            value={consent}
            onValueChange={setConsent}
          />
        </View>
        <Body>
          {t(
            "This records collection consent only. It does not authorize research use.",
          )}
        </Body>
      </Card>
      <Card>
        {form.fields.map((field) => (
          <View key={field.key} style={{ gap: 8 }}>
            {field.type === "choice" || field.type === "boolean" ? (
              <>
                <Text style={s.label}>
                  {field.label}
                  {field.required ? " *" : t(" (optional)")}
                </Text>
                <Chips
                  getLabel={field.type === "boolean" ? t : undefined}
                  items={
                    field.type === "boolean" ? ["Yes", "No"] : field.options!
                  }
                  value={
                    field.type === "boolean"
                      ? values[field.key] === "true"
                        ? "Yes"
                        : values[field.key] === "false"
                          ? "No"
                          : ""
                      : values[field.key] || ""
                  }
                  onChange={(v) => {
                    if (c.busy) return;
                    setValues((old) => ({
                      ...old,
                      [field.key]:
                        field.type === "boolean"
                          ? v === "Yes"
                            ? "true"
                            : "false"
                          : v,
                    }));
                  }}
                />
                <Action
                  small
                  secondary
                  label={t("Clear {v0}", { v0: field.label })}
                  disabled={c.busy}
                  onPress={() =>
                    setValues((old) => ({ ...old, [field.key]: "" }))
                  }
                />
              </>
            ) : (
              <Field
                label={`${field.label}${field.unit ? ` (${field.unit})` : ""}${field.required ? " *" : t(" (optional)")}`}
                value={values[field.key] || ""}
                editable={!c.busy}
                onChangeText={(v) =>
                  setValues((old) => ({
                    ...old,
                    [field.key]:
                      field.type === "number" ? v.replace(",", ".") : v,
                  }))
                }
                keyboardType={
                  field.type === "number"
                    ? "numbers-and-punctuation"
                    : "default"
                }
                placeholder={
                  field.type === "date" ? t("YYYY-MM-DD") : undefined
                }
                maxLength={4000}
              />
            )}
          </View>
        ))}
      </Card>
      <Action
        label={t("Save draft on device")}
        secondary
        disabled={!ready || c.busy}
        onPress={() => void c.action(saveDraft)}
      />
      <Action
        label={t("Complete and start another visit")}
        disabled={!ready || c.busy}
        onPress={() => void c.action(() => complete())}
      />
      <Action
        label={t("Complete and add service to this visit")}
        secondary
        disabled={!ready || c.busy}
        onPress={() => void c.action(() => complete(true))}
      />
      <Body>
        {t(
          "Save a draft before leaving this screen. Completed forms remain encrypted in the upload queue until acknowledged by the server.",
        )}
      </Body>
    </>
  );
}
