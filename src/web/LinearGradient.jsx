import React from 'react';
import { StyleSheet, View } from 'react-native-web';

export function LinearGradient({ colors = [], start = { x: 0, y: 0 }, end = { x: 1, y: 1 }, style, children, ...props }) {
  const angle = Math.round((Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI + 90);
  const flat = StyleSheet.flatten(style) || {};
  return (
    <View {...props} style={[flat, { backgroundImage: `linear-gradient(${angle}deg, ${colors.join(', ')})` }]}>
      {children}
    </View>
  );
}
