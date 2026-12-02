import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import QRCode from 'qrcode';
import Svg, { Rect } from 'react-native-svg';
import { COLORS, RADIUS } from '../../constants';

export interface QrCodeMatrixProps {
  value: string;
  size?: number;
}

const QUIET_ZONE_MODULES = 2;

export function QrCodeMatrix({ value, size = 180 }: QrCodeMatrixProps) {
  const { moduleCount, cells } = useMemo(() => {
    const safeValue = value.trim() || 'AGROPACAYALES';
    const qr = QRCode.create(safeValue, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const filled: Array<{ row: number; col: number }> = [];

    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (qr.modules.get(row, col)) {
          filled.push({ row, col });
        }
      }
    }
    return { moduleCount: count, cells: filled };
  }, [value]);

  const totalModules = moduleCount + QUIET_ZONE_MODULES * 2;
  const cellSize = size / totalModules;

  return (
    <View style={styles.frame}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Rect x={0} y={0} width={size} height={size} fill={COLORS.white} />
        {cells.map((cell) => (
          <Rect
            key={`${cell.row}-${cell.col}`}
            x={(cell.col + QUIET_ZONE_MODULES) * cellSize}
            y={(cell.row + QUIET_ZONE_MODULES) * cellSize}
            width={cellSize + 0.3}
            height={cellSize + 0.3}
            fill="#0F172A"
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: COLORS.white,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignSelf: 'center',
  },
});
