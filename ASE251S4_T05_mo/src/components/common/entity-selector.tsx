import { useId, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { COLORS, RADIUS } from '../../constants';
import { useCatalogOptions } from '../../hooks';
import type { CatalogSource } from '../../types';
import { FieldError } from './field-error';
import { fieldStyles } from './text-field';

export interface EntitySelectorProps {
  label: string;
  source: CatalogSource;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
}

/** Modal picker backed by remote API catalogs (crops, supplies, users, activities). */
export function EntitySelector({
  label,
  source,
  value,
  onChange,
  error,
  required = false,
}: EntitySelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { options, loading, error: loadError } = useCatalogOptions(source);

  const labelId = useId();
  const modalTitleId = useId();

  const selectedOption = options.find((option) => option.value === value);
  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return normalizedQuery
      ? options.filter((option) =>
          `${option.label} ${option.detail ?? ''}`.toLowerCase().includes(normalizedQuery),
        )
      : options;
  }, [options, query]);

  return (
    <View style={styles.container}>
      <Text nativeID={labelId} style={fieldStyles.label}>
        {label}
        {required ? <Text style={styles.requiredMark}> *</Text> : null}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Seleccionar ${label}`}
        accessibilityLabelledBy={labelId}
        onPress={() => setOpen(true)}
        style={[styles.triggerField, error ? styles.errorField : null]}
      >
        <View style={styles.valueColumn}>
          <Text
            style={[styles.valueText, !selectedOption && styles.placeholderText]}
            numberOfLines={1}
          >
            {selectedOption
              ? selectedOption.label
              : value
                ? source === 'userNames'
                  ? value
                  : `ID ${value}`
                : `Seleccionar ${label.toLowerCase()}`}
          </Text>
          {selectedOption?.detail ? (
            <Text style={styles.detailText}>{selectedOption.detail}</Text>
          ) : null}
        </View>
        <Text style={styles.chevron}>▾</Text>
      </Pressable>
      {error ? <FieldError message={error} /> : null}

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text nativeID={modalTitleId} style={styles.modalTitle}>
                {label}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                onPress={() => setOpen(false)}
              >
                <Text style={styles.closeText}>Cerrar</Text>
              </Pressable>
            </View>
            <TextInput
              accessibilityLabel={`Buscar en ${label}`}
              accessibilityLabelledBy={modalTitleId}
              style={styles.searchInput}
              placeholder="Buscar..."
              placeholderTextColor={COLORS.placeholder}
              value={query}
              onChangeText={setQuery}
            />
            {loading ? (
              <ActivityIndicator color={COLORS.primary} style={styles.loader} />
            ) : (
              <FlatList
                data={filteredOptions}
                keyExtractor={(option) => option.value}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>{loadError ?? 'Sin resultados'}</Text>
                }
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    accessibilityState={{ selected: item.value === value }}
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                      setQuery('');
                    }}
                    style={[styles.optionCard, item.value === value && styles.activeOptionCard]}
                  >
                    <Text style={styles.optionLabel}>{item.label}</Text>
                    {item.detail ? <Text style={styles.detailText}>{item.detail}</Text> : null}
                  </Pressable>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  requiredMark: { color: COLORS.brown },
  triggerField: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  errorField: { borderColor: COLORS.danger },
  valueColumn: { flex: 1 },
  valueText: { fontSize: 15, color: COLORS.text },
  placeholderText: { color: COLORS.placeholder },
  detailText: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  chevron: { fontSize: 18, color: COLORS.brown, marginLeft: 8 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '80%',
    minHeight: '50%',
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.primaryDark },
  closeText: { color: COLORS.primary, fontWeight: '700' },
  searchInput: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    color: COLORS.text,
  },
  loader: { marginTop: 24 },
  optionCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeOptionCard: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  optionLabel: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  emptyText: { textAlign: 'center', color: COLORS.muted, marginTop: 24 },
});
