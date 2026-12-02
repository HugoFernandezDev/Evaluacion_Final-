import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppIcon, renderIconDefinition } from '../../components/common';
import { COLORS, RADIUS, SHADOW } from '../../constants';
import { MASTER_MODULES, TRANSACTION_MODULES } from '../../modules';
import { useAuthStore, useDataRevision } from '../../store';
import type { IconDefinition, IoniconName } from '../../types';
import {
  canManageFieldRecords,
  canManageMastersOrTransactions,
  isAdmin,
  isAgronomist,
  isOperator,
  isSupervisorOrAdmin,
} from '../../utils';
import { getUserProfilePhoto } from '../../utils/profile-photo';

type RowTone = 'emerald' | 'sky' | 'indigo' | 'amber' | 'teal';

interface ModuleRowProps {
  icon: IconDefinition;
  title: string;
  subtitle: string;
  badgeIcon?: IoniconName;
  badgeLabel?: string;
  tone: RowTone;
  isLast?: boolean;
  onPress: () => void;
}

const TONE_PALETTE: Record<RowTone, { bg: string; fg: string }> = {
  emerald: { bg: COLORS.primarySoft, fg: COLORS.primaryDark },
  sky: { bg: COLORS.infoSoft, fg: COLORS.info },
  indigo: { bg: COLORS.indigoSoft, fg: COLORS.indigo },
  amber: { bg: COLORS.warningSoft, fg: COLORS.warningDark },
  teal: { bg: '#F0FDFA', fg: COLORS.brown },
};

function ModuleRow({
  icon,
  title,
  subtitle,
  badgeIcon,
  badgeLabel,
  tone,
  isLast = false,
  onPress,
}: ModuleRowProps) {
  const palette = TONE_PALETTE[tone];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.moduleRow,
        !isLast && styles.moduleRowDivider,
        pressed && styles.moduleRowPressed,
      ]}
    >
      <View style={[styles.rowIconWrap, { backgroundColor: palette.bg }]}>
        {renderIconDefinition(icon, 20, palette.fg)}
      </View>

      <View style={styles.rowTextCol}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.rowSubtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>

      {badgeIcon && badgeLabel ? (
        <View style={[styles.featurePill, { backgroundColor: palette.bg }]}>
          <AppIcon name={badgeIcon} size={12} color={palette.fg} />
          <Text style={[styles.featurePillText, { color: palette.fg }]}>{badgeLabel}</Text>
        </View>
      ) : null}

      <AppIcon name="chevron-forward" size={16} color={COLORS.placeholder} />
    </Pressable>
  );
}

export default function HomeScreen() {
  const { session, signOut } = useAuthStore();
  const dataRevision = useDataRevision();
  const [avatarUri, setAvatarUri] = useState<string | null>(null);

  const adminRole = isAdmin(session);
  const canEditMasters = canManageMastersOrTransactions(session);
  const canEditFieldRecords = canManageFieldRecords(session);
  const operatorRole = isOperator(session);
  const agronomistRole = isAgronomist(session);
  const supervisorOrAdmin = isSupervisorOrAdmin(session);

  useEffect(() => {
    let active = true;
    void getUserProfilePhoto(session?.id).then((uri) => {
      if (active) setAvatarUri(uri);
    });
    return () => {
      active = false;
    };
  }, [session?.id, dataRevision]);

  const initials = session
    ? `${session.firstName.charAt(0)}${session.lastName.charAt(0)}`.toUpperCase()
    : 'AP';

  // ADMIN ve los 3 maestros (Insumos, Parcelas, Usuarios); SUPERVISOR ve Insumos y Parcelas; Cultivos va en Transacciones
  const visibleMasters = canEditMasters
    ? Object.values(MASTER_MODULES).filter(
        (item) => item.key !== 'crops' && (adminRole || item.key !== 'users'),
      )
    : [];
  const cropsModule = canEditMasters ? MASTER_MODULES.crops : null;
  const visibleTransactions = canEditMasters ? Object.values(TRANSACTION_MODULES) : [];

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.heroTopRow}>
            <View style={styles.userRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ver mi perfil"
                onPress={() => {
                  if (session?.id && adminRole) {
                    router.push({
                      pathname: '/master/[module]/[id]',
                      params: { module: 'users', id: session.id },
                    });
                  }
                }}
              >
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
                ) : (
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{initials}</Text>
                  </View>
                )}
              </Pressable>
              <View style={styles.userMeta}>
                <Text style={styles.orgLabel}>AGROPACAYALES S.A.C.</Text>
                <Text style={styles.greeting} numberOfLines={1}>
                  Hola{session ? `, ${session.firstName}` : ''}
                </Text>
              </View>
            </View>

            <View style={styles.heroRightGroup}>
              <View style={styles.rolePill}>
                <View style={styles.liveDot} />
                <Text style={styles.rolePillText}>{session ? session.role : 'ACTIVO'}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar sesión"
                onPress={handleSignOut}
                style={({ pressed }) => [styles.logoutBtn, pressed && styles.pressedOpacity]}
              >
                <AppIcon name="log-out-outline" size={17} color={COLORS.white} />
              </Pressable>
            </View>
          </View>

          {operatorRole ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mis Labores Asignadas"
              onPress={() => router.push('/(tabs)/my-tasks')}
              style={({ pressed }) => [styles.heroActionCard, pressed && styles.pressedOpacity]}
            >
              <View style={styles.heroActionIcon}>
                <AppIcon name="checkmark-done-outline" size={20} color={COLORS.earthDarkest} />
              </View>
              <View style={styles.heroActionTextCol}>
                <Text style={styles.heroActionTitle}>Ver Mis Labores Asignadas</Text>
                <Text style={styles.heroActionSub}>
                  Completa tus actividades adjuntando tu foto de evidencia
                </Text>
              </View>
              <AppIcon name="chevron-forward" size={18} color={COLORS.brownLight} />
            </Pressable>
          ) : (agronomistRole || supervisorOrAdmin) ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ficha de Campo"
              onPress={() =>
                router.push(canEditFieldRecords ? '/field-records/form' : '/(tabs)/field-records')
              }
              style={({ pressed }) => [styles.heroActionCard, pressed && styles.pressedOpacity]}
            >
              <View style={styles.heroActionIcon}>
                <AppIcon
                  name={canEditFieldRecords ? 'add-outline' : 'leaf-outline'}
                  size={20}
                  color={COLORS.earthDarkest}
                />
              </View>
              <View style={styles.heroActionTextCol}>
                <Text style={styles.heroActionTitle}>
                  {canEditFieldRecords ? 'Nueva Ficha de Campo' : 'Ver Fichas de Campo'}
                </Text>
                <Text style={styles.heroActionSub}>
                  Evaluación fitosanitaria y diario técnico en campo
                </Text>
              </View>
              <AppIcon name="chevron-forward" size={18} color={COLORS.brownLight} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.body}>
          {visibleMasters.length > 0 && (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionLabelRow}>
                  <AppIcon name="layers-outline" size={14} color={COLORS.primaryDark} />
                  <Text style={styles.sectionEyebrow}>CATÁLOGOS MAESTROS</Text>
                </View>
                <Text style={styles.sectionMeta}>CRUD · PDF / Excel</Text>
              </View>

              <View style={styles.groupedCard}>
                {visibleMasters.map((masterModule, index) => {
                  const subtitle =
                    masterModule.key === 'plots'
                      ? 'Terrenos, suelo y riego'
                      : masterModule.key === 'supplies'
                        ? 'Stock, lotes y almacén'
                        : masterModule.key === 'crops'
                          ? 'Ciclos y parcela asignada'
                          : 'Personal, nómina y perfil';

                  const badgeIcon: IoniconName =
                    masterModule.key === 'plots'
                      ? 'location-outline'
                      : masterModule.key === 'supplies'
                        ? 'qr-code-outline'
                        : masterModule.key === 'crops'
                          ? 'shield-checkmark-outline'
                          : 'camera-outline';

                  const badgeLabel =
                    masterModule.key === 'plots'
                      ? 'GPS'
                      : masterModule.key === 'supplies'
                        ? 'QR'
                        : masterModule.key === 'crops'
                          ? 'Parcela 1:1'
                          : 'Foto Perfil';

                  const tone: RowTone =
                    masterModule.key === 'plots'
                      ? 'emerald'
                      : masterModule.key === 'supplies'
                        ? 'sky'
                        : masterModule.key === 'crops'
                          ? 'teal'
                          : 'indigo';

                  return (
                    <ModuleRow
                      key={masterModule.key}
                      icon={masterModule.icon}
                      title={masterModule.title}
                      subtitle={subtitle}
                      badgeIcon={badgeIcon}
                      badgeLabel={badgeLabel}
                      tone={tone}
                      isLast={index === visibleMasters.length - 1}
                      onPress={() =>
                        router.push({
                          pathname: '/master/[module]',
                          params: { module: masterModule.key },
                        })
                      }
                    />
                  );
                })}
              </View>
            </View>
          )}

          {(visibleTransactions.length > 0 || cropsModule) && (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionLabelRow}>
                  <AppIcon name="git-branch-outline" size={14} color={COLORS.warningDark} />
                  <Text style={styles.sectionEyebrow}>TRANSACCIONES DE CAMPO</Text>
                </View>
                <Text style={styles.sectionMeta}>Ciclos y Cabecera-Detalle</Text>
              </View>

              <View style={styles.groupedCard}>
                {cropsModule && (
                  <ModuleRow
                    key={cropsModule.key}
                    icon={cropsModule.icon}
                    title={cropsModule.title}
                    subtitle="Ciclos de siembra y parcela asignada"
                    badgeIcon="shield-checkmark-outline"
                    badgeLabel="Parcela 1:1"
                    tone="teal"
                    isLast={visibleTransactions.length === 0}
                    onPress={() =>
                      router.push({
                        pathname: '/master/[module]',
                        params: { module: cropsModule.key },
                      })
                    }
                  />
                )}
                {visibleTransactions.map((txModule, index) => {
                  const subtitle =
                    txModule.key === 'harvests'
                      ? 'Rendimiento, kilos y merma'
                      : txModule.key === 'activities'
                        ? 'Labores y consumo de insumos'
                        : 'Cuadrillas, horas y jornales';

                  const tone: RowTone =
                    txModule.key === 'harvests'
                      ? 'emerald'
                      : txModule.key === 'activities'
                        ? 'amber'
                        : 'teal';

                  return (
                    <ModuleRow
                      key={txModule.key}
                      icon={txModule.icon}
                      title={txModule.title}
                      subtitle={subtitle}
                      tone={tone}
                      isLast={index === visibleTransactions.length - 1}
                      onPress={() =>
                        router.push({
                          pathname: '/transaction/[module]',
                          params: { module: txModule.key },
                        })
                      }
                    />
                  );
                })}
              </View>
            </View>
          )}

          {agronomistRole && (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionLabelRow}>
                  <AppIcon name="leaf-outline" size={14} color={COLORS.primaryDark} />
                  <Text style={styles.sectionEyebrow}>GESTIÓN AGRONÓMICA</Text>
                </View>
                <Text style={styles.sectionMeta}>Diagnóstico y Fenología</Text>
              </View>

              <View style={styles.groupedCard}>
                <ModuleRow
                  icon={{ family: 'ion', name: 'leaf-outline' }}
                  title="Fichas de Campo"
                  subtitle="Historial de inspecciones fitosanitarias"
                  badgeIcon="clipboard-outline"
                  badgeLabel="Agrónomo"
                  tone="emerald"
                  onPress={() => router.push('/(tabs)/field-records')}
                />
                <ModuleRow
                  icon={{ family: 'ion', name: 'add-circle-outline' }}
                  title="Registrar Nueva Ficha"
                  subtitle="Evaluar clima, etapa fenológica y alertas"
                  tone="sky"
                  isLast
                  onPress={() => router.push('/field-records/form')}
                />
              </View>
            </View>
          )}

          {(operatorRole || supervisorOrAdmin) && (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionLabelRow}>
                  <AppIcon name="pulse-outline" size={14} color={COLORS.primaryDark} />
                  <Text style={styles.sectionEyebrow}>FLUJO OPERATIVO DIARIO</Text>
                </View>
                <Pressable onPress={() => router.push('/(tabs)/my-tasks')}>
                  <Text style={styles.linkText}>Ir a Mis Labores</Text>
                </Pressable>
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/(tabs)/my-tasks')}
                style={({ pressed }) => [styles.workflowCard, pressed && styles.pressedOpacity]}
              >
                <View style={styles.workflowStep}>
                  <View style={[styles.stepDot, { backgroundColor: COLORS.brownSoft }]}>
                    <AppIcon name="time-outline" size={17} color={COLORS.muted} />
                  </View>
                  <Text style={styles.stepLabel}>Pendiente</Text>
                </View>

                <View style={styles.stepConnector} />

                <View style={styles.workflowStep}>
                  <View style={[styles.stepDot, { backgroundColor: COLORS.warningSoft }]}>
                    <AppIcon name="play-outline" size={17} color={COLORS.warningDark} />
                  </View>
                  <Text style={[styles.stepLabel, { color: COLORS.warningDark }]}>En Curso</Text>
                </View>

                <View style={styles.stepConnector} />

                <View style={styles.workflowStep}>
                  <View style={[styles.stepDot, { backgroundColor: COLORS.primarySoft }]}>
                    <AppIcon name="checkmark-done-outline" size={17} color={COLORS.primaryDark} />
                  </View>
                  <Text style={[styles.stepLabel, { color: COLORS.primaryDark }]}>Completado</Text>
                </View>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.earthDarkest },
  scrollView: { backgroundColor: COLORS.background },
  scrollContent: { paddingBottom: 24 },
  hero: {
    backgroundColor: COLORS.earthDarkest,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.earthDark,
    borderWidth: 2,
    borderColor: COLORS.brownLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: COLORS.brownLight,
    backgroundColor: COLORS.earthDark,
  },
  avatarText: { fontSize: 14, fontWeight: '800', color: COLORS.white },
  userMeta: { flex: 1 },
  orgLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 1,
    color: COLORS.brownLight,
  },
  greeting: { fontSize: 19, fontWeight: '800', color: COLORS.white, marginTop: 1 },
  heroRightGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.earthDark,
    borderWidth: 1,
    borderColor: COLORS.earthBorder,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary },
  rolePillText: { fontSize: 10, fontWeight: '800', color: COLORS.white, letterSpacing: 0.4 },
  logoutBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.whiteAlpha18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.earthDark,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: COLORS.earthBorder,
  },
  heroActionIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.brownLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroActionTextCol: { flex: 1 },
  heroActionTitle: { fontSize: 14, fontWeight: '800', color: COLORS.white },
  heroActionSub: { fontSize: 11, color: COLORS.whiteAlpha70, marginTop: 1 },
  body: {
    paddingHorizontal: 16,
    paddingTop: 18,
    gap: 18,
  },
  sectionBlock: { gap: 8 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    color: COLORS.muted,
  },
  sectionMeta: { fontSize: 11, fontWeight: '600', color: COLORS.placeholder },
  linkText: { fontSize: 11, fontWeight: '700', color: COLORS.primaryDark },
  groupedCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOW,
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    backgroundColor: COLORS.surface,
  },
  moduleRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  moduleRowPressed: {
    backgroundColor: COLORS.background,
  },
  rowIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextCol: { flex: 1, minWidth: 0 },
  rowTitle: { fontSize: 14.5, fontWeight: '800', color: COLORS.text },
  rowSubtitle: { fontSize: 11.5, color: COLORS.muted, marginTop: 2 },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  featurePillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  workflowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  workflowStep: { alignItems: 'center', gap: 5 },
  stepDot: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: { fontSize: 11, fontWeight: '700', color: COLORS.text },
  stepConnector: {
    flex: 1,
    height: 1.5,
    backgroundColor: COLORS.border,
    marginHorizontal: 8,
    marginBottom: 16,
  },
  pressedOpacity: { opacity: 0.82 },
});
