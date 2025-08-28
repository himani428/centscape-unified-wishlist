import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useSharedValue, withSpring, useAnimatedStyle } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import colors from '../theme/colors';

type Props = { onPress: () => void; accessibilityLabel?: string };

export default function FloatingAddButton({ onPress, accessibilityLabel }: Props) {
  const s = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));

  return (
    <Animated.View style={[styles.fab, style]}>
      <Pressable
        onPressIn={() => (s.value = withSpring(0.92))}
        onPressOut={() => (s.value = withSpring(1))}
        onPress={onPress}
        accessibilityLabel={accessibilityLabel || 'Add Item'}
        accessibilityRole="button"
        style={styles.btn}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </Pressable>
    </Animated.View>
  );
}

const SIZE = 60;
const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
    backgroundColor: colors.accent,
  },
  btn: {
    flex: 1,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
