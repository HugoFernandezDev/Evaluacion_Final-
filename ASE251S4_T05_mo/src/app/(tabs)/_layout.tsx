import { Tabs } from 'expo-router';
import { AppIcon } from '../../components/common';
import { COLORS } from '../../constants';
import { useAuthStore } from '../../store';
import { canManageFieldRecords, isOperator, isSupervisorOrAdmin } from '../../utils';

export default function TabsLayout() {
  const { session } = useAuthStore();
  const showManagement = isSupervisorOrAdmin(session);
  const showTasks = showManagement || isOperator(session);
  const showFieldRecords = canManageFieldRecords(session);

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.earthDarkest },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontWeight: '800', fontSize: 17, letterSpacing: 0.2 },
        headerShadowVisible: false,
        tabBarActiveTintColor: COLORS.primaryDark,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 70,
          paddingTop: 8,
          paddingBottom: 10,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Inicio',
          headerShown: false,
          tabBarIcon: ({ color, focused }) => (
            <AppIcon name={focused ? 'grid' : 'grid-outline'} size={21} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="my-tasks"
        options={{
          href: showTasks ? '/(tabs)/my-tasks' : null,
          title: 'Mis Labores',
          tabBarIcon: ({ color, focused }) => (
            <AppIcon
              name={focused ? 'checkmark-done-circle' : 'checkmark-done-circle-outline'}
              size={22}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="field-records"
        options={{
          href: showFieldRecords ? '/(tabs)/field-records' : null,
          title: 'Fichas',
          headerTitle: 'Fichas de Campo',
          tabBarIcon: ({ color, focused }) => (
            <AppIcon
              name={focused ? 'leaf' : 'leaf-outline'}
              size={21}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="analytics"
        options={{
          href: showManagement ? '/(tabs)/analytics' : null,
          title: 'Analítica',
          headerTitle: 'Dashboard Analítico',
          tabBarIcon: ({ color, focused }) => (
            <AppIcon
              name={focused ? 'stats-chart' : 'stats-chart-outline'}
              size={20}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
