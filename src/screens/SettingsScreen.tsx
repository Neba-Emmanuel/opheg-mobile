import React, { useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import {
  BookOpen,
  Check,
  ChevronRight,
  Clock3,
  CloudUpload,
  Database,
  Globe2,
  History,
  Languages,
  LogOut,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Wifi,
  WifiOff,
  type LucideIcon,
} from "lucide-react-native";
import { BottomSheet } from "../BottomSheet";
import { apiUrl } from "../api";
import { useCentral } from "../CentralContext";
import { useReplayIntro } from "../intro/LaunchFlow";
import type { Navigate } from "../navigation";
import { Action, Badge, Body, Card, SearchBar, Title, colors, s } from "../ui";

type Panel =
  | "connection"
  | "language"
  | "regional"
  | "storage"
  | "dictionaries"
  | "access"
  | "audit"
  | "recent"
  | "signout";
const panelTitles: Record<Panel, string> = {
  connection: "Connection details",
  language: "Language",
  regional: "Region & reporting",
  storage: "Offline records & sync",
  dictionaries: "Shared dictionaries",
  access: "Roles & access",
  audit: "Audit & export trail",
  recent: "Recent encounters",
  signout: "Sign out safely",
};
type SettingsState = Pick<
  ReturnType<typeof useCentral>,
  | "session"
  | "online"
  | "rows"
  | "busy"
  | "db"
  | "syncNow"
  | "signOut"
  | "action"
>;

export function SettingsScreen({ navigate }: { navigate: Navigate }) {
  const central = useCentral();
  const replayIntro = useReplayIntro();
  return (
    <SettingsView
      central={central}
      navigate={navigate}
      replayIntro={replayIntro}
    />
  );
}

function SettingRow({
  icon: Icon,
  title,
  subtitle,
  onPress,
  danger = false,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: "#F0F5FC" },
      ]}
    >
      <View style={[styles.icon, danger && { backgroundColor: "#FFF0EE" }]}>
        <Icon
          size={20}
          color={danger ? colors.danger : colors.blue}
          accessible={false}
        />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[s.label, danger && { color: colors.danger }]}>
          {title}
        </Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      <ChevronRight size={17} color="#8A9CAF" accessible={false} />
    </Pressable>
  );
}
function Group({ children }: { children: React.ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}
function Divider() {
  return <View style={styles.divider} />;
}
function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 5 }}>
      <Text style={s.caption}>{label}</Text>
      <Text selectable style={styles.value}>
        {value}
      </Text>
    </View>
  );
}
function recordCode(payload: string) {
  try {
    const value = JSON.parse(payload)?.participantCode;
    return typeof value === "string" && value.trim()
      ? value
      : "Saved encounter";
  } catch {
    return "Saved encounter";
  }
}

export function SettingsView({
  central: c,
  navigate,
  replayIntro,
}: {
  central: SettingsState;
  navigate: Navigate;
  replayIntro: () => void;
}) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [operation, setOperation] = useState<"sync" | "signout" | null>(null);
  const running = useRef(false);
  const [feedback, setFeedback] = useState("");
  const [failed, setFailed] = useState(false);
  const [feedbackPanel, setFeedbackPanel] = useState<Panel | null>(null);
  const [query, setQuery] = useState("");
  const pending = c.rows.filter((r) => r.state === "pending").length;
  const review = c.rows.filter((r) => r.state === "review").length;
  const uploaded = c.rows.filter((r) => r.state === "synced").length;
  function open(next: Panel) {
    setFeedback("");
    setFailed(false);
    setQuery("");
    setPanel(next);
  }
  function close() {
    setPanel(null);
    setFeedback("");
  }
  async function run(kind: "sync" | "signout") {
    if (running.current || c.busy) return;
    running.current = true;
    setOperation(kind);
    setFeedback("");
    setFailed(false);
    setFeedbackPanel(kind === "sync" ? "storage" : "signout");
    try {
      await c.action(async () => {
        try {
          if (kind === "sync") {
            await c.syncNow();
            setFeedback(
              "Sync attempt complete. Open recent encounters to check individual record statuses.",
            );
          } else {
            await c.signOut();
            setPanel(null);
            navigate("staff_sign_in");
          }
        } catch (error) {
          setFailed(true);
          setFeedback(
            error instanceof Error
              ? error.message
              : "That didn’t complete. Please try again.",
          );
        }
      });
    } finally {
      running.current = false;
      setOperation(null);
    }
  }
  const recent = c.rows.filter((row) =>
    `${recordCode(row.payload)} ${row.id}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <View style={styles.profile}>
        <View style={styles.profileTop}>
          <View style={styles.avatar}>
            <Image
              source={require("../../assets/app-icon.png")}
              accessibilityLabel="OPHEG Central logo"
              resizeMode="contain"
              style={{ width: 54, height: 54 }}
            />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.eyebrow}>YOUR FIELD WORKSPACE</Text>
            <Text style={styles.name}>
              {c.session
                ? `Volunteer ${c.session.owner}`
                : "Welcome to Central"}
            </Text>
          </View>
        </View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <Badge
            label={c.session ? "Signed in" : "Signed out"}
            tone={c.session ? "green" : "neutral"}
          />
          <Text style={{ color: "#C6D6EB", fontSize: 12 }}>
            {c.session
              ? "Volunteer field access"
              : "Sign in to open your workspace"}
          </Text>
        </View>
        <View style={styles.heroLine} />
        <View
          style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}
        >
          <ShieldCheck size={17} color="#8EE1BC" />
          <Text
            style={{ color: "#D8E7F7", flex: 1, fontSize: 12, lineHeight: 19 }}
          >
            Built for the field. Your saved records stay on this device when you
            sign out.
          </Text>
        </View>
      </View>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionLabel}>OFFLINE & CONNECTION</Text>
        <ShieldCheck size={16} color={colors.green} />
      </View>
      <Card style={{ gap: 18 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={[styles.icon, { backgroundColor: "#E5F4EC" }]}>
            <CloudUpload size={23} color={colors.green} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Title>
              {c.session && c.db
                ? "Ready for the field"
                : "Your offline workspace"}
            </Title>
            <Text style={styles.subtitle}>
              {!c.session || !c.db
                ? "Sign in to open your saved workspace"
                : c.online
                  ? "Network available"
                  : "Offline · keep collecting"}
            </Text>
          </View>
        </View>
        <View style={styles.stats}>
          {[
            { label: "Pending", value: pending },
            { label: "Need review", value: review },
            { label: "Uploaded", value: uploaded },
          ].map((item) => (
            <View key={item.label} style={{ flex: 1, gap: 6 }}>
              <Text style={styles.statNumber}>{item.value}</Text>
              <Text style={styles.subtitle}>{item.label}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.note}>
          Counts reflect your latest {c.rows.length} saved encounters.
        </Text>
        <Action
          secondary
          label="Manage offline records"
          onPress={() => open("storage")}
        />
      </Card>
      <Group>
        <SettingRow
          icon={c.online ? Wifi : WifiOff}
          title="Connection"
          subtitle={
            c.online
              ? "Network available · view details"
              : "Offline · view details"
          }
          onPress={() => open("connection")}
        />
        <Divider />
        <SettingRow
          icon={History}
          title="Recent encounters"
          subtitle="Saved on this device"
          onPress={() => open("recent")}
        />
      </Group>

      <Text style={styles.sectionLabel}>PREFERENCES & GUIDANCE</Text>
      <Group>
        <SettingRow
          icon={Languages}
          title="Language"
          subtitle="English (EN)"
          onPress={() => open("language")}
        />
        <Divider />
        <SettingRow
          icon={Globe2}
          title="Region & reporting"
          subtitle="Africa/Douala · XAF"
          onPress={() => open("regional")}
        />
        <Divider />
        <SettingRow
          icon={BookOpen}
          title="Welcome tour"
          subtitle="Fieldwork, offline saving & sync"
          onPress={replayIntro}
        />
      </Group>
      <Text style={styles.sectionLabel}>WORKSPACE & ACCESS</Text>
      <Group>
        <SettingRow
          icon={SlidersHorizontal}
          title="Shared dictionaries"
          subtitle="Collection fields, tests & units"
          onPress={() => open("dictionaries")}
        />
        <Divider />
        <SettingRow
          icon={ShieldCheck}
          title="Roles & access"
          subtitle="Project membership and staff grants"
          onPress={() => open("access")}
        />
        <Divider />
        <SettingRow
          icon={Clock3}
          title="Audit & export trail"
          subtitle="How changes are recorded"
          onPress={() => open("audit")}
        />
      </Group>
      <Text style={styles.sectionLabel}>ACCOUNT</Text>
      <Group>
        <SettingRow
          icon={RefreshCw}
          title={
            c.session ? "Renew sign-in session" : "Sign in to collect data"
          }
          subtitle="Receive a one-time code by email"
          onPress={() => navigate("staff_sign_in")}
        />
        {c.session && (
          <>
            <Divider />
            <SettingRow
              icon={LogOut}
              title="Sign out"
              subtitle="Keep your saved fieldwork on this device"
              danger
              onPress={() => open("signout")}
            />
          </>
        )}
      </Group>
      <View style={styles.footer}>
        <ShieldCheck size={15} color={colors.green} />
        <Text style={styles.note}>
          OPHEG Central · For the love of humanity
        </Text>
      </View>

      <BottomSheet
        visible={panel !== null}
        title={panel ? panelTitles[panel] : "Settings"}
        onClose={close}
      >
        {panel === "connection" && (
          <>
            <Badge
              label={c.online ? "Network available" : "Offline"}
              tone={c.online ? "green" : "amber"}
            />
            <Body>
              {c.session
                ? "You’re signed in. Projects and encounter uploads use your OPHEG account."
                : "Sign in with your volunteer email to load projects and sync encounters."}
            </Body>
            <Info label="SERVICE ADDRESS" value={apiUrl} />
            <Body>
              Network availability does not confirm that the service is
              reachable. Record statuses show whether an upload was
              acknowledged.
            </Body>
          </>
        )}
        {panel === "language" && (
          <>
            <Body>English is the language currently available in Central.</Body>
            <View style={styles.selectedOption}>
              <Languages color={colors.blue} size={22} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={s.label}>English</Text>
                <Text style={styles.subtitle}>EN · Current app language</Text>
              </View>
              <Check size={21} color={colors.blue} />
            </View>
            <Body>
              French translation is planned. Additional language choices will
              appear here when available.
            </Body>
          </>
        )}
        {panel === "regional" && (
          <>
            <Body>Current reporting defaults for your workspace.</Body>
            <Info label="REPORTING TIMEZONE" value="Africa/Douala" />
            <Divider />
            <Info label="CURRENCY" value="Central African CFA franc · XAF" />
            <View style={s.banner}>
              <Body>
                Capture timestamps are stored in UTC. These reporting defaults
                are currently fixed.
              </Body>
            </View>
          </>
        )}
        {panel === "storage" && (
          <>
            <View style={styles.selectedOption}>
              <Database size={24} color={colors.green} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={s.label}>
                  {c.db
                    ? "Encrypted workspace open"
                    : "No secure workspace open"}
                </Text>
                <Text style={styles.subtitle}>
                  Local records are retained when you sign out.
                </Text>
              </View>
            </View>
            <Info
              label="LATEST SAVED ENCOUNTERS"
              value={`${pending} pending · ${review} need review · ${uploaded} uploaded`}
            />
            <Body>
              These counts cover the latest {c.rows.length} saved encounters on
              this account. Records are marked uploaded only after server
              acknowledgment.
            </Body>
            <Body>
              Central retries queued encounters when connectivity returns and
              while the app is active. Keep the app open to check progress.
              Records needing review require attention before they can upload.
            </Body>
            {!c.online && (
              <Body>
                You’re offline. Saved fieldwork stays on this device; reconnect
                to sync.
              </Body>
            )}
            <Action
              label={operation === "sync" ? "Syncing…" : "Sync now"}
              disabled={
                !c.session || !c.db || !c.online || c.busy || operation !== null
              }
              onPress={() => void run("sync")}
            />
            <Action
              secondary
              label="View recent encounters"
              disabled={operation !== null}
              onPress={() => open("recent")}
            />
          </>
        )}
        {panel === "recent" && (
          <>
            <Body>
              Your latest {c.rows.length} saved encounters on this device.
              Uploaded means the server acknowledged receipt.
            </Body>
            {!!c.rows.length && (
              <SearchBar
                label="Search recent encounters"
                placeholder="Search participant code or reference"
                value={query}
                onChangeText={setQuery}
              />
            )}
            {!recent.length && (
              <Body>
                {c.rows.length
                  ? "No encounters match your search."
                  : "No encounters saved in this workspace yet."}
              </Body>
            )}
            {recent.map((row) => (
              <View key={row.id} style={styles.record}>
                <View style={{ gap: 5 }}>
                  <Text style={s.label}>{recordCode(row.payload)}</Text>
                  <Text selectable style={styles.note}>
                    Reference {row.id.slice(0, 8)}
                  </Text>
                </View>
                <Badge
                  label={
                    row.state === "synced"
                      ? "Uploaded"
                      : row.state === "review"
                        ? "Needs review"
                        : "Pending upload"
                  }
                  tone={row.state === "synced" ? "green" : "amber"}
                />
              </View>
            ))}
          </>
        )}
        {panel === "dictionaries" && (
          <>
            <Body>
              Project form definitions describe the collection fields and units
              used by volunteers.
            </Body>
            <View style={s.banner}>
              <Body>
                A shared organisation-wide dictionary has not been configured.
              </Body>
            </View>
            <Action
              secondary
              label="Open collection forms"
              onPress={() => {
                close();
                navigate("form_builder");
              }}
            />
          </>
        )}
        {panel === "access" && (
          <>
            <Body>
              Access is checked by the backend for each request. Your project
              membership and any separate module grants determine what you can
              do.
            </Body>
            <Info
              label="ACTIVE VOLUNTEERS"
              value="Can create projects and collect in projects assigned for collection."
            />
            <Info
              label="PROJECT MEMBERSHIP"
              value="Viewer: read project data. Collector: collect field data. Manager: manage project work and assignments."
            />
            <Info
              label="RESTRICTED MODULES"
              value="Separate reader, editor or approver grants are required in addition to project membership."
            />
            <Action
              secondary
              label="Open people & assignments"
              onPress={() => {
                close();
                navigate("people_partners");
              }}
            />
          </>
        )}
        {panel === "audit" && (
          <>
            <Body>
              Project and record changes are versioned and recorded with the
              actor in the workspace audit log.
            </Body>
            <Info
              label="ENCOUNTER UPLOADS"
              value="Server acknowledgment confirms receipt. A network connection alone does not confirm an upload."
            />
            <Info
              label="RECORD CHANGES"
              value="Version checks help prevent overwriting a newer record."
            />
            <Body>
              This sheet explains record tracking. An audit browser and file
              export are not available here yet.
            </Body>
          </>
        )}
        {panel === "signout" && (
          <>
            <View style={styles.selectedOption}>
              <ShieldCheck size={24} color={colors.green} />
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Your fieldwork stays on this device</Text>
              </View>
            </View>
            <Body>
              Your current encounter draft will be saved before sign-out. Saved
              drafts and queued records remain encrypted. Sign in with the same
              volunteer account to resume them.
            </Body>
            <Body>
              In your latest {c.rows.length} encounters: {pending} pending
              upload; {review} needing review.
            </Body>
            <Action
              label={
                operation === "signout" ? "Signing out…" : "Sign out of Central"
              }
              disabled={c.busy || operation !== null}
              onPress={() => void run("signout")}
            />
            <Action
              secondary
              label="Stay signed in"
              disabled={operation !== null}
              onPress={close}
            />
          </>
        )}
        {!!feedback && feedbackPanel === panel && (
          <View
            accessibilityLiveRegion="polite"
            style={[
              s.banner,
              failed && {
                backgroundColor: "#FEF2F2",
                borderLeftColor: colors.danger,
              },
            ]}
          >
            <Text style={[s.body, failed && { color: colors.danger }]}>
              {feedback}
            </Text>
          </View>
        )}
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  profile: {
    backgroundColor: "#143655",
    borderRadius: 25,
    padding: 23,
    gap: 18,
    overflow: "hidden",
  },
  profileTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 19,
    backgroundColor: "#071F35",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#54759A",
  },
  eyebrow: {
    color: "#AAC9EF",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.7,
    lineHeight: 15,
  },
  name: {
    color: "white",
    fontSize: 23,
    lineHeight: 29,
    fontWeight: "700",
    letterSpacing: -0.7,
  },
  heroLine: { height: 1, backgroundColor: "#365571" },
  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionLabel: {
    color: "#728294",
    fontSize: 10,
    lineHeight: 16,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginTop: 4,
  },
  group: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#E1E8F0",
    backgroundColor: "white",
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    paddingHorizontal: 16,
    paddingVertical: 17,
    minHeight: 82,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#EDF3FE",
    alignItems: "center",
    justifyContent: "center",
  },
  divider: { height: 1, backgroundColor: "#E9EEF4", marginHorizontal: 18 },
  subtitle: { fontSize: 12, lineHeight: 18, color: "#708195" },
  stats: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 17,
    gap: 8,
    backgroundColor: "#F1F6FC",
  },
  statNumber: {
    color: colors.blue,
    fontSize: 26,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  note: { color: "#718294", fontSize: 11, lineHeight: 18 },
  footer: {
    flexDirection: "row",
    gap: 7,
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    paddingBottom: 8,
  },
  selectedOption: {
    backgroundColor: "#EFF5FD",
    borderRadius: 17,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#D7E4F7",
  },
  value: { color: colors.ink, fontSize: 14, lineHeight: 23 },
  record: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    padding: 16,
    gap: 12,
  },
});
