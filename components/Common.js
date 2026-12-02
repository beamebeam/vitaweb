import React from 'react';
import { View, Text, StyleSheet, Platform, StatusBar, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, fontSize, radius, fontFamily } from '../utils/theme';

// ===== ScreenWrapper =====
// Pembungkus halaman yang menghitung status bar dengan benar di Android & iOS
// Ini memperbaiki masalah konten tertutup status bar
export function ScreenWrapper({ children, style }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.wrapper,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
        style,
      ]}
    >
      <StatusBar barStyle="light-content" backgroundColor={colors.screenBg} />
      {children}
    </View>
  );
}

// ===== ScreenHeader =====
// Header standar dengan judul dan tombol back opsional
export function ScreenHeader({ title, onBack, rightIcon, onRightPress }) {
  return (
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        {onBack && (
          <TouchableOpacity
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            style={styles.headerIconButton}
          >
            <Ionicons name="arrow-back" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
        <Text style={styles.headerTitle}>{title}</Text>
      </View>
      {rightIcon && (
        <TouchableOpacity
          onPress={onRightPress}
          accessibilityRole="button"
          accessibilityLabel="Aksi tambahan"
          style={styles.headerIconButton}
        >
          <Ionicons name={rightIcon} size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
  );
}

// ===== BottomNav =====
const NAV_ITEMS = [
  { key: 'Beranda', icon: 'home', label: 'Beranda' },
  { key: 'Obat', icon: 'medical-outline', label: 'Obat' },
  { key: 'Kontrol', icon: 'pulse-outline', label: 'Kontrol' },
  { key: 'Timeline', icon: 'time-outline', label: 'Timeline' },
];

export function BottomNav({ activeTab, onTabPress }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.navbar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {NAV_ITEMS.map((item) => {
        const isActive = activeTab === item.key;
        return (
          <TouchableOpacity
            key={item.key}
            style={styles.navItem}
            onPress={() => onTabPress(item.key)}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: isActive }}
          >
            <Ionicons
              name={isActive ? item.icon.replace('-outline', '') : item.icon}
              size={20}
              color={isActive ? colors.green : colors.textTertiary}
            />
            <Text
              style={[
                styles.navLabel,
                isActive && { color: colors.green, fontWeight: '500' },
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ===== Badge =====
export function Badge({ text, variant = 'gray' }) {
  const variants = {
    green: { bg: colors.greenBg, text: colors.green },
    amber: { bg: colors.amberBg, text: colors.amber },
    red: { bg: colors.redBg, text: colors.red },
    gray: { bg: colors.cardBg, text: colors.textSecondary },
  };
  const v = variants[variant] || variants.gray;
  return (
    <View style={[styles.badge, { backgroundColor: v.bg }]}>
      <Text style={[styles.badgeText, { color: v.text }]}>{text}</Text>
    </View>
  );
}

// ===== Card =====
export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ErrorState({ message = 'Terjadi kesalahan saat memuat data.', onRetry }) {
  return (
    <View style={styles.errorState}>
      <Ionicons name="alert-circle-outline" size={20} color={colors.red} />
      <Text style={styles.errorStateText}>{message}</Text>
      {onRetry && (
        <TouchableOpacity
          onPress={onRetry}
          style={styles.errorRetry}
          accessibilityRole="button"
          accessibilityLabel="Coba lagi"
        >
          <Text style={styles.errorRetryText}>Coba lagi</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ===== PrimaryButton =====
export function PrimaryButton({ title, onPress, variant = 'primary', disabled }) {
  const variants = {
    primary: { bg: colors.green, text: colors.screenBg },
    secondary: { bg: colors.cardBg, text: colors.green, border: colors.green },
    danger: { bg: colors.redBg, text: colors.red, border: colors.red },
  };
  const v = variants[variant] || variants.primary;
  return (
    <TouchableOpacity
      style={[
        styles.button,
        { backgroundColor: v.bg, borderColor: v.border, borderWidth: v.border ? 1 : 0 },
        disabled && { opacity: 0.5 },
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.75}
    >
      <Text style={[styles.buttonText, { color: v.text }]}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: colors.screenBg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: fontSize.h2,
    fontFamily: fontFamily.heading,
    fontWeight: '400',
    letterSpacing: -0.2,
    color: colors.textPrimary,
  },
  headerIconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: -6,
  },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.screenBg,
  },
  navItem: {
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.sm,
  },
  navLabel: {
    fontSize: fontSize.caption - 1,
    fontFamily: fontFamily.body,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.textTertiary,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: fontSize.caption - 1,
    fontFamily: fontFamily.body,
    fontWeight: '600',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: colors.screenBg,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  button: {
    borderRadius: radius.lg,
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: fontSize.caption,
    fontFamily: fontFamily.body,
    fontWeight: '600',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  errorState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  errorStateText: {
    color: colors.textSecondary,
    fontSize: fontSize.small,
    fontFamily: fontFamily.body,
    textAlign: 'center',
  },
  errorRetry: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  errorRetryText: {
    color: colors.green,
    fontSize: fontSize.small,
    fontFamily: fontFamily.body,
    fontWeight: '600',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
});
