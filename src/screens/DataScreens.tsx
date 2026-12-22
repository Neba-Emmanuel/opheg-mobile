import { useI18n } from "../i18n";
import { FeatureCard, Eyebrow } from "../WorkspaceDesign";
import React, { useState } from "react";
import {
  Action,
  Bars,
  Body,
  Card,
  Chips,
  Heading,
  Metrics,
  Row,
  Title,
} from "../ui";
import { useWorkspace } from "../WorkspaceContext";
import { useCentral } from "../CentralContext";
import { ModuleScreen, ProjectPicker, WorkspaceGate } from "./WorkspaceModule";
import type { Navigate } from "../navigation";
import { FormsScreen } from "../forms/FormsScreen";
export function DataHubScreen({ navigate }: { navigate: Navigate }) {
  const { t } = useI18n();

  const [tab, setTab] = useState("Datasets");
  return (
    <>
      <Eyebrow>{t("TURN FIELDWORK INTO KNOWLEDGE")}</Eyebrow>
      <FeatureCard
        eyebrow={t("YOUR DATA, CONNECTED")}
        title={t("Capture with purpose.")}
        description={t(
          "Give every programme the right collection form. Keep each record connected to the work behind it.",
        )}
        icon="▤"
      />
      <Heading
        title={t("Your data workspace")}
        subtitle={t(
          "Build versioned collection forms, collect offline and prepare dataset imports. Spreadsheet upload is not available yet.",
        )}
      />
      <Chips
        items={["Datasets", "Import notes"]}
        value={tab}
        onChange={setTab}
        getLabel={t}
      />
      <Row
        title={t("Collection forms")}
        subtitle={t("Build, publish and collect with typed fields")}
        onPress={() => navigate("form_builder")}
      />
      <Action
        label={t("Record import preparation notes")}
        secondary
        onPress={() => navigate("spreadsheet_import_wizard")}
      />
      <ModuleScreen
        key={tab}
        kind={tab === "Datasets" ? "dataset" : "import"}
      />
    </>
  );
}
export function ImportWizardScreen() {
  return <ModuleScreen kind="import" />;
}
export function FormBuilderScreen() {
  return <FormsScreen />;
}
export function InsightsScreen() {
  const { t } = useI18n();

  const c = useCentral(),
    w = useWorkspace();
  const [group, setGroup] = useState("Community"),
    [scope, setScope] = useState("Current project");
  if (!c.session) return <WorkspaceGate />;
  const encounters = w.snapshot.encounters.filter(
      (x) => scope === "All my encounters" || x.project_id === w.selected?.id,
    ),
    key = group === "Community" ? "location" : "activity";
  const groups = new Map<string, number>();
  for (const encounter of encounters) {
    const label = encounter.payload[key] || "Unspecified";
    groups.set(label, (groups.get(label) || 0) + 1);
  }
  const entries = [...groups].sort((a, b) => b[1] - a[1]);
  return (
    <>
      <Heading
        title={t("Field insights")}
        subtitle={t(
          "Your latest 100 server-confirmed standard encounters. Custom form collections are listed in Collection forms. These counts are not verified unique reach.",
        )}
      />
      <FeatureCard
        eyebrow={t("A CLOSER LOOK")}
        title={String(encounters.length) + t(" encounters.\nEach one matters.")}
        description={t(
          "Explore the distribution of your recent, confirmed standard encounters.",
        )}
        icon="↗"
      />
      <ProjectPicker />
      <Chips
        items={["Current project", "All my encounters"]}
        value={scope}
        onChange={setScope}
        getLabel={t}
      />
      <Chips
        items={["Community", "Activity"]}
        value={group}
        onChange={setGroup}
        getLabel={t}
      />
      <Metrics
        items={[
          { label: "Confirmed encounters", value: String(encounters.length) },
          {
            label: group === "Community" ? "Communities" : "Activities",
            value: String(entries.length),
          },
        ]}
      />
      <Card>
        <Title>{t("Recent encounter distribution")}</Title>
        {entries.length ? (
          <>
            <Bars
              values={entries.slice(0, 6).map((x) => x[1])}
              labels={entries.slice(0, 6).map((x) => x[0])}
            />
            {entries.map(([name, count]) => (
              <Body key={name}>
                {name}: {count}
              </Body>
            ))}
          </>
        ) : (
          <Body>{t("No confirmed encounters in this scope yet.")}</Body>
        )}
      </Card>
      <Action
        label={t("Refresh insights")}
        secondary
        disabled={w.loading || !c.online}
        onPress={() => void w.refresh()}
      />
    </>
  );
}
