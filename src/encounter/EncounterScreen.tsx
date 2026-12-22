import { useI18n } from "../i18n";
import { ProjectSelect } from "../ProjectSelect";
import React, { useContext, useState } from "react";
import { ScreenScrollContext } from "../ScreenScrollContext";
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import * as Crypto from "expo-crypto";
import {
  CheckCircle2,
  ClipboardList,
  CloudOff,
  HeartPulse,
  Save,
  ShieldCheck,
} from "lucide-react-native";
import { useCentral } from "../CentralContext";
import { useWorkspace } from "../WorkspaceContext";
import {
  Action,
  Badge,
  Body,
  Card,
  Chips,
  Field,
  Heading,
  Title,
  colors,
  s,
} from "../ui";
import { StepRail } from "../WorkspaceDesign";
import { WorkspaceGate } from "../screens/WorkspaceModule";
import type { Navigate } from "../navigation";
import {
  encounterIssues,
  encounterSteps,
  pressureParts,
  recentChoices,
  updatePressure,
} from "./model";
const steps = [...encounterSteps];
const reviewStep = steps.length - 1;
const details = [
  {
    key: "clerking",
    title: "History & observations",
    description: "Add history or examination notes",
  },
  {
    key: "consultation",
    title: "Consultation",
    description: "Document the consultation",
  },
  {
    key: "lab",
    title: "Tests & specimens",
    description: "Collection notes; results need laboratory review",
  },
  {
    key: "referral",
    title: "Referral & follow-up",
    description: "Destination, reason and next steps",
  },
];
export function EncounterScreen({ navigate }: { navigate: Navigate }) {
  const c = useCentral(),
    w = useWorkspace();
  const scrollToTop = useContext(ScreenScrollContext);
  return (
    <EncounterView
      central={c}
      workspace={w}
      navigate={navigate}
      onStepChange={scrollToTop}
    />
  );
}
export function EncounterView({
  central: c,
  workspace: w,
  navigate,
  onStepChange,
}: {
  central: ReturnType<typeof useCentral>;
  workspace: ReturnType<typeof useWorkspace>;
  navigate: Navigate;
  onStepChange?: () => void;
}) {
  const { t, intlLocale } = useI18n();

  const [step, setStep] = useState(0),
    [showErrors, setShowErrors] = useState(false);
  const projects = w.projects.filter(
    (p) => p.role === "manager" || p.role === "collector",
  );
  const project = projects.find((p) => p.id === c.form.projectId);
  const issues = encounterIssues(c.form, c.consent);
  if (c.form.projectId && !project)
    issues.push({
      field: "projectId",
      message: "Choose a project currently assigned to you for collection.",
      step: 0,
    });
  const pressure = pressureParts(c.form.bloodPressure);
  const locations = recentChoices(c.rows, "location", c.form.projectId);
  const activities = [
    ...new Set([
      ...recentChoices(c.rows, "activity", c.form.projectId),
      t("Health screening"),
      t("Health education"),
      t("Community visit"),
    ]),
  ].slice(0, 5);
  function update(key: string, value: string) {
    c.setForm((old) => ({ ...old, [key]: value }));
  }
  function go(next: number) {
    if (next > step) {
      const blocked = issues.filter(
        (issue) => issue.step === step && step !== reviewStep,
      );
      if (blocked.length) {
        setShowErrors(true);
        return;
      }
    }
    Keyboard.dismiss();
    setShowErrors(false);
    setStep(next);
    onStepChange?.();
  }
  function error(field: string) {
    return showErrors
      ? issues.find((issue) => issue.field === field)?.message
      : undefined;
  }
  async function complete() {
    if (issues.length) {
      setShowErrors(true);
      setStep(issues[0].step);
      onStepChange?.();
      return;
    }
    Keyboard.dismiss();
    await c.finalize();
    setStep(0);
    setShowErrors(false);
    onStepChange?.();
  }
  if (!c.session) return <WorkspaceGate />;
  return (
    <>
      <View style={e.topline}>
        <View style={e.titleIcon}>
          <ClipboardList size={22} color={colors.blue} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Heading title={t("Field encounter")} compact />
          <Text style={s.caption}>
            {t("Step {current} of {total} · {stage}", {
              current: step + 1,
              total: steps.length,
              stage: t(steps[step]),
            })}
          </Text>
        </View>
        <Badge
          label={c.online ? t("Online") : t("Offline")}
          tone={c.online ? "green" : "amber"}
        />
      </View>
      <View
        accessibilityLiveRegion="polite"
        style={[
          e.draft,
          c.draftStatus === "error" && { backgroundColor: "#FFF0E9" },
        ]}
      >
        {c.draftStatus === "saved" ? (
          <CheckCircle2 size={15} color={colors.green} />
        ) : c.online ? (
          <Save size={15} color={colors.muted} />
        ) : (
          <CloudOff size={15} color={colors.muted} />
        )}
        <Text
          style={[
            e.draftText,
            c.draftStatus === "error" && { color: colors.danger },
          ]}
        >
          {c.draftStatus === "error"
            ? t("Draft not saved. Use Save draft to retry.")
            : c.draftStatus === "saving"
              ? t("Saving draft on this device…")
              : c.draftStatus === "saved"
                ? t("Draft saved on device{v0}", {
                    v0: c.draftSavedAt
                      ? " · " +
                        new Date(c.draftSavedAt).toLocaleTimeString(
                          intlLocale,
                          { hour: "2-digit", minute: "2-digit" },
                        )
                      : "",
                  })
                : t("Drafts save automatically as you work.")}
        </Text>
      </View>
      <StepRail
        items={steps}
        index={step}
        onChange={(next) => {
          if (!c.busy) go(next);
        }}
      />
      {step === 0 && (
        <>
          <Card>
            <View style={e.cardTitle}>
              <Text style={e.number}>01</Text>
              <Title>{t("Participant & visit")}</Title>
            </View>
            <Body>
              {t(
                "Required details first. Tap a recent choice or enter something new.",
              )}
            </Body>
            <Text style={s.label}>{t("Project *")}</Text>
            {projects.length ? (
              <ProjectSelect
                projects={projects}
                value={c.form.projectId}
                disabled={c.busy}
                onChange={(selected) => update("projectId", selected.id)}
              />
            ) : (
              <Body>
                {t(
                  "No collection projects available. Create a project or ask to be assigned, then refresh your workspace.",
                )}
              </Body>
            )}
            {!!error("projectId") && (
              <Text style={e.error}>{t(error("projectId") || "")}</Text>
            )}
            <Field
              label={t("Participant code *")}
              value={c.form.participantCode || ""}
              onChangeText={(value) => update("participantCode", value)}
              placeholder={t("Existing code or generate a new one")}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={80}
              editable={!c.busy}
            />
            <Action
              small
              secondary
              label={t("Generate a new anonymous code")}
              disabled={c.busy || !!c.form.participantCode?.trim()}
              onPress={() =>
                update(
                  "participantCode",
                  "P-" +
                    Crypto.randomUUID()
                      .replace(/-/g, "")
                      .slice(0, 16)
                      .toUpperCase(),
                )
              }
            />
            <Text style={e.hint}>
              {t(
                "Use an existing code for a returning participant. Generate a code only for someone new.",
              )}
            </Text>
            {!!error("participantCode") && (
              <Text style={e.error}>{t(error("participantCode") || "")}</Text>
            )}
            <Field
              label={t("Community / health area *")}
              value={c.form.location || ""}
              onChangeText={(value) => update("location", value)}
              placeholder={t("Where are you collecting today?")}
              maxLength={200}
              editable={!c.busy}
            />
            {!!locations.length && (
              <Chips
                items={locations}
                value={c.form.location || ""}
                onChange={(value) => {
                  if (!c.busy) update("location", value);
                }}
              />
            )}
            {!!project?.geography && !locations.includes(project.geography) && (
              <Action
                small
                secondary
                label={t("Use project area: ") + project.geography}
                disabled={c.busy}
                onPress={() => update("location", project.geography)}
              />
            )}
            {!!error("location") && (
              <Text style={e.error}>{t(error("location") || "")}</Text>
            )}
            <Field
              label={t("Outreach activity *")}
              value={c.form.activity || ""}
              onChangeText={(value) => update("activity", value)}
              placeholder={t("Choose below or enter an activity")}
              maxLength={200}
              editable={!c.busy}
            />
            <Chips
              items={activities}
              value={c.form.activity || ""}
              onChange={(value) => {
                if (!c.busy) update("activity", value);
              }}
            />
            {!!error("activity") && (
              <Text style={e.error}>{t(error("activity") || "")}</Text>
            )}
          </Card>
          <Card style={{ backgroundColor: c.consent ? "#EDF7F0" : "white" }}>
            <View style={s.two}>
              <ShieldCheck size={24} color={colors.green} />
              <View style={{ flex: 1, gap: 5 }}>
                <Title>{t("Permission to collect *")}</Title>
                <Body>
                  {t(
                    "The participant agreed to this encounter being recorded.",
                  )}
                </Body>
              </View>
              <Switch
                accessibilityLabel={t(
                  "Participant consent to collect encounter",
                )}
                value={c.consent}
                disabled={c.busy}
                onValueChange={c.setConsent}
                trackColor={{ false: "#D7E1E5", true: "#8DD2B2" }}
              />
            </View>
            {!!error("consent") && (
              <Text style={e.error}>{t(error("consent") || "")}</Text>
            )}
          </Card>
        </>
      )}
      {step === 1 && (
        <>
          <Card>
            <View style={e.cardTitle}>
              <Text style={e.number}>02</Text>
              <Title>{t("Measurements")}</Title>
            </View>
            <Body>
              {t("Add only what you measured. Blank fields mean not recorded.")}
            </Body>
            <View style={e.measureHeading}>
              <HeartPulse size={19} color={colors.green} />
              <Text style={s.label}>{t("Blood pressure · mmHg, sitting")}</Text>
            </View>
            {pressure ? (
              <View style={e.columns}>
                {(["Systolic", "Diastolic"] as const).map((label, index) => (
                  <View key={label} style={{ flex: 1 }}>
                    <Field
                      label={t(label)}
                      value={pressure[index]}
                      onChangeText={(value) =>
                        update(
                          "bloodPressure",
                          updatePressure(
                            c.form.bloodPressure || "",
                            index as 0 | 1,
                            value,
                          ),
                        )
                      }
                      keyboardType="number-pad"
                      maxLength={3}
                      editable={!c.busy}
                      placeholder="—"
                      style={e.measureInput}
                    />
                  </View>
                ))}
              </View>
            ) : (
              <Field
                label={t("Previously entered blood pressure")}
                value={c.form.bloodPressure || ""}
                onChangeText={(value) => update("bloodPressure", value)}
                editable={!c.busy}
                placeholder={t("Systolic/diastolic")}
              />
            )}
            {!!error("bloodPressure") && (
              <Text style={e.error}>{t(error("bloodPressure") || "")}</Text>
            )}
            <View style={e.columns}>
              {[
                { key: "pulse", label: "Pulse · bpm" },
                { key: "temperature", label: "Temperature · °C" },
              ].map((field) => (
                <View key={field.key} style={{ flex: 1, gap: 6 }}>
                  <Field
                    label={t(field.label)}
                    value={c.form[field.key] || ""}
                    onChangeText={(value) =>
                      update(field.key, value.replace(",", "."))
                    }
                    keyboardType="decimal-pad"
                    editable={!c.busy}
                    maxLength={12}
                    placeholder="—"
                    style={e.measureInput}
                  />
                  {!!error(field.key) && (
                    <Text style={e.error}>{t(error(field.key) || "")}</Text>
                  )}
                </View>
              ))}
            </View>
            <Field
              label={t("Weight · kg")}
              value={c.form.weight || ""}
              onChangeText={(value) =>
                update("weight", value.replace(",", "."))
              }
              keyboardType="decimal-pad"
              editable={!c.busy}
              maxLength={12}
              placeholder="—"
              style={e.measureInput}
            />
            {!!error("weight") && (
              <Text style={e.error}>{t(error("weight") || "")}</Text>
            )}
            <Text style={e.hint}>
              {t(
                "These are recorded measurements. The app does not interpret or diagnose them.",
              )}
            </Text>
          </Card>
        </>
      )}
      {step >= 2 && step <= 5 && (
        <Card>
          <View style={e.cardTitle}>
            <Text style={e.number}>{String(step + 1).padStart(2, "0")}</Text>
            <Title>{t(details[step - 2].title)}</Title>
          </View>
          <Body>
            {t(details[step - 2].description)}
            {t(". Leave this blank if it was not part of the encounter.")}
          </Body>
          <Field
            label={t("{section} notes", {
              section: t(details[step - 2].title),
            })}
            value={c.form[details[step - 2].key] || ""}
            onChangeText={(value) => update(details[step - 2].key, value)}
            multiline
            maxLength={4000}
            editable={!c.busy}
            placeholder={
              step === 2
                ? t("History, symptoms and examination observations")
                : step === 3
                  ? t("Consultation findings and the plan discussed")
                  : step === 4
                    ? t("Specimen or test collection notes")
                    : t("Referral destination, reason and follow-up plan")
            }
          />
          {!!error(details[step - 2].key) && (
            <Text style={e.error}>{t(error(details[step - 2].key) || "")}</Text>
          )}
          {step === 4 && (
            <View style={s.banner}>
              <Body>
                {t(
                  "These are encounter notes. Result verification is handled in the laboratory register.",
                )}
              </Body>
              <Action
                small
                secondary
                label={t("Open laboratory register")}
                disabled={c.busy}
                onPress={() => navigate("laboratory_queue")}
              />
            </View>
          )}
        </Card>
      )}
      {step === reviewStep && (
        <>
          <Card>
            <View style={e.cardTitle}>
              <Text style={e.number}>07</Text>
              <Title>{t("Finish the encounter")}</Title>
            </View>
            <Field
              label={t("Encounter note *")}
              value={c.form.notes || ""}
              onChangeText={(value) => update("notes", value)}
              multiline
              maxLength={4000}
              editable={!c.busy}
              placeholder={t(
                "Briefly record what was done, discussed or arranged.",
              )}
            />
            {!!error("notes") && (
              <Text style={e.error}>{t(error("notes") || "")}</Text>
            )}
            <Text style={e.hint}>
              {t(
                "A short note is enough. Add further clinical detail below only when relevant.",
              )}
            </Text>
          </Card>
          <Card>
            <Title>{t("Clinical sections")}</Title>
            <Body>{t("Review any relevant notes before saving.")}</Body>
            {details.map((detail, index) => (
              <Pressable
                key={detail.key}
                accessibilityRole="button"
                onPress={() => go(index + 2)}
                style={e.optionalButton}
              >
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={s.label}>{t(detail.title)}</Text>
                  <Text numberOfLines={2} style={e.hint}>
                    {c.form[detail.key]?.trim() || t("Not recorded")}
                  </Text>
                </View>
                <Text style={{ color: colors.blue, fontSize: 12 }}>
                  {t("Edit")}
                </Text>
              </Pressable>
            ))}
          </Card>
          <Card>
            <View style={e.cardTitle}>
              <CheckCircle2
                size={20}
                color={issues.length ? colors.muted : colors.green}
              />
              <Title>
                {issues.length ? t("Check before saving") : t("Ready to save")}
              </Title>
            </View>
            {[
              ["Participant", c.form.participantCode],
              ["Project", project?.name || c.form.projectId],
              ["Community", c.form.location],
              ["Activity", c.form.activity],
              [
                "Blood pressure",
                c.form.bloodPressure ? c.form.bloodPressure + " mmHg" : "",
              ],
              ["Pulse", c.form.pulse ? c.form.pulse + " bpm" : ""],
              [
                "Temperature",
                c.form.temperature ? c.form.temperature + " °C" : "",
              ],
              ["Weight", c.form.weight ? c.form.weight + " kg" : ""],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <View style={e.summaryRow} key={label}>
                  <Text style={e.hint}>{t(label || "")}</Text>
                  <Text style={e.summaryValue}>{value}</Text>
                </View>
              ))}
            <View style={e.summaryRow}>
              <Text style={e.hint}>{t("Consent")}</Text>
              <Text
                style={[
                  e.summaryValue,
                  { color: c.consent ? colors.green : colors.danger },
                ]}
              >
                {c.consent ? t("Recorded") : t("Required")}
              </Text>
            </View>
            {!!issues.length && (
              <View style={s.banner}>
                {issues.map((issue) => (
                  <Pressable
                    key={issue.field}
                    accessibilityRole="button"
                    onPress={() => {
                      setShowErrors(true);
                      setStep(issue.step);
                      onStepChange?.();
                    }}
                  >
                    <Text style={e.error}>{t(issue.message)} →</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </Card>
        </>
      )}
      <View style={e.footer}>
        {step > 0 && (
          <Action
            secondary
            label={t("Back")}
            disabled={c.busy}
            onPress={() => go(step - 1)}
          />
        )}
        <View style={{ flex: 1 }}>
          <Action
            label={
              c.busy
                ? t("Saving…")
                : step === reviewStep
                  ? t("Save & start next participant")
                  : t("Next: {stage}", { stage: t(steps[step + 1]) })
            }
            disabled={c.busy || !c.db}
            onPress={() =>
              step === reviewStep ? void c.action(complete) : go(step + 1)
            }
          />
        </View>
      </View>
      {step === 0 && (
        <Action
          secondary
          label={t("Go straight to review")}
          disabled={c.busy || !c.db}
          onPress={() => go(reviewStep)}
        />
      )}
      <Action
        small
        secondary
        label={
          c.draftStatus === "error"
            ? t("Retry saving draft")
            : t("Save draft now")
        }
        disabled={c.busy || !c.db}
        onPress={() => void c.action(c.saveDraft)}
      />
      <Text style={e.footnote}>
        {t(
          "Every new encounter starts blank. Completed records stay encrypted on this device until the server acknowledges the upload.",
        )}
      </Text>
    </>
  );
}
const e = StyleSheet.create({
  topline: { flexDirection: "row", gap: 12, alignItems: "center" },
  titleIcon: {
    width: 43,
    height: 47,
    borderRadius: 14,
    backgroundColor: "#E7EFFB",
    alignItems: "center",
    justifyContent: "center",
  },
  draft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#EAF2F6",
    padding: 12,
    borderRadius: 12,
  },
  draftText: { fontSize: 11, lineHeight: 17, color: colors.muted, flex: 1 },
  cardTitle: { flexDirection: "row", gap: 10, alignItems: "center" },
  number: {
    color: colors.blue,
    backgroundColor: "#EAF0FD",
    paddingVertical: 7,
    paddingHorizontal: 9,
    borderRadius: 9,
    fontSize: 11,
    fontWeight: "700",
  },
  hint: { fontSize: 11, lineHeight: 17, color: colors.muted },
  error: { fontSize: 12, lineHeight: 18, color: colors.danger },
  columns: { flexDirection: "row", gap: 12 },
  measureHeading: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    marginTop: 2,
  },
  measureInput: {
    fontSize: 24,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  optionalLabel: {
    fontSize: 10,
    letterSpacing: 1,
    fontWeight: "700",
    color: colors.muted,
  },
  optionalCard: {
    backgroundColor: "white",
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  optionalButton: {
    flexDirection: "row",
    gap: 8,
    padding: 17,
    alignItems: "center",
    minHeight: 68,
  },
  summaryRow: {
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  summaryValue: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.ink,
    fontWeight: "600",
    flex: 1,
    textAlign: "right",
  },
  footer: { flexDirection: "row", gap: 10, alignItems: "center" },
  footnote: {
    fontSize: 10,
    lineHeight: 17,
    color: colors.muted,
    textAlign: "center",
  },
});
