import { useI18n } from "../i18n";
import { ProjectSelect } from "../ProjectSelect";
import { EmptyState, Eyebrow } from "../WorkspaceDesign";
import { upsertVersion } from "../recordVersion";
import React, { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import * as Crypto from "expo-crypto";
import { useWorkspace } from "../WorkspaceContext";
import { useCentral } from "../CentralContext";
import { definitions } from "../moduleDefinitions";
import type { Kind, WorkspaceRecord } from "../workspace.types";
import {
  Action,
  Badge,
  Body,
  Card,
  Chips,
  Field,
  SearchBar,
  Heading,
  Title,
  s,
} from "../ui";
export function ProjectPicker() {
  const { t } = useI18n();

  const w = useWorkspace();
  if (!w.projects.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.caption}>{t("CURRENT PROJECT")}</Text>
      <ProjectSelect
        projects={w.projects}
        value={w.selected?.id}
        onChange={w.setSelected}
      />
    </View>
  );
}
export function WorkspaceGate() {
  const { t } = useI18n();

  const c = useCentral(),
    w = useWorkspace();
  // The shell owns workspace errors so a gated screen doesn't repeat them.
  if (c.session && w.error) return null;
  return (
    <Card>
      <Title>
        {!c.session
          ? t("Sign in to open your workspace")
          : w.loading
            ? t("Loading your workspace…")
            : w.error
              ? t("Workspace unavailable")
              : t("No projects yet")}
      </Title>
      <Body>
        {!c.session
          ? t("Use your volunteer account on the Android or iOS app.")
          : (w.error && t(w.error)) ||
            t("Create a project or ask a project manager to assign you.")}
      </Body>
      {c.session && (
        <Action
          label={t("Refresh workspace")}
          disabled={w.loading}
          secondary
          onPress={() => void w.refresh()}
        />
      )}
    </Card>
  );
}
export function WorkspaceStatusNotice() {
  const { t } = useI18n();

  const c = useCentral(),
    w = useWorkspace();
  if (!c.session || !w.error) return null;
  return (
    <Card>
      <Title>
        {w.loading
          ? t("Checking your workspace…")
          : w.projects.length
            ? t("Workspace update unavailable")
            : t("Workspace unavailable")}
      </Title>
      <Body>{t(w.error)}</Body>
      <Action
        label={w.loading ? t("Checking…") : t("Refresh workspace")}
        secondary
        disabled={w.loading || !c.online}
        onPress={() => void w.refresh()}
      />
    </Card>
  );
}
export function ModuleScreen({ kind }: { kind: Kind }) {
  const { t, intlLocale } = useI18n();

  const c = useCentral(),
    w = useWorkspace(),
    definition = definitions[kind];
  const [items, setItems] = useState<WorkspaceRecord[]>([]),
    [cursor, setCursor] = useState<string | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All");
  const [editing, setEditing] = useState<WorkspaceRecord | null | "new">(null),
    [title, setTitle] = useState(""),
    [data, setData] = useState<Record<string, string>>({});
  const requestId = useRef(0),
    writePermission = w.can(kind, "write"),
    readPermission = w.can(kind),
    approval = w.can(kind, "approve");
  const scopeRef = useRef("");
  scopeRef.current = [
    w.selected?.id,
    kind,
    c.session?.token,
    readPermission,
  ].join("|");
  async function load(more = false, signal?: AbortSignal) {
    if (!w.selected || !readPermission) return;
    const sequence = ++requestId.current;
    const scopeKey = scopeRef.current;
    setLoading(true);
    try {
      const result = await w.fetchRecords(
        w.selected.id,
        kind,
        more ? cursor || undefined : undefined,
        signal,
      );
      if (sequence !== requestId.current || scopeKey !== scopeRef.current)
        return;
      setItems((old) =>
        more
          ? result.items.reduce(
              (rows, item) => upsertVersion(rows, item, true),
              old,
            )
          : result.items,
      );
      setCursor(result.nextCursor);
      setError("");
    } catch (e) {
      if (!signal?.aborted && sequence === requestId.current) {
        setError((e as Error).message);
        if ((e as any).status === 403 || (e as any).status === 401)
          setItems([]);
      }
    } finally {
      if (sequence === requestId.current) setLoading(false);
    }
  }
  useEffect(() => {
    setItems([]);
    setCursor(null);
    const controller = new AbortController();
    if (c.session && readPermission && c.online)
      void load(false, controller.signal);
    else setError(c.online ? "" : "Connect to load project records.");
    return () => {
      controller.abort();
      requestId.current++;
    };
  }, [
    w.selected?.id,
    kind,
    c.session?.token,
    readPermission,
    c.online,
    w.snapshot.generatedAt,
  ]);
  useEffect(() => {
    setEditing(null);
  }, [w.selected?.id, kind, c.session?.token]);
  function edit(record: WorkspaceRecord | "new") {
    setEditing(record);
    setTitle(record === "new" ? "" : record.title);
    setData(record === "new" ? {} : { ...record.data });
  }
  async function save() {
    if (!title.trim()) throw new Error("Enter a record title.");
    const currentProject = w.selected?.id;
    if (!currentProject) throw new Error("Select a project.");
    const scopeKey = scopeRef.current;
    const response = await w.mutate({
      operation: editing === "new" ? "create_record" : "update_record",
      id: editing === "new" ? Crypto.randomUUID() : editing!.id,
      projectId: currentProject,
      kind,
      title: title.trim(),
      data,
      ...(editing !== "new" ? { expectedVersion: editing!.version } : {}),
    });
    if (scopeKey !== scopeRef.current) return;
    requestId.current++;
    setLoading(false);
    if ("kind" in response) {
      setItems((old) => upsertVersion(old, response));
      setEditing(null);
      c.setMessage("Record saved to the backend.");
    }
  }
  async function action(record: WorkspaceRecord, name: string) {
    const scopeKey = scopeRef.current;
    const result = await w.mutate({
      operation: "action",
      id: record.id,
      expectedVersion: record.version,
      action: name,
    });
    if (scopeKey !== scopeRef.current) return;
    requestId.current++;
    setLoading(false);
    if ("kind" in result) setItems((old) => upsertVersion(old, result));
    c.setMessage("Record status updated.");
  }
  if (!c.session || !w.selected)
    return (
      <>
        <Heading title={t(definition.title)} />
        <WorkspaceGate />
      </>
    );
  return (
    <>
      <Eyebrow>{t("PROJECT WORKSPACE")}</Eyebrow>
      <Heading
        title={t(definition.title)}
        subtitle={t(definition.description)}
        action={
          <Action
            label={t("＋ New")}
            small
            disabled={!writePermission || !c.online || w.saving || !!w.pending}
            onPress={() => edit("new")}
          />
        }
      />
      <ProjectPicker />
      {!readPermission ? (
        <Card>
          <Title>{t("Permission required")}</Title>
          <Body>
            {t(
              "This module needs a separate staff grant as well as assignment to this project.",
            )}
          </Body>
        </Card>
      ) : (
        <>
          <SearchBar
            label={t("Search loaded records")}
            value={query}
            onChangeText={setQuery}
            placeholder={t("Title or reference")}
          />
          <Chips
            items={[
              "All",
              "draft",
              "pending",
              "approved",
              "verified",
              "critical",
              "closed",
            ]}
            value={filter}
            onChange={setFilter}
            getLabel={t}
          />
          {!!error && (
            <Card>
              <Body>{t(error)}</Body>
              <Action
                label={t("Retry loading")}
                secondary
                disabled={loading || !c.online}
                onPress={() => void load()}
              />
            </Card>
          )}
          {loading && <Body>{t("Loading records…")}</Body>}
          {!loading && !items.length && !error && (
            <EmptyState
              title={t("A fresh page for your project")}
              body={
                writePermission
                  ? t(
                      "Your team's records will come together here. Use New to add the first one.",
                    )
                  : t("Your project team hasn't added any records here yet.")
              }
            />
          )}
          {items
            .filter(
              (x) =>
                (filter === "All" || x.status === filter) &&
                `${x.title} ${Object.values(x.data).join(" ")}`
                  .toLowerCase()
                  .includes(query.toLowerCase()),
            )
            .map((record) => (
              <Card key={record.id}>
                <Heading
                  compact
                  title={record.title}
                  action={
                    <Badge
                      label={t(record.status)}
                      tone={
                        ["approved", "verified", "closed"].includes(
                          record.status,
                        )
                          ? "green"
                          : record.status === "critical"
                            ? "red"
                            : "amber"
                      }
                    />
                  }
                />
                <Text style={s.caption}>
                  {t("Version") + " "}
                  {record.version} {" " + t("· Updated")}{" "}
                  {new Date(record.updated_at).toLocaleString(intlLocale)}
                </Text>
                {definition.fields
                  .filter((f) => record.data[f.key])
                  .map((field) => (
                    <View key={field.key}>
                      <Text style={s.label}>{t(field.label)}</Text>
                      <Body>{record.data[field.key]}</Body>
                    </View>
                  ))}
                {writePermission &&
                  ["draft", "returned"].includes(record.status) && (
                    <View style={s.two}>
                      <View style={{ flex: 1 }}>
                        <Action
                          label={t("Edit")}
                          secondary
                          disabled={w.saving || !!w.pending || !c.online}
                          onPress={() => edit(record)}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Action
                          label={t("Submit for review")}
                          disabled={w.saving || !!w.pending || !c.online}
                          onPress={() =>
                            void c.action(() => action(record, "submit"))
                          }
                        />
                      </View>
                    </View>
                  )}
                {approval && record.status === "pending" && (
                  <View style={s.two}>
                    <View style={{ flex: 1 }}>
                      <Action
                        label={t("Return")}
                        secondary
                        disabled={w.saving || !!w.pending || !c.online}
                        onPress={() =>
                          void c.action(() => action(record, "return"))
                        }
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Action
                        label={
                          kind === "lab"
                            ? t("Verify result")
                            : t("Approve record")
                        }
                        disabled={w.saving || !!w.pending || !c.online}
                        onPress={() =>
                          void c.action(() =>
                            action(
                              record,
                              kind === "lab" ? "verify" : "approve",
                            ),
                          )
                        }
                      />
                    </View>
                  </View>
                )}
                {approval &&
                  ["approved", "verified", "critical"].includes(
                    record.status,
                  ) && (
                    <Action
                      label={t("Close record")}
                      secondary
                      disabled={w.saving || !!w.pending || !c.online}
                      onPress={() =>
                        void c.action(() => action(record, "close"))
                      }
                    />
                  )}
              </Card>
            ))}
          {cursor && (
            <Action
              label={t("Load more records")}
              secondary
              disabled={loading || !c.online}
              onPress={() => void load(true)}
            />
          )}
        </>
      )}
      {editing && (
        <Card>
          <Heading
            title={editing === "new" ? t("New record") : t("Edit draft")}
          />
          <Field
            label={t("Title")}
            value={title}
            onChangeText={setTitle}
            maxLength={200}
          />
          {definition.fields.map((field) => (
            <Field
              key={field.key}
              label={t(field.label)}
              value={data[field.key] || ""}
              multiline={field.multiline}
              keyboardType={field.numeric ? "decimal-pad" : "default"}
              maxLength={
                kind === "import" && field.key === "csv" ? 80000 : 4000
              }
              onChangeText={(value) =>
                setData({
                  ...data,
                  [field.key]: field.numeric ? value.replace(",", ".") : value,
                })
              }
            />
          ))}
          <Action
            label={w.saving ? t("Saving…") : t("Save record")}
            disabled={w.saving || !!w.pending || !c.online}
            onPress={() => void c.action(save)}
          />
          <Action
            label={t("Close editor")}
            secondary
            disabled={w.saving}
            onPress={() => setEditing(null)}
          />
          <Body>
            {t(
              "After a conflict, close this editor and refresh to review the latest record. Your changes are not merged automatically.",
            )}
          </Body>
        </Card>
      )}
      <Action
        label={t("Refresh records")}
        secondary
        disabled={loading || !c.online || !readPermission}
        onPress={() => void load()}
      />
    </>
  );
}
