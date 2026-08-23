import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExploreScreen from './ExploreScreen';
import FavoritesScreen from './FavoritesScreen';
import HomeScreen from './HomeScreen';
import ProfileScreen from './ProfileScreen';
import WorkbenchScreen from './WorkbenchScreen';
import { colors } from '../theme/colors';
import { layout, radii, spacing } from '../theme/layout';

const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Home: ['wine-outline', 'wine'],
  Favorites: ['star-outline', 'star'],
  Explore: ['search-outline', 'search'],
  Workbench: ['flask-outline', 'flask'],
  Profile: ['person-outline', 'person'],
};

const LABELS = {
  Home: 'Início',
  Favorites: 'Favoritos',
  Explore: 'Explorar',
  Workbench: 'Bancada',
  Profile: 'Perfil',
};

export default function MainTabsScreen() {
  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Tab.Navigator
        initialRouteName="Home"
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: colors.white,
          tabBarInactiveTintColor: colors.textFaint,
          tabBarHideOnKeyboard: true,
          tabBarLabel: LABELS[route.name],
          tabBarIcon: ({ color, focused }) => {
            const icons = TAB_ICONS[route.name];
            return (
              <View style={[styles.icon, focused && styles.iconActive]}>
                <Ionicons
                  color={color}
                  name={icons[focused ? 1 : 0]}
                  size={21}
                />
              </View>
            );
          },
          tabBarItemStyle: styles.tabItem,
          tabBarLabelStyle: styles.label,
          tabBarStyle: styles.tabBar,
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Explore" component={ExploreScreen} />
        <Tab.Screen name="Workbench" component={WorkbenchScreen} />
        <Tab.Screen name="Favorites" component={FavoritesScreen} />
        <Tab.Screen name="Profile" component={ProfileScreen} />
      </Tab.Navigator>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: layout.screen,
  tabBar: {
    height: 78,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    backgroundColor: colors.backgroundElevated,
    borderTopColor: colors.border,
  },
  tabItem: {
    marginHorizontal: 2,
    borderRadius: radii.control,
  },
  icon: {
    width: 42,
    height: 32,
    borderRadius: 13,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActive: {
    backgroundColor: colors.primary,
  },
  label: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '700',
  },
});
