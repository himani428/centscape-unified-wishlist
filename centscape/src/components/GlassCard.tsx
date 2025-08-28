import React, { PropsWithChildren } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import colors from '../theme/colors';

type Props = PropsWithChildren<{ style?: ViewStyle }>;

export default function GlassCard({ children, style }: Props) {
  return (
    <View style={[styles.wrap, style]}>
      <BlurView intensity={30} tint="light" style={styles.blur}>
        <View style={styles.inner}>{children}</View>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  blur: { padding: 18 },
  inner: {
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderRadius: 18,
    padding: 16,
  },
});
