import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Dashboard from '../screens/Dashboard';
import Wishlist from '../screens/Wishlist';
import AddItem from '../screens/AddItem';
import History from '../screens/History';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import colors from '../theme/colors';

export type RootTabParamList = {
  Dashboard: undefined;
  Wishlist: undefined;
  Add: undefined;
  History: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

const Icon = ({ focused, name }: { focused: boolean; name: keyof typeof Ionicons.glyphMap }) => {
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: withTiming(focused ? 1.15 : 1, { duration: 180 }) }],
  }));
  return (
    <Animated.View style={[styles.iconWrap, focused && styles.iconFocused, style]}>
      <Ionicons name={name} size={22} color={focused ? '#fff' : '#6B7280'} />
    </Animated.View>
  );
};

export default function BottomTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false, // **icons only**
        tabBarStyle: styles.tabBar,
      }}
      initialRouteName="Dashboard"
    >
      <Tab.Screen
        name="Dashboard"
        component={Dashboard}
        options={{
          tabBarIcon: ({ focused }) => <Icon focused={focused} name="home" />,
        }}
      />
      <Tab.Screen
        name="Wishlist"
        component={Wishlist}
        options={{
          tabBarIcon: ({ focused }) => <Icon focused={focused} name="cart" />,
        }}
      />
      <Tab.Screen
        name="Add"
        component={AddItem}
        options={{
          tabBarIcon: ({ focused }) => <Icon focused={focused} name="wallet" />,
        }}
      />
      <Tab.Screen
        name="History"
        component={History}
        options={{
          tabBarIcon: ({ focused }) => <Icon focused={focused} name="time" />,
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 64,
    borderTopWidth: 0,
    backgroundColor: '#fff',
    elevation: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: -8 },
    shadowRadius: 16,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconFocused: {
    backgroundColor: colors.accent,
  },
});
