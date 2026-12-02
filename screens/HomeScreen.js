import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Modal, Linking } from 'react-native';
import Alert from '../utils/alert';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenWrapper, Badge, ErrorState } from '../components/Common';
import { TimePickerField } from '../components/DateTimeFields';
import { colors, spacing, fontSize, radius, shadow } from '../utils/theme';
import {
  getActiveMedicines,
  markMedicineTaken,
  unmarkMedicineTaken,
  getLogForToday,
  getTodayDateString,
  formatDateIndo,
  getUpcomingControlVisit,
  daysBetween,
  getProfile,
} from '../utils/storage';

const STOCK_WARNING_THRESHOLD = 5;

// Sapaan singkat untuk baris atas header. Nama pengguna ditampilkan terpisah
// supaya hierarkinya sama seperti dashboard: konteks kecil, nama besar.
function getGreetingWord() {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

// Ubah nomor telepon lokal (0812..., +62812..., dst) jadi format yang dipahami wa.me
function buildWaLink(phone) {
  let digits = (phone || '').replace(/[^0-9]/g, '');
  if (digits.startsWith('0')) digits = '62' + digits.slice(1);
  else if (!digits.startsWith('62')) digits = '62' + digits;
  return `https://wa.me/${digits}`;
}

export default function HomeScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [medicines, setMedicines] = useState([]);
  const [todayLogs, setTodayLogs] = useState({});
  const [upcomingVisit, setUpcomingVisit] = useState(null);
  const [profile, setProfile] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null); // { medicine, jamInput }
  const [showContactPicker, setShowContactPicker] = useState(false);
  const [error, setError] = useState(null);

  const todayString = getTodayDateString();

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const meds = await getActiveMedicines();
      setMedicines(meds);

      const logsMap = {};
      for (const med of meds) {
        const log = await getLogForToday(med.id, todayString);
        if (log) logsMap[med.id] = log;
      }
      setTodayLogs(logsMap);

      const upcoming = await getUpcomingControlVisit();
      setUpcomingVisit(upcoming);

      const p = await getProfile();
      setProfile(p);

      setLoading(false);
    } catch (e) {
      setLoading(false);
      setError(e);
    }
  }, [todayString]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleToggleTaken = async (medicine) => {
    const sudahDiminum = !!todayLogs[medicine.id];
    if (sudahDiminum) {
      // Batalkan langsung tanpa konfirmasi (ini cuma undo)
      try {
        await unmarkMedicineTaken(medicine.id, todayString);
        await loadData();
      } catch (e) {
        Alert.alert('Gagal', e.message || 'Terjadi kesalahan, coba lagi.');
      }
    } else {
      // Buka modal konfirmasi jam sebelum menandai sebagai diminum
      const now = new Date();
      const jamSekarang = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setConfirmModal({ medicine, jamInput: jamSekarang });
    }
  };

  const handleEmergencyPress = () => {
    if (emergencyContacts.length === 1) {
      Linking.openURL(buildWaLink(emergencyContacts[0].phone)).catch(() => {});
    } else {
      setShowContactPicker(true);
    }
  };

  const handleOpenWaForContact = (contact) => {
    setShowContactPicker(false);
    Linking.openURL(buildWaLink(contact.phone)).catch(() => {});
  };

  const handleConfirmTaken = async () => {
    if (!confirmModal) return;
    const { medicine, jamInput } = confirmModal;

    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(jamInput)) {
      Alert.alert('Format jam salah', 'Gunakan format HH:MM, contoh 08:00 atau 21:30.');
      return;
    }

    try {
      await markMedicineTaken(medicine.id, medicine.scheduleTime, { takenAtTime: jamInput });
      setConfirmModal(null);
      await loadData();
    } catch (e) {
      Alert.alert('Gagal menyimpan', e.message || 'Terjadi kesalahan, coba lagi.');
    }
  };

  if (loading) {
    return (
      <ScreenWrapper style={styles.centerContent}>
        <ActivityIndicator size="large" color={colors.green} />
      </ScreenWrapper>
    );
  }

  // ===== FIX BUG: progress bar sekarang dihitung dari checklist obat HARI INI =====
  // Sebelumnya progress bar memakai statistik bulanan yang tidak nyambung secara visual
  // dengan checklist di bawahnya. Sekarang keduanya konsisten.
  const totalObatHariIni = medicines.length;
  const sudahDiminumHariIni = medicines.filter((m) => !!todayLogs[m.id]).length;
  const persenHariIni = totalObatHariIni > 0
    ? Math.round((sudahDiminumHariIni / totalObatHariIni) * 100)
    : 0;

  const arvMedicines = medicines.filter((m) => m.category === 'ARV');
  const emergencyContacts = profile?.emergencyContacts || [];

  if (error) {
    return (
      <ScreenWrapper style={styles.centerContent}>
        <ErrorState onRetry={loadData} />
      </ScreenWrapper>
    );
  }

  // Safety clamp: jika ada data lama yang sempat korup (stockRemaining > stockTotal akibat bug lama),
  // jangan tampilkan angka yang membingungkan - batasi maksimal sebesar stockTotal-nya sendiri
  const stokArv = arvMedicines.reduce((sum, m) => sum + Math.min(m.stockRemaining ?? 0, m.stockTotal ?? 0), 0);
  const stokArvTotal = arvMedicines.reduce((sum, m) => sum + (m.stockTotal ?? 0), 0);
  // Warning aktif kalau SALAH SATU obat ARV sudah di bawah ambang batas
  const stokMenipis = arvMedicines.some((m) => m.stockRemaining <= (m.lowStockThreshold ?? STOCK_WARNING_THRESHOLD));
  const arvStokMenipisList = arvMedicines.filter((m) => m.stockRemaining <= (m.lowStockThreshold ?? STOCK_WARNING_THRESHOLD));

  const isKontrolTerlambat = upcomingVisit?.status === 'terlambat';
  const isKontrolHariIni = upcomingVisit?.status === 'hari_ini';
  const hariMenujuKontrol = upcomingVisit ? Math.abs(daysBetween(todayString, upcomingVisit.date)) : null;

  const nickname = profile?.nickname?.trim();
  const initial = nickname ? nickname.charAt(0).toUpperCase() : null;

  // Aksi cepat memakai fitur yang sudah ada, bukan tombol dekoratif.
  const quickActions = [
    {
      key: 'tambah-obat',
      icon: 'add',
      label: 'Tambah obat',
      tint: colors.greenBg,
      color: colors.green,
      onPress: () => navigation.navigate('Obat', { screen: 'TambahObat' }),
    },
    {
      key: 'jadwal-kontrol',
      icon: 'calendar-outline',
      label: 'Jadwal kontrol',
      tint: colors.amberBg,
      color: colors.amber,
      onPress: () => navigation.navigate('Kontrol', { screen: 'TambahKontrol' }),
    },
    {
      key: 'catat-jurnal',
      icon: 'create-outline',
      label: 'Catat jurnal',
      tint: colors.greenBg,
      color: colors.green,
      onPress: () => navigation.navigate('Timeline', { screen: 'TambahTimeline' }),
    },
  ];

  // Menu tambahan (faskes, kontak darurat) tampil sebagai baris tautan di bawah daftar obat.
  const linkItems = [];
  if (profile?.faskesMapsUrl) {
    linkItems.push({
      key: 'faskes',
      icon: 'location-outline',
      label: 'Lokasi faskes',
      sub: 'Buka di peta',
      tint: colors.greenBg,
      color: colors.green,
      onPress: () => Linking.openURL(profile.faskesMapsUrl).catch(() => {}),
    });
  }
  if (emergencyContacts.length > 0) {
    linkItems.push({
      key: 'emergency',
      icon: 'call-outline',
      label: 'Nomor darurat',
      sub: emergencyContacts.length > 1 ? 'Pilih kontak' : 'Hubungi via WhatsApp',
      tint: colors.redBg,
      color: colors.red,
      onPress: handleEmergencyPress,
    });
  }

  return (
    <ScreenWrapper>
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>

        {/* ===== Header personal ===== */}
        <View style={styles.header}>
          <View style={styles.avatar}>
            {initial ? (
              <Text style={styles.avatarText}>{initial}</Text>
            ) : (
              <Ionicons name="heart" size={20} color={colors.green} />
            )}
          </View>
          <View style={styles.headerText}>
            <Text style={styles.dateText}>
              {getGreetingWord()} · {formatDateIndo(todayString)}
            </Text>
            <Text style={styles.greetingText} numberOfLines={1}>
              {nickname ? `Halo, ${nickname}` : 'Halo, Sahabat Vita'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.bellButton}
            onPress={() => navigation.navigate('Pengaturan')}
            accessibilityRole="button"
            accessibilityLabel="Buka pengaturan notifikasi"
          >
            <Ionicons name="notifications-outline" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* ===== Hero: progres obat hari ini ===== */}
        <View style={styles.heroCard}>
          <View style={styles.heroDecorOne} />
          <View style={styles.heroDecorTwo} />

          <View style={styles.heroTopRow}>
            <Text style={styles.heroLabel}>Obat hari ini</Text>
            <View style={styles.heroPill}>
              <Text style={styles.heroPillText}>
                {persenHariIni === 100 ? 'Selesai' : `${persenHariIni}% selesai`}
              </Text>
            </View>
          </View>

          <View style={styles.heroValueRow}>
            <Text style={styles.heroValue}>{sudahDiminumHariIni}</Text>
            <Text style={styles.heroValueTotal}>/ {totalObatHariIni}</Text>
          </View>

          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${persenHariIni}%` }]} />
          </View>

          <Text style={styles.heroFooter}>
            {totalObatHariIni === 0
              ? 'Belum ada obat aktif. Tambahkan obat pertamamu.'
              : persenHariIni === 100
              ? 'Semua obat hari ini sudah diminum. Kerja bagus.'
              : `${totalObatHariIni - sudahDiminumHariIni} obat belum dicatat hari ini`}
          </Text>

          <View style={styles.heroDivider} />

          <View style={styles.heroStockRow}>
            <View style={styles.heroStockLabelRow}>
              <Ionicons name="medkit-outline" size={15} color={colors.onPrimaryMuted} />
              <Text style={styles.heroStockLabel}>Stok ARV</Text>
            </View>
            <Text style={styles.heroStockValue}>
              {stokArv} <Text style={styles.heroStockUnit}>dari {stokArvTotal} tablet</Text>
            </Text>
          </View>
        </View>

        {/* Warning stok ARV menipis - hanya muncul kalau di bawah ambang batas */}
        {stokMenipis && (
          <TouchableOpacity
            style={styles.warningCard}
            onPress={() => navigation.navigate('Obat', { screen: 'DaftarObat' })}
            accessibilityRole="button"
            accessibilityLabel="Lihat stok obat yang hampir habis"
          >
            <View style={styles.warningIcon}>
              <Ionicons name="alert-circle" size={18} color={colors.amber} />
            </View>
            <View style={styles.warningBody}>
              <Text style={styles.warningTitle}>
                {arvStokMenipisList.length > 1 ? 'Beberapa obat ARV hampir habis' : 'Stok ARV hampir habis'}
              </Text>
              <Text style={styles.warningSub} numberOfLines={2}>
                {arvStokMenipisList.map((m) => `${m.name} (${m.stockRemaining} tablet)`).join(', ')}
                {' '}segera ambil obat baru
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.amber} />
          </TouchableOpacity>
        )}

        {/* ===== Aksi cepat ===== */}
        <Text style={styles.sectionHeading}>Aksi cepat</Text>
        <View style={styles.quickRow}>
          {quickActions.map((action) => (
            <TouchableOpacity
              key={action.key}
              style={styles.quickItem}
              onPress={action.onPress}
              accessibilityRole="button"
              accessibilityLabel={action.label}
            >
              <View style={[styles.quickIcon, { backgroundColor: action.tint }]}>
                <Ionicons name={action.icon} size={20} color={action.color} />
              </View>
              <Text style={styles.quickLabel} numberOfLines={2}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ===== Kartu pengingat: jadwal kontrol ===== */}
        <Text style={styles.sectionHeading}>Jadwal kontrol</Text>
        {(() => {
          if (!upcomingVisit) {
            return (
              <TouchableOpacity
                style={styles.reminderCard}
                onPress={() => navigation.navigate('Kontrol', { screen: 'TambahKontrol' })}
                accessibilityRole="button"
                accessibilityLabel="Tambah jadwal kontrol"
              >
                <View style={[styles.reminderIcon, { backgroundColor: colors.greenBg }]}>
                  <Ionicons name="calendar-outline" size={20} color={colors.green} />
                </View>
                <View style={styles.reminderBody}>
                  <Text style={styles.reminderTitle}>Belum ada jadwal kontrol</Text>
                  <Text style={styles.reminderSub}>Ketuk untuk menambah jadwal pertama</Text>
                </View>
                <Ionicons name="add-circle-outline" size={20} color={colors.green} />
              </TouchableOpacity>
            );
          }

          const isTerlambat = upcomingVisit.status === 'terlambat';
          const isHariIni = upcomingVisit.status === 'hari_ini';
          const isHighlight = isHariIni;
          const titleColor = isHighlight ? colors.onPrimary : colors.textPrimary;
          const subColor = isHighlight ? colors.onPrimaryMuted : colors.textTertiary;
          const iconTint = isTerlambat ? colors.red : isHighlight ? 'rgba(255,255,255,0.18)' : colors.greenBg;
          const iconColor = isTerlambat ? colors.red : isHighlight ? colors.onPrimary : colors.green;

          return (
            <TouchableOpacity
              style={[
                styles.reminderCard,
                isHighlight && styles.reminderCardToday,
                isTerlambat && styles.reminderCardDanger,
              ]}
              onPress={() => navigation.navigate('Kontrol', { screen: 'DaftarKontrol' })}
              accessibilityRole="button"
              accessibilityLabel="Lihat jadwal kontrol"
            >
              <View style={[styles.reminderIcon, { backgroundColor: iconTint }]}>
                <Ionicons
                  name={isTerlambat ? 'alert-circle' : 'calendar'}
                  size={20}
                  color={iconColor}
                />
              </View>
              <View style={styles.reminderBody}>
                <Text style={[styles.reminderTitle, { color: isTerlambat ? colors.red : titleColor }]}>
                  {isTerlambat ? 'Jadwal kontrol terlewat' : isHariIni ? 'Kontrol hari ini' : 'Kontrol berikutnya'}
                </Text>
                <Text style={[styles.reminderSub, { color: isTerlambat ? colors.red : subColor }]}>
                  {formatDateIndo(upcomingVisit.date)}
                  {isTerlambat
                    ? ` · terlambat ${Math.abs(daysBetween(upcomingVisit.date, todayString))} hari`
                    : isHariIni
                    ? ' · jangan lupa datang'
                    : ` · ${hariMenujuKontrol} hari lagi`}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={isTerlambat ? colors.red : isHighlight ? colors.onPrimary : colors.textTertiary}
              />
            </TouchableOpacity>
          );
        })()}

        {/* ===== Daftar obat hari ini ===== */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionHeadingInline}>Obat hari ini</Text>
          <Text style={styles.sectionMeta}>{totalObatHariIni} obat</Text>
        </View>

        {medicines.length === 0 && (
          <View style={styles.emptyCard}>
            <Ionicons name="medical-outline" size={22} color={colors.textTertiary} />
            <Text style={styles.emptyText}>Belum ada obat. Tambahkan lewat aksi cepat di atas.</Text>
          </View>
        )}

        {medicines.map((obat) => {
          const sudahDiminum = !!todayLogs[obat.id];
          return (
            <View key={obat.id} style={styles.medItem}>
              <View style={[styles.medIcon, { backgroundColor: sudahDiminum ? colors.successBg : colors.surfaceMuted }]}>
                <Ionicons
                  name="medical"
                  size={18}
                  color={sudahDiminum ? colors.success : colors.textSecondary}
                />
              </View>
              <View style={styles.medInfo}>
                <View style={styles.medNameRow}>
                  <Text style={styles.medName} numberOfLines={1}>{obat.name}</Text>
                  {obat.category === 'ARV' && <Badge text="ARV" variant="green" />}
                  {obat.category === 'pendamping' && <Badge text="Pendamping" variant="gray" />}
                  {obat.category === 'temporer' && <Badge text="Temporer" variant="amber" />}
                </View>
                <Text style={styles.medSub} numberOfLines={1}>
                  {obat.scheduleTime || 'Tanpa jam tetap'} · {obat.mealRule}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.medCheck, sudahDiminum && styles.medCheckDone]}
                onPress={() => handleToggleTaken(obat)}
                accessibilityRole="button"
                accessibilityState={{ checked: sudahDiminum }}
                accessibilityLabel={`${sudahDiminum ? 'Batalkan' : 'Tandai'} obat ${obat.name} sebagai diminum`}
              >
                <Ionicons
                  name="checkmark"
                  size={18}
                  color={sudahDiminum ? colors.onPrimary : colors.textTertiary}
                />
              </TouchableOpacity>
            </View>
          );
        })}

        {/* ===== Tautan tambahan (faskes, kontak darurat) ===== */}
        {linkItems.length > 0 && (
          <View style={styles.linkCard}>
            {linkItems.map((item, index) => (
              <TouchableOpacity
                key={item.key}
                style={[styles.linkRow, index > 0 && styles.linkRowBorder]}
                onPress={item.onPress}
                accessibilityRole="button"
                accessibilityLabel={item.label}
              >
                <View style={[styles.linkIcon, { backgroundColor: item.tint }]}>
                  <Ionicons name={item.icon} size={18} color={item.color} />
                </View>
                <View style={styles.linkBody}>
                  <Text style={styles.linkLabel}>{item.label}</Text>
                  <Text style={styles.linkSub}>{item.sub}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
              </TouchableOpacity>
            ))}
          </View>
        )}

      </ScrollView>

      <Modal visible={!!confirmModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Konfirmasi minum obat</Text>
            <Text style={styles.modalSub}>
              {confirmModal?.medicine.name}
              {confirmModal?.medicine.scheduleTime ? ` · terjadwal ${confirmModal.medicine.scheduleTime}` : ' · tanpa jam tetap'}
            </Text>
            <Text style={styles.modalFieldLabel}>Jam diminum</Text>
            <TimePickerField
              value={confirmModal?.jamInput}
              onChange={(jam) => setConfirmModal((prev) => ({ ...prev, jamInput: jam }))}
              placeholder="Pilih jam"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setConfirmModal(null)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleConfirmTaken}>
                <Text style={styles.modalSaveText}>Konfirmasi</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showContactPicker} transparent animationType="slide">
        <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={() => setShowContactPicker(false)}>
          <View style={styles.pickerSheet}>
            <Text style={styles.pickerSheetTitle}>Hubungi siapa?</Text>
            {emergencyContacts.map((contact) => (
              <TouchableOpacity
                key={contact.id}
                style={styles.pickerOption}
                onPress={() => handleOpenWaForContact(contact)}
              >
                <View>
                  <Text style={styles.pickerOptionText}>{contact.name || 'Kontak darurat'}</Text>
                  <Text style={styles.pickerOptionSub}>{contact.phone}</Text>
                </View>
                <Ionicons name="logo-whatsapp" size={20} color={colors.success} />
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    backgroundColor: colors.greenBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: fontSize.bodyLg,
    fontWeight: '700',
    color: colors.green,
  },
  headerText: {
    flex: 1,
  },
  dateText: {
    fontSize: fontSize.caption,
    color: colors.textTertiary,
  },
  greetingText: {
    fontSize: fontSize.h1 - 4,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: colors.textPrimary,
    marginTop: 2,
  },
  bellButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.cardBg,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },

  // Hero
  heroCard: {
    backgroundColor: colors.heroBg,
    backgroundImage: colors.heroGradient,
    borderRadius: radius.xl,
    padding: 22,
    marginBottom: spacing.md,
    overflow: 'hidden',
    ...shadow.raised,
  },
  heroDecorOne: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    top: -58,
    right: -34,
  },
  heroDecorTwo: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    bottom: -40,
    left: -24,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heroLabel: {
    fontSize: fontSize.small,
    fontWeight: '600',
    color: colors.onPrimaryMuted,
  },
  heroPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  heroPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.onPrimary,
  },
  heroValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: spacing.sm,
  },
  heroValue: {
    fontSize: 44,
    fontWeight: '700',
    letterSpacing: -1.2,
    color: colors.onPrimary,
  },
  heroValueTotal: {
    fontSize: fontSize.h2,
    fontWeight: '600',
    color: colors.onPrimaryMuted,
  },
  progressBg: {
    height: 8,
    backgroundColor: colors.onPrimaryTrack,
    borderRadius: radius.full,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
    backgroundColor: colors.onPrimary,
  },
  heroFooter: {
    fontSize: fontSize.caption,
    color: colors.onPrimaryMuted,
    marginTop: spacing.sm + 2,
  },
  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  heroStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heroStockLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroStockLabel: {
    fontSize: fontSize.caption,
    fontWeight: '600',
    color: colors.onPrimaryMuted,
  },
  heroStockValue: {
    fontSize: fontSize.small,
    fontWeight: '700',
    color: colors.onPrimary,
  },
  heroStockUnit: {
    fontSize: fontSize.caption,
    fontWeight: '400',
    color: colors.onPrimaryMuted,
  },

  // Warning
  warningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    backgroundColor: colors.amberBg,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  warningIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.cardBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningBody: {
    flex: 1,
  },
  warningTitle: {
    fontSize: fontSize.small,
    fontWeight: '600',
    color: colors.brown,
  },
  warningSub: {
    fontSize: fontSize.caption,
    color: colors.brown,
    marginTop: 2,
    lineHeight: 16,
  },

  // Section headers
  sectionHeading: {
    fontSize: fontSize.bodyLg,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm + 4,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    marginBottom: spacing.sm + 4,
  },
  sectionHeadingInline: {
    fontSize: fontSize.bodyLg,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: colors.textPrimary,
  },
  sectionMeta: {
    fontSize: fontSize.caption,
    color: colors.textTertiary,
  },

  // Quick actions
  quickRow: {
    flexDirection: 'row',
    gap: spacing.sm + 4,
    marginBottom: spacing.sm,
  },
  quickItem: {
    flex: 1,
    backgroundColor: colors.cardBg,
    borderRadius: radius.lg,
    padding: spacing.md - 2,
    minHeight: 96,
    justifyContent: 'space-between',
    ...shadow.card,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: fontSize.caption,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: spacing.sm,
    lineHeight: 16,
  },

  // Reminder
  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    backgroundColor: colors.cardBg,
    borderRadius: radius.lg,
    padding: spacing.md,
    minHeight: 76,
    ...shadow.card,
  },
  reminderCardToday: {
    backgroundColor: colors.heroBg,
    backgroundImage: colors.heroGradient,
  },
  reminderCardDanger: {
    backgroundColor: colors.redBg,
  },
  reminderIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderBody: {
    flex: 1,
  },
  reminderTitle: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  reminderSub: {
    fontSize: fontSize.caption,
    color: colors.textTertiary,
    marginTop: 2,
  },

  // Medicine rows
  emptyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.cardBg,
    borderRadius: radius.lg,
    padding: spacing.md,
    ...shadow.card,
  },
  emptyText: {
    flex: 1,
    fontSize: fontSize.caption,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  medItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    backgroundColor: colors.cardBg,
    borderRadius: radius.lg,
    padding: 14,
    minHeight: 72,
    marginBottom: spacing.sm + 2,
    ...shadow.card,
  },
  medIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medInfo: {
    flex: 1,
  },
  medNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  medName: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  medSub: {
    fontSize: fontSize.caption,
    color: colors.textTertiary,
    marginTop: 2,
  },
  medCheck: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medCheckDone: {
    backgroundColor: colors.green,
  },

  // Secondary links
  linkCard: {
    backgroundColor: colors.cardBg,
    borderRadius: radius.lg,
    marginTop: spacing.md,
    overflow: 'hidden',
    ...shadow.card,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    minHeight: 64,
  },
  linkRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  linkIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkBody: {
    flex: 1,
  },
  linkLabel: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  linkSub: {
    fontSize: fontSize.caption,
    color: colors.textTertiary,
    marginTop: 1,
  },

  // Modals
  pickerOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    backgroundColor: colors.cardBg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    maxHeight: '70%',
  },
  pickerSheetTitle: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    color: colors.textPrimary,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    minHeight: 60,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  pickerOptionText: {
    fontSize: fontSize.body,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  pickerOptionSub: {
    fontSize: fontSize.caption,
    color: colors.textTertiary,
    marginTop: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalBox: {
    backgroundColor: colors.cardBg,
    borderRadius: radius.xl,
    padding: spacing.lg,
    width: '100%',
    maxWidth: 420,
    ...shadow.raised,
  },
  modalTitle: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  modalSub: {
    fontSize: fontSize.small,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  modalFieldLabel: {
    fontSize: fontSize.caption,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  modalCancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    color: colors.textSecondary,
    fontSize: fontSize.body,
    fontWeight: '600',
  },
  modalSaveBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: {
    color: colors.onPrimary,
    fontSize: fontSize.body,
    fontWeight: '600',
  },
});
