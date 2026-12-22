import { useI18n } from "./i18n";
import { WorkspaceStatusNotice } from "./screens/WorkspaceModule";
import { ScreenScrollContext } from "./ScreenScrollContext";
import { Menu } from "lucide-react-native";
import { SideMenu } from "./SideMenu";
import { useReducedMotion } from "./intro/useReducedMotion";
import { Icon } from "./Icon";
import { SafeAreaView } from "react-native-safe-area-context";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useCentral } from "./CentralContext";
import { WorkspaceProvider, useWorkspace } from "./WorkspaceContext";
import { routes, tabs, type Navigate, type Route } from "./navigation";
import { Action, Body, Title, colors } from "./ui";
import {
  EncounterScreen,
  SettingsScreen,
  SignInScreen,
} from "./screens/FieldScreens";
import {
  HomeScreen,
  ProjectsScreen,
  ProjectDetailScreen,
  ProjectWizardScreen,
} from "./screens/ProgrammeScreens";
import {
  DataHubScreen,
  FormBuilderScreen,
  ImportWizardScreen,
  InsightsScreen,
} from "./screens/DataScreens";
import {
  DocumentsScreen,
  FinanceScreen,
  GovernanceScreen,
  LaboratoryScreen,
  MealScreen,
  MoreScreen,
  PeopleScreen,
  ResearchScreen,
  SupervisionScreen,
} from "./screens/OperationsScreens";
// One explicit registration for every migrated design; no HTML or remote assets at runtime.
export const screenRegistry: Record<
  Route,
  React.ComponentType<{ navigate: Navigate }>
> = {
  home_dashboard: HomeScreen,
  projects: ProjectsScreen,
  project_detail: ProjectDetailScreen,
  project_wizard: ProjectWizardScreen,
  data_hub: DataHubScreen,
  spreadsheet_import_wizard: ImportWizardScreen,
  form_builder: FormBuilderScreen,
  insights_analysis_builder: InsightsScreen,
  more_modules: MoreScreen,
  health_outreach_encounter: EncounterScreen,
  laboratory_queue: LaboratoryScreen,
  kumba_district_supervision: SupervisionScreen,
  meal_indicators: MealScreen,
  finance_grants: FinanceScreen,
  people_partners: PeopleScreen,
  document_library: DocumentsScreen,
  governance_safeguarding: GovernanceScreen,
  research_exports: ResearchScreen,
  settings_dictionaries: SettingsScreen,
  staff_sign_in: SignInScreen,
};
function Shell() {
  const { t, intlLocale } = useI18n();

  const c = useCentral(),
    p = useWorkspace();
  const [stack, setStack] = useState<Route[]>(["staff_sign_in"]);
  const [menuOpen, setMenuOpen] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const reducedMotion = useReducedMotion();
  const entrance = useRef(new Animated.Value(1)).current;
  const route = stack[stack.length - 1];
  useEffect(() => {
    entrance.setValue(reducedMotion ? 1 : 0);
    const animation = Animated.timing(entrance, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    });
    animation.start();
    return () => animation.stop();
  }, [route, reducedMotion]);
  useEffect(() => {
    if (!c.loading && c.session) setStack(["home_dashboard"]);
  }, [c.loading, !!c.session]);
  function navigate(next: Route) {
    setMenuOpen(false);
    setStack((old) =>
      old[old.length - 1] === next ? old : [...old.slice(-29), next],
    );
  }
  function back() {
    setStack((old) => (old.length > 1 ? old.slice(0, -1) : old));
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (menuOpen) {
        setMenuOpen(false);
        return true;
      }
      if (stack.length <= 1) return false;
      back();
      return true;
    });
    return () => sub.remove();
  }, [stack.length, menuOpen]);
  useEffect(() => {
    setMenuOpen(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [route]);
  const Screen = screenRegistry[route];
  const isAuth = route === "staff_sign_in";
  const tabRoute = route.startsWith("project_")
    ? "projects"
    : ["spreadsheet_import_wizard", "form_builder"].includes(route)
      ? "data_hub"
      : route === "home_dashboard" ||
          route === "projects" ||
          route === "data_hub" ||
          route === "insights_analysis_builder"
        ? route
        : "more_modules";
  if (c.loading)
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <Body>{t("Opening your workspace…")}</Body>
        </View>
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <View style={styles.frame}>
          {!isAuth && (
            <View style={styles.header}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("Open navigation menu")}
                accessibilityState={{ expanded: menuOpen }}
                onPress={() => setMenuOpen(true)}
                style={styles.menuButton}
              >
                <Menu size={23} color={colors.ink} />
              </Pressable>
              {/* <View style={styles.logoBox}>
                <Image
                  source={require("../assets/logo-green.png")}
                  resizeMode="contain"
                  accessibilityLabel="OPHEG"
                  style={{ width: 27, height: 31 }}
                />
              </View> */}
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.brand}>{t("OPHEG CENTRAL")}</Text>
                <Text numberOfLines={1} style={styles.headerTitle}>
                  {route === "project_detail"
                    ? p.selected?.name || t("Project")
                    : t(routes[route])}
                </Text>
              </View>
              <View
                style={[
                  styles.connection,
                  { backgroundColor: c.online ? "#E6F0E5" : "#FAEDD8" },
                ]}
              >
                <Text
                  style={{
                    color: c.online ? "#367252" : "#8A612E",
                    fontSize: 9,
                    fontWeight: "600",
                  }}
                >
                  {c.online ? t("● Online") : t("○ Offline")}
                </Text>
              </View>
            </View>
          )}
          {!isAuth && !c.session && (
            <View style={styles.preview}>
              <Action
                label={t("Sign in to your workspace")}
                onPress={() => navigate("staff_sign_in")}
              />
            </View>
          )}
          {!isAuth && c.session && !c.online && (
            <View style={styles.preview}>
              <Text style={styles.previewText}>
                {t("OFFLINE · Saved project snapshot")}{" "}
                {p.snapshot.generatedAt
                  ? new Date(p.snapshot.generatedAt).toLocaleString(intlLocale)
                  : t("unavailable")}
              </Text>
            </View>
          )}
          {!!p.pending && (
            <View style={styles.message}>
              <View style={{ flex: 1, gap: 8 }}>
                <Text style={{ color: colors.ink, fontSize: 12 }}>
                  {t(
                    "A workspace save needs confirmation. Your saved encounter queue is separate.",
                  )}
                </Text>
                <Action
                  label={t("Retry pending save")}
                  disabled={p.saving || !c.online}
                  onPress={() =>
                    void c.action(async () => {
                      await p.retryPending();
                      c.setMessage("Workspace save confirmed.");
                    })
                  }
                />
              </View>
            </View>
          )}
          {!!c.message && c.message !== p.error && (
            <View style={styles.message}>
              <Text
                accessibilityLiveRegion="polite"
                style={{
                  flex: 1,
                  color: colors.ink,
                  fontSize: 13,
                  lineHeight: 19,
                }}
              >
                {t(c.message)}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("Dismiss status")}
                onPress={() => c.setMessage("")}
                style={{ padding: 8 }}
              >
                <Text>✕</Text>
              </Pressable>
            </View>
          )}
          <ScrollView
            ref={scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <Animated.View
              style={{
                gap: 20,
                opacity: entrance,
                transform: [
                  {
                    translateY: entrance.interpolate({
                      inputRange: [0, 1],
                      outputRange: [10, 0],
                    }),
                  },
                ],
              }}
            >
              {stack.length > 1 && !isAuth && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("Go back")}
                  onPress={back}
                  style={styles.backLink}
                >
                  <View style={{ transform: [{ rotate: "180deg" }] }}>
                    <Icon name="chevron" color={colors.primary} size={16} />
                  </View>
                  <Text
                    style={{
                      color: colors.primary,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  >
                    {t("Back")}
                  </Text>
                </Pressable>
              )}
              {!isAuth && <WorkspaceStatusNotice />}
              <ScreenScrollContext.Provider
                value={() =>
                  requestAnimationFrame(() =>
                    scroll.current?.scrollTo({
                      y: 0,
                      animated: !reducedMotion,
                    }),
                  )
                }
              >
                <Screen key={route} navigate={navigate} />
              </ScreenScrollContext.Provider>
            </Animated.View>
          </ScrollView>
          {!isAuth && (
            <View accessibilityRole="tablist" style={styles.tabs}>
              {tabs.map((tab) => (
                <Pressable
                  key={tab.route}
                  accessibilityRole="tab"
                  accessibilityLabel={t(tab.label)}
                  accessibilityState={{ selected: tabRoute === tab.route }}
                  onPress={() => setStack([tab.route])}
                  style={styles.tab}
                >
                  <View
                    style={[
                      styles.tabIcon,
                      tabRoute === tab.route && { backgroundColor: "#E7EFFD" },
                    ]}
                  >
                    <Icon
                      name={tab.icon}
                      size={22}
                      color={
                        tabRoute === tab.route ? colors.primary : colors.muted
                      }
                    />
                  </View>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: tabRoute === tab.route ? "700" : "500",
                      color:
                        tabRoute === tab.route ? colors.primary : colors.muted,
                    }}
                  >
                    {t(tab.label)}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
      <SideMenu
        open={menuOpen && !isAuth}
        onClose={() => setMenuOpen(false)}
        navigate={navigate}
        route={route}
        signedIn={!!c.session}
        online={c.online}
      />
      <Modal
        visible={!!p.notice}
        transparent
        animationType="fade"
        onRequestClose={() => p.notify("")}
      >
        <View style={styles.overlay}>
          <View accessibilityViewIsModal style={styles.dialog}>
            <Title>{t("OPHEG Central")}</Title>
            <Body>{t(p.notice)}</Body>
            <Action label={t("Got it")} onPress={() => p.notify("")} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
export function CentralApp() {
  return (
    <WorkspaceProvider>
      <Shell />
    </WorkspaceProvider>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  frame: { flex: 1, width: "100%", maxWidth: 620, alignSelf: "center" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  header: {
    backgroundColor: "#F5F8F4",
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 16,
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
  },
  menuButton: {
    width: 36,
    minHeight: 44,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  backLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    minHeight: 36,
  },
  logoBox: {
    backgroundColor: "white",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#E0E8DF",
    width: 42,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: {
    fontSize: 8,
    color: "#74897A",
    letterSpacing: 1.5,
    fontWeight: "600",
  },
  headerTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  connection: { borderRadius: 20, paddingHorizontal: 9, paddingVertical: 7 },
  avatar: {
    backgroundColor: "#E1EBD9",
    borderWidth: 2,
    borderColor: "white",
    width: 36,
    height: 36,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  back: {
    minWidth: 22,
    transform: [{ rotate: "180deg" }],
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  content: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 30, gap: 20 },
  tabs: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#E6ECE4",
    borderRadius: 24,
    flexDirection: "row",
    marginHorizontal: 14,
    marginBottom: 8,
    paddingHorizontal: 6,
    paddingTop: 10,
    paddingBottom: 8,
    boxShadow: "0px 4px 20px rgba(16,47,59,0.06)",
  },
  tab: { flex: 1, alignItems: "center", gap: 4, minHeight: 52 },
  tabIcon: {
    width: 53,
    height: 32,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  preview: {
    backgroundColor: "#E8F1E6",
    paddingVertical: 7,
    paddingHorizontal: 20,
  },
  previewText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#526575",
    letterSpacing: 1,
  },
  message: {
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 8,
    backgroundColor: "#FFF7ED",
    flexDirection: "row",
    alignItems: "center",
  },
  overlay: {
    flex: 1,
    backgroundColor: "#172B3A88",
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  dialog: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 24,
    gap: 20,
    width: "100%",
    maxWidth: 400,
  },
});
