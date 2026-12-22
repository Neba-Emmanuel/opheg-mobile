import { useI18n } from "./i18n";
import React, { useState } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";
import { Check, ChevronDown, FolderOpen } from "lucide-react-native";
import { BottomSheet } from "./BottomSheet";
import { Body, colors, s, SearchBar } from "./ui";
import type { Project } from "./workspace.types";

export function ProjectSelect({
  projects,
  value,
  onChange,
  disabled = false,
}: {
  projects: Project[];
  value?: string;
  onChange: (project: Project) => void;
  disabled?: boolean;
}) {
  const { t, tn } = useI18n();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = projects.find((p) => p.id === value);
  const matches = projects.filter((p) =>
    `${p.name} ${p.code} ${p.geography}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  function close() {
    Keyboard.dismiss();
    setOpen(false);
  }
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          selected
            ? t("Change project, {v0}", { v0: selected.name })
            : t("Choose a project")
        }
        accessibilityState={{ disabled, expanded: open }}
        disabled={disabled}
        onPress={() => {
          Keyboard.dismiss();
          setQuery("");
          setOpen(true);
        }}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          padding: 16,
          minHeight: 76,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: "#D5E0EE",
          backgroundColor: pressed ? "#DFEAFB" : "#F0F5FC",
          opacity: disabled ? 0.5 : 1,
        })}
      >
        <FolderOpen size={23} color={colors.blue} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[s.label, { color: colors.ink }]}>
            {selected?.name || t("Choose a project")}
          </Text>
          <Text style={s.caption}>
            {selected
              ? `${selected.code} · ${selected.geography}`
              : t("Browse your assigned projects")}
          </Text>
        </View>
        <ChevronDown size={20} color={colors.blue} />
      </Pressable>
      <BottomSheet
        visible={open && !disabled}
        title={t("Choose a project")}
        onClose={close}
      >
        <Body>
          {t("Choose the project for this workspace or field visit.")}
        </Body>
        <SearchBar
          label={t("Search projects")}
          placeholder={t("Search name, code or area")}
          value={query}
          onChangeText={setQuery}
        />
        <Text accessibilityLiveRegion="polite" style={s.caption}>
          {tn(
            "{count} project available",
            "{count} projects available",
            matches.length,
          )}
        </Text>
        {!matches.length && (
          <Body>
            {projects.length
              ? t(
                  "No matching projects. Try another name or clear your search.",
                )
              : t("No assigned projects are available yet.")}
          </Body>
        )}
        {matches.map((project) => (
          <Pressable
            key={project.id}
            accessibilityRole="radio"
            accessibilityLabel={`${project.name}, ${project.code}`}
            accessibilityState={{ checked: value === project.id }}
            aria-checked={value === project.id}
            onPress={() => {
              onChange(project);
              close();
            }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 14,
              borderWidth: 1,
              borderColor: value === project.id ? "#A9C5F5" : colors.border,
              borderRadius: 17,
              padding: 17,
              minHeight: 74,
              backgroundColor: value === project.id ? "#EDF4FF" : "#FFFFFF",
            }}
          >
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={s.label}>{project.name}</Text>
              <Text style={s.caption}>
                {project.code} · {project.geography}
              </Text>
            </View>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                borderWidth: 1.5,
                borderColor: value === project.id ? colors.blue : "#C6D2DF",
                backgroundColor: value === project.id ? colors.blue : "white",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {value === project.id && <Check size={15} color="white" />}
            </View>
          </Pressable>
        ))}
      </BottomSheet>
    </>
  );
}
