import React from 'react';
import { View, StyleSheet } from '../web/react-native';
import { LinearGradient } from '../web/LinearGradient';
import { useTheme } from '../context/ThemeContext';

export default function ProgressBar({ percent, height = 12 }) {
  const { theme } = useTheme();
  const clamped = Math.max(0, Math.min(percent, 1.3));
  const width = `${Math.min(clamped, 1) * 100}%`;
  const gradient = percent >= 1
    ? [theme.expense, '#FF3B5C']
    : percent >= 0.8
      ? [theme.warn, '#FF8A5C']
      : theme.gradientIncome;

  return (
    <View style={[styles.track, { height, backgroundColor: theme.cardAlt }]}>
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.fill, { width, height }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: 20,
  },
});