import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import DrinkCard from '../components/DrinkCard';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';
import { layout, spacing, typography } from '../theme/layout';

export default function FavoritesScreen({ navigation }) {
  const {
    favorites,
    favoritesLoading,
    favoritesLoadingMore,
    isFavorite,
    loadMoreFavorites,
  } = useAuth();

  const handlePressDrink = (drink) => {
    navigation.navigate('DrinkDetail', { drink });
  };

  if (favoritesLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.loadingText}>Separando seus favoritos...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={favorites}
        keyExtractor={(item) => item.idDrink}
        contentContainerStyle={styles.listContent}
        onEndReached={loadMoreFavorites}
        onEndReachedThreshold={0.35}
        renderItem={({ item }) => (
          <DrinkCard
            name={item.strDrink}
            imageUrl={item.strDrinkThumb}
            isFavorite={isFavorite(item.idDrink)}
            onPress={() => handlePressDrink(item)}
          />
        )}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <View style={styles.hero}>
              <Text style={styles.eyebrow}>Coleção pessoal</Text>
              <Text style={styles.title}>
                Favoritos para voltar quando quiser.
              </Text>
              <Text style={styles.description}>
                Seus drinks salvos aparecem aqui para consulta rápida e preparo
                sem perder tempo procurando de novo.
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              Nenhum drink favoritado ainda.
            </Text>
            <Text style={styles.emptyDescription}>
              Abra uma receita e toque na estrela para montar sua própria lista.
            </Text>
          </View>
        }
        ListFooterComponent={
          favoritesLoadingMore ? (
            <ActivityIndicator
              color={colors.accent}
              style={styles.footerLoader}
            />
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: layout.screen,
  listContent: {
    paddingBottom: 24,
  },
  headerContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: 12,
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: 15,
  },
  hero: layout.hero,
  eyebrow: typography.eyebrow,
  title: typography.screenTitle,
  description: typography.screenDescription,
  emptyContainer: {
    ...layout.card,
    marginHorizontal: 16,
    marginTop: 24,
    padding: spacing.xl,
  },
  emptyTitle: {
    ...typography.cardTitle,
    marginBottom: 8,
  },
  emptyDescription: typography.body,
  footerLoader: {
    marginVertical: 20,
  },
});
