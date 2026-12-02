import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { CHART_COLORS, COLORS, RADIUS, SHADOW } from '../../constants';
import type { IoniconName } from '../../types';
import { AppIcon } from '../common/app-icon';

export interface ChartDataPoint {
  id: string;
  label: string;
  value: number;
  hint?: string;
}

export interface DataTableRow {
  id: string;
  cells: (string | number)[];
}

export function KpiCard({
  label,
  value,
  caption,
  icon,
  accentColor = COLORS.primaryDark,
  accentBg = COLORS.primarySoft,
}: {
  label: string;
  value: string;
  caption?: string;
  icon?: IoniconName;
  accentColor?: string;
  accentBg?: string;
}) {
  return (
    <View style={styles.kpi}>
      <View style={styles.kpiTop}>
        {icon ? (
          <View style={[styles.kpiIconBox, { backgroundColor: accentBg }]}>
            <AppIcon name={icon} size={16} color={accentColor} />
          </View>
        ) : null}
        <Text style={styles.kpiLabel} numberOfLines={2}>
          {label}
        </Text>
      </View>
      <Text
        style={[styles.kpiValue, { color: accentColor }, value.length > 11 && styles.kpiCompactValue]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      {caption ? (
        <Text style={styles.kpiCaption} numberOfLines={1}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

export function BarChart({
  data,
  formatValue,
}: {
  data: ChartDataPoint[];
  formatValue: (value: number) => string;
}) {
  const maxValue = Math.max(...data.map((point) => point.value), 1);
  if (!data.length) {
    return <Text style={styles.empty}>Sin datos para los filtros seleccionados</Text>;
  }

  return (
    <View style={styles.barList}>
      {data.map((point, index) => {
        const barColor = CHART_COLORS[index % CHART_COLORS.length];
        return (
          <View key={point.id} style={styles.barItemCard}>
            <View style={styles.barHeader}>
              <View style={styles.barTitleWrap}>
                <View style={[styles.barDot, { backgroundColor: barColor }]} />
                <Text style={styles.barLabel} numberOfLines={1}>
                  {point.label}
                </Text>
              </View>
              <Text style={styles.barValue}>{formatValue(point.value)}</Text>
            </View>
            {point.hint ? (
              <Text style={styles.barHint} numberOfLines={1}>
                {point.hint}
              </Text>
            ) : null}
            <View style={styles.track}>
              <View
                style={[
                  styles.bar,
                  {
                    width: `${Math.max((point.value / maxValue) * 100, 3)}%`,
                    backgroundColor: barColor,
                  },
                ]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function DonutChart({
  data,
  centerValue,
  centerLabel,
}: {
  data: ChartDataPoint[];
  centerValue?: string;
  centerLabel?: string;
}) {
  const positive = data.filter((point) => point.value > 0);
  const total = positive.reduce((sum, point) => sum + point.value, 0);
  if (!total) {
    return <Text style={styles.empty}>Sin datos para los filtros seleccionados</Text>;
  }

  const circleRadius = 60;
  const circumference = 2 * Math.PI * circleRadius;
  const minArc = 6;
  const rawArcs = positive.map((p) => Math.max((p.value / total) * circumference, minArc));
  const rawSum = rawArcs.reduce((s, a) => s + a, 0);
  const scale = rawSum > 0 ? circumference / rawSum : 1;

  const segments = positive.reduce<
    Array<{ id: string; label: string; length: number; offset: number; next: number; color: string }>
  >((acc, point, index) => {
    const length = rawArcs[index] * scale;
    const offset = acc.length > 0 ? acc[acc.length - 1].next : 0;
    acc.push({
      id: point.id,
      label: point.label,
      length,
      offset,
      next: offset + length,
      color: CHART_COLORS[index % CHART_COLORS.length],
    });
    return acc;
  }, []);

  return (
    <View style={styles.donutStack}>
      <View style={styles.donutCanvas}>
        <Svg width={156} height={156} viewBox="0 0 156 156" style={styles.rotatedSvg}>
          <Circle cx={78} cy={78} r={circleRadius} stroke={COLORS.border} strokeWidth={16} fill="none" />
          {segments.map((segment) => (
            <Circle
              key={segment.id}
              cx={78}
              cy={78}
              r={circleRadius}
              stroke={segment.color}
              strokeWidth={16}
              fill="none"
              strokeDasharray={`${Math.max(segment.length - 2, 2)} ${circumference}`}
              strokeDashoffset={-segment.offset}
            />
          ))}
        </Svg>
        <View style={styles.donutCenterWrap}>
          {centerLabel ? (
            <Text style={styles.donutCenterLabel} numberOfLines={1}>
              {centerLabel}
            </Text>
          ) : null}
          {centerValue ? (
            <Text style={styles.donutCenterValue} numberOfLines={1}>
              {centerValue}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.legendList}>
        {positive.map((point, index) => {
          const pct = ((point.value / total) * 100).toFixed(1);
          const color = CHART_COLORS[index % CHART_COLORS.length];
          return (
            <View key={point.id} style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: color }]} />
              <View style={styles.legendTextCol}>
                <Text style={styles.legendLabel} numberOfLines={1}>
                  {point.label}
                </Text>
                {point.hint ? (
                  <Text style={styles.legendHint} numberOfLines={1}>
                    {point.hint}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.legendPercent, { color }]}>{pct}%</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function DataTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: DataTableRow[];
}) {
  if (!rows.length) {
    return <Text style={styles.empty}>Sin datos para los filtros seleccionados</Text>;
  }

  return (
    <View>
      <View style={[styles.tableRow, styles.tableHeader]}>
        {columns.map((column, index) => (
          <Text
            key={column}
            style={[styles.cell, styles.headerCell, index > 0 && styles.rightCell]}
          >
            {column}
          </Text>
        ))}
      </View>
      {rows.map((row, rowIndex) => (
        <View
          key={row.id}
          style={[styles.tableRow, rowIndex % 2 === 1 && styles.zebraRow]}
        >
          {row.cells.map((cellValue, cellIndex) => (
            <Text
              key={`${row.id}:${columns[cellIndex] ?? cellIndex}`}
              style={[styles.cell, cellIndex > 0 && styles.rightCell]}
              numberOfLines={2}
            >
              {String(cellValue ?? '—')}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  kpi: {
    width: '48.2%',
    flexGrow: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
    ...SHADOW,
  },
  kpiTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  kpiIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: { flex: 1, fontSize: 11, color: COLORS.muted, fontWeight: '700', lineHeight: 14 },
  kpiValue: {
    fontSize: 19,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  kpiCompactValue: { fontSize: 15 },
  kpiCaption: { fontSize: 10.5, color: COLORS.muted, fontWeight: '600' },
  barList: { gap: 10 },
  barItemCard: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 5,
  },
  barHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  barTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  barDot: { width: 8, height: 8, borderRadius: 4 },
  barLabel: { flex: 1, fontSize: 12.5, color: COLORS.text, fontWeight: '700' },
  barValue: { fontSize: 12.5, fontWeight: '800', color: COLORS.text, fontVariant: ['tabular-nums'] },
  barHint: { fontSize: 10.5, color: COLORS.muted },
  track: { height: 8, backgroundColor: COLORS.border, borderRadius: 999, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 999 },
  donutStack: { alignItems: 'center', gap: 14 },
  donutCanvas: { width: 156, height: 156, alignItems: 'center', justifyContent: 'center' },
  rotatedSvg: { transform: [{ rotate: '-90deg' }] },
  donutCenterWrap: { position: 'absolute', alignItems: 'center', paddingHorizontal: 14 },
  donutCenterLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  donutCenterValue: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  legendList: { width: '100%', gap: 7 },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  legendTextCol: { flex: 1 },
  legendLabel: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  legendHint: { fontSize: 10.5, color: COLORS.muted },
  legendPercent: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 6,
  },
  zebraRow: { backgroundColor: COLORS.background },
  tableHeader: { backgroundColor: COLORS.primarySoft, borderRadius: RADIUS.sm, borderBottomWidth: 0 },
  cell: { flex: 1, fontSize: 11.5, color: COLORS.text, fontVariant: ['tabular-nums'] },
  headerCell: { fontWeight: '800', color: COLORS.primaryDark },
  rightCell: { textAlign: 'right' },
  empty: { color: COLORS.muted, textAlign: 'center', paddingVertical: 14, fontSize: 12 },
});
