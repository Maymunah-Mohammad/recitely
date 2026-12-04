import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { t } from '@recitly/shared';
import { useMobileApp } from '@/context';
import { Colors } from '@/theme';

export default function TabsLayout() {
  const { locale, user, onlineOverrides } = useMobileApp();
  const isTeacherOnline =
    user?.role === 'TEACHER'
      ? onlineOverrides[user.id] !== undefined
        ? onlineOverrides[user.id]
        : Boolean(user.teacherProfile?.isOnline)
      : false;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.emerald,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: Colors.parchmentBorder,
        },
        headerStyle: { backgroundColor: Colors.parchment },
        headerTitleStyle: { color: Colors.emeraldDark, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t(locale, 'discoverTeachers'),
          headerTitle: 'Recitly',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="schedule"
        options={{
          title: t(locale, 'schedule'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="grid-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="sessions"
        options={{
          title: t(locale, 'mySessions'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="teacher"
        options={{
          title: t(locale, 'teacherHub'),
          href: user?.role === 'TEACHER' ? undefined : null,
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name={isTeacherOnline ? 'radio' : 'call-outline'}
              size={size}
              color={isTeacherOnline ? Colors.online : color}
            />
          ),
          tabBarBadge: user?.role === 'TEACHER' ? (isTeacherOnline ? '●' : '✕') : undefined,
          tabBarBadgeStyle: {
            backgroundColor: isTeacherOnline ? '#16A34A' : '#9CA3AF',
            color: '#FFFFFF',
            fontSize: 9,
          },
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: user ? user.name.split(' ')[0] : locale === 'ar' ? 'الدخول' : 'Sign In',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-circle-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
