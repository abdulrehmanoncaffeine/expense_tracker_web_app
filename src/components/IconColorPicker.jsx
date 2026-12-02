import React from 'react';
import { View, TouchableOpacity, StyleSheet } from '../web/react-native';
import { Ionicons } from '../web/Ionicons';
import { useTheme } from '../context/ThemeContext';

export const ICON_OPTIONS = [
  'pricetag-outline', 'fast-food-outline', 'basket-outline', 'cafe-outline',
  'car-outline', 'speedometer-outline', 'receipt-outline', 'home-outline',
  'cart-outline', 'shirt-outline', 'film-outline', 'game-controller-outline',
  'cash-outline', 'gift-outline', 'medkit-outline', 'fitness-outline',
  'school-outline', 'airplane-outline', 'paw-outline', 'wifi-outline',
  'phone-portrait-outline', 'card-outline', 'briefcase-outline', 'laptop-outline',
  'trending-up-outline', 'trending-down-outline', 'key-outline', 'trophy-outline',
  'heart-outline', 'people-outline', 'sparkles-outline', 'bed-outline',
  'construct-outline', 'shield-checkmark-outline', 'document-text-outline',
  'return-down-back-outline', 'add-circle-outline', 'ellipsis-horizontal-circle-outline',
  'stats-chart-outline', 'wallet-outline', 'restaurant-outline', 'beer-outline',
  'gift', 'ice-cream-outline', 'paw', 'book-outline', 'musical-notes-outline',
  'barbell-outline', 'bicycle-outline', 'bus-outline', 'boat-outline',
];

export const COLOR_OPTIONS = [
  '#FF5C7C', '#FF8A5C', '#FFC24D', '#12B886', '#0FBE8F', '#38E8C6',
  '#3D9DFF', '#5C7CFF', '#845EF7', '#B45CFC', '#FF5CAA', '#F783AC',
  '#7048E8', '#22B8CF', '#20C997', '#F4A62A', '#E8590C', '#495057',
];

export function IconPicker({ value, onChange, color }) {
  const { theme } = useTheme();
  return (
    <View style={styles.wrap}>
      {ICON_OPTIONS.map((icon) => (
        <TouchableOpacity
          key={icon}
          style={[
            styles.iconBtn,
            { backgroundColor: theme.cardAlt },
            value === icon && { borderColor: color, borderWidth: 2, backgroundColor: color + '22' },
          ]}
          onPress={() => onChange(icon)}
        >
          <Ionicons name={icon} size={22} color={value === icon ? color : theme.textDim} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function ColorPicker({ value, onChange }) {
  const { theme } = useTheme();
  return (
    <View style={styles.wrap}>
      {COLOR_OPTIONS.map((c) => (
        <TouchableOpacity
          key={c}
          style={[
            styles.colorBtn,
            { backgroundColor: c },
            value === c && { borderWidth: 3, borderColor: theme.text },
          ]}
          onPress={() => onChange(c)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 8 },
  iconBtn: {
    width: 44, height: 44, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center',
  },
  colorBtn: { width: 34, height: 34, borderRadius: 12 },
});