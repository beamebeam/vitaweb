import React, { useState, useCallback, useMemo } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenWrapper, ErrorState } from '../components/Common';
import { colors, spacing, fontSize, radius, shadow } from '../utils/theme';
import { getTimelineEntries, getControlVisitById, formatDateIndo, getTodayDateString } from '../utils/storage';

const FILTERS = [
  { key: 'semua', label: 'Semua' },
  { key: 'gejala', label: 'Gejala' },
  { key: 'kontrol', label: 'Kontrol' },
  { key: 'obat', label: 'Obat' },
  { key: 'jurnal', label: 'Jurnal' },
  { key: 'milestone', label: 'Milestone' },
];

const TYPE_CONFIG = {
  gejala: { icon: 'sad-outline', bg: colors.amberBg, color: colors.amber },
  kontrol: { icon: 'pulse-outline', bg: colors.greenBg, color: colors.green },
  obat: { icon: 'medical-outline', bg: colors.successBg, color: colors.success },
  jurnal: { icon: 'document-text-outline', bg: colors.greenBg, color: colors.green },
  milestone: { icon: 'flag-outline', bg: colors.redBg, color: colors.red },
};

const BULAN_NAMA = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI_NAMA = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export default function TimelineScreen({ navigation }) {
  const [entries, setEntries] = useState([]);
  // Filter sekarang array - mendukung pilih lebih dari satu kategori sekaligus
  // Array kosong [] artinya "semua" (tidak ada filter aktif)
  const [activeFilters, setActiveFilters] = useState([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'calendar'

  const today = new Date();
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(null);

  const [visitResultsCache, setVisitResultsCache] = useState({}); // { refVisitId: visit }
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
    const data = await getTimelineEntries();
    setEntries(data);

    // Pre-fetch data kontrol untuk entri bertipe kontrol, supaya chip hasil pemeriksaan bisa ditampilkan
    const kontrolEntries = data.filter((e) => e.entryType === 'kontrol' && e.refVisitId);
    const cache = {};
    for (const entry of kontrolEntries) {
      if (!cache[entry.refVisitId]) {
        const visit = await getControlVisitById(entry.refVisitId);
        if (visit) cache[entry.refVisitId] = visit;
      }
    }
    setVisitResultsCache(cache);
    } catch (e) {
      setError(e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // Toggle satu kategori filter on/off (multi-select)
  const toggleFilter = (key) => {
    if (key === 'semua') {
      setActiveFilters([]);
      return;
    }
    setActiveFilters((prev) =>
      prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key]
    );
  };

  const filteredEntries = useMemo(() => {
    let result = entries;

    // Filter kategori - kalau ada filter aktif, entry harus match salah satu yang dipilih
    if (activeFilters.length > 0) {
      result = result.filter((e) => activeFilters.includes(e.entryType));
    }

    // Pencarian keyword - cari di judul, deskripsi, dan tag (case-insensitive)
    const keyword = searchKeyword.trim().toLowerCase();
    if (keyword) {
      result = result.filter((e) => {
        const inTitle = (e.title || '').toLowerCase().includes(keyword);
        const inDesc = (e.description || '').toLowerCase().includes(keyword);
        const inTags = (e.tags || []).some((t) => t.toLowerCase().includes(keyword));
        return inTitle || inDesc || inTags;
      });
    }

    return result;
  }, [entries, activeFilters, searchKeyword]);

  const handleEntryPress = (entry) => {
    if (entry.refVisitId) {
      navigation.navigate('DetailKontrol', { visitId: entry.refVisitId });
    } else if (entry.refStockHistoryId) {
      // Entri obat OTOMATIS (dari tambah botol) - hanya bisa dilihat lewat halaman Obat, tidak bisa diedit di sini
      navigation.navigate('Obat', { screen: 'DetailObat', params: { medicineId: entry.refMedicineId } });
    } else {
      // Entri manual (jurnal, gejala, milestone, atau "obat" yang dibuat manual) - bisa diedit langsung
      navigation.navigate('EditTimeline', { entryId: entry.id });
    }
  };

  const entriesByDate = useMemo(() => {
    const map = {};
    filteredEntries.forEach((e) => {
      if (!map[e.entryDate]) map[e.entryDate] = [];
      map[e.entryDate].push(e);
    });
    return map;
  }, [filteredEntries]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < startOffset; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) days.push(d);
    return days;
  }, [calYear, calMonth]);

  const changeMonth = (delta) => {
    let newMonth = calMonth + delta;
    let newYear = calYear;
    if (newMonth < 0) { newMonth = 11; newYear -= 1; }
    if (newMonth > 11) { newMonth = 0; newYear += 1; }
    setCalMonth(newMonth);
    setCalYear(newYear);
    setSelectedDate(null);
  };

  const dateStringFor = (day) => {
    const m = String(calMonth + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${calYear}-${m}-${d}`;
  };

  // Kelompokkan entri per bulan-tahun untuk ditampilkan dengan divider nama bulan di list
  const groupedByMonth = useMemo(() => {
    // Pakai Map agar SEMUA entri di bulan yang sama selalu tergabung dalam satu grup,
    // apa pun urutan kemunculannya di array (tidak bergantung pada entri berurutan rapi)
    const monthMap = new Map();
    filteredEntries.forEach((entry) => {
      const d = new Date(entry.entryDate);
      const sortKey = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
      const label = `${BULAN_NAMA[d.getMonth()]} ${d.getFullYear()}`;
      if (!monthMap.has(sortKey)) {
        monthMap.set(sortKey, { monthLabel: label, sortKey, items: [] });
      }
      monthMap.get(sortKey).items.push(entry);
    });
    // Urutkan grup dari bulan terbaru ke terlama, konsisten dengan urutan list secara keseluruhan
    return Array.from(monthMap.values()).sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1));
  }, [filteredEntries]);

  const selectedEntries = selectedDate ? (entriesByDate[selectedDate] || []) : [];
  const todayString = getTodayDateString();

  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Timeline</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.viewToggleBtn}
            onPress={() => setViewMode(viewMode === 'list' ? 'calendar' : 'list')}
            accessibilityRole="button"
            accessibilityLabel={viewMode === 'list' ? 'Tampilkan kalender' : 'Tampilkan daftar'}
          >
            <Ionicons
              name={viewMode === 'list' ? 'calendar-outline' : 'list-outline'}
              size={20}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('TambahTimeline')}
            accessibilityRole="button"
            accessibilityLabel="Tambah catatan"
            style={styles.headerIconButton}
          >
            <Ionicons name="add" size={24} color={colors.green} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={16} color={colors.textTertiary} />
        <TextInput
          style={styles.searchInput}
          value={searchKeyword}
          onChangeText={setSearchKeyword}
          placeholder="Cari judul, catatan, atau gejala..."
          placeholderTextColor={colors.textTertiary}
        />
        {searchKeyword.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearchKeyword('')}
            accessibilityRole="button"
            accessibilityLabel="Hapus pencarian"
            style={styles.headerIconButton}
          >
            <Ionicons name="close-circle" size={16} color={colors.textTertiary} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterContent}>
        {FILTERS.map((f) => {
          const isActive = f.key === 'semua' ? activeFilters.length === 0 : activeFilters.includes(f.key);
          return (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterTag, isActive && styles.filterTagActive]}
              onPress={() => toggleFilter(f.key)}
            >
              {isActive && f.key !== 'semua' && (
                <Ionicons name="checkmark" size={11} color={colors.green} style={{ marginRight: 2 }} />
              )}
              <Text style={[styles.filterTagText, isActive && styles.filterTagTextActive]} numberOfLines={1}>
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {viewMode === 'list' ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {error && <ErrorState onRetry={loadData} />}
          {!error && <>
          {filteredEntries.length === 0 && (
            <Text style={styles.emptyText}>Belum ada catatan untuk kategori ini.</Text>
          )}

          {groupedByMonth.map((group, groupIdx) => (
            <View key={group.monthLabel}>
              <View style={styles.monthDivider}>
                <Text style={styles.monthDividerText}>{group.monthLabel}</Text>
              </View>
              {group.items.map((entry, idx) => {
                const config = TYPE_CONFIG[entry.entryType] || TYPE_CONFIG.jurnal;
                const isLastInGroup = idx === group.items.length - 1;
                const isLastGroup = groupIdx === groupedByMonth.length - 1;
                const isLast = isLastInGroup && isLastGroup;
                const visitData = entry.entryType === 'kontrol' && entry.refVisitId
                  ? visitResultsCache[entry.refVisitId]
                  : null;
                return (
                  <TouchableOpacity
                    key={entry.id}
                    style={styles.timelineItem}
                    onPress={() => handleEntryPress(entry)}
                  >
                    {!isLast && <View style={styles.timelineLine} />}
                    <View style={[styles.timelineDot, { backgroundColor: config.bg }]}>
                      <Ionicons name={config.icon} size={12} color={config.color} />
                    </View>
                    <View style={styles.timelineBody}>
                      <Text style={styles.timelineTitle}>{entry.title}</Text>
                      <Text style={styles.timelineDate}>
                        {formatDateIndo(entry.entryDate)} · {entry.entryType}
                      </Text>
                      {entry.description && (
                        <Text style={styles.timelineDesc}>{entry.description}</Text>
                      )}
                      {entry.tags && entry.tags.length > 0 && (
                        <View style={styles.tagRow}>
                          {entry.tags.map((tag, i) => (
                            <View key={i} style={styles.tagChip}>
                              <Text style={styles.tagChipText}>{tag}</Text>
                            </View>
                          ))}
                        </View>
                      )}
                      {visitData && (visitData.bloodPressureSys || visitData.weight || visitData.viralLoad || visitData.cd4) && (
                        <View style={styles.tagRow}>
                          {visitData.bloodPressureSys && (
                            <View style={styles.tagChip}>
                              <Text style={styles.tagChipText}>
                                Tensi {visitData.bloodPressureSys}
                                {visitData.bloodPressureDia ? `/${visitData.bloodPressureDia}` : ''}
                              </Text>
                            </View>
                          )}
                          {visitData.weight && (
                            <View style={styles.tagChip}>
                              <Text style={styles.tagChipText}>Berat {visitData.weight}kg</Text>
                            </View>
                          )}
                          {visitData.viralLoad && (
                            <View style={styles.tagChip}>
                              <Text style={styles.tagChipText}>VL {visitData.viralLoad}</Text>
                            </View>
                          )}
                          {visitData.cd4 && (
                            <View style={styles.tagChip}>
                              <Text style={styles.tagChipText}>CD4 {visitData.cd4}</Text>
                            </View>
                          )}
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
          </>}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {error && <ErrorState onRetry={loadData} />}
          {!error && <>
          <View style={styles.monthNav}>
            <TouchableOpacity onPress={() => changeMonth(-1)}>
              <Ionicons name="chevron-back" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.monthLabel}>{BULAN_NAMA[calMonth]} {calYear}</Text>
            <TouchableOpacity onPress={() => changeMonth(1)}>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.weekRow}>
            {HARI_NAMA.map((h) => (
              <Text key={h} style={styles.weekDayLabel}>{h}</Text>
            ))}
          </View>
          <View style={styles.calendarGrid}>
            {calendarDays.map((day, idx) => {
              if (day === null) return <View key={`empty-${idx}`} style={styles.calCell} />;
              const dateStr = dateStringFor(day);
              const hasEntries = !!entriesByDate[dateStr];
              const isToday = dateStr === todayString;
              const isSelected = dateStr === selectedDate;
              return (
                <TouchableOpacity
                  key={dateStr}
                  style={styles.calCell}
                  onPress={() => setSelectedDate(isSelected ? null : dateStr)}
                >
                  <View
                    style={[
                      styles.calDayCircle,
                      isToday && styles.calDayToday,
                      isSelected && !isToday && styles.calDaySelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.calDayText,
                        isToday && styles.calDayTextToday,
                        isSelected && !isToday && styles.calDayTextSelected,
                      ]}
                    >
                      {day}
                    </Text>
                  </View>
                  {hasEntries && <View style={styles.calDot} />}
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.sectionHeading, { marginTop: spacing.lg }]}>
            {selectedDate ? formatDateIndo(selectedDate) : 'Ketuk tanggal untuk lihat catatan'}
          </Text>

          {selectedDate && selectedEntries.length === 0 && (
            <Text style={styles.emptyText}>Tidak ada catatan pada tanggal ini.</Text>
          )}

          {selectedEntries.map((entry) => {
            const config = TYPE_CONFIG[entry.entryType] || TYPE_CONFIG.jurnal;
            return (
              <TouchableOpacity
                key={entry.id}
                style={styles.calEntryCard}
                onPress={() => handleEntryPress(entry)}
              >
                <View style={[styles.timelineDot, { backgroundColor: config.bg }]}>
                  <Ionicons name={config.icon} size={12} color={config.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.timelineTitle}>{entry.title}</Text>
                  {entry.description && <Text style={styles.timelineDesc}>{entry.description}</Text>}
                </View>
                <Ionicons name="chevron-forward" size={14} color={colors.textTertiary} />
              </TouchableOpacity>
            );
          })}
          </>}
        </ScrollView>
      )}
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  viewToggleBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cardBg,
    ...shadow.card,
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.cardBg,
    borderRadius: 16,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm + 4,
    ...shadow.card,
  },
  searchInput: {
    flex: 1,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    paddingVertical: 10,
  },
  filterScroll: {
    flexGrow: 0,
    flexShrink: 0,
    height: 40,
    marginBottom: spacing.md,
  },
  filterContent: {
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  filterTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    minHeight: 36,
    borderRadius: radius.full,
    backgroundColor: colors.cardBg,
    borderWidth: 1,
    borderColor: colors.border,
    flexShrink: 0,
  },
  filterTagActive: {
    backgroundColor: colors.greenBg,
    borderColor: colors.green,
  },
  filterTagText: {
    fontSize: fontSize.caption,
    color: colors.textSecondary,
    flexShrink: 0,
  },
  filterTagTextActive: {
    color: colors.green,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
  },
  emptyText: {
    fontSize: fontSize.small,
    color: colors.textTertiary,
    lineHeight: 19,
  },
  sectionHeading: {
    fontSize: fontSize.bodyLg,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: colors.textPrimary,
    marginBottom: spacing.sm + 2,
  },
  monthDivider: {
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  monthDividerText: {
    fontSize: fontSize.caption,
    fontWeight: '700',
    color: colors.textTertiary,
    letterSpacing: 0.4,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: spacing.sm + 4,
    paddingBottom: spacing.lg,
    position: 'relative',
  },
  timelineLine: {
    position: 'absolute',
    left: 15,
    top: 30,
    bottom: 0,
    width: 2,
    backgroundColor: colors.border,
  },
  timelineDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  timelineBody: {
    flex: 1,
    paddingTop: 2,
  },
  timelineTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  timelineTitle: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
  },
  deleteIconBtn: {
    padding: 2,
    marginLeft: spacing.xs,
  },
  timelineDate: {
    fontSize: fontSize.caption,
    color: colors.textTertiary,
    marginTop: 1,
  },
  timelineDesc: {
    fontSize: fontSize.caption,
    color: colors.textSecondary,
    marginTop: 3,
    lineHeight: 17,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: spacing.sm,
  },
  tagChip: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagChipText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    backgroundColor: colors.cardBg,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm,
    minHeight: 52,
    ...shadow.card,
  },
  monthLabel: {
    fontSize: fontSize.bodyLg,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  weekDayLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: fontSize.caption,
    color: colors.textTertiary,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.cardBg,
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    ...shadow.card,
  },
  calCell: {
    width: '14.28%',
    alignItems: 'center',
    paddingVertical: 5,
  },
  calDayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calDayToday: {
    backgroundColor: colors.green,
  },
  calDaySelected: {
    backgroundColor: colors.greenBg,
    borderWidth: 1,
    borderColor: colors.green,
  },
  calDayText: {
    fontSize: fontSize.small,
    color: colors.textPrimary,
  },
  calDayTextToday: {
    color: colors.onPrimary,
    fontWeight: '600',
  },
  calDayTextSelected: {
    color: colors.green,
    fontWeight: '600',
  },
  calDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.amber,
    marginTop: 3,
  },
  calEntryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    backgroundColor: colors.cardBg,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm + 4,
    ...shadow.card,
  },
});
