import { useI18n } from "../i18n";
import React, { useEffect, useRef, useState } from "react";
import * as Crypto from "expo-crypto";
import { useWorkspace } from "../WorkspaceContext";
import { useCentral } from "../CentralContext";
import { Action, Body, Card, Chips, Field, Heading, Row, Title } from "../ui";
import { ModuleScreen, ProjectPicker, WorkspaceGate } from "./WorkspaceModule";
export function PeopleScreen() {
  const { t } = useI18n();

  const c = useCentral(),
    w = useWorkspace();
  const [tab, setTab] = useState("Team"),
    [people, setPeople] = useState<
      {
        account_id: number;
        role: string;
        displayName: string;
        volunteerId: string;
      }[]
    >([]),
    [error, setError] = useState(""),
    [matricule, setMatricule] = useState(""),
    [role, setRole] = useState("collector");
  const selectedRef = useRef(w.selected?.id);
  selectedRef.current = w.selected?.id;
  async function refresh() {
    const projectId = w.selected?.id;
    try {
      const r = await w.roster();
      if (selectedRef.current !== projectId) return;
      setPeople(r.items);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    let active = true;
    setPeople([]);
    if (w.selected && c.session && c.online)
      void w
        .roster()
        .then((r) => {
          if (active) {
            setPeople(r.items);
            setError("");
          }
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    return () => {
      active = false;
    };
  }, [w.selected?.id, c.session?.token, c.online, w.snapshot.generatedAt]);
  if (!w.selected || !c.session) return <WorkspaceGate />;
  return (
    <>
      <Heading
        title={t("People & partners")}
        subtitle={t("Project team assignments and partnership records")}
      />
      <Chips
        items={["Team", "Partners & MoUs"]}
        value={tab}
        onChange={setTab}
        getLabel={t}
      />
      {tab === "Partners & MoUs" ? (
        <ModuleScreen kind="partner" />
      ) : (
        <>
          <ProjectPicker />
          {error && <Body>{t(error)}</Body>}
          {people.map((person) => (
            <Row
              key={person.account_id}
              title={person.displayName}
              subtitle={person.volunteerId}
              badge={t(person.role)}
            />
          ))}
          {!people.length && (
            <Body>
              {c.online
                ? t("No team members loaded.")
                : t("Connect to load the project team.")}
            </Body>
          )}
          {w.selected.role === "manager" && (
            <Card>
              <Title>{t("Assign a volunteer")}</Title>
              <Field
                label={t("Volunteer matricule")}
                value={matricule}
                onChangeText={setMatricule}
                autoCapitalize="characters"
              />
              <Chips
                items={["viewer", "collector", "manager", "remove"]}
                value={role}
                onChange={setRole}
                getLabel={t}
              />
              <Action
                label={t("Save assignment")}
                disabled={
                  !matricule.trim() || !c.online || w.saving || !!w.pending
                }
                onPress={() =>
                  void c.action(async () => {
                    await w.mutate({
                      operation: "member",
                      id: w.selected!.id,
                      projectId: w.selected!.id,
                      volunteerId: matricule.trim(),
                      role,
                    });
                    setMatricule("");
                    await refresh();
                  })
                }
              />
            </Card>
          )}
          <Action
            label={t("Refresh team")}
            secondary
            disabled={!c.online}
            onPress={() => void refresh()}
          />
        </>
      )}
    </>
  );
}
