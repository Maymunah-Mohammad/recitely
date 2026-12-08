import React, { useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { t } from '@recitly/shared';
import { useMobileApp } from '@/context';
import { Colors } from '@/theme';

export default function TabsLayout() {
  const { locale, toggleLocale, user, logout, onlineOverrides } = useMobileApp();
  const router = useRouter();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isTeacherOnline =
    user?.role === 'TEACHER'
      ? onlineOverrides[user.id] !== undefined
        ? onlineOverrides[user.id]
        : Boolean(user.teacherProfile?.isOnline)
      : false;

  const navigateTo = (href: '/(tabs)' | '/(tabs)/schedule' | '/(tabs)/sessions' | '/(tabs)/teacher' | '/(tabs)/profile') => {
    setDrawerOpen(false);
    router.push(href);
  };

  const renderBurgerButton = () => (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={locale === 'ar' ? 'فتح القائمة' : 'Open menu'}
      onPress={() => setDrawerOpen(true)}
      style={styles.burgerBtn}
    >
      <Ionicons name="menu-outline" size={26} color={Colors.emeraldDark} />
      {user?.role === 'TEACHER' && (
        <View
          style={[
            styles.burgerStatusDot,
            { backgroundColor: isTeacherOnline ? '#16A34A' : '#9CA3AF' },
          ]}
        />
      )}
    </TouchableOpacity>
  );

  const isRouteActive = (target: string) => {
    if (target === '/(tabs)') return pathname === '/' || pathname === '/index';
    return pathname === target.replace('/(tabs)', '');
  };

  return (
    <>
      <Tabs
        screenOptions={{
          tabBarStyle: { display: 'none' },
          headerStyle: { backgroundColor: Colors.parchment },
          headerTitleStyle: { color: Colors.emeraldDark, fontWeight: '800' },
          headerLeft: locale === 'en' ? renderBurgerButton : undefined,
          headerRight: locale === 'ar' ? renderBurgerButton : undefined,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t(locale, 'discoverTeachers'),
            headerTitle: locale === 'ar' ? 'اتلُ | Recitely' : 'Recitely | اتلُ',
          }}
        />
        <Tabs.Screen
          name="schedule"
          options={{
            title: t(locale, 'schedule'),
          }}
        />
        <Tabs.Screen
          name="sessions"
          options={{
            title: t(locale, 'mySessions'),
          }}
        />
        <Tabs.Screen
          name="teacher"
          options={{
            title: t(locale, 'teacherHub'),
            href: user?.role === 'TEACHER' ? undefined : null,
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: user ? user.name.split(' ')[0] : locale === 'ar' ? 'الدخول' : 'Sign In',
          }}
        />
      </Tabs>

      {/* Native iOS & Android Slide-Over Burger Menu Modal */}
      <Modal
        visible={drawerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View
          style={[
            styles.backdrop,
            { flexDirection: locale === 'ar' ? 'row-reverse' : 'row' },
          ]}
        >
          <SafeAreaView style={styles.drawer}>
            <View style={styles.drawerInner}>
              {/* Header */}
              <View style={styles.drawerHeader}>
                <View style={styles.brandRow}>
                  <Image
                    source={require('../../assets/icon.png')}
                    style={{ width: 34, height: 34, borderRadius: 8 }}
                    resizeMode="contain"
                  />
                  <Text style={styles.brandTitle}>
                    {locale === 'ar' ? 'اتلُ | Recitely' : 'Recitely | اتلُ'}
                  </Text>
                </View>

                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={locale === 'ar' ? 'إغلاق القائمة' : 'Close menu'}
                  onPress={() => setDrawerOpen(false)}
                  style={styles.closeBtn}
                >
                  <Ionicons name="close" size={22} color={Colors.emeraldDark} />
                </TouchableOpacity>
              </View>

              {/* User Card */}
              {user && (
                <View style={styles.userCard}>
                  <View style={styles.userAvatar}>
                    <Text style={styles.userAvatarText}>{user.name.charAt(0)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.userName} numberOfLines={1}>
                      {user.name}
                    </Text>
                    <Text style={styles.userEmail} numberOfLines={1}>
                      {user.email}
                    </Text>
                  </View>
                </View>
              )}

              {/* Navigation Items */}
              <View style={styles.navList}>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => navigateTo('/(tabs)')}
                  style={[styles.navItem, isRouteActive('/(tabs)') && styles.navItemActive]}
                >
                  <Ionicons
                    name="people-outline"
                    size={20}
                    color={isRouteActive('/(tabs)') ? '#FFF' : Colors.emeraldDark}
                  />
                  <Text
                    style={[
                      styles.navItemText,
                      isRouteActive('/(tabs)') && styles.navItemTextActive,
                    ]}
                  >
                    {t(locale, 'discoverTeachers')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => navigateTo('/(tabs)/schedule')}
                  style={[
                    styles.navItem,
                    isRouteActive('/(tabs)/schedule') && styles.navItemActive,
                  ]}
                >
                  <Ionicons
                    name="grid-outline"
                    size={20}
                    color={isRouteActive('/(tabs)/schedule') ? '#FFF' : Colors.emeraldDark}
                  />
                  <Text
                    style={[
                      styles.navItemText,
                      isRouteActive('/(tabs)/schedule') && styles.navItemTextActive,
                    ]}
                  >
                    {t(locale, 'schedule')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => navigateTo('/(tabs)/sessions')}
                  style={[
                    styles.navItem,
                    isRouteActive('/(tabs)/sessions') && styles.navItemActive,
                  ]}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={isRouteActive('/(tabs)/sessions') ? '#FFF' : Colors.emeraldDark}
                  />
                  <Text
                    style={[
                      styles.navItemText,
                      isRouteActive('/(tabs)/sessions') && styles.navItemTextActive,
                    ]}
                  >
                    {t(locale, 'mySessions')}
                  </Text>
                </TouchableOpacity>

                {user?.role === 'TEACHER' && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => navigateTo('/(tabs)/teacher')}
                    style={[
                      styles.navItem,
                      isRouteActive('/(tabs)/teacher') && styles.navItemActive,
                    ]}
                  >
                    <Ionicons
                      name="radio-outline"
                      size={20}
                      color={isRouteActive('/(tabs)/teacher') ? '#FFF' : Colors.emeraldDark}
                    />
                    <Text
                      style={[
                        styles.navItemText,
                        { flex: 1 },
                        isRouteActive('/(tabs)/teacher') && styles.navItemTextActive,
                      ]}
                    >
                      {t(locale, 'teacherHub')}
                    </Text>
                    {isTeacherOnline ? (
                      <View
                        accessibilityLabel={
                          locale === 'ar' ? 'استقبال المكالمات مفتوح' : 'Calls on'
                        }
                        style={styles.onlineGreenDot}
                      />
                    ) : (
                      <Ionicons
                        name="call-outline"
                        size={16}
                        color={isRouteActive('/(tabs)/teacher') ? '#D1D5DB' : '#6B7280'}
                      />
                    )}
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => navigateTo('/(tabs)/profile')}
                  style={[
                    styles.navItem,
                    isRouteActive('/(tabs)/profile') && styles.navItemActive,
                  ]}
                >
                  <Ionicons
                    name="person-circle-outline"
                    size={20}
                    color={isRouteActive('/(tabs)/profile') ? '#FFF' : Colors.emeraldDark}
                  />
                  <Text
                    style={[
                      styles.navItemText,
                      isRouteActive('/(tabs)/profile') && styles.navItemTextActive,
                    ]}
                  >
                    {user
                      ? locale === 'ar'
                        ? 'حسابي والإعدادات'
                        : 'Profile & Settings'
                      : locale === 'ar'
                        ? 'الدخول'
                        : 'Sign In'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Footer Actions */}
              <View style={styles.drawerFooter}>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={toggleLocale}
                  style={styles.langBtn}
                >
                  <Ionicons name="globe-outline" size={18} color={Colors.emerald} />
                  <Text style={styles.langBtnText}>
                    {locale === 'ar' ? 'English (EN)' : 'العربية (عربي)'}
                  </Text>
                </TouchableOpacity>

                {user && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={async () => {
                      setDrawerOpen(false);
                      await logout();
                    }}
                    style={styles.logoutBtn}
                  >
                    <Ionicons name="log-out-outline" size={18} color={Colors.danger} />
                    <Text style={styles.logoutText}>{t(locale, 'logout')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </SafeAreaView>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={locale === 'ar' ? 'إغلاق القائمة' : 'Close menu'}
            style={styles.dismissArea}
            onPress={() => setDrawerOpen(false)}
          />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  burgerBtn: {
    minWidth: Colors.minTouchTarget,
    minHeight: Colors.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
    position: 'relative',
  },
  burgerStatusDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.parchment,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
  },
  dismissArea: { flex: 1 },
  drawer: {
    width: '80%',
    maxWidth: 310,
    backgroundColor: Colors.parchment,
    paddingTop: Platform.OS === 'android' ? 12 : 0,
  },
  drawerInner: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.parchmentBorder,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: { fontSize: 18, fontWeight: '800', color: Colors.emeraldDark },
  closeBtn: {
    minWidth: Colors.minTouchTarget,
    minHeight: Colors.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
  },
  userCard: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
  },
  userAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: { color: Colors.gold, fontWeight: '800', fontSize: 15 },
  userName: { fontSize: 14, fontWeight: '800', color: Colors.emeraldDark },
  userEmail: { fontSize: 11, color: Colors.textSecondary },
  navList: { marginTop: 14, gap: 6, flex: 1 },
  navItem: {
    minHeight: Colors.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
  },
  navItemActive: { backgroundColor: Colors.emerald },
  navItemText: { fontSize: 14, fontWeight: '700', color: Colors.emeraldDark },
  navItemTextActive: { color: '#FFF' },
  onlineGreenDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4ADE80',
  },
  drawerFooter: {
    gap: 8,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.parchmentBorder,
  },
  langBtn: {
    minHeight: Colors.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
  },
  langBtnText: { fontSize: 13, fontWeight: '700', color: Colors.emeraldDark },
  logoutBtn: {
    minHeight: Colors.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
  },
  logoutText: { fontSize: 13, fontWeight: '700', color: Colors.danger },
});
