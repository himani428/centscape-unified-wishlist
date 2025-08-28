import 'react-native-gesture-handler';
import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import BottomTabs from './src/navigation/BottomTabs';
import { StatusBar } from 'expo-status-bar';

// ✅ Linking config
const linking = {
  // Schemes + dev web origins (helps on web)
  prefixes: ['centscape://', 'http://localhost:19006', 'http://localhost:8081'],
  config: {
    screens: {
      Dashboard: '',
      Add: 'add',
      Wishlist: 'wishlist',
      History: 'history',
    },
  },
};

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: 'transparent',
  },
};

export default function App() {
  return (
    <>
      <NavigationContainer linking={linking} theme={navTheme}>
        <BottomTabs />
      </NavigationContainer>
      <StatusBar style="dark" />
    </>
  );
}
