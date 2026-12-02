import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenWrapper, Badge, ErrorState } from '../components/Common';
import { colors, spacing, fontSize, radius, shadow } from '../utils/theme';
import { getMedicines } from '../utils/storage';

export default function MedicineListScreen({ navigation }) {
  const [medicines, setMedicines] = useState([]);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const meds = await getMedicines();
      setMedicines(meds);
    } catch (e) {
      setError(e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const activeMeds = medicines.filter((m) => m.isActive);
  const inactiveMeds = medicines.filter((m) => !m.isActive);

  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Obat saya</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('TambahObat')}
          accessibilityRole="button"
          accessibilityLabel="Tambah obat"
          style={styles.headerIconButton}
        >
          <Ionicons name="add" size={24} color={colors.green} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {error && <ErrorState onRetry={loadData} />}
        {!error && <>
        <Text style={styles.sectionHeading}>Stok & konsumsi</Text>

        {activeMeds.length === 0 && (
          <Text style={styles.emptyText}>Belum ada obat aktif. Ketuk + untuk menambah.</Text>
        )}

        {activeMeds.map((med) => {
          // Safety clamp: cegah data lama yang korup menampilkan sisa > total
          const stockRemainingClamped = Math.min(med.stockRemaining ?? 0, med.stockTotal ?? 0);
          const percent = med.stockTotal > 0 ? (stockRemainingClamped / med.stockTotal) * 100 : 0;
          const threshold = med.lowStockThreshold != null
            ? med.lowStockThreshold
            : med.category === 'ARV'
            ? 5
            : null;
          const isLow = threshold != null && stockRemainingClamped <= threshold;
          return (
            <TouchableOpacity
              key={med.id}
              style={styles.medCard}
              onPress={() => navigation.navigate('DetailObat', { medicineId: med.id })}
            >
              <View style={styles.medCardTop}>
                <View style={{ flex: 1 }}>
                  <View style={styles.medNameRow}>
                    <Text style={styles.medName}>{med.name}</Text>
                    {med.category === 'ARV' && <Badge text="ARV" variant="green" />}
                    {med.category === 'pendamping' && <Badge text="Pendamping" variant="gray" />}
                    {med.category === 'temporer' && <Badge text="Temporer" variant="amber" />}
                  </View>
                  <Text style={styles.medSub}>
                    {med.scheduleTime || 'Tanpa jam tetap'} · {med.mealRule}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.stockValue, { color: isLow ? colors.red : colors.textPrimary }]}>
                    {stockRemainingClamped}
                  </Text>
                  <Text style={[styles.stockLabel, { color: isLow ? colors.red : colors.textTertiary }]}>
                    tablet tersisa
                  </Text>
                </View>
              </View>

              <View style={styles.progressBg}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${percent}%`, backgroundColor: isLow ? colors.red : colors.green },
                  ]}
                />
              </View>
            </TouchableOpacity>
          );
        })}

        {inactiveMeds.length > 0 && (
          <>
            <Text style={[styles.sectionHeading, { marginTop: spacing.lg }]}>Obat selesai</Text>
            {inactiveMeds.map((med) => (
              <TouchableOpacity
                key={med.id}
                style={styles.medCardInactive}
                onPress={() => navigation.navigate('DetailObat', { medicineId: med.id })}
              >
                <Text style={styles.medNameInactive}>{med.name}</Text>
                <Badge text="Selesai" variant="gray" />
              </TouchableOpacity>
            ))}
          </>
        )}
        </>}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    fontSize: fontSize.h1 - 4,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  headerIconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cardBg,
    ...shadow.card,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  sectionHeading: {
    fontSize: fontSize.bodyLg,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: colors.textPrimary,
    marginTop: spacing.xs,
    marginBottom: spacing.sm + 4,
  },
  emptyText: {
    fontSize: fontSize.small,
    color: colors.textTertiary,
    lineHeight: 19,
  },
  medCard: {
    backgroundColor: colors.cardBg,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm + 4,
    ...shadow.card,
  },
  medCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 2,
    gap: spacing.sm,
  },
  medNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  medName: {
    fontSize: fontSize.bodyLg,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  medSub: {
    fontSize: fontSize.caption,
    color: colors.textTertiary,
    marginTop: 3,
  },
  stockValue: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  stockLabel: {
    fontSize: 11,
    color: colors.textTertiary,
  },
  progressBg: {
    height: 6,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  medCardInactive: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    padding: spacing.md,
    minHeight: 56,
    marginBottom: spacing.sm,
  },
  medNameInactive: {
    fontSize: fontSize.bodyLg,
    color: colors.textSecondary,
  },
});
