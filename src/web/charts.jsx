import React from 'react';
import { View, StyleSheet } from 'react-native-web';

const hex = (value) => {
  const h = String(value || '#7C5CFC').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16) || 0x7c5cfc;
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
};

export function PieChart({ data = [], width = 320, height = 200, chartConfig, style }) {
  const total = data.reduce((s, x) => s + Number(x.population || 0), 0) || 1;
  const cx = width / 2, cy = height * 0.42, r = Math.min(width, height) * 0.3;
  let angle = -Math.PI / 2;
  const slices = data.map((item) => {
    const a = (Number(item.population || 0) / total) * Math.PI * 2;
    const start = angle; angle += a;
    const end = angle;
    const large = a > Math.PI ? 1 : 0;
    const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
    const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
    return { ...item, path: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z` };
  });
  return (
    <View style={[styles.wrap, style, { width, height }]}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {slices.map((s, i) => <path key={i} d={s.path} fill={s.color || chartConfig?.color?.(1) || '#7C5CFC'} stroke="none" />)}
        <circle cx={cx} cy={cy} r={r * 0.48} fill={chartConfig?.backgroundGradientFrom || '#fff'} />
      </svg>
      <div style={styles.legend}>
        {data.slice(0, 6).map((x, i) => (
          <div key={i} style={styles.legendRow}>
            <span style={{ ...styles.dot, background: x.color }} />
            <span style={{ color: x.legendFontColor || '#F3F1FF', fontSize: x.legendFontSize || 12, fontWeight: 600 }}>{x.name}</span>
          </div>
        ))}
      </div>
    </View>
  );
}

export function LineChart({ data, width = 320, height = 220, chartConfig, style }) {
  const datasets = data?.datasets || [];
  const all = datasets.flatMap((d) => d.data || []).map(Number);
  const max = Math.max(1, ...all);
  const pad = 30;
  const labelColor = chartConfig?.labelColor?.() || '#F3F1FF';
  const gridColor = chartConfig?.propsForBackgroundLines?.stroke || '#645C8A';
  const points = datasets.map((d) => (d.data || []).map((v, i) => {
    const denom = Math.max(1, (data?.labels?.length || d.data.length) - 1);
    const x = pad + (i * (width - pad * 2)) / denom;
    const y = height - pad - (Number(v) / max) * (height - pad * 2);
    return [x, y];
  }));
  return (
    <View style={[styles.wrap, { width, height }, style]}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke={gridColor} strokeWidth="1" opacity=".8" />
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={pad} y1={height - pad - f * (height - pad * 2)} x2={width - pad} y2={height - pad - f * (height - pad * 2)} stroke={gridColor} opacity=".35" />
        ))}
        {points.map((pts, idx) => {
          const color = datasets[idx]?.color ? datasets[idx].color() : chartConfig?.color?.(1) || '#7C5CFC';
          const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ');
          return (
            <g key={idx}>
              {pts.length > 1 && (
                <path d={d} fill="none" stroke={color} strokeWidth={datasets[idx]?.strokeWidth || 3} strokeLinecap="round" strokeLinejoin="round" />
              )}
              {/* Always draw a marker at every point — with only one data
                  point (e.g. a single month of history) a path alone draws
                  nothing, which used to look like an empty/broken chart. */}
              {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4} fill={color} stroke={chartConfig?.backgroundGradientFrom || '#1E1838'} strokeWidth="1.5" />)}
            </g>
          );
        })}
        {(data?.labels || []).map((label, i) => {
          const denom = Math.max(1, (data.labels.length - 1));
          const x = pad + (i * (width - pad * 2)) / denom;
          return <text key={i} x={x} y={height - 8} textAnchor="middle" fontSize="11" fontWeight="600" fill={labelColor}>{label}</text>;
        })}
      </svg>
      {!!data?.legend?.length && (
        <div style={styles.chartLegend}>
          {data.legend.map((label, i) => {
            const color = datasets[i]?.color ? datasets[i].color() : labelColor;
            return (
              <span key={i} style={styles.chartLegendItem}>
                <span style={{ ...styles.dot, background: color }} />
                <span style={{ color: labelColor, fontWeight: 700 }}>{label}</span>
              </span>
            );
          })}
        </div>
      )}
    </View>
  );
}

export function BarChart({ data, width = 320, height = 220, chartConfig, style, yAxisLabel = '' }) {
  const values = data?.datasets?.[0]?.data || [];
  const max = Math.max(1, ...values.map(Number));
  const pad = 34;
  const labelColor = chartConfig?.labelColor?.() || '#F3F1FF';
  const gridColor = chartConfig?.propsForBackgroundLines?.stroke || '#645C8A';
  const bw = (width - pad * 2) / Math.max(1, values.length) * 0.6;
  return (
    <View style={[styles.wrap, { width, height }, style]}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke={gridColor} strokeWidth="1" opacity=".8" />
        {values.map((v, i) => {
          const x = pad + i * ((width - pad * 2) / Math.max(1, values.length)) + (((width - pad * 2) / Math.max(1, values.length)) - bw) / 2;
          const h = (Number(v) / max) * (height - pad * 2);
          return (
            <g key={i}>
              <rect x={x} y={height - pad - h} width={bw} height={Math.max(h, 2)} rx="7" fill={chartConfig?.color?.(0.9) || '#7C5CFC'} />
              <text x={x + bw / 2} y={height - 12} textAnchor="middle" fontSize="11" fontWeight="600" fill={labelColor}>{String(data.labels?.[i] || '').slice(0, 10)}</text>
              <text x={x + bw / 2} y={height - pad - h - 6} textAnchor="middle" fontSize="10" fontWeight="700" fill={labelColor}>{yAxisLabel}{Math.round(v).toLocaleString()}</text>
            </g>
          );
        })}
      </svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' },
  legend: { position: 'absolute', left: 10, right: 10, bottom: 6, display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  legendRow: { display: 'flex', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 99, display: 'inline-block', flexShrink: 0 },
  chartLegend: { position: 'absolute', top: 4, left: 10, right: 10, display: 'flex', justifyContent: 'center', gap: 18, fontSize: 11 },
  chartLegendItem: { display: 'inline-flex', alignItems: 'center', gap: 5 },
});