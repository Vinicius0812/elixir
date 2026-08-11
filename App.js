import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';

import { AuthContext } from './src/contexts/AuthContext';
import MainTabsScreen from './src/screens/MainTabsScreen';
import DrinkDetailScreen from './src/screens/DrinkDetailScreen';
import AuthScreen from './src/screens/AuthScreen';
import RecommendationsScreen from './src/screens/RecommendationsScreen';
import {
  clearSession,
  fetchCurrentUser,
  isAuthApiConfigured,
  isAuthenticationError,
  loadSession,
  loginAccount,
  registerAccount,
  saveSession,
} from './src/services/authApi';
import { loadDrinksCatalog } from './src/services/drinksApi';
import {
  addFavorite,
  fetchFavorites,
  loadLocalFavorites,
  removeFavorite,
  saveLocalFavorites,
} from './src/services/favoritesApi';
import { colors } from './src/theme/colors';

const Stack = createNativeStackNavigator();
const GUEST_USER = {
  id: 'guest',
  name: 'Visitante',
  email: 'Modo visitante',
  isGuest: true,
};

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.backgroundElevated,
    text: colors.text,
    border: colors.border,
    notification: colors.accent,
  },
};

export default function App() {
  const [sessionLoading, setSessionLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [accessToken, setAccessToken] = useState(null);
  const [user, setUser] = useState(null);
  const [drinks, setDrinks] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogStatus, setCatalogStatus] = useState('');
  const [catalogSource, setCatalogSource] = useState('mock');
  const [favorites, setFavorites] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [favoriteBusyIds, setFavoriteBusyIds] = useState([]);
  const [favoritesHydratedUserId, setFavoritesHydratedUserId] = useState(null);
  const [favoriteError, setFavoriteError] = useState('');

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const { token, user: cachedUser } = await loadSession();

        if (!token) {
          return;
        }

        try {
          const { user: currentUser } = await fetchCurrentUser(token);

          if (!active) {
            return;
          }

          setAccessToken(token);
          setUser(currentUser);
        } catch (error) {
          if (isAuthenticationError(error)) {
            await clearSession();
            return;
          }

          if (active && cachedUser) {
            setAccessToken(token);
            setUser(cachedUser);
          }
        }
      } catch (error) {
        await clearSession();
      } finally {
        if (active) {
          setSessionLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);

    try {
      const {
        drinks: nextDrinks,
        source,
        statusMessage,
      } = await loadDrinksCatalog();

      setDrinks(nextDrinks);
      setCatalogSource(source);
      setCatalogStatus(statusMessage);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    let active = true;

    const loadFavorites = async () => {
      setFavoritesHydratedUserId(null);

      if (!user) {
        setFavorites([]);
        setFavoritesLoading(false);
        return;
      }

      setFavoritesLoading(true);

      try {
        const shouldUseLocalOnly =
          user.isGuest ||
          catalogSource === 'mock' ||
          !accessToken ||
          !isAuthApiConfigured();

        if (shouldUseLocalOnly) {
          const localFavorites = await loadLocalFavorites(user.id);
          if (active) {
            setFavorites(localFavorites);
          }
          return;
        }

        const payload = await fetchFavorites(accessToken);

        if (!active) {
          return;
        }

        const nextFavorites = Array.isArray(payload.items)
          ? payload.items.map((item) => item.drink)
          : [];

        setFavorites(nextFavorites);
      } catch (error) {
        let localFavorites = [];

        try {
          localFavorites = await loadLocalFavorites(user.id);
        } catch {
          localFavorites = [];
        }

        if (active) {
          setFavorites(localFavorites);
        }
      } finally {
        if (active) {
          setFavoritesLoading(false);
          setFavoritesHydratedUserId(user.id);
        }
      }
    };

    loadFavorites();

    return () => {
      active = false;
    };
  }, [accessToken, catalogSource, user]);

  useEffect(() => {
    if (!user || favoritesHydratedUserId !== user.id) {
      return;
    }

    saveLocalFavorites(user.id, favorites).catch(() => {});
  }, [favorites, favoritesHydratedUserId, user]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((drink) => drink.idDrink)),
    [favorites],
  );

  const authContextValue = useMemo(
    () => ({
      busy,
      user,
      accessToken,
      authConfigured: isAuthApiConfigured(),
      drinks,
      favorites,
      favoriteBusyIds,
      catalogLoading,
      catalogStatus,
      catalogSource,
      favoritesLoading,
      favoriteError,
      refreshCatalog,
      clearFavoriteError() {
        setFavoriteError('');
      },
      isFavorite(drinkId) {
        return favoriteIds.has(drinkId);
      },
      isFavoriteBusy(drinkId) {
        return favoriteBusyIds.includes(drinkId);
      },
      async toggleFavorite(drink) {
        if (!drink?.idDrink) {
          return;
        }

        const drinkId = drink.idDrink;
        if (favoriteBusyIds.includes(drinkId)) {
          return;
        }
        setFavoriteBusyIds((current) => [...new Set([...current, drinkId])]);
        setFavoriteError('');

        try {
          const shouldUseLocalOnly =
            user?.isGuest ||
            catalogSource === 'mock' ||
            !accessToken ||
            !isAuthApiConfigured();

          if (favoriteIds.has(drinkId)) {
            if (!shouldUseLocalOnly) {
              await removeFavorite(accessToken, drinkId);
            }
            setFavorites((current) =>
              current.filter((item) => item.idDrink !== drinkId),
            );
            return;
          }

          if (!shouldUseLocalOnly) {
            await addFavorite(accessToken, drinkId);
          }
          setFavorites((current) => {
            if (current.some((item) => item.idDrink === drinkId)) {
              return current;
            }

            return [drink, ...current];
          });
        } catch (error) {
          setFavoriteError(
            error?.message || 'Não foi possível atualizar seus favoritos.',
          );
        } finally {
          setFavoriteBusyIds((current) =>
            current.filter((item) => item !== drinkId),
          );
        }
      },
      async signIn(credentials) {
        setBusy(true);
        try {
          const response = await loginAccount(credentials);
          await saveSession(response.accessToken, response.user);
          setAccessToken(response.accessToken);
          setUser(response.user);
        } finally {
          setBusy(false);
        }
      },
      async signUp(credentials) {
        setBusy(true);
        try {
          const response = await registerAccount(credentials);
          await saveSession(response.accessToken, response.user);
          setAccessToken(response.accessToken);
          setUser(response.user);
        } finally {
          setBusy(false);
        }
      },
      async continueAsGuest() {
        await clearSession();
        setAccessToken(null);
        setUser(GUEST_USER);
        setFavorites([]);
        setFavoritesHydratedUserId(null);
        setFavoriteError('');
      },
      async signOut() {
        await clearSession();
        setAccessToken(null);
        setUser(null);
        setFavorites([]);
        setFavoritesHydratedUserId(null);
        setFavoriteError('');
      },
    }),
    [
      accessToken,
      busy,
      catalogLoading,
      catalogSource,
      catalogStatus,
      drinks,
      favoriteBusyIds,
      favoriteError,
      favoriteIds,
      favorites,
      favoritesLoading,
      refreshCatalog,
      user,
    ],
  );

  if (sessionLoading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.loadingText}>Restaurando sua sessão...</Text>
      </View>
    );
  }

  return (
    <AuthContext.Provider value={authContextValue}>
      <NavigationContainer theme={navigationTheme}>
        <StatusBar style="light" />
        <Stack.Navigator
          screenOptions={{
            headerStyle: {
              backgroundColor: colors.backgroundElevated,
            },
            headerTintColor: colors.text,
            headerTitleStyle: {
              fontWeight: '700',
            },
            contentStyle: {
              backgroundColor: colors.background,
            },
          }}
        >
          {user ? (
            <>
              <Stack.Screen
                name="Main"
                component={MainTabsScreen}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="DrinkDetail"
                component={DrinkDetailScreen}
                options={{ title: 'Detalhes do Drink' }}
              />
              <Stack.Screen
                name="Recommendations"
                component={RecommendationsScreen}
                options={{ title: 'O que posso preparar?' }}
              />
            </>
          ) : (
            <>
              <Stack.Screen name="Login" options={{ title: 'Entrar' }}>
                {(props) => <AuthScreen {...props} mode="login" />}
              </Stack.Screen>
              <Stack.Screen name="Register" options={{ title: 'Criar conta' }}>
                {(props) => <AuthScreen {...props} mode="register" />}
              </Stack.Screen>
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </AuthContext.Provider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: 14,
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: 15,
  },
});
