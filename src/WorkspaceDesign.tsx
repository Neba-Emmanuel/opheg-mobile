import { useI18n } from "./i18n";
import { Icon } from "./Icon";
import React, { useEffect, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import {
  ArrowRight,
  ArrowUpRight,
  ClipboardPlus,
  CloudUpload,
  FileSliders,
  FolderOpen,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react-native";
import {
  Action,
  Badge,
  Bars,
  Body,
  Card,
  Heading,
  Metrics,
  Title,
  colors,
} from "./ui";
import type { Navigate } from "./navigation";
import type { Project } from "./workspace.types";
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <View style={d.eyebrow}>
      <View style={d.line} />
      <Text style={d.eyebrowText}>{children}</Text>
    </View>
  );
}
export function FieldArt() {
  return (
    <Svg width={160} height={190} viewBox="0 0 160 190" accessible={false}>
      <Circle cx={100} cy={90} r={68} fill="#24614F" />
      <Circle
        cx={100}
        cy={90}
        r={49}
        fill="none"
        stroke="#528775"
        strokeDasharray="3 7"
      />
      <Path
        d="M70 160C57 132 64 113 84 100M102 164C129 130 119 115 113 104"
        stroke="#A6C39D"
        strokeWidth={3}
        fill="none"
      />
      <Path
        d="M70 142C44 139 43 118 43 118C68 116 76 126 70 142M112 144C137 139 143 119 143 119C119 115 109 126 112 144"
        fill="#7DAE8D"
      />
      <Rect
        x={65}
        y={42}
        width={65}
        height={89}
        rx={13}
        fill="#F1F5DC"
        transform="rotate(8 97 87)"
      />
      <Rect
        x={84}
        y={36}
        width={25}
        height={13}
        rx={5}
        fill="#97B997"
        transform="rotate(8 97 43)"
      />
      <Path
        d="M83 70L90 77L105 62M81 94L109 98M79 106L99 109"
        stroke="#39735B"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Circle cx={137} cy={46} r={16} fill="#D7E8A5" />
      <Path
        d="M130 46H144M137 39V53"
        stroke="#37644B"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Circle cx={49} cy={84} r={5} fill="#AFCD97" />
      <Path
        d="M38 56H48M43 51V61"
        stroke="#A6C39D"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function FeatureCard({
  eyebrow,
  title,
  description,
  icon = "▦",
  compact = false,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon?: string;
  compact?: boolean;
}) {
  return (
    <View style={[d.feature, compact && { padding: 19 }]}>
      <View style={{ flex: 1, gap: 10 }}>
        <Text style={d.heroEyebrow}>{eyebrow}</Text>
        <Text
          style={[d.featureTitle, compact && { fontSize: 24, lineHeight: 29 }]}
        >
          {title}
        </Text>
        <Text style={d.featureBody}>{description}</Text>
      </View>
      <View style={d.featureSymbol}>
        <Icon name={icon} color="#D5E5B1" size={30} />
      </View>
    </View>
  );
}
export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <Card style={{ alignItems: "center", paddingVertical: 30, gap: 12 }}>
      <View style={d.emptyIcon}>
        <FolderOpen size={26} color={colors.green} />
      </View>
      <Title>{title}</Title>
      <Text
        style={{
          color: colors.muted,
          lineHeight: 22,
          fontSize: 13,
          textAlign: "center",
          maxWidth: 280,
        }}
      >
        {body}
      </Text>
      {action}
    </Card>
  );
}
export function StepRail({
  items,
  index,
  onChange,
}: {
  items: string[];
  index: number;
  onChange: (index: number) => void;
}) {
  const { t } = useI18n();

  const rail = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const overflow = items.length > 3;
  useEffect(() => {
    if (overflow)
      rail.current?.scrollTo({
        x: Math.max(0, index * 88 - 88),
        animated: false,
      });
  }, [index, overflow]);
  const content = (
    <View style={[d.stepRail, overflow && { flexWrap: "nowrap", gap: 8 }]}>
      {items.map((item, i) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("{v0}, step {v1} of {v2}", {
            v0: t(item),
            v1: i + 1,
            v2: items.length,
          })}
          accessibilityState={{ selected: index === i }}
          onPress={() => onChange(i)}
          key={item}
          style={[d.step, overflow && { flex: 0, minWidth: 80, width: 80 }]}
        >
          <View
            style={[
              d.stepDot,
              i <= index && {
                backgroundColor: i === index ? colors.green : "#DDEDE1",
              },
            ]}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: i === index ? "white" : colors.green,
              }}
            >
              {i + 1}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            style={[
              d.stepText,
              { fontSize: overflow ? 10 : 11, maxWidth: overflow ? 80 : 120 },
              i === index && { color: colors.green, fontWeight: "700" },
            ]}
          >
            {t(item)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
  return overflow ? (
    <ScrollView
      ref={rail}
      horizontal
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
    >
      {content}
    </ScrollView>
  ) : (
    content
  );
}
export function ProjectCard({
  project,
  onPress,
}: {
  project: Project;
  onPress: () => void;
}) {
  const { t, intlLocale } = useI18n();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("Open {v0}", { v0: project.name })}
      onPress={onPress}
      style={({ pressed }) => [
        d.project,
        pressed && { opacity: 0.8, transform: [{ scale: 0.985 }] },
      ]}
    >
      <View style={d.projectTop}>
        <View style={d.projectMark}>
          <FolderOpen size={23} color={colors.green} />
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={d.projectCode}>{project.code}</Text>
          <Text style={d.projectProgramme}>{project.programme}</Text>
        </View>
        <Badge
          label={t(project.status)}
          tone={project.status === "Active" ? "green" : "neutral"}
        />
      </View>
      <Text style={d.projectTitle}>{project.name}</Text>
      <View style={{ flexDirection: "row", gap: 5, alignItems: "center" }}>
        <MapPin size={13} color={colors.muted} />
        <Text style={d.projectMeta}>{project.geography}</Text>
      </View>
      <View style={d.projectFooter}>
        <Text style={d.projectMeta}>
          {Number(project.budget).toLocaleString(intlLocale)}{" "}
          <Text style={{ fontSize: 10 }}>{t("XAF BUDGET")}</Text>
        </Text>
        <View style={d.openArrow}>
          <ArrowUpRight size={17} color={colors.green} />
        </View>
      </View>
    </Pressable>
  );
}
export function HomeOverview({
  projects,
  confirmed,
  pending,
  values,
  labels,
  online,
  hasMoreProjects,
  navigate,
  onProject,
  onSync,
}: {
  projects: Project[];
  confirmed: number;
  pending: number;
  values: number[];
  labels: string[];
  online: boolean;
  hasMoreProjects: boolean;
  navigate: Navigate;
  onProject: (project: Project) => void;
  onSync: () => void;
}) {
  const { t, intlLocale } = useI18n();

  const actions = [
    {
      title: "Collect data",
      detail: "Start a field encounter",
      Icon: ClipboardPlus,
      route: "health_outreach_encounter",
      color: "#047857",
      bg: "#E7F2E9",
    },
    {
      title: "Collection forms",
      detail: "Build & capture your way",
      Icon: FileSliders,
      route: "form_builder",
      color: "#5973A3",
      bg: "#EDF1FA",
    },
    {
      title: "Your projects",
      detail: "Programmes in motion",
      Icon: FolderOpen,
      route: "projects",
      color: "#A16A2A",
      bg: "#FBF0DE",
    },
    {
      title: "Sync records",
      detail: pending
        ? `${pending} in recent device records`
        : "Keep your work connected",
      Icon: CloudUpload,
      route: null,
      color: "#8670A3",
      bg: "#F2EDF8",
    },
  ] as const;
  return (
    <>
      <View style={{ gap: 7 }}>
        <Eyebrow>{t("YOUR FIELD WORKSPACE")}</Eyebrow>
        <Text style={d.greeting}>{t("Ready to make a difference?")}</Text>
        <Text style={d.date}>
          {new Date().toLocaleDateString(intlLocale, {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </Text>
      </View>
      <View style={d.hero}>
        <View style={d.art} pointerEvents="none">
          <FieldArt />
        </View>
        <View style={{ gap: 11, alignItems: "flex-start" }}>
          <View style={d.heroTag}>
            <Sparkles size={12} color="#DDE9BB" />
            <Text style={d.heroEyebrow}>{t("EVERY ENCOUNTER MATTERS")}</Text>
          </View>
          <Text style={d.heroTitle}>
            {t("Small actions.")}
            {"\n"}
            {t("Lasting impact.")}
          </Text>
          <Text style={d.heroBody}>
            {t("Be present for your community.")}
            {"\n"}
            {t("We’ll keep your fieldwork together.")}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigate("health_outreach_encounter")}
            style={({ pressed }) => [d.heroButton, pressed && { opacity: 0.8 }]}
          >
            <Text style={d.heroButtonText}>{t("Start an encounter")}</Text>
            <ArrowRight size={16} color="#123E31" />
          </Pressable>
        </View>
        <View style={d.heroFoot}>
          <ShieldCheck size={13} color="#A8C7AF" />
          <Text style={d.heroFootText}>
            {t("Encrypted on device · Ready for offline work")}
          </Text>
        </View>
      </View>
      <View style={d.actionGrid}>
        {actions.map(({ title, detail, Icon, route, color, bg }) => (
          <Pressable
            key={title}
            accessibilityRole="button"
            onPress={() => (route ? navigate(route) : onSync())}
            style={({ pressed }) => [
              d.quickAction,
              pressed && {
                transform: [{ scale: 0.97 }],
                backgroundColor: "#EDF4ED",
              },
            ]}
          >
            <View style={[d.actionIcon, { backgroundColor: bg }]}>
              <Icon size={21} color={color} />
            </View>
            <Text style={d.actionTitle}>{t(title)}</Text>
            <Text style={d.actionDetail}>{t(detail)}</Text>
          </Pressable>
        ))}
      </View>
      <View style={d.sectionHead}>
        <Text style={d.sectionTitle}>{t("Your work, at a glance")}</Text>
        <View style={d.liveDot}>
          <View
            style={[
              d.statusDot,
              { backgroundColor: online ? colors.green : "#AA7431" },
            ]}
          />
          <Text style={d.smallText}>
            {online ? t("Connected") : t("On device")}
          </Text>
        </View>
      </View>
      <Metrics
        items={[
          {
            label: "Assigned projects",
            value: String(projects.length),
            detail: hasMoreProjects
              ? "First 200 assignments"
              : "Your current assignments",
          },
          {
            label: "Confirmed encounters",
            value: String(confirmed),
            detail: "Latest 100 standard uploads",
          },
        ]}
      />
      <View style={d.sectionHead}>
        <Text style={d.sectionTitle}>{t("In the field")}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigate("projects")}
          style={d.textButton}
        >
          <Text style={d.link}>{t("All projects")}</Text>
          <ArrowRight size={14} color={colors.green} />
        </Pressable>
      </View>
      {projects.length ? (
        projects
          .slice(0, 3)
          .map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onPress={() => onProject(project)}
            />
          ))
      ) : (
        <EmptyState
          title={t("Your next chapter starts here")}
          body={t(
            "Create a project or join your team's programme to start collecting in the field.",
          )}
          action={
            <Action
              label={t("Create a project")}
              onPress={() => navigate("project_wizard")}
            />
          }
        />
      )}
      <Card>
        <View style={d.sectionHead}>
          <View style={{ gap: 4 }}>
            <Title>{t("Field activity")}</Title>
            <Body>{t("Recent standard encounter uploads")}</Body>
          </View>
          <View style={d.chartPill}>
            <Text style={d.smallText}>{t("6 MONTHS")}</Text>
          </View>
        </View>
        <Bars values={values} labels={labels} />
        <View style={d.sectionHead}>
          <Text style={d.smallText}>
            {t("Received month · UTC · latest 100 uploads")}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("Open insights")}
            onPress={() => navigate("insights_analysis_builder")}
            style={d.openArrow}
          >
            <ArrowUpRight size={17} color={colors.green} />
          </Pressable>
        </View>
      </Card>
    </>
  );
}
export const d = StyleSheet.create({
  eyebrow: { flexDirection: "row", alignItems: "center", gap: 7 },
  line: { width: 15, height: 2, backgroundColor: colors.green },
  eyebrowText: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.7,
    color: colors.green,
  },
  greeting: {
    fontSize: 27,
    fontWeight: "700",
    letterSpacing: -1,
    lineHeight: 33,
    color: colors.ink,
  },
  date: { color: colors.muted, fontSize: 12, lineHeight: 19 },
  hero: {
    backgroundColor: "#153B5B",
    borderRadius: 26,
    padding: 23,
    overflow: "hidden",
    gap: 21,
  },
  art: { position: "absolute", right: -29, top: 10, opacity: 0.75 },
  heroTag: { flexDirection: "row", alignItems: "center", gap: 6 },
  heroEyebrow: {
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1.4,
    color: "#D5E7D5",
  },
  heroTitle: {
    fontSize: 33,
    lineHeight: 38,
    fontWeight: "700",
    letterSpacing: -1.1,
    color: "#FAFCF3",
  },
  heroBody: { fontSize: 12, lineHeight: 19, color: "#C5D6E1" },
  heroButton: {
    backgroundColor: "#DEECB8",
    borderRadius: 11,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 5,
  },
  heroButtonText: { fontSize: 12, fontWeight: "700", color: "#123E31" },
  heroFoot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: "#365A73",
    paddingTop: 13,
  },
  heroFootText: {
    fontSize: 9,
    color: "#C2D1DE",
    flexShrink: 1,
    lineHeight: 15,
  },
  actionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickAction: {
    flexGrow: 1,
    flexBasis: "44%",
    backgroundColor: "white",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E6ECE5",
    padding: 17,
    gap: 6,
  },
  actionIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 7,
  },
  actionTitle: { fontSize: 13, fontWeight: "700", color: colors.ink },
  actionDetail: { fontSize: 10, lineHeight: 16, color: colors.muted },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.5,
    color: colors.ink,
    flexShrink: 1,
  },
  liveDot: { flexDirection: "row", alignItems: "center", gap: 5 },
  statusDot: { width: 5, height: 5, borderRadius: 3 },
  smallText: { fontSize: 9, lineHeight: 15, color: colors.muted },
  textButton: {
    flexDirection: "row",
    gap: 5,
    alignItems: "center",
    minHeight: 44,
  },
  link: { fontSize: 11, fontWeight: "600", color: colors.green },
  project: {
    borderRadius: 22,
    backgroundColor: "white",
    padding: 19,
    gap: 12,
    borderWidth: 1,
    borderColor: "#E4EBE5",
  },
  projectTop: { flexDirection: "row", gap: 10, alignItems: "center" },
  projectMark: {
    width: 43,
    height: 46,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EDF4EB",
  },
  projectCode: {
    fontSize: 9,
    letterSpacing: 0.7,
    fontWeight: "700",
    color: colors.muted,
  },
  projectProgramme: { fontSize: 11, color: colors.green, fontWeight: "600" },
  projectTitle: {
    fontSize: 19,
    lineHeight: 25,
    color: colors.ink,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  projectMeta: {
    fontSize: 12,
    lineHeight: 19,
    color: colors.muted,
    flexShrink: 1,
  },
  projectFooter: {
    borderTopWidth: 1,
    borderTopColor: "#EDF1EB",
    paddingTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  openArrow: {
    width: 31,
    height: 31,
    borderRadius: 10,
    backgroundColor: "#EDF4EB",
    alignItems: "center",
    justifyContent: "center",
  },
  chartPill: { padding: 8, borderRadius: 8, backgroundColor: "#F3F5F0" },
  feature: {
    borderRadius: 23,
    backgroundColor: "#153E35",
    padding: 23,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    overflow: "hidden",
  },
  featureTitle: {
    fontSize: 27,
    fontWeight: "700",
    lineHeight: 33,
    letterSpacing: -0.8,
    color: "#F7FAEE",
  },
  featureBody: { fontSize: 12, lineHeight: 20, color: "#BACEC0" },
  featureSymbol: {
    position: "absolute",
    right: 18,
    top: 23,
    opacity: 0.15,
    backgroundColor: "#2D5945",
    width: 58,
    height: 68,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "8deg" }],
  },
  emptyIcon: {
    backgroundColor: "#EAF3E9",
    borderRadius: 20,
    padding: 17,
    marginBottom: 3,
  },
  stepRail: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    paddingVertical: 6,
  },
  step: { alignItems: "center", gap: 6, minWidth: 34, flex: 1, minHeight: 54 },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: "#E9EFE9",
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: { fontSize: 8, color: colors.muted, maxWidth: 58 },
});
