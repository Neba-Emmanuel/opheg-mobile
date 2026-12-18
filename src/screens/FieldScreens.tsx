import { Eyebrow } from "../WorkspaceDesign";
import React, { useEffect, useState } from "react";
import { Image, Linking, Platform, Text, View } from "react-native";
import { useCentral } from "../CentralContext";
import { Action, Body, Card, Field, Title, s, colors } from "../ui";
import type { Navigate } from "../navigation";
export function SignInScreen({ navigate }: { navigate: Navigate }) {
  const c = useCentral();
  const [email, setEmail] = useState(""),
    [code, setCode] = useState("");
  const [challenge, setChallenge] = useState<{
    challengeId: string;
    email: string;
    resendAt: number;
    expiresAt: number;
  } | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!challenge) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [challenge]);
  const resendIn = challenge
    ? Math.max(0, Math.ceil((challenge.resendAt - now) / 1000))
    : 0;
  const expired = !!challenge && now >= challenge.expiresAt;
  async function sendCode() {
    const address = challenge?.email || email.trim().toLowerCase();
    const result = await c.requestCode(address);
    const sentAt = Date.now();
    setNow(sentAt);
    setChallenge({
      challengeId: result.challengeId,
      email: address,
      resendAt: sentAt + 60000,
      expiresAt: sentAt + 600000,
    });
    setCode("");
  }
  return (
    <>
      <View
        style={{
          alignItems: "flex-start",
          gap: 17,
          paddingTop: 12,
          paddingBottom: 8,
        }}
      >
        <Image
          source={require("../../assets/logo-full.png")}
          accessibilityLabel="Optimum Health Global"
          resizeMode="contain"
          style={{ width: 142, height: 62, marginBottom: 12 }}
        />
        <Eyebrow>MADE FOR PEOPLE. BUILT FOR THE FIELD.</Eyebrow>
        <Text
          style={{
            fontSize: 38,
            lineHeight: 43,
            letterSpacing: -1.6,
            fontWeight: "700",
            color: colors.ink,
          }}
        >
          Welcome back.{"\n"}Let’s make an impact.
        </Text>
        <Body>Your community needs you. Your workspace is ready.</Body>
      </View>
      <Card>
        <View style={{ gap: 6 }}>
          <Text style={s.caption}>YOUR VOLUNTEER WORKSPACE</Text>
          <Title>
            {challenge
              ? "Check your email"
              : c.session
                ? "Renew your session"
                : "Sign in securely"}
          </Title>
          <Body>
            {challenge
              ? `Enter the six-digit code sent to ${challenge.email}.`
              : "We’ll email you a one-time code. No password to remember."}
          </Body>
        </View>
        {!challenge ? (
          <>
            <Field
              label="Volunteer email"
              placeholder="name@example.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              editable={!c.busy}
              maxLength={160}
            />
            <Action
              label={c.busy ? "Sending code…" : "Email me a code"}
              disabled={
                Platform.OS === "web" ||
                c.busy ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
              }
              onPress={() => void c.action(sendCode)}
            />
          </>
        ) : (
          <>
            <Field
              label="Six-digit sign-in code"
              placeholder="000000"
              value={code}
              onChangeText={(value) =>
                setCode(value.replace(/[^0-9]/g, "").slice(0, 6))
              }
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              autoCorrect={false}
              autoCapitalize="none"
              maxLength={6}
              editable={!c.busy}
              style={{
                textAlign: "center",
                fontSize: 28,
                letterSpacing: 8,
                fontWeight: "700",
                fontVariant: ["tabular-nums"],
              }}
            />
            <Body>
              {expired
                ? "This code has expired. Request a new one below."
                : "Your code expires after 10 minutes and works once."}
            </Body>
            <Action
              label={c.busy ? "Verifying…" : "Verify code & sign in"}
              disabled={
                Platform.OS === "web" || c.busy || code.length !== 6 || expired
              }
              onPress={() =>
                void c.action(async () => {
                  await c.loginWithCode(
                    challenge.email,
                    challenge.challengeId,
                    code,
                  );
                  setCode("");
                  setChallenge(null);
                  navigate("home_dashboard");
                })
              }
            />
            <Action
              secondary
              label={
                resendIn ? `Resend code in ${resendIn}s` : "Send a new code"
              }
              disabled={c.busy || resendIn > 0}
              onPress={() => void c.action(sendCode)}
            />
            <Action
              secondary
              label="Use a different email"
              disabled={c.busy}
              onPress={() => {
                setChallenge(null);
                setCode("");
                c.setMessage("");
              }}
            />
          </>
        )}
        <View style={s.banner}>
          <Body>
            {Platform.OS === "web"
              ? "Secure field sign-in is available in the Android and iOS app."
              : "Use the email on your existing volunteer record. Check spam if your code hasn’t arrived. Sign-in requires a connection."}
          </Body>
        </View>
      </Card>
      <Text style={[s.caption, { textAlign: "center" }]}>
        English · Africa/Douala
      </Text>
      <Action
        label="Visit OPHEG website ↗"
        secondary
        onPress={() => void Linking.openURL("https://opheg.com")}
      />
    </>
  );
}
export { EncounterScreen } from "../encounter/EncounterScreen";
export { SettingsScreen } from "./SettingsScreen";
