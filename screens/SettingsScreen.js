import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, Modal, Platform, KeyboardAvoidingView } from 'react-native';
import Alert from '../utils/alert';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import { ScreenWrapper, ErrorState } from '../components/Common';
import { colors, spacing, fontSize, radius, shadow } from '../utils/theme';
import {
  getProfile,
  saveProfile,
  exportAllDataAsCsv,
  importAllDataFromCsv,
  clearAllData,
  getTodayDateString,
  setPinCode,
  disablePin,
  verifyPinCode,
  signOutUser,
  updateUserEmail,
  getSession,
  requestPinResetEmail,
  addEmergencyContact,
  updateEmergencyContact,
  deleteEmergencyContact,
} from '../utils/storage';
import PinSetupModal from './PinSetupModal';
import {
  requestNotificationPermission,
  cancelAllNotifications,
  rescheduleAllMedicineReminders,
  rescheduleControlReminder,
} from '../utils/notifications';

export default function SettingsScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [userEmail, setUserEmail] = useState('');
  const [showChangeEmail, setShowChangeEmail] = useState(false);
  const [newEmailInput, setNewEmailInput] = useState('');
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  const [showEditNickname, setShowEditNickname] = useState(false);
  const [nicknameInput, setNicknameInput] = useState('');

  const [showEditFaskes, setShowEditFaskes] = useState(false);
  const [faskesInput, setFaskesInput] = useState('');
  const [faskesMapsUrlInput, setFaskesMapsUrlInput] = useState('');

  const [showEmergencyForm, setShowEmergencyForm] = useState(false);
  const [editingContactId, setEditingContactId] = useState(null); // null = tambah baru
  const [contactNameInput, setContactNameInput] = useState('');
  const [contactPhoneInput, setContactPhoneInput] = useState('');

  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearConfirmInput, setClearConfirmInput] = useState('');

  const [showPinSetup, setShowPinSetup] = useState(false);
  const [showPinVerify, setShowPinVerify] = useState(false);
  const [pinVerifyInput, setPinVerifyInput] = useState('');
  const [pinVerifyPurpose, setPinVerifyPurpose] = useState(null); // 'disable' | 'change'

  const [showExportResult, setShowExportResult] = useState(false);
  const [exportedText, setExportedText] = useState('');
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [error, setError] = useState(null);

  const [showImportInput, setShowImportInput] = useState(false);
  const [importText, setImportText] = useState('');

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const p = await getProfile();
      setProfile(p);
      const session = await getSession();
      setUserEmail(session?.user?.email || '');
    } catch (e) {
      setError(e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleOpenEditNickname = () => {
    setNicknameInput(profile?.nickname || '');
    setShowEditNickname(true);
  };

  const handleSaveNickname = async () => {
    if (!nicknameInput.trim()) {
      Alert.alert('Nama kosong', 'Mohon isi nama panggilan.');
      return;
    }
    try {
      await saveProfile({ nickname: nicknameInput.trim() });
      setShowEditNickname(false);
      await loadData();
    } catch (e) {
      Alert.alert('Gagal menyimpan', e.message || 'Terjadi kesalahan, coba lagi.');
    }
  };

  const handleOpenEditFaskes = () => {
    setFaskesInput(profile?.faskes || '');
    setFaskesMapsUrlInput(profile?.faskesMapsUrl || '');
    setShowEditFaskes(true);
  };

  const handleSaveFaskes = async () => {
    try {
      await saveProfile({ faskes: faskesInput.trim(), faskesMapsUrl: faskesMapsUrlInput.trim() });
      setShowEditFaskes(false);
      await loadData();
    } catch (e) {
      Alert.alert('Gagal menyimpan', e.message || 'Terjadi kesalahan, coba lagi.');
    }
  };

  const handleOpenAddContact = () => {
    if ((profile?.emergencyContacts || []).length >= 3) {
      Alert.alert('Sudah maksimal', 'Maksimal 3 kontak darurat. Hapus salah satu dulu kalau mau ganti.');
      return;
    }
    setEditingContactId(null);
    setContactNameInput('');
    setContactPhoneInput('');
    setShowEmergencyForm(true);
  };

  const handleOpenEditContact = (contact) => {
    setEditingContactId(contact.id);
    setContactNameInput(contact.name || '');
    setContactPhoneInput(contact.phone || '');
    setShowEmergencyForm(true);
  };

  const handleSaveContact = async () => {
    if (!contactPhoneInput.trim()) {
      Alert.alert('Nomor kosong', 'Mohon isi nomor telepon.');
      return;
    }
    try {
      if (editingContactId) {
        await updateEmergencyContact(editingContactId, { name: contactNameInput.trim(), phone: contactPhoneInput.trim() });
      } else {
        await addEmergencyContact({ name: contactNameInput.trim(), phone: contactPhoneInput.trim() });
      }
      setShowEmergencyForm(false);
      await loadData();
    } catch (e) {
      Alert.alert('Gagal menyimpan', e.message || 'Terjadi kesalahan, coba lagi.');
    }
  };

  const handleDeleteContact = (contact) => {
    Alert.alert('Hapus kontak ini?', `"${contact.name || contact.phone}" akan dihapus dari daftar kontak darurat.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteEmergencyContact(contact.id);
            await loadData();
          } catch (e) {
            Alert.alert('Gagal menghapus', e.message || 'Terjadi kesalahan, coba lagi.');
          }
        },
      },
    ]);
  };

  // Toggle PIN: kalau mau AKTIFKAN -> buka setup PIN baru.
  // Kalau mau MATIKAN dan PIN sudah aktif -> minta verifikasi PIN lama dulu demi keamanan.
  const handleTogglePin = () => {
    if (profile?.pinEnabled) {
      setPinVerifyPurpose('disable');
      setPinVerifyInput('');
      setShowPinVerify(true);
    } else {
      setShowPinSetup(true);
    }
  };

  const handleOpenChangePin = () => {
    setPinVerifyPurpose('change');
    setPinVerifyInput('');
    setShowPinVerify(true);
  };

  const handleConfirmPinVerify = async () => {
    try {
      const isValid = await verifyPinCode(pinVerifyInput);
      if (!isValid) {
        Alert.alert('PIN salah', 'PIN yang kamu masukkan tidak cocok.');
        return;
      }
      setShowPinVerify(false);
      if (pinVerifyPurpose === 'disable') {
        await disablePin();
        await loadData();
        Alert.alert('PIN dimatikan', 'Aplikasi tidak akan meminta PIN lagi saat dibuka.');
      } else if (pinVerifyPurpose === 'change') {
        setShowPinSetup(true);
      }
    } catch (e) {
      Alert.alert('Gagal', e.message || 'Terjadi kesalahan, coba lagi.');
    }
  };

  const handleForgotPinFromSettings = async () => {
    try {
      const session = await getSession();
      const email = session?.user?.email;
      if (!email) {
        Alert.alert('Gagal', 'Tidak bisa menemukan email akunmu.');
        return;
      }
      setShowPinVerify(false);
      await requestPinResetEmail(email);
      Alert.alert('Cek email kamu', `Link untuk membuat PIN baru sudah dikirim ke ${email}.`);
    } catch (e) {
      Alert.alert('Gagal mengirim email', e.message || 'Terjadi kesalahan, coba lagi.');
    }
  };

  const handlePinSetupComplete = async (newPin) => {
    try {
      await setPinCode(newPin);
      setShowPinSetup(false);
      await loadData();
      Alert.alert('PIN tersimpan', 'PIN kamu sudah aktif dan akan diminta setiap kali membuka Vita.');
    } catch (e) {
      Alert.alert('Gagal menyimpan', e.message || 'Terjadi kesalahan, coba lagi.');
    }
  };

  const handleToggleNotifications = async () => {
    try {
      if (profile?.notificationsEnabled) {
        await cancelAllNotifications();
        await saveProfile({ notificationsEnabled: false });
        await loadData();
      } else {
        const granted = await requestNotificationPermission();
        if (!granted) {
          Alert.alert(
            'Izin notifikasi ditolak',
            Platform.OS === 'web'
              ? 'Pengingat terjadwal (jam minum obat & kontrol) belum didukung di versi web Vita. Gunakan aplikasi mobile untuk fitur ini.'
              : 'Vita tidak bisa mengirim pengingat tanpa izin notifikasi. Aktifkan izin notifikasi untuk Vita di pengaturan HP kamu.'
          );
          return;
        }
        await saveProfile({ notificationsEnabled: true });
        try {
          await rescheduleAllMedicineReminders();
          await rescheduleControlReminder();
        } catch (e) {}
        await loadData();
        Alert.alert('Pengingat aktif', 'Vita akan mengingatkan jam minum obat dan jadwal kontrol.');
      }
    } catch (e) {
      Alert.alert('Gagal', e.message || 'Terjadi kesalahan, coba lagi.');
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const csv = await exportAllDataAsCsv();
      setExportedText(csv);
      setCopiedFeedback(false);
      setShowExportResult(true);
    } catch (e) {
      Alert.alert('Gagal mengekspor', 'Terjadi kesalahan saat menyiapkan data.');
    } finally {
      setExporting(false);
    }
  };

  const handleCopyExport = async () => {
    await Clipboard.setStringAsync(exportedText);
    setCopiedFeedback(true);
    setTimeout(() => setCopiedFeedback(false), 2500);
  };

  const handleOpenImport = () => {
    setImportText('');
    setShowImportInput(true);
  };

  const handlePasteFromClipboard = async () => {
    const text = await Clipboard.getStringAsync();
    setImportText(text);
  };

  const handleConfirmImport = () => {
    if (!importText.trim()) {
      Alert.alert('Teks kosong', 'Tempel (paste) data backup terlebih dahulu.');
      return;
    }
    if (!importText.includes('===SECTION:')) {
      Alert.alert('Format tidak dikenali', 'Teks ini sepertinya bukan hasil ekspor Vita. Pastikan kamu menempel teks lengkap dari backup.');
      return;
    }

    Alert.alert(
      'Impor data?',
      'Semua data yang ada saat ini akan DIGANTI dengan data dari teks backup ini. Tindakan ini tidak bisa dibatalkan.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Ya, impor',
          style: 'destructive',
          onPress: async () => {
            setImporting(true);
            try {
              await importAllDataFromCsv(importText);
              await loadData();
              setShowImportInput(false);
              Alert.alert('Berhasil', 'Data berhasil diimpor.');
            } catch (e) {
              Alert.alert('Gagal mengimpor', 'Teks tidak valid atau rusak.');
            } finally {
              setImporting(false);
            }
          },
        },
      ]
    );
  };

  const handleSaveNewEmail = async () => {
    const email = newEmailInput.trim();
    if (!email || !email.includes('@')) {
      Alert.alert('Email tidak valid', 'Masukkan alamat email yang benar.');
      return;
    }
    if (email.toLowerCase() === (userEmail || '').toLowerCase()) {
      Alert.alert('Email sama', 'Email baru sama dengan email yang sedang dipakai.');
      return;
    }
    try {
      await updateUserEmail(email);
      setShowChangeEmail(false);
      setNewEmailInput('');
      Alert.alert(
        'Cek email kamu',
        `Link konfirmasi sudah dikirim ke ${email}. Email baru baru aktif setelah kamu klik link itu (cek juga inbox email lama kalau diminta konfirmasi di sana).`
      );
    } catch (e) {
      Alert.alert('Gagal mengganti email', e.message || 'Terjadi kesalahan, coba lagi.');
    }
  };

  const handleSignOut = () => {
    Alert.alert('Keluar dari akun?', 'Kamu bisa login lagi kapan saja dengan email dan password yang sama.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluar',
        style: 'destructive',
        onPress: async () => {
          await signOutUser();
        },
      },
    ]);
  };

  const handleConfirmClearAll = async () => {
    const today = getTodayDateString();
    if (clearConfirmInput.trim() !== today) {
      Alert.alert('Konfirmasi tidak cocok', `Ketik tanggal hari ini (${today}) dengan benar.`);
      return;
    }
    try {
      await clearAllData();
      setShowClearConfirm(false);
      Alert.alert('Selesai', 'Semua data telah dihapus. Silakan tutup dan buka ulang aplikasi.');
    } catch (e) {
      Alert.alert('Gagal menghapus', e.message || 'Terjadi kesalahan, coba lagi.');
    }
  };

  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Pengaturan</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
      >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {error && <ErrorState onRetry={loadData} />}
        {!error && <>

        <Text style={styles.sectionHeading}>Akun</Text>
        <View style={styles.sectionCard}>
          <View style={styles.row}>
            <View style={[styles.rowIcon, { backgroundColor: colors.greenBg }]}>
              <Ionicons name="mail-outline" size={16} color={colors.green} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Login sebagai</Text>
              <Text style={styles.rowSub}>{userEmail || '-'}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.row} onPress={() => { setNewEmailInput(''); setShowChangeEmail(true); }}>
            <View style={[styles.rowIcon, { backgroundColor: colors.surfaceMuted }]}>
              <Ionicons name="create-outline" size={16} color={colors.textSecondary} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Ganti email</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.row, { borderBottomWidth: 0 }]} onPress={handleSignOut}>
            <View style={[styles.rowIcon, { backgroundColor: colors.redBg }]}>
              <Ionicons name="log-out-outline" size={16} color={colors.red} />
            </View>
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: colors.red }]}>Keluar</Text>
            </View>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionHeading}>Profil</Text>
        <View style={styles.sectionCard}>
          <TouchableOpacity style={styles.row} onPress={handleOpenEditNickname}>
            <View style={[styles.rowIcon, { backgroundColor: colors.greenBg }]}>
              <Ionicons name="person-outline" size={16} color={colors.green} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Nama panggilan</Text>
              <Text style={styles.rowSub}>{profile?.nickname || 'Belum diatur'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={handleOpenEditFaskes}>
            <View style={[styles.rowIcon, { backgroundColor: colors.greenBg }]}>
              <Ionicons name="medkit-outline" size={16} color={colors.green} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Faskes utama</Text>
              <Text style={styles.rowSub}>{profile?.faskes || 'Belum diatur'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
          </TouchableOpacity>

          {(profile?.emergencyContacts || []).length === 0 && (
            <TouchableOpacity style={[styles.row, { borderBottomWidth: 0 }]} onPress={handleOpenAddContact}>
              <View style={[styles.rowIcon, { backgroundColor: colors.redBg }]}>
                <Ionicons name="call-outline" size={16} color={colors.red} />
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>Kontak darurat</Text>
                <Text style={styles.rowSub}>Belum diatur - ketuk untuk tambah</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
            </TouchableOpacity>
          )}

          {(profile?.emergencyContacts || []).map((contact, idx, arr) => (
            <TouchableOpacity
              key={contact.id}
              style={[styles.row, idx === arr.length - 1 && arr.length >= 3 && { borderBottomWidth: 0 }]}
              onPress={() => handleOpenEditContact(contact)}
            >
              <View style={[styles.rowIcon, { backgroundColor: colors.redBg }]}>
                <Ionicons name="call-outline" size={16} color={colors.red} />
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>{contact.name || 'Kontak darurat'}</Text>
                <Text style={styles.rowSub}>{contact.phone}</Text>
              </View>
              <TouchableOpacity onPress={() => handleDeleteContact(contact)} style={{ padding: 4, marginRight: 2 }}>
                <Ionicons name="trash-outline" size={15} color={colors.textTertiary} />
              </TouchableOpacity>
              <Ionicons name="pencil-outline" size={15} color={colors.textTertiary} />
            </TouchableOpacity>
          ))}

          {(profile?.emergencyContacts || []).length > 0 && (profile?.emergencyContacts || []).length < 3 && (
            <TouchableOpacity style={[styles.row, { borderBottomWidth: 0 }]} onPress={handleOpenAddContact}>
              <View style={[styles.rowIcon, { backgroundColor: colors.surfaceMuted }]}>
                <Ionicons name="add" size={16} color={colors.textSecondary} />
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>Tambah kontak darurat</Text>
                <Text style={styles.rowSub}>{(profile?.emergencyContacts || []).length}/3 kontak</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.sectionHeading}>Notifikasi</Text>
        <View style={styles.sectionCard}>
          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <View style={[styles.rowIcon, { backgroundColor: colors.greenBg }]}>
              <Ionicons name="notifications-outline" size={16} color={colors.green} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Pengingat obat & kontrol</Text>
              <Text style={styles.rowSub}>
                {profile?.notificationsEnabled ? 'Aktif Â· sesuai jam minum tiap obat' : 'Nonaktif'}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.toggle, profile?.notificationsEnabled ? styles.toggleOn : styles.toggleOff]}
              onPress={handleToggleNotifications}
            >
              <View style={[styles.toggleKnob, profile?.notificationsEnabled && styles.toggleKnobOn]} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.sectionHeading}>Keamanan</Text>
        <View style={styles.sectionCard}>
          <View style={[styles.row, !profile?.pinEnabled && { borderBottomWidth: 0 }]}>
            <View style={[styles.rowIcon, { backgroundColor: colors.greenBg }]}>
              <Ionicons name="lock-closed-outline" size={16} color={colors.green} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Kunci PIN</Text>
              <Text style={styles.rowSub}>
                {profile?.pinEnabled ? 'Aktif Â· diminta saat membuka Vita' : 'Nonaktif'}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.toggle, profile?.pinEnabled ? styles.toggleOn : styles.toggleOff]}
              onPress={handleTogglePin}
            >
              <View style={[styles.toggleKnob, profile?.pinEnabled && styles.toggleKnobOn]} />
            </TouchableOpacity>
          </View>
          {profile?.pinEnabled && (
            <TouchableOpacity style={[styles.row, { borderBottomWidth: 0 }]} onPress={handleOpenChangePin}>
              <View style={[styles.rowIcon, { backgroundColor: colors.surfaceMuted }]}>
                <Ionicons name="key-outline" size={16} color={colors.textSecondary} />
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>Ubah PIN</Text>
                <Text style={styles.rowSub}>Ganti 6 digit PIN saat ini</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.sectionHeading}>Data & backup</Text>
        <View style={styles.sectionCard}>
          <TouchableOpacity style={styles.row} onPress={handleExport} disabled={exporting}>
            <View style={[styles.rowIcon, { backgroundColor: colors.surfaceMuted }]}>
              <Ionicons name="copy-outline" size={16} color={colors.textSecondary} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Ekspor data</Text>
              <Text style={styles.rowSub}>{exporting ? 'Menyiapkan...' : 'Salin semua data sebagai teks'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.row, { borderBottomWidth: 0 }]} onPress={handleOpenImport} disabled={importing}>
            <View style={[styles.rowIcon, { backgroundColor: colors.surfaceMuted }]}>
              <Ionicons name="clipboard-outline" size={16} color={colors.textSecondary} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Impor data</Text>
              <Text style={styles.rowSub}>{importing ? 'Memproses...' : 'Tempel teks backup untuk memulihkan'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>
        <Text style={styles.sectionNote}>
          Ekspor akan menyalin seluruh data (profil, obat, log minum, riwayat botol, kontrol, timeline) sebagai teks ke clipboard.
          Tempel ke Notes, WhatsApp ke diri sendiri, atau email sebagai cadangan. Untuk memulihkan, salin teks itu lalu gunakan menu Impor.
        </Text>

        <Text style={styles.sectionHeading}>Tentang</Text>
        <View style={styles.sectionCard}>
          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <View style={[styles.rowIcon, { backgroundColor: colors.greenBg }]}>
              <Ionicons name="heart-outline" size={16} color={colors.green} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Tentang Vita</Text>
              <Text style={styles.rowSub}>
                Vita dibuat sebagai teman sehari-hari untuk teman-teman ODHIV - membantu menjaga
                kepatuhan minum ARV, mengingat jadwal kontrol, dan mencatat perjalanan kesehatan
                dengan tenang dan privat. Setiap data tersimpan aman di akunmu sendiri dan tidak
                bisa dilihat siapa pun selain kamu.
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionHeading}>Zona berbahaya</Text>
        <View style={styles.sectionCard}>
          <TouchableOpacity
            style={[styles.row, { borderBottomWidth: 0 }]}
            onPress={() => { setClearConfirmInput(''); setShowClearConfirm(true); }}
          >
            <View style={[styles.rowIcon, { backgroundColor: colors.redBg }]}>
              <Ionicons name="trash-outline" size={16} color={colors.red} />
            </View>
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: colors.red }]}>Hapus semua data</Text>
              <Text style={styles.rowSub}>Tidak bisa dibatalkan. Ekspor dulu kalau perlu cadangan.</Text>
            </View>
          </TouchableOpacity>
        </View>

        </>}
      </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={showChangeEmail} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Ganti email</Text>
            <Text style={styles.modalSub}>
              Email sekarang: {userEmail || '-'}. Link konfirmasi akan dikirim ke email baru, dan
              email baru baru berlaku setelah link itu diklik.
            </Text>
            <TextInput
              style={styles.modalInput}
              value={newEmailInput}
              onChangeText={setNewEmailInput}
              placeholder="email.baru@contoh.com"
              placeholderTextColor={colors.textTertiary}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowChangeEmail(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveNewEmail}>
                <Text style={styles.modalSaveText}>Kirim konfirmasi</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showEditNickname} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Ubah nama panggilan</Text>
            <TextInput
              style={styles.modalInput}
              value={nicknameInput}
              onChangeText={setNicknameInput}
              placeholder="Nama panggilan"
              placeholderTextColor={colors.textTertiary}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowEditNickname(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveNickname}>
                <Text style={styles.modalSaveText}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showEditFaskes} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Ubah faskes utama</Text>
            <TextInput
              style={styles.modalInput}
              value={faskesInput}
              onChangeText={setFaskesInput}
              placeholder="Contoh: RSUD Soreang"
              placeholderTextColor={colors.textTertiary}
            />
            <Text style={styles.modalFieldLabelSmall}>Link Google Maps (opsional)</Text>
            <TextInput
              style={styles.modalInput}
              value={faskesMapsUrlInput}
              onChangeText={setFaskesMapsUrlInput}
              placeholder="Tempel link dari Google Maps di sini"
              placeholderTextColor={colors.textTertiary}
              autoCapitalize="none"
              keyboardType="url"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowEditFaskes(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveFaskes}>
                <Text style={styles.modalSaveText}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showEmergencyForm} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{editingContactId ? 'Ubah kontak darurat' : 'Tambah kontak darurat'}</Text>
            <Text style={styles.modalSub}>Kontak yang bisa dihubungi saat keadaan darurat (keluarga, teman dekat, atau faskes).</Text>
            <Text style={styles.modalFieldLabelSmall}>Nama</Text>
            <TextInput
              style={styles.modalInput}
              value={contactNameInput}
              onChangeText={setContactNameInput}
              placeholder="Contoh: Ibu, Kak Rina, dr. Santika"
              placeholderTextColor={colors.textTertiary}
            />
            <Text style={styles.modalFieldLabelSmall}>Nomor telepon</Text>
            <TextInput
              style={styles.modalInput}
              value={contactPhoneInput}
              onChangeText={setContactPhoneInput}
              placeholder="Contoh: 0812-3456-7890"
              placeholderTextColor={colors.textTertiary}
              keyboardType="phone-pad"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowEmergencyForm(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveContact}>
                <Text style={styles.modalSaveText}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showClearConfirm} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Hapus semua data?</Text>
            <Text style={styles.modalSub}>
              Semua profil, obat, log, kontrol, dan timeline akan terhapus permanen. Ketik tanggal hari ini ({getTodayDateString()}) untuk konfirmasi:
            </Text>
            <TextInput
              style={styles.modalInput}
              value={clearConfirmInput}
              onChangeText={setClearConfirmInput}
              placeholder={getTodayDateString()}
              placeholderTextColor={colors.textTertiary}
              autoCapitalize="none"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowClearConfirm(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalDeleteBtn} onPress={handleConfirmClearAll}>
                <Text style={styles.modalSaveText}>Hapus semua</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Hasil export - tampilkan teks + tombol copy */}
      <Modal visible={showExportResult} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '80%' }]}>
            <Text style={styles.modalTitle}>Data berhasil disiapkan</Text>
            <Text style={styles.modalSub}>
              Ketuk "Salin ke clipboard" lalu tempel (paste) ke Notes, WhatsApp, atau email untuk disimpan sebagai cadangan.
            </Text>
            <ScrollView style={styles.exportPreviewBox}>
              <Text style={styles.exportPreviewText}>{exportedText}</Text>
            </ScrollView>
            <TouchableOpacity style={styles.copyButton} onPress={handleCopyExport}>
              <Ionicons
                name={copiedFeedback ? 'checkmark-circle' : 'copy-outline'}
                size={16}
                color={colors.onPrimary}
              />
              <Text style={styles.copyButtonText}>
                {copiedFeedback ? 'Tersalin!' : 'Salin ke clipboard'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalCancelBtnFull} onPress={() => setShowExportResult(false)}>
              <Text style={styles.modalCancelText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal: Import - tempel teks backup */}
      <Modal visible={showImportInput} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '80%' }]}>
            <Text style={styles.modalTitle}>Impor data</Text>
            <Text style={styles.modalSub}>
              Tempel teks backup yang sebelumnya disalin lewat menu Ekspor.
            </Text>
            <TouchableOpacity style={styles.pasteButton} onPress={handlePasteFromClipboard}>
              <Ionicons name="clipboard-outline" size={15} color={colors.green} />
              <Text style={styles.pasteButtonText}>Tempel dari clipboard</Text>
            </TouchableOpacity>
            <TextInput
              style={styles.importTextarea}
              value={importText}
              onChangeText={setImportText}
              placeholder="Tempel teks backup di sini..."
              placeholderTextColor={colors.textTertiary}
              multiline
              numberOfLines={8}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowImportInput(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleConfirmImport} disabled={importing}>
                <Text style={styles.modalSaveText}>Impor</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Verifikasi PIN lama sebelum disable atau ubah PIN */}
      <Modal visible={showPinVerify} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Masukkan PIN saat ini</Text>
            <Text style={styles.modalSub}>
              {pinVerifyPurpose === 'disable'
                ? 'Untuk mematikan kunci PIN, masukkan PIN kamu saat ini.'
                : 'Untuk mengubah PIN, masukkan PIN kamu saat ini.'}
            </Text>
            <TextInput
              style={styles.modalInput}
              value={pinVerifyInput}
              onChangeText={setPinVerifyInput}
              placeholder="6 digit PIN"
              placeholderTextColor={colors.textTertiary}
              keyboardType="numeric"
              secureTextEntry
              maxLength={6}
            />
            <TouchableOpacity onPress={handleForgotPinFromSettings} style={{ marginBottom: spacing.md }}>
              <Text style={styles.linkText}>Lupa PIN?</Text>
            </TouchableOpacity>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowPinVerify(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleConfirmPinVerify}>
                <Text style={styles.modalSaveText}>Lanjutkan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <PinSetupModal
        visible={showPinSetup}
        onClose={() => setShowPinSetup(false)}
        onComplete={handlePinSetupComplete}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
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
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
  sectionCard: {
    backgroundColor: colors.cardBg,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadow.card,
  },
  sectionNote: {
    fontSize: fontSize.caption,
    color: colors.textTertiary,
    marginTop: spacing.sm,
    lineHeight: 17,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    minHeight: 64,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
  },
  rowTitle: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  rowSub: {
    fontSize: fontSize.caption,
    color: colors.textTertiary,
    marginTop: 2,
  },
  toggle: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 3,
  },
  toggleOn: {
    backgroundColor: colors.green,
    alignItems: 'flex-end',
  },
  toggleOff: {
    backgroundColor: colors.borderStrong,
    alignItems: 'flex-start',
  },
  toggleKnob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
  },
  toggleKnobOn: {},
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
    maxWidth: 460,
    ...shadow.raised,
  },
  modalTitle: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  modalSub: {
    fontSize: fontSize.small,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 19,
  },
  modalInput: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  modalFieldLabelSmall: {
    fontSize: fontSize.caption,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  linkText: {
    fontSize: fontSize.caption,
    color: colors.green,
    fontWeight: '600',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  modalCancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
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
    paddingHorizontal: spacing.sm,
  },
  modalDeleteBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  modalSaveText: {
    color: colors.onPrimary,
    fontSize: fontSize.body,
    fontWeight: '600',
  },
  exportPreviewBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.sm,
    maxHeight: 220,
    marginBottom: spacing.md,
  },
  exportPreviewText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontFamily: 'monospace',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.green,
    borderRadius: 14,
    minHeight: 48,
    paddingVertical: 12,
    marginBottom: spacing.sm,
  },
  copyButtonText: {
    color: colors.onPrimary,
    fontSize: fontSize.body,
    fontWeight: '600',
  },
  modalCancelBtnFull: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pasteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.green,
    backgroundColor: colors.greenBg,
    borderRadius: 14,
    minHeight: 44,
    paddingVertical: 9,
    marginBottom: spacing.sm,
  },
  pasteButtonText: {
    color: colors.green,
    fontSize: fontSize.caption,
    fontWeight: '600',
  },
  importTextarea: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
    fontSize: fontSize.caption,
    color: colors.textPrimary,
    minHeight: 140,
    textAlignVertical: 'top',
    marginBottom: spacing.md,
  },
});
