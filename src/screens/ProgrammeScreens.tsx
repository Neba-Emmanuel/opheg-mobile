import { useI18n } from "../i18n";
import {
  HomeOverview,
  ProjectCard,
  FeatureCard,
  EmptyState,
  Eyebrow,
} from "../WorkspaceDesign";
import React, { useState } from "react";
import { Text, View } from "react-native";
import * as Crypto from "expo-crypto";
import {
  Action,
  Badge,
  Bars,
  Body,
  Card,
  Chips,
  Field,
  SearchBar,
  Heading,
  Metrics,
  Row,
  Title,
  s,
} from "../ui";
import { useCentral } from "../CentralContext";
import { useWorkspace } from "../WorkspaceContext";
import { ProjectPicker, WorkspaceGate } from "./WorkspaceModule";
import type { Navigate } from "../navigation";
import type { Project } from "../workspace.types";
export function HomeScreen({ navigate }: { navigate: Navigate }) {
  const { intlLocale } = useI18n();
  const c = useCentral(),
    w = useWorkspace();
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() - 5 + i);
    return {
      label: date.toLocaleString(intlLocale, {
        month: "short",
        timeZone: "UTC",
      }),
      key: date.toISOString().slice(0, 7),
    };
  });
  if (!c.session) return <WorkspaceGate />;
  if (w.error && !w.projects.length) return null;
  return (
    <>
      <HomeOverview
        projects={w.projects}
        confirmed={w.snapshot.encounters.length}
        pending={c.rows.filter((x) => x.state === "pending").length}
        values={months.map(
          (m) =>
            w.snapshot.encounters.filter((x) => x.received_at.startsWith(m.key))
              .length,
        )}
        labels={months.map((m) => m.label)}
        online={c.online}
        hasMoreProjects={w.snapshot.hasMoreProjects}
        navigate={navigate}
        onProject={(project) => {
          w.setSelected(project);
          navigate("project_detail");
        }}
        onSync={() => void c.action(c.syncNow)}
      />
    </>
  );
}
export function ProjectsScreen({ navigate }: { navigate: Navigate }) {
  const { t } = useI18n();

  const c = useCentral(),
    w = useWorkspace();
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState("All");
  const projects = w.projects.filter(
    (x) =>
      (status === "All" || x.status === status) &&
      `${x.code} ${x.name} ${x.programme}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <>
      <Heading
        title={t("Project registry")}
        subtitle={t(
          "The programmes you’re part of. The impact you’re building.",
        )}
        action={
          <Action
            label={t("＋ New")}
            small
            disabled={!c.session || !c.online || !!w.pending}
            onPress={() => navigate("project_wizard")}
          />
        }
      />
      {!c.session ? (
        <WorkspaceGate />
      ) : (
        <>
          <FeatureCard
            eyebrow={t("TOGETHER, IN THE FIELD")}
            title={t("Good work starts here.")}
            description={t(
              "Keep your team, field collections and programme records moving in the same direction.",
            )}
            icon="↗"
          />
          <SearchBar
            label={t("Search code, name or programme")}
            value={query}
            onChangeText={setQuery}
          />
          <Chips
            items={["All", "Active", "Planned", "In review", "Archived"]}
            value={status}
            onChange={setStatus}
            getLabel={t}
          />
          {!projects.length && <WorkspaceGate />}
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onPress={() => {
                w.setSelected(project);
                navigate("project_detail");
              }}
            />
          ))}
          <Action
            label={t("Refresh projects")}
            secondary
            disabled={w.loading || !c.online}
            onPress={() => void w.refresh()}
          />
        </>
      )}
    </>
  );
}
export function ProjectDetailScreen({ navigate }: { navigate: Navigate }) {
  const { t, intlLocale } = useI18n();

  const c = useCentral(),
    w = useWorkspace();
  const [tab, setTab] = useState("Overview");
  const project = w.selected;
  if (!c.session || !project) return <WorkspaceGate />;
  async function changeStatus(status: string) {
    await w.mutate({
      operation: "update_project",
      id: project!.id,
      name: project!.name,
      programme: project!.programme,
      geography: project!.geography,
      budget: Number(project!.budget),
      target: project!.target,
      status,
      expectedVersion: project!.version,
    });
    c.setMessage("Project status saved.");
  }
  return (
    <>
      <FeatureCard
        eyebrow={t("{v0} · VERSION {v1}", {
          v0: project.code,
          v1: project.version,
        })}
        title={project.name}
        description={`${project.programme} · ${project.geography}`}
        icon="▦"
      />
      <Badge label={t(project.status)} />
      <Chips
        items={["Overview", "Data", "Activities", "MEAL", "Documents"]}
        value={tab}
        onChange={setTab}
        getLabel={t}
      />
      {tab === "Overview" ? (
        <>
          <Metrics
            items={[
              {
                label: "Budget",
                value: Number(project.budget).toLocaleString(intlLocale),
                detail: "XAF",
              },
              { label: "Target", value: String(project.target) },
            ]}
          />
          <Card>
            <Title>{t("Project summary")}</Title>
            <Body>
              {t("Programme:") + " "}
              {project.programme}
            </Body>
            <Body>
              {t("Geography:") + " "}
              {project.geography}
            </Body>
            <Body>
              {t("Your assignment:") + " "}
              {t(project.role)}
            </Body>
            {project.role === "manager" && (
              <>
                <Text style={s.label}>{t("Project status")}</Text>
                <Chips
                  items={["Planned", "Active", "In review", "Archived"]}
                  value={project.status}
                  onChange={(status) =>
                    void c.action(() => changeStatus(status))
                  }
                  getLabel={t}
                />
                <Body>
                  {t(
                    "Status changes require a connection and the current version.",
                  )}
                </Body>
              </>
            )}
          </Card>
        </>
      ) : tab === "Data" ? (
        <>
          <Row
            title={t("Datasets & imports")}
            subtitle={t("Registers and source batches")}
            onPress={() => navigate("data_hub")}
          />
          <Row
            title={t("Collection forms")}
            subtitle={t("Build, publish and collect offline")}
            onPress={() => navigate("form_builder")}
          />
        </>
      ) : tab === "Activities" ? (
        <>
          <Row
            title={t("Health & outreach")}
            onPress={() => navigate("health_outreach_encounter")}
          />
          <Row
            title={t("Facility supervision")}
            onPress={() => navigate("kumba_district_supervision")}
          />
          <Row
            title={t("Project team")}
            onPress={() => navigate("people_partners")}
          />
        </>
      ) : tab === "MEAL" ? (
        <Row
          title={t("Indicators and learning")}
          onPress={() => navigate("meal_indicators")}
        />
      ) : (
        <Row
          title={t("Project document register")}
          onPress={() => navigate("document_library")}
        />
      )}
    </>
  );
}
export function ProjectWizardScreen({ navigate }: { navigate: Navigate }) {
  const { t, intlLocale } = useI18n();

  const c = useCentral(),
    w = useWorkspace();
  const [step, setStep] = useState("Details"),
    [code, setCode] = useState(""),
    [name, setName] = useState(""),
    [programme, setProgramme] = useState("H.O.P.E."),
    [geography, setGeography] = useState(""),
    [budget, setBudget] = useState(""),
    [target, setTarget] = useState("0");
  function review() {
    if (
      !code.trim() ||
      !name.trim() ||
      !programme.trim() ||
      !geography.trim() ||
      !/^\d+(\.\d{1,2})?$/.test(budget) ||
      !/^\d+$/.test(target)
    )
      return w.notify(
        "Enter a project code, name, programme, geography, a non-negative XAF budget and a whole-number target.",
      );
    setStep("Review");
  }
  async function create() {
    const record = await w.mutate({
      operation: "create_project",
      id: Crypto.randomUUID(),
      code: code.trim(),
      name: name.trim(),
      programme: programme.trim(),
      geography: geography.trim(),
      budget: Number(budget),
      target: Number(target),
    });
    w.setSelected(record as Project);
    c.setMessage("Project created. You are its project manager.");
    navigate("project_detail");
  }
  return (
    <>
      <Heading
        title={t("Create a project")}
        subtitle={t("All active volunteers can create projects")}
      />
      {!c.session ? (
        <WorkspaceGate />
      ) : (
        <>
          <Chips
            items={["Details", "Review"]}
            value={step}
            onChange={(value) =>
              value === "Review" ? review() : setStep(value)
            }
            getLabel={t}
          />
          {step === "Details" ? (
            <>
              <Card>
                <Field
                  label={t("Project code")}
                  value={code}
                  onChangeText={setCode}
                  maxLength={80}
                />
                <Field
                  label={t("Project name")}
                  value={name}
                  onChangeText={setName}
                  maxLength={200}
                />
                <Field
                  label={t("Programme")}
                  value={programme}
                  onChangeText={setProgramme}
                  maxLength={120}
                />
                <Field
                  label={t("Geography / health area")}
                  value={geography}
                  onChangeText={setGeography}
                  maxLength={200}
                />
                <Field
                  label={t("Budget (XAF)")}
                  value={budget}
                  onChangeText={setBudget}
                  keyboardType="decimal-pad"
                />
                <Field
                  label={t("Participant target")}
                  value={target}
                  onChangeText={setTarget}
                  keyboardType="number-pad"
                />
              </Card>
              <Action label={t("Review project")} onPress={review} />
            </>
          ) : (
            <>
              <Card>
                <Title>{name}</Title>
                <Body>
                  {code} · {programme}
                </Body>
                <Body>{geography}</Body>
                <Title>
                  {Number(budget).toLocaleString(intlLocale)} {" " + t("XAF")}
                </Title>
                <Body>
                  {t("Target:") + " "}
                  {target}
                </Body>
                <Badge label={t("Planned")} />
              </Card>
              <Action
                label={w.saving ? t("Creating…") : t("Create project")}
                disabled={!c.online || w.saving || !!w.pending}
                onPress={() => void c.action(create)}
              />
              <Body>
                {t(
                  "After creation, use People & Partners to assign your project team.",
                )}
              </Body>
            </>
          )}
        </>
      )}
    </>
  );
}
