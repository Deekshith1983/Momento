import React, { useEffect, useMemo, useState } from "react";

import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";
import {
  Button,
  Card,
  Chip,
  TextField,
  TopAppBar,
} from "../../components/ui";
import { CATEGORIES } from "../../constants/categories";
import { useTheme } from "../../context/ThemeContext";
import { getTimelineMemoriesPage } from "../../database/repositories/memoryRepository";
import type { RootStackParamList } from "../../navigation/navigationTypes";
import { triggerSelectionHaptic } from "../../services/haptics";
import type { MemoryCategory, TimelineMemory } from "../../types/memory";

type Props = NativeStackScreenProps<RootStackParamList, "Filter">;

function isValidIsoDate(value: string): boolean {
  if (!value.trim()) {
    return true;
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
}

export default function FilterScreen({ navigation, route }: Props) {
  const { colors, radius, spacing } = useTheme();
  const [selectedCategories, setSelectedCategories] = useState<MemoryCategory[]>(
    route.params?.selectedCategories ?? [],
  );
  const [startDate, setStartDate] = useState(route.params?.startDate ?? "");
  const [endDate, setEndDate] = useState(route.params?.endDate ?? "");
  const [onlyWithPhotos, setOnlyWithPhotos] = useState(false);
  const [onlyWithGps, setOnlyWithGps] = useState(false);
  const [pendingOnly, setPendingOnly] = useState(false);
  const [allMemories, setAllMemories] = useState<TimelineMemory[]>([]);

  useEffect(() => {
    let mounted = true;

    async function loadMemories() {
      try {
        const items = await getTimelineMemoriesPage(500, 0);
        if (mounted) {
          setAllMemories(items);
        }
      } catch (error) {
        console.log("Failed to load memories for filter counts:", error);
      }
    }

    void loadMemories();

    return () => {
      mounted = false;
    };
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<MemoryCategory, number> = {
      Travel: 0,
      Family: 0,
      Milestone: 0,
      Food: 0,
      Other: 0,
    };

    for (const item of allMemories) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }

    return counts;
  }, [allMemories]);

  const dateValidationError = useMemo(() => {
    if (!isValidIsoDate(startDate)) {
      return "Start date must use YYYY-MM-DD format.";
    }
    if (!isValidIsoDate(endDate)) {
      return "End date must use YYYY-MM-DD format.";
    }
    if (startDate.trim() && endDate.trim() && startDate.trim() > endDate.trim()) {
      return "Start date cannot be after end date.";
    }
    return undefined;
  }, [endDate, startDate]);

  const filteredMemories = useMemo(() => {
    const start = startDate.trim();
    const end = endDate.trim();

    return allMemories.filter((item) => {
      if (
        selectedCategories.length > 0 &&
        !selectedCategories.includes(item.category)
      ) {
        return false;
      }

      if (start && isValidIsoDate(start) && item.memory_date < start) {
        return false;
      }

      if (end && isValidIsoDate(end) && item.memory_date > end) {
        return false;
      }

      if (onlyWithPhotos && item.photo_count <= 0) {
        return false;
      }

      if (onlyWithGps && (item.latitude === null || item.longitude === null)) {
        return false;
      }

      if (pendingOnly && item.sync_status === "synced") {
        return false;
      }

      return true;
    });
  }, [
    allMemories,
    endDate,
    onlyWithGps,
    onlyWithPhotos,
    pendingOnly,
    selectedCategories,
    startDate,
  ]);

  const toggleCategory = (category: MemoryCategory) => {
    setSelectedCategories((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category],
    );
  };

  const handleReset = () => {
    void triggerSelectionHaptic();
    setSelectedCategories([]);
    setStartDate("");
    setEndDate("");
    setOnlyWithPhotos(false);
    setOnlyWithGps(false);
    setPendingOnly(false);
  };

  const handleApplyFilters = () => {
    if (dateValidationError) {
      return;
    }

    navigation.navigate("CategoryMemories", {
      category:
        selectedCategories.length === 1 ? selectedCategories[0] : undefined,
      categories:
        selectedCategories.length > 0 ? selectedCategories : undefined,
      startDate: startDate.trim() || undefined,
      endDate: endDate.trim() || undefined,
      onlyWithPhotos,
      onlyWithGps,
      pendingOnly,
    });
  };

  return (
    <ScreenContainer padded={false} edges={["top", "bottom"]}>
      <TopAppBar
        title="Filter memories"
        leftSlot={
          <Button
            variant="icon"
            icon="close"
            accessibilityLabel="Close filters"
            onPress={() => navigation.goBack()}
          />
        }
        rightSlot={
          <Button variant="text" title="Reset" onPress={handleReset} />
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingHorizontal: spacing.pageMargin,
          paddingVertical: spacing.gutterLg,
          gap: spacing.gutterXl,
          paddingBottom: spacing.section,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Categories */}
        <View style={{ gap: spacing.gutterSm }}>
          <AppText
            variant="labelSm"
            color={colors.onSurfaceVariant}
            style={styles.sectionLabel}
          >
            Categories
          </AppText>
          <View style={[styles.chipsRow, { gap: spacing.gutterSm }]}>
            {CATEGORIES.map((category) => {
              const selected = selectedCategories.includes(category);
              return (
                <Chip
                  key={category}
                  label={`${category} (${categoryCounts[category] ?? 0})`}
                  selected={selected}
                  onPress={() => toggleCategory(category)}
                />
              );
            })}
          </View>
        </View>

        {/* Date range */}
        <View style={{ gap: spacing.gutterMd }}>
          <AppText
            variant="labelSm"
            color={colors.onSurfaceVariant}
            style={styles.sectionLabel}
          >
            Date range
          </AppText>

          <View style={[styles.dateRow, { gap: spacing.gutterMd }]}>
            <View style={styles.dateCol}>
              <TextField
                label="From"
                mono
                value={startDate}
                onChangeText={setStartDate}
                placeholder="2024-01-01"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            <View style={styles.dateCol}>
              <TextField
                label="To"
                mono
                value={endDate}
                onChangeText={setEndDate}
                placeholder="2026-12-31"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          {dateValidationError ? (
            <AppText variant="bodySm" color={colors.error}>
              {dateValidationError}
            </AppText>
          ) : null}
        </View>

        {/* Attributes */}
        <View style={{ gap: spacing.gutterSm }}>
          <AppText
            variant="labelSm"
            color={colors.onSurfaceVariant}
            style={styles.sectionLabel}
          >
            Attributes
          </AppText>

          <Card variant="tinted" style={styles.attributesCard}>
            <AttributeRow
              label="Only memories with photos"
              value={onlyWithPhotos}
              onValueChange={setOnlyWithPhotos}
              showDivider
            />
            <AttributeRow
              label="Has GPS coordinates"
              value={onlyWithGps}
              onValueChange={setOnlyWithGps}
              showDivider
            />
            <AttributeRow
              label="Pending cloud sync only"
              value={pendingOnly}
              onValueChange={setPendingOnly}
              showDivider={false}
            />
          </Card>
        </View>
      </ScrollView>

      {/* Sticky Bottom Apply Bar */}
      <View
        style={[
          styles.footerBar,
          {
            backgroundColor: colors.surfaceContainerLow,
            borderTopColor: colors.outlineVariant,
            paddingHorizontal: spacing.pageMargin,
            paddingVertical: spacing.gutterMd,
            borderTopLeftRadius: radius.xs,
            borderTopRightRadius: radius.xs,
          },
        ]}
      >
        <Button
          variant="primary"
          title={`Show ${filteredMemories.length} ${
            filteredMemories.length === 1 ? "memory" : "memories"
          }`}
          disabled={Boolean(dateValidationError)}
          onPress={handleApplyFilters}
        />
      </View>
    </ScreenContainer>
  );
}

type AttributeRowProps = {
  label: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  showDivider: boolean;
};

function AttributeRow({
  label,
  value,
  onValueChange,
  showDivider,
}: AttributeRowProps) {
  const { colors, spacing } = useTheme();

  return (
    <Pressable
      onPress={() => {
        void triggerSelectionHaptic();
        onValueChange(!value);
      }}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      style={[
        styles.attributeRow,
        {
          paddingHorizontal: spacing.gutterLg,
          paddingVertical: spacing.gutterSm,
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: showDivider ? 1 : 0,
        },
      ]}
    >
      <AppText variant="bodyMd" style={styles.attributeLabel}>
        {label}
      </AppText>
      <Switch
        value={value}
        onValueChange={(next) => {
          void triggerSelectionHaptic();
          onValueChange(next);
        }}
        trackColor={{
          false: colors.surfaceContainerHighest,
          true: colors.secondaryContainer,
        }}
        thumbColor={value ? colors.primary : colors.outline}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  sectionLabel: {
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  dateCol: {
    flex: 1,
  },
  attributesCard: {
    padding: 0,
    overflow: "hidden",
  },
  attributeRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  attributeLabel: {
    flex: 1,
  },
  footerBar: {
    borderTopWidth: 1,
  },
});
