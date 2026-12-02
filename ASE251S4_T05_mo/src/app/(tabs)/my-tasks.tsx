import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppIcon, StatusBadge, SurfaceCard } from '../../components/common';
import { ErrorBanner, FieldPhotoAttachment, LoadingSpinner } from '../../components/ui';
import { COLORS, RADIUS, SHADOW } from '../../constants';
import { useOperatorTasks } from '../../hooks';
import { useAuthStore } from '../../store';
import type { OperatorTaskFilter } from '../../types';
import { canManageFieldRecords } from '../../utils';

const FILTER_OPTIONS: readonly OperatorTaskFilter[] = ['pending', 'in_progress', 'completed', 'all'];

const FILTER_LABELS: Record<OperatorTaskFilter, string> = {
  pending: 'Pendientes',
  in_progress: 'En Proceso',
  completed: 'Completadas',
  all: 'Todas',
};

export default function MyTasksScreen() {
  const { session } = useAuthStore();
  const canCreateRecord = canManageFieldRecords(session);
  const [evidenceByTask, setEvidenceByTask] = useState<Record<number, boolean>>({});
  const authorName = session
    ? `${session.firstName} ${session.lastName}`.trim() || session.email
    : 'Operario de Campo';

  const handleEvidenceChange = useCallback((activityId: number, hasPhoto: boolean) => {
    setEvidenceByTask((prev) =>
      prev[activityId] === hasPhoto ? prev : { ...prev, [activityId]: hasPhoto },
    );
  }, []);

  const {
    data,
    filteredTasks,
    filter,
    setFilter,
    loading,
    error,
    reload,
    completingId,
    getTaskStatus,
    changeTaskStatus,
    completeTask,
  } = useOperatorTasks(session?.id);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.profileBar}>
          <AppIcon name="person-circle-outline" size={28} color={COLORS.primary} />
          <View style={styles.profileTextColumn}>
            <Text style={styles.profileName}>
              {session ? session.firstName : 'Operario de Campo'}
            </Text>
            <Text style={styles.profileSub}>Flujo Diario del Operario · Tareas asignadas</Text>
          </View>
          {canCreateRecord ? (
            <AppButton
              compact
              title="+ Ficha"
              variant="primary"
              icon="add-circle-outline"
              onPress={() => router.push('/field-records/form')}
            />
          ) : null}
        </View>

        <View style={styles.filterRow}>
          {FILTER_OPTIONS.map((filterKey) => (
            <AppButton
              key={filterKey}
              compact
              variant={filter === filterKey ? 'primary' : 'earth'}
              title={FILTER_LABELS[filterKey]}
              onPress={() => setFilter(filterKey)}
              style={styles.filterBtn}
            />
          ))}
        </View>
      </View>

      {loading && !data ? (
        <LoadingSpinner />
      ) : (
        <FlatList
          data={filteredTasks}
          keyExtractor={(task) => String(task.activityId)}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={reload}
              tintColor={COLORS.primary}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <Text style={styles.counter}>
                {filteredTasks.length} labor(es) en estado{' '}
                <Text style={styles.counterHighlight}>{FILTER_LABELS[filter]}</Text>
              </Text>
              <Text style={styles.listTip}>
                Toque un estado para alternar en 1 clic el ciclo de vida
              </Text>
            </View>
          }
          ListEmptyComponent={
            error ? (
              <ErrorBanner message={error} />
            ) : (
              <View style={styles.emptyCard}>
                <AppIcon name="checkmark-circle-outline" size={48} color={COLORS.primary} />
                <Text style={styles.emptyTitle}>¡Al día con las labores!</Text>
                <Text style={styles.emptyText}>
                  {filter === 'pending'
                    ? 'No tiene labores pendientes en este momento.'
                    : filter === 'in_progress'
                      ? 'No tiene labores en ejecución activa actualmente.'
                      : 'No hay labores registradas en esta vista.'}
                </Text>
              </View>
            )
          }
          renderItem={({ item }) => {
            const currentStatus = getTaskStatus(item);
            const isCompleted = currentStatus === 'completed';
            const isInProgress = currentStatus === 'in_progress';
            const hasPhotoEvidence = Boolean(evidenceByTask[item.activityId]);
            // Only one completion runs at a time because it discounts supply stock.
            const isCompletionBlocked = isCompleted || completingId !== null;

            return (
              <SurfaceCard style={styles.taskCard}>
                <View style={styles.taskTop}>
                  <View
                    style={[
                      styles.taskIconBox,
                      isInProgress && { backgroundColor: COLORS.warningSoft },
                      isCompleted && { backgroundColor: COLORS.primarySoft },
                    ]}
                  >
                    <AppIcon
                      name={
                        item.activityType === 'Riego'
                          ? 'water-outline'
                          : isInProgress
                            ? 'timer-outline'
                            : 'construct-outline'
                      }
                      size={24}
                      color={
                        isInProgress
                          ? COLORS.warning
                          : isCompleted
                            ? COLORS.primaryDark
                            : COLORS.brown
                      }
                    />
                  </View>
                  <View style={styles.taskInfoColumn}>
                    <Text style={styles.taskTitle}>{item.activityType}</Text>
                    <Text style={styles.taskCrop}>
                      Cultivo:{' '}
                      <Text style={styles.boldText}>
                        {item.cropName ?? `#${item.cropId ?? ''}`}
                      </Text>
                    </Text>
                    <Text style={styles.taskDate}>Fecha: {item.activityDate ?? '—'}</Text>
                  </View>
                  <StatusBadge
                    label={
                      isCompleted ? 'Completado' : isInProgress ? 'En Proceso' : 'Pendiente'
                    }
                    tone={isCompleted ? 'green' : isInProgress ? 'red' : 'earth'}
                  />
                </View>

                {item.description ? (
                  <Text style={styles.taskDescription}>{item.description}</Text>
                ) : null}

                {item.details.length > 0 ? (
                  <View style={styles.suppliesBox}>
                    <Text style={styles.suppliesBoxTitle}>
                      Insumos asignados para esta labor:
                    </Text>
                    {item.details.map((supply) => (
                      <View key={supply.id} style={styles.supplyRow}>
                        <AppIcon name="flask-outline" size={16} color={COLORS.primary} />
                        <Text style={styles.supplyName}>
                          {supply.supplyName ?? `Insumo #${supply.supplyId ?? ''}`}
                        </Text>
                        <Text style={styles.supplyQty}>
                          {supply.quantity ?? 0} {supply.unitOfMeasure ?? 'und.'}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <View style={styles.flowContainer}>
                  <Text style={styles.flowTitle}>Flujo Operativo (Alternar en 1 clic):</Text>
                  <View style={styles.flowButtonsRow}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Marcar como Pendiente"
                      accessibilityState={{
                        disabled: isCompleted,
                        selected: currentStatus === 'pending',
                      }}
                      disabled={isCompleted}
                      onPress={() => changeTaskStatus(item, 'pending')}
                      style={[
                        styles.flowBtn,
                        currentStatus === 'pending' && styles.flowBtnPending,
                        isCompleted && styles.disabledBtn,
                      ]}
                    >
                      <AppIcon
                        name="time-outline"
                        size={15}
                        color={currentStatus === 'pending' ? COLORS.brown : COLORS.muted}
                      />
                      <Text
                        style={[
                          styles.flowBtnText,
                          currentStatus === 'pending' && styles.flowBtnTextPending,
                        ]}
                      >
                        Pendiente
                      </Text>
                    </Pressable>

                    <AppIcon name="arrow-forward" size={14} color={COLORS.border} />

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Marcar como En Proceso"
                      accessibilityState={{ disabled: isCompleted, selected: isInProgress }}
                      disabled={isCompleted}
                      onPress={() => changeTaskStatus(item, 'in_progress')}
                      style={[
                        styles.flowBtn,
                        isInProgress && styles.flowBtnInProgress,
                        isCompleted && styles.disabledBtn,
                      ]}
                    >
                      <AppIcon
                        name="play-circle-outline"
                        size={15}
                        color={isInProgress ? COLORS.warning : COLORS.muted}
                      />
                      <Text
                        style={[
                          styles.flowBtnText,
                          isInProgress && styles.flowBtnTextInProgress,
                        ]}
                      >
                        En Proceso
                      </Text>
                    </Pressable>

                    <AppIcon name="arrow-forward" size={14} color={COLORS.border} />

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Marcar como Completado"
                      accessibilityState={{
                        disabled: isCompletionBlocked,
                        selected: isCompleted,
                        busy: completingId === item.activityId,
                      }}
                      disabled={isCompletionBlocked}
                      onPress={() => changeTaskStatus(item, 'completed', hasPhotoEvidence)}
                      style={[
                        styles.flowBtn,
                        isCompleted && styles.flowBtnCompleted,
                        !isCompleted && !hasPhotoEvidence && styles.disabledBtn,
                      ]}
                    >
                      <AppIcon
                        name="checkmark-circle-outline"
                        size={15}
                        color={isCompleted ? COLORS.primaryDark : COLORS.muted}
                      />
                      <Text
                        style={[
                          styles.flowBtnText,
                          isCompleted && styles.flowBtnTextCompleted,
                        ]}
                      >
                        Completado
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <View style={styles.evidenceSection}>
                  <FieldPhotoAttachment
                    storageKey={`task_evidence_${item.activityId}`}
                    title={
                      isCompleted
                        ? 'Foto de Evidencia Registrada'
                        : 'Foto de Evidencia (Obligatoria)'
                    }
                    subtitle={
                      isCompleted
                        ? 'Comprobante visual de la actividad realizada'
                        : 'Adjunta una foto antes de marcar la actividad como realizada'
                    }
                    authorName={authorName}
                    editable={!isCompleted}
                    onChange={(ev) => handleEvidenceChange(item.activityId, Boolean(ev))}
                  />
                </View>

                {isCompleted ? (
                  <View style={styles.completedBanner}>
                    <AppIcon name="checkmark-circle" size={18} color={COLORS.primaryDark} />
                    <Text style={styles.completedBannerText}>
                      Actividad realizada · Insumos descargados de almacén
                    </Text>
                  </View>
                ) : (
                  <View style={styles.completeActionWrap}>
                    {!hasPhotoEvidence ? (
                      <View style={styles.evidenceRequiredBanner}>
                        <AppIcon name="camera-outline" size={16} color={COLORS.warningDark} />
                        <Text style={styles.evidenceRequiredText}>
                          Adjunta tu foto de evidencia arriba para habilitar Actividad Realizada.
                        </Text>
                      </View>
                    ) : null}
                    <AppButton
                      title={
                        hasPhotoEvidence
                          ? 'Actividad Realizada'
                          : 'Actividad Realizada (Requiere Foto)'
                      }
                      icon={hasPhotoEvidence ? 'checkmark-done-circle-outline' : 'camera-outline'}
                      variant={hasPhotoEvidence ? 'primary' : 'outline'}
                      onPress={() => completeTask(item, hasPhotoEvidence)}
                      loading={completingId === item.activityId}
                    />
                  </View>
                )}
              </SurfaceCard>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: {
    padding: 16,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  profileBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.primarySoft,
    padding: 12,
    borderRadius: RADIUS.md,
  },
  profileTextColumn: { flex: 1 },
  profileName: { fontSize: 16, fontWeight: '800', color: COLORS.primaryDark },
  profileSub: { fontSize: 12, color: COLORS.muted, marginTop: 1 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterBtn: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 40 },
  separator: { height: 14 },
  listHeader: { marginBottom: 10 },
  counter: { fontSize: 12, fontWeight: '700', color: COLORS.muted, marginBottom: 4 },
  counterHighlight: { color: COLORS.primaryDark, fontWeight: '800' },
  listTip: { fontSize: 11, color: COLORS.brownLight, fontWeight: '600' },
  emptyCard: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 20,
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  emptyText: { fontSize: 13, color: COLORS.muted, textAlign: 'center' },
  taskCard: { padding: 16, borderRadius: RADIUS.lg, ...SHADOW },
  taskTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  taskIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskInfoColumn: { flex: 1 },
  taskTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  taskCrop: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  boldText: { fontWeight: '800' },
  taskDate: { fontSize: 12, color: COLORS.muted, marginTop: 1 },
  taskDescription: {
    fontSize: 13,
    color: COLORS.text,
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: RADIUS.sm,
    marginTop: 10,
    lineHeight: 18,
  },
  suppliesBox: {
    marginTop: 10,
    padding: 10,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  suppliesBoxTitle: { fontSize: 12, fontWeight: '700', color: COLORS.muted, marginBottom: 6 },
  supplyRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 2 },
  supplyName: { flex: 1, fontSize: 13, color: COLORS.text, fontWeight: '600' },
  supplyQty: { fontSize: 13, color: COLORS.primaryDark, fontWeight: '800' },
  flowContainer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  flowTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  flowButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 6,
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    padding: 6,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  flowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: RADIUS.sm,
  },
  disabledBtn: { opacity: 0.4 },
  flowBtnPending: {
    backgroundColor: COLORS.brownSoft,
    borderWidth: 1,
    borderColor: COLORS.brownLight,
  },
  flowBtnInProgress: {
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: COLORS.warningAccent,
  },
  flowBtnCompleted: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  flowBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  flowBtnTextPending: { color: COLORS.brownDark },
  flowBtnTextInProgress: { color: COLORS.warningDark },
  flowBtnTextCompleted: { color: COLORS.primaryDark },
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primarySoft,
    padding: 10,
    borderRadius: RADIUS.md,
    marginTop: 12,
    justifyContent: 'center',
  },
  completedBannerText: { fontSize: 13, color: COLORS.primaryDark, fontWeight: '700' },
  inProgressBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.warningSoft,
    padding: 10,
    borderRadius: RADIUS.md,
    marginTop: 12,
    justifyContent: 'center',
  },
  inProgressBannerText: { fontSize: 13, color: COLORS.warning, fontWeight: '700' },
  completeActionWrap: { marginTop: 12, gap: 8 },
  evidenceSection: { marginTop: 12 },
  evidenceRequiredBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: COLORS.warningAccent,
  },
  evidenceRequiredText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.warningDark,
    fontWeight: '600',
  },
});
