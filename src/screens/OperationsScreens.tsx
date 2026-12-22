import { useI18n } from "../i18n";
import { Icon } from "../Icon";
import { FeatureCard, Eyebrow, d } from "../WorkspaceDesign";
import React from "react";
import { Text, View, Pressable } from "react-native";
import { Heading, Row, s } from "../ui";
import type { Navigate } from "../navigation";
import { ModuleScreen } from "./WorkspaceModule";
import { PeopleScreen } from "./PeopleScreen";
export { PeopleScreen };
export function LaboratoryScreen() {
  return <ModuleScreen kind="lab" />;
}
export function SupervisionScreen() {
  return <ModuleScreen kind="visit" />;
}
export function MealScreen() {
  return <ModuleScreen kind="indicator" />;
}
export function FinanceScreen() {
  return <ModuleScreen kind="expense" />;
}
export function DocumentsScreen() {
  return <ModuleScreen kind="document" />;
}
export function GovernanceScreen() {
  return <ModuleScreen kind="governance" />;
}
export function ResearchScreen() {
  return <ModuleScreen kind="research" />;
}
export function MoreScreen({ navigate }: { navigate: Navigate }) {
  const { t, intlLocale } = useI18n();

  const groups = [
    [
      "Clinical & District",
      [
        [
          "health_outreach_encounter",
          "Health & Outreach",
          "Encounter form, vitals & clinical notes",
          "＋",
        ],
        [
          "laboratory_queue",
          "Laboratory register",
          "Specimen and result records for review",
          "⚕",
        ],
        [
          "kumba_district_supervision",
          "Kumba District Supervision",
          "Facility visit notes & corrective actions",
          "☑",
        ],
      ],
    ],
    [
      "NGO Management",
      [
        [
          "meal_indicators",
          "MEAL & Indicators",
          "Baselines, targets, evidence & feedback",
          "▥",
        ],
        [
          "finance_grants",
          "Finance & Grants",
          "Expense requests & approval records (XAF)",
          "₣",
        ],
        [
          "people_partners",
          "People & Partners",
          "Project assignments & partner records",
          "♧",
        ],
        [
          "document_library",
          "Documents",
          "Document references & version records",
          "▤",
        ],
      ],
    ],
    [
      "Governance & Admin",
      [
        [
          "governance_safeguarding",
          "Governance & Risk",
          "Operational risks & board action records",
          "◇",
        ],
        [
          "research_exports",
          "Research requests",
          "Research purpose & ethics review records",
          "↗",
        ],
      ],
    ],
  ] as const;
  return (
    <>
      <Eyebrow>{t("THE BIGGER PICTURE")}</Eyebrow>
      <FeatureCard
        eyebrow={t("ONE CONNECTED WORKSPACE")}
        title={t("Good work takes a team.")}
        description={t(
          "From community care to programme operations, keep the work that matters within reach.",
        )}
        icon="♧"
      />
      {groups.map(([heading, items]) => (
        <View key={heading} style={s.section}>
          <Text style={s.caption}>
            {t(heading).toLocaleUpperCase(intlLocale)}
          </Text>
          <View style={d.actionGrid}>
            {items.map(([route, title, subtitle, icon], index) => (
              <Pressable
                key={route}
                accessibilityRole="button"
                onPress={() => navigate(route)}
                style={({ pressed }) => [
                  d.quickAction,
                  { flexBasis: "44%", minHeight: 157 },
                  pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] },
                ]}
              >
                <View
                  style={[
                    d.actionIcon,
                    {
                      backgroundColor: ["#E8F2E8", "#EDF0F9", "#FCF0DB"][
                        index % 3
                      ],
                    },
                  ]}
                >
                  <Icon
                    name={icon}
                    color={["#047857", "#637DA7", "#A67535"][index % 3]}
                  />
                </View>
                <Text style={d.actionTitle}>{t(title)}</Text>
                <Text style={d.actionDetail}>{t(subtitle)}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </>
  );
}
