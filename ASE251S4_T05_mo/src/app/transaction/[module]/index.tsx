import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  AppButton,
  ListItemCard,
  SearchInput,
  StatusBadge,
  StatusTabs,
} from '../../../components/common';
import { ErrorBanner, InvalidRouteFallback, LoadingSpinner } from '../../../components/ui';
import { COLORS } from '../../../constants';
import { useFetch } from '../../../hooks';
import { getTransactionModule } from '../../../modules';
import { TransactionService } from '../../../services';
import { useAuthStore } from '../../../store';
import { canManageMastersOrTransactions, normalizeRouteParam } from '../../../utils';

export default function TransactionListScreen() {
  const params = useLocalSearchParams<{ module?: string | string[] }>();
  const moduleKey = normalizeRouteParam(params.module);
  const moduleConfig = getTransactionModule(moduleKey);
  const { session } = useAuthStore();
  const canManage = canManageMastersOrTransactions(session);

  const [active, setActive] = useState(true);
  const [query, setQuery] = useState('');

  const { data, loading, error, reload } = useFetch(
    (signal) => {
      if (!moduleConfig) return Promise.resolve([]);
      return TransactionService.list(moduleConfig, active, signal);
    },
    [moduleConfig?.key, active],
    { enabled: Boolean(moduleConfig) },
  );

  const filteredRecords = useMemo(() => {
    if (!moduleConfig) return [];
    const normalizedQuery = query.trim().toLowerCase();
    const sortedList = [...(data ?? [])].sort(
      (first, second) => Number(second.id) - Number(first.id),
    );
    return normalizedQuery
      ? sortedList.filter((record) =>
          JSON.stringify(moduleConfig.buildSummary(record)).toLowerCase().includes(normalizedQuery),
        )
      : sortedList;
  }, [data, query, moduleConfig]);

  if (!moduleConfig) {
    return (
      <InvalidRouteFallback
        message={`El módulo transaccional "${moduleKey ?? ''}" no es válido.`}
        onAction={() => router.replace('/(tabs)')}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: moduleConfig.title,
          headerRight: () => (!canManage ? <StatusBadge label="Solo lectura" tone="earth" /> : null),
        }}
      />

      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Text style={styles.moduleTag}>Módulo transaccional · SQL Server</Text>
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
              <Text style={styles.counter}>{filteredRecords.length} registro(s)</Text>
              {!canManage ? <Text style={styles.readOnlyNotice}>Modo consulta técnica</Text> : null}
            </View>
          }
          ListEmptyComponent={
            error ? (
              <ErrorBanner message={error} />
            ) : (
              <Text style={styles.emptyText}>No hay registros para mostrar</Text>
            )
          }
          renderItem={({ item }) => (
            <ListItemCard
              summary={moduleConfig.buildSummary(item)}
              inactive={!active}
              onPress={() =>
                router.push({
                  pathname: '/transaction/[module]/[id]',
                  params: { module: moduleConfig.key, id: item.id },
                })
              }
            />
          )}
        />
      )}

      {active && canManage ? (
        <View style={styles.footer}>
          <AppButton
            title={`Registrar ${moduleConfig.singular}`}
            icon="add-circle-outline"
            onPress={() =>
              router.push({
                pathname: '/transaction/[module]/form',
                params: { module: moduleConfig.key },
              })
            }
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { padding: 16, paddingBottom: 4, gap: 10 },
  headerTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  moduleTag: { fontSize: 12, color: COLORS.brown, fontWeight: '700' },
  listContent: { padding: 16, paddingTop: 8, paddingBottom: 110 },
  readOnlyListContent: { paddingBottom: 30 },
  separator: { height: 10 },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  counter: { color: COLORS.muted, fontSize: 12 },
  readOnlyNotice: { color: COLORS.muted, fontSize: 11, fontStyle: 'italic' },
  emptyText: { textAlign: 'center', color: COLORS.muted, marginTop: 30 },
  footer: { position: 'absolute', left: 16, right: 16, bottom: 20 },
});
