import { useI18n } from "../i18n";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
const native = Platform.OS !== "web";
export const launchBackground = "#071F35";
export function SplashView({
  revealed,
  reducedMotion,
  onFinished,
}: {
  revealed: boolean;
  reducedMotion: boolean;
  onFinished: () => void;
}) {
  const { t } = useI18n();

  const entry = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const done = useRef(onFinished);
  done.current = onFinished;
  useEffect(() => {
    if (!revealed) return;
    entry.setValue(0);
    const sequence = Animated.sequence([
      Animated.timing(entry, {
        toValue: 1,
        duration: reducedMotion ? 0 : 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: native,
      }),
      Animated.delay(reducedMotion ? 350 : 1500),
    ]);
    sequence.start(({ finished }) => {
      if (finished) done.current();
    });
    return () => sequence.stop();
  }, [revealed, reducedMotion, entry]);
  useEffect(() => {
    if (!revealed || reducedMotion) {
      pulse.setValue(0);
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: native,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: native,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [revealed, reducedMotion, pulse]);
  return (
    <View
      style={styles.page}
      accessibilityLabel={t("OPHEG Central is opening")}
      accessibilityRole="progressbar"
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View
          style={[styles.orbit, { width: 620, height: 620, borderRadius: 310 }]}
        />
        <View
          style={[styles.orbit, { width: 450, height: 450, borderRadius: 225 }]}
        />
        <Animated.View
          style={[
            styles.glow,
            {
              opacity: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [0.3, 0.65],
              }),
              transform: [
                {
                  scale: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.12],
                  }),
                },
              ],
            },
          ]}
        />
      </View>
      <Animated.View
        style={[
          styles.brand,
          {
            opacity: entry,
            transform: [
              {
                translateY: entry.interpolate({
                  inputRange: [0, 1],
                  outputRange: [reducedMotion ? 0 : 18, 0],
                }),
              },
              {
                scale: entry.interpolate({
                  inputRange: [0, 1],
                  outputRange: [reducedMotion ? 1 : 0.94, 1],
                }),
              },
            ],
          },
        ]}
      >
        <Image
          source={require("../../assets/logo.png")}
          style={styles.mark}
          resizeMode="contain"
          accessibilityLabel={t("Optimum Health Global")}
        />
        <Text style={styles.eyebrow}>{t("OPTIMUM HEALTH GLOBAL")}</Text>
        <Text style={styles.title}>
          {t("CENTRAL")}
          <Text style={{ color: "#42D5AF" }}>.</Text>
        </Text>
        <View style={styles.line} />
        <Text style={styles.tagline}>{t("For The Love of Humanity")}</Text>
        {/* <View style={styles.line} /> */}
        <Text style={[styles.tagline, { color: "#42D5AF", marginTop: 8 }]}>
          {t("We are OPHEGMITE.")}
        </Text>
      </Animated.View>
      <View style={styles.footer}>
        <View style={styles.dot} />
        <Text style={styles.footerText}>{t("WITH YOU. IN THE FIELD.")}</Text>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: launchBackground,
    overflow: "hidden",
  },
  orbit: {
    position: "absolute",
    top: "50%",
    left: "50%",
    borderWidth: 1,
    borderColor: "#FFFFFF0A",
    transform: [{ translateX: "-50%" }, { translateY: "-50%" }],
  },
  glow: {
    position: "absolute",
    width: 290,
    height: 290,
    borderRadius: 145,
    backgroundColor: "#0C4A50",
    top: "50%",
    left: "50%",
    marginTop: -145,
    marginLeft: -145,
  },
  brand: { alignItems: "center", paddingHorizontal: 24 },
  mark: { width: 100, height: 112, marginBottom: 32 },
  eyebrow: {
    color: "#8BAFBF",
    fontSize: 10,
    letterSpacing: 3,
    fontWeight: "600",
  },
  title: {
    color: "white",
    fontSize: 44,
    fontWeight: "800",
    letterSpacing: 5,
    marginTop: 10,
  },
  line: {
    height: 2,
    width: 30,
    backgroundColor: "#42D5AF",
    marginVertical: 15,
  },
  tagline: { color: "#B8CBD6", fontSize: 15, letterSpacing: 0.3 },
  footer: {
    position: "absolute",
    bottom: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#42D5AF" },
  footerText: { color: "#89A8B9", fontSize: 9, letterSpacing: 2 },
});
