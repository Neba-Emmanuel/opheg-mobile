import { useI18n } from "../i18n";
import { LanguageButton } from "../i18n/LanguageControl";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, ArrowRight, Check, ShieldCheck } from "lucide-react-native";
import { OnboardingArt } from "./OnboardingArt";
const pages = [
  {
    tag: "BUILT FOR THE FIELD",
    title: "Care starts with\nshowing up.",
    body: "From your first conversation to the last encounter of the day, keep your fieldwork together in one place.",
    detail: "Your community. Your work. One workspace.",
  },
  {
    tag: "READY BEYOND THE SIGNAL",
    title: "Go further.\nWork offline.",
    body: "Save drafts and completed encounters securely on your phone, even when the connection drops.",
    detail: "Sign in online before your first field visit.",
  },
  {
    tag: "EVERY ENCOUNTER COUNTS",
    title: "Reconnect.\nWe’ll handle the sync.",
    body: "Open the app when you’re connected again. Saved encounters upload automatically, and you can see what’s been confirmed.",
    detail: "Keep the app open while pending records sync.",
  },
];
const native = Platform.OS !== "web";
export function OnboardingScreen({
  onComplete,
  reducedMotion,
  completing,
  replaying,
}: {
  onComplete: () => void;
  reducedMotion: boolean;
  completing: boolean;
  replaying: boolean;
}) {
  const { t } = useI18n();

  const [page, setPage] = useState(0),
    [animating, setAnimating] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current,
    offset = useRef(new Animated.Value(18)).current;
  const transition = useRef<Animated.CompositeAnimation | null>(null),
    locked = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const { width, height } = useWindowDimensions();
  const compact = height < 680;
  const artSize = Math.min(
    width - 48,
    height < 620 ? 180 : height < 720 ? 250 : 340,
    340,
  );
  useEffect(() => {
    locked.current = true;
    setAnimating(true);
    opacity.setValue(reducedMotion ? 1 : 0);
    offset.setValue(reducedMotion ? 0 : 18);
    scroll.current?.scrollTo({ y: 0, animated: false });
    const animation = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: reducedMotion ? 0 : 330,
        useNativeDriver: native,
      }),
      Animated.timing(offset, {
        toValue: 0,
        duration: reducedMotion ? 0 : 440,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: native,
      }),
    ]);
    transition.current = animation;
    animation.start(({ finished }) => {
      if (finished) {
        locked.current = false;
        setAnimating(false);
      }
    });
    return () => animation.stop();
  }, [page, reducedMotion, opacity, offset]);
  useEffect(() => () => transition.current?.stop(), []);
  function go(next: number) {
    if (
      next < 0 ||
      next >= pages.length ||
      next === page ||
      locked.current ||
      completing
    )
      return;
    locked.current = true;
    setAnimating(true);
    if (reducedMotion) {
      setPage(next);
      return;
    }
    const animation = Animated.timing(opacity, {
      toValue: 0,
      duration: 120,
      useNativeDriver: native,
    });
    transition.current = animation;
    animation.start(({ finished }) => {
      if (finished) setPage(next);
    });
  }
  const goRef = useRef(go);
  goRef.current = go;
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (page === 0) {
          // Consume Back during replay so the hidden workspace cannot navigate.
          if (replaying) {
            completeRef.current();
            return true;
          }
          return false;
        }
        goRef.current(page - 1);
        return true;
      },
    );
    return () => subscription.remove();
  }, [page, replaying]);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 25 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) > 55) goRef.current(page + (g.dx < 0 ? 1 : -1));
        },
      }),
    [page],
  );
  const content = pages[page];
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.page}>
        <View
          style={[
            styles.header,
            compact && { paddingTop: 8, paddingBottom: 0 },
          ]}
        >
          <Image
            source={require("../../assets/logo-full.png")}
            resizeMode="contain"
            style={[
              styles.logo,
              { maxWidth: "36%" },
              compact && { height: 44, width: 110 },
            ]}
            accessibilityLabel={t("Optimum Health Global")}
          />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <LanguageButton />
            <Pressable
              accessibilityRole="button"
              onPress={onComplete}
              disabled={completing}
              style={({ pressed }) => [
                styles.skip,
                pressed && { opacity: 0.5 },
              ]}
            >
              <Text style={styles.skipText}>{t("Skip intro")}</Text>
            </Pressable>
          </View>
        </View>
        <ScrollView
          ref={scroll}
          showsVerticalScrollIndicator={compact}
          contentContainerStyle={styles.content}
        >
          <Animated.View
            style={{ opacity, transform: [{ translateY: offset }] }}
          >
            <View {...pan.panHandlers}>
              <OnboardingArt
                key={page}
                page={page}
                size={artSize}
                reducedMotion={reducedMotion}
              />
            </View>
            <View style={[styles.copy, compact && { paddingTop: 8, gap: 12 }]}>
              <View style={styles.eyebrowRow}>
                <View style={styles.tinyLine} />
                <Text style={styles.eyebrow}>{t(content.tag)}</Text>
              </View>
              <Text
                accessibilityRole="header"
                accessibilityLiveRegion="polite"
                style={[
                  styles.title,
                  compact
                    ? { fontSize: 28, lineHeight: 34 }
                    : width < 360 && { fontSize: 30, lineHeight: 36 },
                ]}
              >
                {t(content.title)}
              </Text>
              <Text
                style={[
                  styles.body,
                  compact && { fontSize: 14, lineHeight: 22 },
                ]}
              >
                {t(content.body)}
              </Text>
              <View style={styles.detail}>
                <View style={styles.detailIcon}>
                  {page === 0 ? (
                    <Check color="#047857" size={13} strokeWidth={2.5} />
                  ) : (
                    <ShieldCheck color="#047857" size={14} />
                  )}
                </View>
                <Text style={styles.detailText}>{t(content.detail)}</Text>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
        <View style={styles.footer}>
          <View style={styles.progressRow}>
            <View style={styles.dots}>
              {pages.map((_, index) => (
                <Pressable
                  key={index}
                  accessibilityRole="button"
                  accessibilityLabel={t("Go to introduction page {v0}", {
                    v0: index + 1,
                  })}
                  accessibilityState={{
                    selected: page === index,
                    disabled: animating || completing,
                  }}
                  disabled={animating || completing}
                  onPress={() => go(index)}
                  style={styles.dotTarget}
                >
                  <View
                    style={[styles.dot, index === page && styles.activeDot]}
                  />
                </Pressable>
              ))}
            </View>
            <Text style={styles.step}>
              0{page + 1}
              <Text style={{ color: "#AFBEBB" }}> / 03</Text>
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: completing || animating }}
            disabled={completing || animating}
            onPress={() =>
              page === pages.length - 1 ? onComplete() : go(page + 1)
            }
            style={({ pressed }) => [
              styles.cta,
              pressed && {
                transform: [{ scale: 0.98 }],
                backgroundColor: "#035F47",
              },
              completing && { opacity: 0.65 },
            ]}
          >
            <Text style={styles.ctaText}>
              {completing
                ? t("Opening your workspace…")
                : page === pages.length - 1
                  ? t("Get started")
                  : t("Continue")}
            </Text>
            <ArrowRight color="white" size={20} />
          </Pressable>
          <View style={styles.bottomRow}>
            {page > 0 ? (
              <Pressable
                accessibilityRole="button"
                disabled={animating || completing}
                onPress={() => go(page - 1)}
                style={styles.back}
              >
                <ArrowLeft size={14} color="#526575" />
                <Text style={styles.backText}>{t("Back")}</Text>
              </Pressable>
            ) : (
              <View style={styles.back} />
            )}
            <Text style={styles.footerText}>
              {t("OPHEG CENTRAL · MADE FOR IMPACT")}
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAF7" },
  page: { flex: 1, maxWidth: 520, width: "100%", alignSelf: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 26,
    paddingTop: 15,
    paddingBottom: 8,
  },
  logo: { width: 125, height: 53 },
  skip: { minHeight: 44, justifyContent: "center", paddingHorizontal: 9 },
  skipText: { fontSize: 13, fontWeight: "500", color: "#526575" },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 26,
    paddingTop: 8,
    paddingBottom: 10,
  },
  copy: { gap: 16, paddingTop: 15 },
  eyebrowRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  tinyLine: {
    height: 2,
    width: 17,
    borderRadius: 2,
    backgroundColor: "#047857",
  },
  eyebrow: {
    fontSize: 9,
    letterSpacing: 1.8,
    color: "#047857",
    fontWeight: "700",
    flexShrink: 1,
  },
  title: {
    color: "#102F3B",
    fontSize: 35,
    lineHeight: 41,
    fontWeight: "700",
    letterSpacing: -1.2,
  },
  body: { color: "#526575", fontSize: 15, lineHeight: 24 },
  detail: { flexDirection: "row", gap: 7, alignItems: "center", marginTop: 1 },
  detailIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E5F2E9",
  },
  detailText: { flex: 1, fontSize: 11, color: "#56736A", lineHeight: 17 },
  footer: { paddingHorizontal: 26, paddingTop: 7, paddingBottom: 6, gap: 6 },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dots: { flexDirection: "row", alignItems: "center", gap: 2 },
  dotTarget: {
    minWidth: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: { width: 6, height: 6, borderRadius: 4, backgroundColor: "#CDDCD3" },
  activeDot: { width: 25, backgroundColor: "#047857" },
  step: {
    fontSize: 11,
    color: "#173B4A",
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
    letterSpacing: 1,
  },
  cta: {
    minHeight: 56,
    paddingHorizontal: 22,
    paddingVertical: 17,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#047857",
    boxShadow: "0px 6px 14px rgba(4,120,87,0.12)",
  },
  ctaText: { fontSize: 15, fontWeight: "600", color: "white", flexShrink: 1 },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 42,
  },
  back: {
    minWidth: 53,
    minHeight: 44,
    gap: 5,
    flexDirection: "row",
    alignItems: "center",
  },
  backText: { fontSize: 12, color: "#526575" },
  footerText: { fontSize: 8, color: "#80928B", letterSpacing: 1 },
});
