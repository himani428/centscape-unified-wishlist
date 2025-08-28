import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import colors from '../theme/colors';

export default function SectionHeader({ title }: { title: string }) {
  return (
    <View style={styles.wrap} accessibilityRole="header" accessibilityLabel={title}>
      <Text style={styles.badge}>{title.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 12 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.text,
    color: 'white',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    fontWeight: '800',
    letterSpacing: 1,
  },
});
