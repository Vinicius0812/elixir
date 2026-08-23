import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import NetInfo from '@react-native-community/netinfo';

import { AuthContext } from './src/contexts/AuthContext';
import MainTabsScreen from './src/screens/MainTabsScreen';
import DrinkDetailScreen from './src/screens/DrinkDetailScreen';
import AuthScreen from './src/screens/AuthScreen';
import PasswordResetScreen from './src/screens/PasswordResetScreen';
import RecommendationsScreen from './src/screens/RecommendationsScreen';
import VerifyEmailScreen from './src/screens/VerifyEmailScreen';
import ShoppingListScreen from './src/screens/ShoppingListScreen';
import GroupsScreen from './src/screens/GroupsScreen';
import CreateGroupScreen from './src/screens/CreateGroupScreen';
import GroupRecommendationsScreen from './src/screens/GroupRecommendationsScreen';
import GuidedPreparationScreen from './src/screens/GuidedPreparationScreen';
import PreparationHistoryScreen from './src/screens/PreparationHistoryScreen';
import AdminScreen from './src/screens/AdminScreen';
import AdminDrinkFormScreen from './src/screens/AdminDrinkFormScreen';
import {
  clearSession,
  fetchCurrentUser,
  isAuthApiConfigured,
  isAuthenticationError,
  loadSession,
  loginAccount,
  logoutAccount,
  refreshAccount,
  registerAccount,
  requestEmailVerification,
  saveSession,
} from './src/services/authApi';
import { loadDrinksCatalogPage } from './src/services/drinksApi';
import {
  addFavorite,
  enqueueFavoriteOperation,
  fetchFavorites,
  loadLocalFavorites,
  removeFavorite,
  saveLocalFavorites,
  syncFavoriteOperations,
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

const linking = {
  prefixes: ['elixir://app'],
  config: {
    screens: {
      Login: '',
      Register: 'cadastro',
      ForgotPassword: 'recuperar-senha',
      VerifyEmail: 'verify-email',
      ResetPassword: 'reset-password',
      Main: {
        path: 'app',
        screens: {
          Home: 'inicio',
          Explore: 'explorar',
          Workbench: 'bancada',
          Favorites: 'favoritos',
          Profile: 'perfil',
        },
      },
      DrinkDetail: 'drink',
      Recommendations: 'recomendacoes',
      ShoppingList: 'lista-de-compras',
      GuidedPreparation: 'preparo-guiado',
      PreparationHistory: 'historico',
      Admin: 'administracao',
      AdminDrinkForm: 'administracao/drink',
      Groups: 'grupos',
      CreateGroup: 'grupos/novo',
      GroupRecommendations: 'grupos/recomendacoes',
    },
  },
};

export default function App() {
  const [sessionLoading, setSessionLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [accessToken, setAccessToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);
  const [user, setUser] = useState(null);
  const [drinks, setDrinks] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogStatus, setCatalogStatus] = useState('');
  const [catalogSource, setCatalogSource] = useState('mock');
  const [catalogMeta, setCatalogMeta] = useState(null);
  const [catalogLoadingMore, setCatalogLoadingMore] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [favoritesLoadingMore, setFavoritesLoadingMore] = useState(false);
  const [favoritesMeta, setFavoritesMeta] = useState(null);
  const [favoriteBusyIds, setFavoriteBusyIds] = useState([]);
  const [favoritesHydratedUserId, setFavoritesHydratedUserId] = useState(null);
  const [favoriteError, setFavoriteError] = useState('');

  const resetLocalSession = useCallback(async () => {
    await clearSession();
    setAccessToken(null);
    setRefreshToken(null);
    setUser(null);
    setFavorites([]);
    setFavoritesHydratedUserId(null);
    setFavoriteError('');
  }, []);

  const applySession = useCallback(async (session) => {
    await saveSession(
      session.accessToken,
      session.refreshToken,
      session.user,
    );
    setAccessToken(session.accessToken);
    setRefreshToken(session.refreshToken);
    setUser(session.user);
  }, []);

  const updateAuthenticatedUser = useCallback(
    async (nextUser) => {
      if (!nextUser || !accessToken || !refreshToken) {
        return;
      }

      await saveSession(accessToken, refreshToken, nextUser);
      setUser(nextUser);
    },
    [accessToken, refreshToken],
  );

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const {
          token,
          refreshToken: storedRefreshToken,
          user: cachedUser,
        } = await loadSession();

        if (!token && !storedRefreshToken) {
          return;
        }

        try {
          const { user: currentUser } = token
            ? await fetchCurrentUser(token)
            : { user: null };

          if (!active) {
            return;
          }

          if (currentUser) {
            setAccessToken(token);
            setRefreshToken(storedRefreshToken);
            setUser(currentUser);
            return;
          }
        } catch (error) {
          if (!isAuthenticationError(error) && active && cachedUser) {
            setAccessToken(token);
            setRefreshToken(storedRefreshToken);
            setUser(cachedUser);
            return;
          }
        }

        if (storedRefreshToken) {
          try {
            const refreshedSession = await refreshAccount(storedRefreshToken);
            if (active) {
              await applySession(refreshedSession);
            }
            return;
          } catch (error) {
            if (!isAuthenticationError(error) && active && cachedUser) {
              setAccessToken(token);
              setRefreshToken(storedRefreshToken);
              setUser(cachedUser);
              return;
            }
            await resetLocalSession();
            return;
          }
        }

        await resetLocalSession();
      } catch (_error) {
        await resetLocalSession();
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
  }, [applySession, resetLocalSession]);

  useEffect(() => {
    if (!refreshToken || user?.isGuest) {
      return undefined;
    }

    const intervalId = setInterval(async () => {
      try {
        await applySession(await refreshAccount(refreshToken));
      } catch (error) {
        if (isAuthenticationError(error)) {
          await resetLocalSession();
        }
      }
    }, 10 * 60 * 1000);

    return () => clearInterval(intervalId);
  }, [applySession, refreshToken, resetLocalSession, user?.isGuest]);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);

    try {
      const {
        drinks: nextDrinks,
        source,
        statusMessage,
        meta,
      } = await loadDrinksCatalogPage({ page: 1, limit: 10 });

      setDrinks(nextDrinks);
      setCatalogSource(source);
      setCatalogStatus(statusMessage);
      setCatalogMeta(meta);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const loadMoreCatalog = useCallback(async () => {
    if (
      catalogLoadingMore ||
      !catalogMeta ||
      catalogMeta.page >= catalogMeta.totalPages
    ) {
      return;
    }

    setCatalogLoadingMore(true);
    try {
      const payload = await loadDrinksCatalogPage({
        page: catalogMeta.page + 1,
        limit: catalogMeta.limit,
      });
      setDrinks((current) => {
        const knownIds = new Set(current.map((drink) => drink.idDrink));
        return [
          ...current,
          ...payload.drinks.filter((drink) => !knownIds.has(drink.idDrink)),
        ];
      });
      setCatalogSource(payload.source);
      setCatalogStatus(payload.statusMessage);
      setCatalogMeta(payload.meta);
    } finally {
      setCatalogLoadingMore(false);
    }
  }, [catalogLoadingMore, catalogMeta]);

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

        const payload = await fetchFavorites(accessToken, {
          page: 1,
          limit: 20,
        });

        if (!active) {
          return;
        }

        const nextFavorites = Array.isArray(payload.items)
          ? payload.items.map((item) => item.drink)
          : [];

        setFavorites(nextFavorites);
        setFavoritesMeta(payload.meta);
      } catch (_error) {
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

  const loadMoreFavorites = useCallback(async () => {
    if (
      !accessToken ||
      favoritesLoadingMore ||
      !favoritesMeta ||
      favoritesMeta.page >= favoritesMeta.totalPages
    ) {
      return;
    }

    setFavoritesLoadingMore(true);
    try {
      const payload = await fetchFavorites(accessToken, {
        page: favoritesMeta.page + 1,
        limit: favoritesMeta.limit,
      });
      const nextFavorites = payload.items.map((item) => item.drink);
      setFavorites((current) => {
        const knownIds = new Set(current.map((drink) => drink.idDrink));
        return [
          ...current,
          ...nextFavorites.filter((drink) => !knownIds.has(drink.idDrink)),
        ];
      });
      setFavoritesMeta(payload.meta);
    } catch (error) {
      setFavoriteError(error.message);
    } finally {
      setFavoritesLoadingMore(false);
    }
  }, [accessToken, favoritesLoadingMore, favoritesMeta]);

  useEffect(() => {
    if (!user || user.isGuest || !accessToken || !isAuthApiConfigured()) {
      return undefined;
    }

    let syncing = false;
    return NetInfo.addEventListener(async (state) => {
      if (!state.isConnected || syncing) {
        return;
      }

      syncing = true;
      try {
        const result = await syncFavoriteOperations(user.id, accessToken);
        if (result.syncedCount > 0) {
          const payload = await fetchFavorites(accessToken, {
            page: 1,
            limit: 20,
          });
          setFavorites(payload.items.map((item) => item.drink));
          setFavoritesMeta(payload.meta);
          setFavoriteError('Favoritos offline sincronizados.');
        }
      } finally {
        syncing = false;
      }
    });
  }, [accessToken, user]);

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
      refreshToken,
      authConfigured: isAuthApiConfigured(),
      drinks,
      favorites,
      favoriteBusyIds,
      catalogLoading,
      catalogStatus,
      catalogSource,
      catalogLoadingMore,
      catalogMeta,
      favoritesLoading,
      favoritesLoadingMore,
      favoritesMeta,
      favoriteError,
      refreshCatalog,
      loadMoreCatalog,
      loadMoreFavorites,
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

          const removing = favoriteIds.has(drinkId);

          if (removing) {
            setFavorites((current) =>
              current.filter((item) => item.idDrink !== drinkId),
            );
          } else {
            setFavorites((current) => {
              if (current.some((item) => item.idDrink === drinkId)) {
                return current;
              }

              return [drink, ...current];
            });
          }

          if (!shouldUseLocalOnly) {
            try {
              if (removing) {
                await removeFavorite(accessToken, drinkId);
              } else {
                await addFavorite(accessToken, drinkId);
              }
            } catch (error) {
              if (error?.code === 'NETWORK_ERROR' || error?.code === 'TIMEOUT') {
                await enqueueFavoriteOperation(
                  user.id,
                  drinkId,
                  removing ? 'remove' : 'add',
                );
                setFavoriteError(
                  'Alteração salva offline. Ela será sincronizada quando a conexão voltar.',
                );
                return;
              }

              setFavorites((current) =>
                removing
                  ? [drink, ...current]
                  : current.filter((item) => item.idDrink !== drinkId),
              );
              throw error;
            }
          }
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
          await applySession(response);
        } finally {
          setBusy(false);
        }
      },
      async signUp(credentials) {
        setBusy(true);
        try {
          const response = await registerAccount(credentials);
          await applySession(response);
        } finally {
          setBusy(false);
        }
      },
      async continueAsGuest() {
        await clearSession();
        setAccessToken(null);
        setRefreshToken(null);
        setUser(GUEST_USER);
        setFavorites([]);
        setFavoritesHydratedUserId(null);
        setFavoriteError('');
      },
      async resendVerificationEmail() {
        if (!user || user.isGuest || user.emailVerified) {
          return { accepted: false };
        }

        return requestEmailVerification(user.email);
      },
      updateAuthenticatedUser,
      async signOut() {
        try {
          if (refreshToken && !user?.isGuest) {
            await logoutAccount(refreshToken);
          }
        } finally {
          await resetLocalSession();
        }
      },
    }),
    [
      accessToken,
      applySession,
      busy,
      catalogLoading,
      catalogLoadingMore,
      catalogMeta,
      catalogSource,
      catalogStatus,
      drinks,
      favoriteBusyIds,
      favoriteError,
      favoriteIds,
      favorites,
      favoritesLoading,
      favoritesLoadingMore,
      favoritesMeta,
      loadMoreCatalog,
      loadMoreFavorites,
      refreshCatalog,
      refreshToken,
      resetLocalSession,
      user,
      updateAuthenticatedUser,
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
      <NavigationContainer linking={linking} theme={navigationTheme}>
        <StatusBar style="light" />
        <Stack.Navigator
          initialRouteName={user ? 'Main' : 'Login'}
          screenOptions={{
            headerStyle: {
              backgroundColor: colors.backgroundElevated,
            },
            headerTintColor: colors.text,
            headerBackTitle: 'Voltar',
            headerBackButtonDisplayMode: 'default',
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
                options={{ title: 'Detalhes do drink' }}
              />
              <Stack.Screen
                name="Recommendations"
                component={RecommendationsScreen}
                options={{ title: 'O que posso preparar?' }}
              />
              <Stack.Screen
                name="ShoppingList"
                component={ShoppingListScreen}
                options={{
                  title: 'Lista de compras',
                  headerBackAccessibilityLabel: 'Voltar',
                  headerBackButtonDisplayMode: 'minimal',
                }}
              />
              <Stack.Screen
                name="GuidedPreparation"
                component={GuidedPreparationScreen}
                options={{ title: 'Preparo guiado' }}
              />
              <Stack.Screen
                name="PreparationHistory"
                component={PreparationHistoryScreen}
                options={{ title: 'Histórico' }}
              />
              {user.role === 'ADMIN' ? (
                <>
                  <Stack.Screen
                    name="Admin"
                    component={AdminScreen}
                    options={{ title: 'Administração' }}
                  />
                  <Stack.Screen
                    name="AdminDrinkForm"
                    component={AdminDrinkFormScreen}
                    options={{ title: 'Cadastrar drink' }}
                  />
                </>
              ) : null}
              {!user.isGuest ? (
                <>
                  <Stack.Screen
                    name="Groups"
                    component={GroupsScreen}
                    options={{ title: 'Modo grupo' }}
                  />
                  <Stack.Screen
                    name="CreateGroup"
                    component={CreateGroupScreen}
                    options={{ title: 'Criar grupo' }}
                  />
                  <Stack.Screen
                    name="GroupRecommendations"
                    component={GroupRecommendationsScreen}
                    options={{ title: 'Drinks do grupo' }}
                  />
                </>
              ) : null}
            </>
          ) : (
            <>
              <Stack.Screen name="Login" options={{ title: 'Entrar' }}>
                {(props) => <AuthScreen {...props} mode="login" />}
              </Stack.Screen>
              <Stack.Screen name="Register" options={{ title: 'Criar conta' }}>
                {(props) => <AuthScreen {...props} mode="register" />}
              </Stack.Screen>
              <Stack.Screen
                name="ForgotPassword"
                component={PasswordResetScreen}
                options={{ title: 'Recuperar senha' }}
              />
            </>
          )}
          <Stack.Screen
            name="VerifyEmail"
            component={VerifyEmailScreen}
            options={{ title: 'Confirmar e-mail' }}
          />
          <Stack.Screen
            name="ResetPassword"
            component={PasswordResetScreen}
            options={{ title: 'Redefinir senha' }}
          />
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
