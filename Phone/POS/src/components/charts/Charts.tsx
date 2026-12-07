import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { ChartColors, Colors, Radius, Spacing } from '@/constants/theme';

/**
 * Lightweight charts built from Views so they render identically on Android, iOS and web
 * without a native SVG dependency.
 */

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  /** Secondary text in the tooltip, e.g. "23 transactions". */
  detail?: string;
}

interface BarChartProps {
  data: BarDatum[];
  height?: number;
  color?: string;
  formatValue: (v: number) => string;
  formatAxis?: (v: number) => string;
}

function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(value)));
  const n = value / exp;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * exp;
}

export function BarChart({ data, height = 180, color = Colors.primary, formatValue, formatAxis = formatValue }: BarChartProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const labelEvery = Math.max(1, Math.ceil(data.length / 8));
  const active = selected !== null ? data[selected] : null;
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <View style={styles.chart}>
      <View style={styles.tooltipRow}>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {active ? active.label : 'Total'}
        </AppText>
        <AppText variant="subheading" tabular>
          {formatValue(active ? active.value : total)}
        </AppText>
        {active?.detail && (
          <AppText variant="caption" tone="muted">
            {active.detail}
          </AppText>
        )}
      </View>
      <View style={[styles.plot, { height }]}>
        <View style={styles.axis} pointerEvents="none">
          {[1, 0.5, 0].map((f) => (
            <View key={f} style={styles.gridLine}>
              <AppText variant="caption" tone="muted" style={styles.axisLabel} numberOfLines={1}>
                {formatAxis(max * f)}
              </AppText>
              <View style={styles.gridRule} />
            </View>
          ))}
        </View>
        <View style={styles.bars}>
          {data.map((d, i) => {
            const h = Math.max((d.value / max) * (height - 8), d.value > 0 ? 2 : 0);
            const isActive = selected === i;
            return (
              <Pressable
                key={d.key}
                accessibilityLabel={`${d.label}: ${formatValue(d.value)}`}
                onPress={() => setSelected(isActive ? null : i)}
                onHoverIn={() => setSelected(i)}
                onHoverOut={() => setSelected(null)}
                style={styles.barSlot}
              >
                <View
                  style={[
                    styles.bar,
                    { height: h, backgroundColor: color, opacity: selected === null || isActive ? 1 : 0.35 },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={styles.labels}>
        {data.map((d, i) => (
          <View key={d.key} style={styles.labelSlot}>
            {i % labelEvery === 0 && (
              <AppText variant="caption" tone="muted" numberOfLines={1} style={styles.xLabel}>
                {d.label}
              </AppText>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

export interface RankedDatum {
  key: string;
  label: string;
  value: number;
  sublabel?: string;
  color?: string;
}

export function RankedBars({ items, formatValue, color = Colors.primary }: { items: RankedDatum[]; formatValue: (v: number) => string; color?: string }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <View style={styles.ranked}>
      {items.map((item, idx) => (
        <View key={item.key} style={styles.rankedItem}>
          <View style={styles.rankedTop}>
            <AppText variant="caption" tone="muted" style={styles.rank} tabular>
              {idx + 1}
            </AppText>
            <AppText variant="body" weight="medium" numberOfLines={1} style={styles.rankedLabel}>
              {item.label}
            </AppText>
            <AppText variant="body" weight="semibold" tabular>
              {formatValue(item.value)}
            </AppText>
          </View>
          <View style={styles.rankedBottom}>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${(item.value / max) * 100}%`, backgroundColor: item.color ?? color }]} />
            </View>
            {item.sublabel && (
              <AppText variant="caption" tone="secondary" style={styles.sublabel} numberOfLines={1}>
                {item.sublabel}
              </AppText>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

export interface Segment {
  key: string;
  label: string;
  value: number;
  color?: string;
}

/** Proportional stacked bar with a legend; a robust alternative to a pie chart. */
export function SegmentBar({ segments, formatValue }: { segments: Segment[]; formatValue: (v: number) => string }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  return (
    <View style={styles.segmentWrap}>
      <View style={styles.segmentBar}>
        {total > 0 &&
          segments.map((s, i) => (
            <View key={s.key} style={{ flex: s.value, backgroundColor: s.color ?? ChartColors[i % ChartColors.length] }} />
          ))}
      </View>
      <View style={styles.legend}>
        {segments.map((s, i) => (
          <View key={s.key} style={styles.legendRow}>
            <View style={[styles.swatch, { backgroundColor: s.color ?? ChartColors[i % ChartColors.length] }]} />
            <AppText variant="body" style={styles.legendLabel} numberOfLines={1}>
              {s.label}
            </AppText>
            <AppText variant="caption" tone="secondary" tabular style={styles.legendPct}>
              {total > 0 ? `${Math.round((s.value / total) * 100)}%` : '0%'}
            </AppText>
            <AppText variant="body" weight="semibold" tabular style={styles.legendValue}>
              {formatValue(s.value)}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const AXIS_WIDTH = 40;

const styles = StyleSheet.create({
  chart: { gap: Spacing.sm },
  tooltipRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.sm, flexWrap: 'wrap', minHeight: 22 },
  plot: { position: 'relative' },
  axis: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'space-between' },
  gridLine: { flexDirection: 'row', alignItems: 'center', height: 0, overflow: 'visible' },
  axisLabel: { width: AXIS_WIDTH, fontSize: 10, marginTop: -1 },
  gridRule: { flex: 1, height: 1, backgroundColor: Colors.border },
  bars: { position: 'absolute', left: AXIS_WIDTH, right: 0, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  barSlot: { flex: 1, height: '100%', justifyContent: 'flex-end', minWidth: 0 },
  bar: { borderTopLeftRadius: 3, borderTopRightRadius: 3, width: '100%' },
  labels: { flexDirection: 'row', marginLeft: AXIS_WIDTH, gap: 3, overflow: 'hidden' },
  labelSlot: { flex: 1, minWidth: 0, height: 14, overflow: 'visible' },
  xLabel: { position: 'absolute', left: 0, top: 0, fontSize: 10, width: 64 },
  ranked: { gap: Spacing.md },
  rankedItem: { gap: 6 },
  rankedTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  rank: { width: 16 },
  rankedLabel: { flex: 1 },
  rankedBottom: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingLeft: 24 },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: Colors.surfaceMuted, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  sublabel: { minWidth: 56, textAlign: 'right' },
  segmentWrap: { gap: Spacing.lg },
  segmentBar: { flexDirection: 'row', height: 12, borderRadius: Radius.pill, overflow: 'hidden', backgroundColor: Colors.surfaceMuted, gap: 2 },
  legend: { gap: Spacing.sm },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  legendLabel: { flex: 1 },
  legendPct: { width: 40, textAlign: 'right' },
  legendValue: { minWidth: 90, textAlign: 'right' },
});
