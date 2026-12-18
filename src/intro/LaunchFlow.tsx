import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Platform, StatusBar, StyleSheet, View } from "react-native";
import { useAssets } from "expo-asset";
import * as NativeSplash from "expo-splash-screen";
import { useCentral } from "../CentralContext";
import { hasCompletedIntro, rememberIntro } from "./preferences";
import { useReducedMotion } from "./useReducedMotion";
import { SplashView, launchBackground } from "./SplashView";
import { OnboardingScreen } from "./OnboardingScreen";
// Hold the native launch image until our first branded frame is laid out.
if (Platform.OS !== "web") {
  void NativeSplash.preventAutoHideAsync().catch(() => {});
  NativeSplash.setOptions({ duration: 250, fade: true });
}
const IntroContext = createContext<() => void>(() => {});
export function useReplayIntro() {
  return useContext(IntroContext);
}
export function LaunchFlow({ children }: { children: React.ReactNode }) {
  const c = useCentral(),
    reducedMotion = useReducedMotion();
  const [stage, setStage] = useState<"splash" | "intro" | "app">("splash");
  const [completed, setCompleted] = useState<boolean | null>(null),
    [entered, setEntered] = useState(false);
  const [laidOut, setLaidOut] = useState(false),
    [revealed, setRevealed] = useState(false),
    [finished, setFinished] = useState(false),
    [completing, setCompleting] = useState(false);
  const finishing = useRef(false);
  const [assets, assetError] = useAssets([
    require("../../assets/logo.png"),
    require("../../assets/logo-full.png"),
    require("../../assets/logo-green.png"),
  ]);
  useEffect(() => {
    let active = true;
    void hasCompletedIntro()
      .then((value) => {
        if (active) setCompleted(value);
      })
      .catch(() => {
        if (active) setCompleted(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!laidOut || (!assets && !assetError)) return;
    let active = true;
    const reveal = async () => {
      if (Platform.OS !== "web") {
        NativeSplash.setOptions({
          duration: reducedMotion ? 0 : 250,
          fade: !reducedMotion,
        });
        await NativeSplash.hideAsync().catch(() => {});
      }
      if (active) setRevealed(true);
    };
    void reveal();
    return () => {
      active = false;
    };
  }, [laidOut, assets, assetError, reducedMotion]);
  useEffect(() => {
    if (stage !== "splash" || !finished || completed === null || c.loading)
      return;
    if (completed || c.session) {
      setEntered(true);
      setStage("app");
    } else setStage("intro");
  }, [stage, finished, completed, c.loading, c.session]);
  const onFinished = useCallback(() => setFinished(true), []);
  const replay = useCallback(() => setStage("intro"), []);
  async function complete() {
    if (finishing.current) return;
    finishing.current = true;
    setCompleting(true);
    // A preference write failure must not block access to the volunteer workspace.
    try {
      await rememberIntro();
    } catch {
      /* The tour can reappear next launch if storage is unavailable. */
    }
    setCompleted(true);
    setEntered(true);
    setStage("app");
    setCompleting(false);
    finishing.current = false;
  }
  return (
    <IntroContext.Provider value={replay}>
      <View style={styles.root} onLayout={() => setLaidOut(true)}>
        {entered && (
          <View
            style={[styles.app, stage !== "app" && { display: "none" }]}
            accessibilityElementsHidden={stage !== "app"}
            importantForAccessibility={
              stage === "app" ? "auto" : "no-hide-descendants"
            }
          >
            {children}
          </View>
        )}
        {stage !== "app" && (
          <View style={StyleSheet.absoluteFill}>
            <StatusBar
              barStyle={stage === "splash" ? "light-content" : "dark-content"}
            />
            {stage === "splash" ? (
              <SplashView
                revealed={revealed}
                reducedMotion={reducedMotion}
                onFinished={onFinished}
              />
            ) : (
              <OnboardingScreen
                onComplete={() => void complete()}
                reducedMotion={reducedMotion}
                completing={completing}
                replaying={entered}
              />
            )}
          </View>
        )}
      </View>
    </IntroContext.Provider>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: launchBackground },
  app: { flex: 1 },
});
