import React from 'react';
import { View, Text, StyleSheet, StatusBar, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, fontSize, radius, fontFamily, shadow } from '../utils/theme';

// ===== ScreenWrapper =====
// Pembungkus halaman yang menghitung status bar dengan benar di Android & iOS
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
      <StatusBar barStyle="dark-content" backgroundColor={colors.screenBg} />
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
            <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
        )}
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {rightIcon && (
        <TouchableOpacity
          onPress={onRightPress}
          accessibilityRole="button"
          accessibilityLabel="Aksi tambahan"
          style={styles.headerIconButton}
        >
          <Ionicons name={rightIcon} size={20} color={colors.textPrimary} />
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
              size={21}
              color={isActive ? colors.green : colors.textTertiary}
            />
            <Text
              style={[
                styles.navLabel,
                isActive && { color: colors.green, fontWeight: '600' },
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
    gray: { bg: colors.surfaceMuted, text: colors.textSecondary },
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
      <Ionicons name="alert-circle-outline" size={22} color={colors.red} />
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
    primary: { bg: colors.green, text: colors.onPrimary },
    secondary: { bg: colors.greenBg, text: colors.green },
    danger: { bg: colors.redBg, text: colors.red },
  };
  const v = variants[variant] || variants.primary;
  return (
    <TouchableOpacity
      style={[
        styles.button,
        { backgroundColor: v.bg },
        disabled && { opacity: 0.5 },
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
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
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  headerTitle: {
    fontSize: fontSize.h1 - 4,
    fontFamily: fontFamily.heading,
    fontWeight: '600',
    letterSpacing: -0.4,
    color: colors.textPrimary,
    flexShrink: 1,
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
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: spacing.sm,
    backgroundColor: colors.cardBg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    ...shadow.nav,
  },
  navItem: {
    alignItems: 'center',
    gap: 4,
    minHeight: 48,
    minWidth: 56,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
  },
  navLabel: {
    fontSize: 11,
    fontFamily: fontFamily.body,
    letterSpacing: 0.2,
    color: colors.textTertiary,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 10,
    fontFamily: fontFamily.body,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: colors.cardBg,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadow.card,
  },
  button: {
    borderRadius: 16,
    minHeight: 48,
    paddingVertical: 13,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: fontSize.body,
    fontFamily: fontFamily.body,
    fontWeight: '600',
    letterSpacing: 0.1,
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
  },
});
