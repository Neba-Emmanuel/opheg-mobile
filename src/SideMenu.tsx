import { useI18n } from "./i18n";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  X,
  ArrowUpRight,
  House,
  FolderKanban,
  Database,
  FileSliders,
  ChartColumn,
  HeartPulse,
  FlaskConical,
  ClipboardCheck,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react-native";
import { colors } from "./ui";
import type { Navigate, Route } from "./navigation";
import { useReducedMotion } from "./intro/useReducedMotion";
const groups: {
  title: string;
  items: { route: Route; label: string; icon: LucideIcon }[];
}[] = [
  {
    title: "WORKSPACE",
    items: [
      { route: "home_dashboard", label: "Overview", icon: House },
      { route: "projects", label: "Projects & programmes", icon: FolderKanban },
      { route: "data_hub", label: "Data workspace", icon: Database },
      { route: "form_builder", label: "Collection forms", icon: FileSliders },
      {
        route: "insights_analysis_builder",
        label: "Insights",
        icon: ChartColumn,
      },
    ],
  },
  {
    title: "IN THE FIELD",
    items: [
      {
        route: "health_outreach_encounter",
        label: "Field encounter",
        icon: HeartPulse,
      },
      {
        route: "laboratory_queue",
        label: "Laboratory register",
        icon: FlaskConical,
      },
      {
        route: "kumba_district_supervision",
        label: "District supervision",
        icon: ClipboardCheck,
      },
    ],
  },
  {
    title: "YOUR ACCOUNT",
    items: [
      { route: "settings_dictionaries", label: "Settings", icon: Settings },
    ],
  },
];
export function SideMenu({
  open,
  onClose,
  navigate,
  route,
  signedIn,
  online,
}: {
  open: boolean;
  onClose: () => void;
  navigate: Navigate;
  route: Route;
  signedIn: boolean;
  online: boolean;
}) {
  const { t } = useI18n();

  const reducedMotion = useReducedMotion();
  // Read the presenting screen's insets. iOS transparent modals can report zero
  // native safe-area padding inside their own presentation surface.
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!open) return;
    slide.setValue(reducedMotion ? 1 : 0);
    const animation = Animated.timing(slide, {
      toValue: 1,
      duration: 270,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    });
    animation.start();
    return () => animation.stop();
  }, [open, reducedMotion]);
  function choose(next: Route) {
    onClose();
    navigate(next);
  }
  return (
    <Modal
      visible={open}
      transparent
      animationType={reducedMotion ? "none" : "fade"}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={m.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("Close navigation menu")}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View
          accessibilityViewIsModal
          style={[
            m.panel,
            {
              transform: [
                {
                  translateX: slide.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-320, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View
            style={{
              flex: 1,
              paddingTop: insets.top,
              paddingBottom: insets.bottom,
            }}
          >
            <View style={m.top}>
              <Image
                source={require("../assets/logo-full.png")}
                accessibilityLabel={t("Optimum Health Global")}
                resizeMode="contain"
                style={{ width: 143, height: 60 }}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("Close menu")}
                onPress={onClose}
                style={m.close}
              >
                <X size={20} color={colors.ink} />
              </Pressable>
            </View>
            <View style={m.identity}>
              <View style={m.mark}>
                <ShieldCheck size={22} color={colors.green} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={m.identityTitle}>{t("Your field companion")}</Text>
                <Text style={m.small}>
                  {signedIn
                    ? t("Your volunteer workspace")
                    : t("Sign in to get connected")}
                </Text>
              </View>
            </View>
            <ScrollView
              contentContainerStyle={{
                paddingHorizontal: 18,
                paddingBottom: 20,
                gap: 21,
              }}
              showsVerticalScrollIndicator={false}
            >
              {groups.map((group) => (
                <View key={group.title} style={{ gap: 5 }}>
                  <Text style={m.section}>{t(group.title)}</Text>
                  {group.items.map(({ route: next, label, icon: Glyph }) => (
                    <Pressable
                      key={next}
                      accessibilityRole="button"
                      accessibilityState={{ selected: route === next }}
                      onPress={() => choose(next)}
                      style={({ pressed }) => [
                        m.item,
                        route === next && m.active,
                        pressed && { opacity: 0.65 },
                      ]}
                    >
                      <Glyph
                        size={19}
                        color={route === next ? colors.primary : "#678090"}
                      />
                      <Text
                        style={[
                          m.itemLabel,
                          route === next && {
                            color: colors.primary,
                            fontWeight: "700",
                          },
                        ]}
                      >
                        {t(label)}
                      </Text>
                      {route === next && <View style={m.dot} />}
                    </Pressable>
                  ))}
                </View>
              ))}
              <Pressable
                accessibilityRole="button"
                onPress={() => choose("more_modules")}
                style={m.more}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.green,
                    fontWeight: "600",
                  }}
                >
                  {t("Explore all modules")}
                </Text>
                <ArrowUpRight size={16} color={colors.green} />
              </Pressable>
            </ScrollView>
            <View style={m.footer}>
              <View
                style={[
                  m.dot,
                  { backgroundColor: online ? colors.green : "#A97735" },
                ]}
              />
              <Text style={m.small}>
                {online
                  ? t("Network available")
                  : t("Offline · your saved work stays on device")}
              </Text>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
const m = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(11,30,51,0.45)" },
  panel: {
    width: "86%",
    maxWidth: 325,
    height: "100%",
    backgroundColor: "#FBFCFA",
    borderTopRightRadius: 28,
    borderBottomRightRadius: 28,
    overflow: "hidden",
    boxShadow: "8px 0 40px rgba(8,35,60,0.15)",
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 22,
    paddingTop: 15,
    paddingBottom: 14,
  },
  close: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  identity: {
    marginHorizontal: 18,
    marginBottom: 23,
    padding: 15,
    borderRadius: 17,
    backgroundColor: "#EDF4FA",
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  mark: {
    width: 41,
    height: 45,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#DFEDE5",
    borderRadius: 13,
  },
  identityTitle: { fontSize: 13, fontWeight: "700", color: colors.ink },
  small: { fontSize: 10, lineHeight: 16, color: "#6A7C87", flexShrink: 1 },
  section: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.5,
    color: "#8A9BA4",
    marginLeft: 14,
    marginBottom: 5,
  },
  item: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  active: { backgroundColor: "#E8F0FC" },
  itemLabel: { fontSize: 13, color: "#355064", flex: 1, lineHeight: 20 },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  more: {
    padding: 15,
    borderRadius: 13,
    backgroundColor: "#EAF3EB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  footer: {
    paddingHorizontal: 25,
    paddingVertical: 17,
    borderTopWidth: 1,
    borderTopColor: "#E5ECEC",
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
});
