import { useI18n } from "./i18n";
import { Icon } from "./Icon";
import React, { useRef, useState } from "react";
import { Search, X } from "lucide-react-native";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
export const colors = {
  primary: "#175CD3",
  blue: "#175CD3",
  green: "#047857",
  ink: "#102F3B",
  muted: "#647871",
  border: "#E3EBE6",
  bg: "#F4F7FA",
  pale: "#E7F3EC",
  success: "#D1FAE5",
  warning: "#FFEDE6",
  danger: "#B91C1C",
};
export function Heading({
  title,
  subtitle,
  action,
  compact = false,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <View style={s.heading}>
      <View style={{ flex: 1, gap: 6 }}>
        <Text accessibilityRole="header" style={compact ? s.title : s.h1}>
          {title}
        </Text>
        {subtitle && <Text style={s.body}>{subtitle}</Text>}
      </View>
      {action}
    </View>
  );
}
export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[s.card, style]}>{children}</View>;
}
export function Title({ children }: { children: React.ReactNode }) {
  return <Text style={s.title}>{children}</Text>;
}
export function Body({ children }: { children: React.ReactNode }) {
  return <Text style={s.body}>{children}</Text>;
}
export function Badge({
  label,
  tone = "blue",
}: {
  label: string;
  tone?: "blue" | "green" | "amber" | "red" | "neutral";
}) {
  const palette = {
    blue: ["#ECF2FC", "#436A9F"],
    green: ["#D1FAE5", "#047857"],
    amber: ["#FFEDE6", "#92400E"],
    red: ["#FEE2E2", "#B91C1C"],
    neutral: ["#EEF1F9", "#526575"],
  }[tone];
  return (
    <View style={[s.badge, { backgroundColor: palette[0] }]}>
      <Text style={{ fontSize: 12, fontWeight: "600", color: palette[1] }}>
        {label}
      </Text>
    </View>
  );
}
export function Action({
  label,
  onPress,
  secondary = false,
  disabled = false,
  small = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  small?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        secondary && s.secondary,
        small && { minHeight: 38, paddingVertical: 8 },
        pressed && !disabled && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        disabled && { opacity: 0.45 },
      ]}
    >
      <Text
        style={{
          color: secondary ? colors.primary : "white",
          fontWeight: "700",
          fontSize: 14,
          textAlign: "center",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#7A8B98"
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={[
          s.input,
          focused && {
            borderColor: colors.blue,
            backgroundColor: "#FFFFFF",
            boxShadow: "0 0 0 3px rgba(23,92,211,0.08)",
          },
          props.multiline && { minHeight: 110, textAlignVertical: "top" },
          props.style,
        ]}
      />
    </View>
  );
}
export function SearchBar({
  label,
  value,
  onChangeText,
  ...props
}: Omit<TextInputProps, "multiline" | "value" | "onChangeText"> & {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
}) {
  const { t } = useI18n();

  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        s.search,
        focused && { borderColor: colors.blue, backgroundColor: "white" },
      ]}
    >
      <Search
        size={21}
        color={focused ? colors.blue : "#69809A"}
        accessible={false}
      />
      <TextInput
        ref={input}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        placeholder={label}
        placeholderTextColor="#718298"
        {...props}
        accessibilityLabel={label}
        role="searchbox"
        value={value}
        onChangeText={onChangeText}
        onFocus={(event) => {
          setFocused(true);
          props.onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          props.onBlur?.(event);
        }}
        style={[
          {
            flex: 1,
            minWidth: 0,
            minHeight: 54,
            fontSize: 15,
            color: colors.ink,
            paddingVertical: 12,
          },
          props.style,
        ]}
      />
      {!!value && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("Clear {v0}", { v0: label.toLowerCase() })}
          disabled={props.editable === false}
          onPress={() => {
            onChangeText("");
            input.current?.focus();
          }}
          style={{
            minWidth: 44,
            minHeight: 44,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <X size={18} color={colors.muted} />
        </Pressable>
      )}
    </View>
  );
}
export function Chips({
  items,
  value,
  onChange,
  getLabel = (item) => item,
}: {
  items: readonly string[];
  value: string;
  onChange: (v: string) => void;
  getLabel?: (value: string) => string;
}) {
  return (
    <View style={s.wrap}>
      {items.map((item) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: item === value }}
          onPress={() => onChange(item)}
          key={item}
          style={[s.chip, value === item && s.selectedChip]}
        >
          <Text
            style={{
              color: value === item ? colors.green : colors.muted,
              fontSize: 13,
              fontWeight: "600",
            }}
          >
            {getLabel(item)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function Row({
  title,
  subtitle,
  badge,
  onPress,
  icon = "›",
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  onPress?: () => void;
  icon?: string;
}) {
  const body = (
    <>
      <View style={s.rowIcon}>
        <Icon name={icon} color={colors.green} />
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={s.label}>{title}</Text>
        {subtitle && <Text style={s.body}>{subtitle}</Text>}
        {badge && <Badge label={badge} />}
      </View>
      {onPress && <Icon name="chevron" color={colors.muted} size={18} />}
    </>
  );
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        s.listRow,
        pressed && {
          backgroundColor: "#EDF5EF",
          transform: [{ scale: 0.985 }],
        },
      ]}
    >
      {body}
    </Pressable>
  ) : (
    <View style={s.listRow}>{body}</View>
  );
}
export function Metrics({
  items,
}: {
  items: { label: string; value: string; detail?: string }[];
}) {
  const { t } = useI18n();
  return (
    <View style={s.wrap}>
      {items.map((x, i) => (
        <Card
          key={x.label}
          style={{ flexGrow: 1, flexBasis: "44%", gap: 10, padding: 17 }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View
              style={{
                backgroundColor: i % 2 ? "#FDF1DE" : "#E8F2ED",
                padding: 8,
                borderRadius: 10,
              }}
            >
              <Icon
                name={i % 2 ? "▥" : "▦"}
                size={17}
                color={i % 2 ? "#A46D25" : colors.green}
              />
            </View>
            <Icon name="↗" size={16} color="#A8B8AF" />
          </View>
          <Text style={{ fontSize: 12, lineHeight: 17, color: colors.muted }}>
            {t(x.label)}
          </Text>
          <Text style={s.number}>{x.value}</Text>
          {x.detail && (
            <Text style={{ fontSize: 12, color: colors.green }}>
              {t(x.detail)}
            </Text>
          )}
        </Card>
      ))}
    </View>
  );
}
export function Progress({ value }: { value: number }) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: value }}
      style={s.track}
    >
      <View
        style={{
          width: `${Math.min(100, Math.max(0, value))}%`,
          height: 7,
          backgroundColor: colors.green,
          borderRadius: 5,
        }}
      />
    </View>
  );
}
export function Bars({
  values,
  labels,
}: {
  values: number[];
  labels: string[];
}) {
  const max = Math.max(...values, 1);
  return (
    <View
      accessibilityLabel={labels.map((x, i) => `${x}: ${values[i]}`).join(", ")}
      style={s.chart}
    >
      {values.map((value, i) => (
        <View key={i} style={{ flex: 1, alignItems: "center", gap: 8 }}>
          <Text style={s.caption}>{value}</Text>
          <View
            style={{ height: 110, justifyContent: "flex-end", width: "70%" }}
          >
            <View
              style={{
                height: Math.max(3, (value / max) * 110),
                backgroundColor:
                  i === values.length - 1 ? colors.green : "#B8D7C4",
                borderTopLeftRadius: 7,
                borderTopRightRadius: 7,
              }}
            />
          </View>
          <Text style={s.caption}>{labels[i]}</Text>
        </View>
      ))}
    </View>
  );
}
export const s = StyleSheet.create({
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingLeft: 17,
    paddingRight: 6,
    minHeight: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "#D5E0EE",
    backgroundColor: "#EAF0F8",
  },
  heading: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  h1: {
    fontSize: 27,
    lineHeight: 34,
    letterSpacing: -0.9,
    fontWeight: "700",
    color: colors.ink,
  },
  title: {
    fontSize: 18,
    lineHeight: 25,
    letterSpacing: -0.4,
    fontWeight: "700",
    color: colors.ink,
  },
  body: { fontSize: 14, lineHeight: 22, color: colors.muted },
  caption: {
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.4,
    color: colors.muted,
  },
  label: { fontSize: 13, fontWeight: "600", color: colors.ink, lineHeight: 20 },
  card: {
    padding: 20,
    gap: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#E8EEE9",
    backgroundColor: "white",
    boxShadow: "0px 4px 18px rgba(16,47,59,0.025)",
  },
  badge: {
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
    alignSelf: "flex-start",
  },
  button: {
    backgroundColor: colors.primary,
    minHeight: 52,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  secondary: {
    backgroundColor: "#EEF3FB",
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: {
    backgroundColor: "#F7F9F6",
    borderWidth: 1,
    borderColor: "#E2EAE3",
    borderRadius: 14,
    padding: 15,
    minHeight: 54,
    color: colors.ink,
    fontSize: 15,
  },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chip: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#EDF2ED",
    borderWidth: 1,
    borderColor: "transparent",
  },
  selectedChip: { backgroundColor: "#E3F1E7", borderColor: "#B7D9C4" },
  listRow: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#E6EDE7",
    borderRadius: 20,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  rowIcon: {
    width: 44,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#EAF4ED",
    alignItems: "center",
    justifyContent: "center",
  },
  number: {
    fontSize: 34,
    letterSpacing: -1.6,
    color: colors.ink,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  track: {
    height: 6,
    borderRadius: 5,
    backgroundColor: "#EAF0E9",
    overflow: "hidden",
  },
  chart: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-end",
    paddingTop: 16,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#E9EEE9",
  },
  section: { gap: 14 },
  two: { flexDirection: "row", gap: 12, alignItems: "center" },
  divider: { height: 1, backgroundColor: colors.border },
  banner: {
    backgroundColor: "#EDF5EF",
    padding: 16,
    borderRadius: 15,
    gap: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#82B79A",
  },
});
