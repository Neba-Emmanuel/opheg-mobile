import { useI18n } from "../i18n";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  AppState,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  ArrowUpRight,
  Check,
  CheckCheck,
  Cloud,
  CloudUpload,
  FileCheck2,
  HeartPulse,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  Smartphone,
  WifiOff,
} from "lucide-react-native";
import Svg, { Circle, Path } from "react-native-svg";
export function OnboardingArt({
  page,
  size,
  reducedMotion,
}: {
  page: number;
  size: number;
  reducedMotion: boolean;
}) {
  const { t } = useI18n();

  const drift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reducedMotion) {
      drift.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== "web",
        }),
      ]),
    );
    if (AppState.currentState === "active" || Platform.OS === "web")
      loop.start();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") loop.start();
      else loop.stop();
    });
    return () => {
      loop.stop();
      subscription.remove();
    };
  }, [drift, reducedMotion]);
  const lift = drift.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{ width: size, height: size * 0.91, alignSelf: "center" }}
    >
      <View style={[styles.canvas, { transform: [{ scale: size / 340 }] }]}>
        <View style={styles.halo} />
        <View style={styles.innerHalo} />
        <Svg width={340} height={310} style={StyleSheet.absoluteFill}>
          <Path
            d="M 25 232 C 10 95 111 50 190 66 S 330 109 312 207"
            fill="none"
            stroke="#B5DAD0"
            strokeWidth="1.5"
            strokeDasharray="5 7"
          />
          <Circle cx="31" cy="171" r="4" fill="#14A383" />
          <Circle cx="307" cy="154" r="5" fill="#175CD3" />
          <Circle cx="271" cy="49" r="3" fill="#74B2B3" />
          <Circle cx="91" cy="280" r="3" fill="#74B2B3" />
        </Svg>
        {page === 0 ? (
          <>
            <Animated.View
              style={[
                styles.phone,
                { transform: [{ translateY: lift }, { rotate: "-5deg" }] },
              ]}
            >
              <View style={styles.notch} />
              <View style={styles.phoneHeader}>
                <HeartPulse size={16} color="white" />
                <Text style={styles.phoneHeaderText}>
                  {t("Field encounter")}
                </Text>
              </View>
              <View style={styles.phoneBody}>
                <View style={styles.avatar}>
                  <Text
                    style={{
                      color: "#047857",
                      fontSize: 15,
                      fontWeight: "700",
                    }}
                  >
                    P
                  </Text>
                </View>
                <Text style={styles.recordTitle}>{t("A new connection.")}</Text>
                <Text style={styles.smallText}>
                  {t("One community at a time.")}
                </Text>
                <View style={styles.divider} />
                <View style={styles.formLine} />
                <View style={[styles.formLine, { width: "65%" }]} />
                <View style={styles.vitals}>
                  <HeartPulse color="#047857" size={18} />
                  <Text style={styles.vitalsText}>
                    {t("Health & outreach")}
                  </Text>
                </View>
                <View style={styles.phoneButton}>
                  <Text style={styles.phoneButtonText}>
                    {t("Start encounter")}
                  </Text>
                  <ArrowUpRight size={14} color="white" />
                </View>
              </View>
            </Animated.View>
            <View
              style={[
                styles.floating,
                { left: 7, top: 73, transform: [{ rotate: "-7deg" }] },
              ]}
            >
              <View style={styles.tinyIcon}>
                <MapPin size={18} color="#047857" />
              </View>
              <View>
                <Text style={styles.floatTitle}>
                  {t("Closer to community")}
                </Text>
                <Text style={styles.smallText}>
                  {t("Where your work matters")}
                </Text>
              </View>
            </View>
            <Animated.View
              style={[
                styles.medallion,
                { right: 15, bottom: 29, transform: [{ translateY: lift }] },
              ]}
            >
              <HeartPulse size={30} strokeWidth={1.6} color="#047857" />
            </Animated.View>
          </>
        ) : page === 1 ? (
          <>
            <View
              style={[
                styles.phone,
                { left: 73, top: 20, transform: [{ rotate: "4deg" }] },
              ]}
            >
              <View style={styles.notch} />
              <View style={styles.phoneHeader}>
                <LockKeyhole size={16} color="white" />
                <Text style={styles.phoneHeaderText}>
                  {t("Your field workspace")}
                </Text>
              </View>
              <View style={styles.phoneBody}>
                <View style={[styles.secureSeal]}>
                  <ShieldCheck size={36} color="#047857" strokeWidth={1.5} />
                </View>
                <Text style={[styles.recordTitle, { textAlign: "center" }]}>
                  {t("Saved. Right here.")}
                </Text>
                <Text style={[styles.smallText, { textAlign: "center" }]}>
                  {t("On your device")}
                </Text>
                <View style={styles.divider} />
                {["Encounter notes", "Vital observations"].map((label) => (
                  <View style={styles.savedRow} key={label}>
                    <FileCheck2 size={15} color="#047857" />
                    <Text style={styles.smallText}>{t(label)}</Text>
                    <Check size={13} color="#047857" />
                  </View>
                ))}
              </View>
            </View>
            <View style={[styles.floating, { right: 1, top: 52 }]}>
              <WifiOff size={17} color="#526575" />
              <Text style={styles.floatTitle}>
                {t("No signal? Keep going.")}
              </Text>
            </View>
            <Animated.View
              style={[
                styles.floating,
                {
                  left: 14,
                  bottom: 24,
                  transform: [{ translateY: lift }, { rotate: "-4deg" }],
                },
              ]}
            >
              <View style={styles.checkCircle}>
                <Check size={18} color="white" />
              </View>
              <View>
                <Text style={styles.floatTitle}>
                  {t("Draft saved on device")}
                </Text>
                <Text style={styles.smallText}>{t("Ready when you are")}</Text>
              </View>
              <LockKeyhole size={14} color="#047857" />
            </Animated.View>
          </>
        ) : (
          <>
            <Animated.View
              style={[styles.cloud, { transform: [{ translateY: lift }] }]}
            >
              <Cloud size={73} color="#047857" strokeWidth={1.3} />
              <View style={styles.cloudCheck}>
                <Check size={16} color="white" />
              </View>
            </Animated.View>
            <Svg width={340} height={310} style={StyleSheet.absoluteFill}>
              <Path
                d="M 170 129 L 170 196"
                fill="none"
                stroke="#14A383"
                strokeWidth="2"
                strokeDasharray="4 5"
              />
              <Path
                d="M 163 144 L 170 137 L 177 144"
                fill="none"
                stroke="#14A383"
                strokeWidth="2"
              />
            </Svg>
            <View style={styles.syncCard}>
              <View style={styles.syncCardHeader}>
                <View style={styles.tinyIcon}>
                  <Smartphone size={20} color="#047857" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordTitle}>{t("Your fieldwork")}</Text>
                  <Text style={styles.smallText}>
                    {t("Every saved encounter counts")}
                  </Text>
                </View>
              </View>
              <View style={styles.divider} />
              <View style={styles.syncRow}>
                <FileCheck2 size={18} color="#175CD3" />
                <Text style={styles.floatTitle}>{t("Encounter uploaded")}</Text>
                <CheckCheck size={19} color="#047857" />
              </View>
              <View style={styles.syncRow}>
                <FileCheck2 size={18} color="#175CD3" />
                <Text style={styles.floatTitle}>{t("Server confirmed")}</Text>
                <CheckCheck size={19} color="#047857" />
              </View>
            </View>
            <Animated.View
              style={[
                styles.floating,
                {
                  right: 0,
                  top: 58,
                  transform: [{ translateY: lift }, { rotate: "5deg" }],
                },
              ]}
            >
              <CloudUpload size={17} color="#047857" />
              <Text style={styles.floatTitle}>{t("Back in sync")}</Text>
            </Animated.View>
          </>
        )}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  canvas: {
    width: 340,
    height: 310,
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -155,
    marginLeft: -170,
  },
  halo: {
    position: "absolute",
    width: 275,
    height: 275,
    borderRadius: 140,
    top: 16,
    left: 33,
    backgroundColor: "#E0F2E9",
  },
  innerHalo: {
    position: "absolute",
    width: 217,
    height: 217,
    borderRadius: 110,
    top: 45,
    left: 62,
    borderWidth: 1,
    borderColor: "#CAE4D8",
  },
  phone: {
    position: "absolute",
    width: 183,
    height: 259,
    borderRadius: 24,
    borderWidth: 5,
    borderColor: "#173B4A",
    backgroundColor: "white",
    left: 84,
    top: 24,
    overflow: "hidden",
    boxShadow: "0px 14px 24px rgba(7,31,53,0.12)",
  },
  notch: {
    width: 56,
    height: 7,
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
    backgroundColor: "#173B4A",
    alignSelf: "center",
  },
  phoneHeader: {
    backgroundColor: "#175CD3",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    padding: 12,
    marginTop: 6,
  },
  phoneHeaderText: { fontSize: 10, fontWeight: "600", color: "white" },
  phoneBody: { padding: 13, gap: 9 },
  avatar: {
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: "#E0F2E9",
    alignItems: "center",
    justifyContent: "center",
  },
  recordTitle: { fontSize: 12, fontWeight: "700", color: "#173B4A" },
  smallText: { fontSize: 9, color: "#68818A", lineHeight: 14 },
  divider: { height: 1, backgroundColor: "#E5EDE9", marginVertical: 2 },
  formLine: {
    height: 5,
    backgroundColor: "#E6EDEB",
    borderRadius: 5,
    width: "86%",
  },
  vitals: { flexDirection: "row", alignItems: "center", gap: 5 },
  vitalsText: { color: "#047857", fontSize: 9, fontWeight: "600" },
  phoneButton: {
    backgroundColor: "#047857",
    padding: 9,
    borderRadius: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  phoneButtonText: { color: "white", fontSize: 9, fontWeight: "600" },
  floating: {
    position: "absolute",
    backgroundColor: "white",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#DFEBE4",
    boxShadow: "0px 7px 18px rgba(7,31,53,0.07)",
  },
  floatTitle: { fontSize: 10, color: "#173B4A", fontWeight: "600" },
  tinyIcon: {
    width: 33,
    height: 33,
    borderRadius: 10,
    backgroundColor: "#E8F6EE",
    alignItems: "center",
    justifyContent: "center",
  },
  medallion: {
    position: "absolute",
    width: 65,
    height: 65,
    borderRadius: 23,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#DCEAE3",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0px 8px 20px rgba(7,31,53,0.08)",
  },
  secureSeal: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: "#E3F4EB",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginTop: 7,
  },
  savedRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 3,
    paddingVertical: 3,
  },
  checkCircle: {
    backgroundColor: "#047857",
    width: 29,
    height: 29,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  cloud: {
    position: "absolute",
    left: 119,
    top: 26,
    width: 102,
    height: 102,
    backgroundColor: "#F9FFFC",
    borderWidth: 1,
    borderColor: "#CEE8DA",
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  cloudCheck: {
    position: "absolute",
    right: 6,
    bottom: 13,
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: "#047857",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "white",
  },
  syncCard: {
    position: "absolute",
    top: 171,
    left: 47,
    width: 247,
    padding: 16,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#DCEAE3",
    backgroundColor: "white",
    gap: 10,
    boxShadow: "0px 12px 24px rgba(7,31,53,0.08)",
  },
  syncCardHeader: { flexDirection: "row", gap: 10, alignItems: "center" },
  syncRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 7,
  },
});
