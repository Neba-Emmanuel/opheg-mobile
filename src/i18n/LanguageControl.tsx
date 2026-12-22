import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Check, Languages } from "lucide-react-native";
import { BottomSheet } from "../BottomSheet";
import { Body, colors, s } from "../ui";
import { useI18n } from "./index";

export function LanguageOptions() {
  const { language, changeLanguage, saving, error, t } = useI18n();
  return (
    <>
      <Body>
        {t(
          "Choose the app language. Your choice is saved on this device and works offline.",
        )}
      </Body>
      <View
        role="radiogroup"
        accessibilityLabel={t("App language")}
        style={{ gap: 10 }}
      >
        {(
          [
            { code: "en", label: "English", detail: "EN" },
            { code: "fr", label: "Français", detail: "FR" },
          ] as const
        ).map((option) => (
          <Pressable
            key={option.code}
            accessibilityRole="radio"
            aria-checked={language === option.code}
            accessibilityState={{
              checked: language === option.code,
              disabled: saving,
            }}
            disabled={saving}
            onPress={() => void changeLanguage(option.code)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 13,
              padding: 18,
              minHeight: 74,
              borderRadius: 17,
              borderWidth: 1,
              borderColor: language === option.code ? "#A9C5F5" : colors.border,
              backgroundColor: language === option.code ? "#EDF4FF" : "white",
            }}
          >
            <Languages size={22} color={colors.blue} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={s.label}>{option.label}</Text>
              <Text style={s.caption}>
                {option.detail}
                {language === option.code ? ` · ${t("Current language")}` : ""}
              </Text>
            </View>
            {language === option.code && (
              <Check size={21} color={colors.blue} />
            )}
          </Pressable>
        ))}
      </View>
      {saving && (
        <Text accessibilityLiveRegion="polite" style={s.body}>
          {t("Saving language…")}
        </Text>
      )}
      {!!error && (
        <Text
          accessibilityLiveRegion="polite"
          style={[s.body, { color: colors.danger }]}
        >
          {t(error)}
        </Text>
      )}
    </>
  );
}

export function LanguageButton() {
  const { language, t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("Choose app language")}
        onPress={() => setOpen(true)}
        style={{
          minHeight: 44,
          paddingHorizontal: 12,
          gap: 7,
          borderRadius: 22,
          backgroundColor: "#EAF0FA",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Languages size={17} color={colors.blue} />
        <Text style={[s.label, { color: colors.blue }]}>
          {language === "fr" ? "FR" : "EN"}
        </Text>
      </Pressable>
      <BottomSheet
        visible={open}
        title={t("App language")}
        onClose={() => setOpen(false)}
      >
        <LanguageOptions />
      </BottomSheet>
    </>
  );
}
