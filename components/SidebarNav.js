import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, fontSize, radius, fontFamily } from '../utils/theme';

// Item navigasi sama seperti BottomNav (Common.js), supaya tab mobile & sidebar desktop
// selalu konsisten kalau nanti ada perubahan menu.
const NAV_ITEMS = [
  { key: 'Beranda', icon: 'home-outline', iconActive: 'home', label: 'Beranda' },
  { key: 'Obat', icon: 'medical-outline', iconActive: 'medical', label: 'Obat' },
  { key: 'Kontrol', icon: 'pulse-outline', iconActive: 'pulse', label: 'Kontrol' },
  { key: 'Timeline', icon: 'time-outline', iconActive: 'time', label: 'Timeline' },
  { key: 'Pengaturan', icon: 'settings-outline', iconActive: 'settings', label: 'Pengaturan' },
];

// Sidebar kiri untuk tampilan desktop - menggantikan tab bar bawah yang dipakai di mobile.
export default function SidebarNav({ activeTab, onTabPress }) {
  return (
    <View style={styles.sidebar}>
      <View style={styles.brandRow}>
        <View style={styles.brandIcon}>
          <Ionicons name="heart" size={18} color={colors.screenBg} />
        </View>
        <Text style={styles.brandText}>Vita</Text>
      </View>

      <View style={styles.navList}>
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.navItem, isActive && styles.navItemActive]}
              onPress={() => onTabPress(item.key)}
            >
              <Ionicons
                name={isActive ? item.iconActive : item.icon}
                size={19}
                color={isActive ? colors.green : colors.textSecondary}
              />
              <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 220,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    backgroundColor: colors.screenBg,
    paddingTop: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.section,
  },
  brandIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.cardBg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: fontSize.h1,
    fontFamily: fontFamily.heading,
    fontWeight: '400',
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  navList: {
    gap: spacing.xs,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  navItemActive: {
    backgroundColor: colors.cardBg,
    borderLeftWidth: 2,
    borderLeftColor: colors.textPrimary,
  },
  navLabel: {
    fontSize: fontSize.small,
    fontFamily: fontFamily.body,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.textSecondary,
  },
  navLabelActive: {
    color: colors.green,
    fontWeight: '600',
  },
});
