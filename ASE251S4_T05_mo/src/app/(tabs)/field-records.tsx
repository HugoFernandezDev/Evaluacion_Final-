import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppButton,
  ListItemCard,
  SearchInput,
  StatusBadge,
  StatusTabs,
} from '../../components/common';
import { ErrorBanner, LoadingSpinner } from '../../components/ui';
import { COLORS } from '../../constants';
import { useFetch } from '../../hooks';
import { FIELD_RECORD_MODULE } from '../../modules';
import { FieldRecordService } from '../../services';
import { useAuthStore } from '../../store';
import { canManageFieldRecords } from '../../utils';

export default function FieldRecordsTabScreen() {
  const moduleConfig = FIELD_RECORD_MODULE;
  const { session } = useAuthStore();
  const canManage = canManageFieldRecords(session);

  const [active, setActive] = useState(true);
  const [query, setQuery] = useState('');
  const { data, loading, error, reload } = useFetch(
    (signal) => FieldRecordService.list(active, signal),
    [active],
  );

  const filteredRecords = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const records = [...(data ?? [])];
    return normalizedQuery
      ? records.filter((record) =>
          JSON.stringify(moduleConfig.buildSummary(record)).toLowerCase().includes(normalizedQuery),
        )
      : records;
  }, [data, query, moduleConfig]);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.subtitle}>
            {canManage
              ? 'Diario Técnico Agronómico · Evaluaciones Fitosanitarias'
              : 'Consulta de Evaluaciones Fitosanitarias · Modo Solo Lectura'}
          </Text>
          {!canManage ? <StatusBadge label="Solo lectura" tone="earth" /> : null}
        </View>
        <StatusTabs active={active} onChange={setActive} />
        <SearchInput value={query} onChange={setQuery} />
      </View>

      {loading && !data ? (
        <LoadingSpinner />
      ) : (
        <FlatList
          data={filteredRecords}
          keyExtractor={(record) => record.id}
          contentContainerStyle={[styles.listContent, !canManage && styles.readOnlyListContent]}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={reload}
              tintColor={COLORS.primary}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeaderRow}>
              <Text style={styles.counter}>{filteredRecords.length} ficha(s) técnica(s)</Text>
              {!canManage ? <Text style={styles.readOnlyNotice}>Modo consulta técnica</Text> : null}
            </View>
          }
          ListEmptyComponent={
            error ? (
              <ErrorBanner message={error} />
            ) : (
              <Text style={styles.emptyText}>No hay fichas de campo registradas</Text>
            )
          }
          renderItem={({ item }) => (
            <ListItemCard
              summary={moduleConfig.buildSummary(item)}
              inactive={!active}
              onPress={() =>
                router.push({
                  pathname: '/field-records/[id]',
                  params: { id: item.id },
                })
              }
            />
          )}
        />
      )}

      {active && canManage ? (
        <View style={styles.footer}>
          <AppButton
            title="Nueva Ficha de Campo"
            icon="add-circle-outline"
            onPress={() => router.push('/field-records/form')}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: {
    padding: 16,
    gap: 10,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  subtitle: { flex: 1, fontSize: 13, color: COLORS.muted, fontWeight: '600' },
  listContent: { padding: 16, paddingBottom: 96 },
  readOnlyListContent: { paddingBottom: 30 },
  separator: { height: 10 },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  counter: { color: COLORS.muted, fontSize: 12, fontWeight: '700' },
  readOnlyNotice: { color: COLORS.muted, fontSize: 11, fontStyle: 'italic' },
  emptyText: { textAlign: 'center', color: COLORS.muted, marginTop: 40, fontSize: 14 },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
