import React, { useEffect } from 'react';
import { View, StyleSheet, LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import colors from '../theme/colors';

type Props = { progress: number }; // 0..1

export default function AnimatedProgressBar({ progress }: Props) {
  const w = useSharedValue(0);
  const maxW = useSharedValue(0);

  const style = useAnimatedStyle(() => ({
    width: maxW.value * w.value,
  }));

  useEffect(() => {
    w.value = withTiming(progress, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [progress]);

  const onLayout = (e: LayoutChangeEvent) => {
    maxW.value = e.nativeEvent.layout.width;
  };

  return (
    <View style={styles.track} onLayout={onLayout} accessibilityRole="progressbar">
      <Animated.View style={[styles.fill, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 12,
    borderRadius: 999,
    backgroundColor: '#E6F1ED',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.accent,
  },
});
