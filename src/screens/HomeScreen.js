import React, { useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Text,
  ActivityIndicator,
  TextInput,
  Pressable,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import DrinkCard from '../components/DrinkCard';
import { colors, gradients } from '../theme/colors';
import { layout, spacing, typography } from '../theme/layout';

export default function HomeScreen({ navigation }) {
  const {
    user,
    drinks,
    catalogLoading,
    catalogLoadingMore,
    catalogStatus,
    isFavorite,
    loadMoreCatalog,
  } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDrinks = useMemo(
    () =>
      drinks.filter((drink) =>
        drink.strDrink.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
    [drinks, searchQuery],
  );

  const handlePressDrink = (drink) => {
    Keyboard.dismiss();
    navigation.navigate('DrinkDetail', { drink });
  };

  if (catalogLoading) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.loadingGlow} />
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.loadingText}>Preparando a carta da noite...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredDrinks}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        renderItem={({ item }) => (
          <DrinkCard
            name={item.strDrink}
            imageUrl={item.strDrinkThumb}
            isFavorite={isFavorite(item.idDrink)}
            onPress={() => handlePressDrink(item)}
          />
        )}
        keyExtractor={(item) => item.idDrink}
        onEndReached={loadMoreCatalog}
        onEndReachedThreshold={0.35}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <View style={styles.hero}>
              <View style={styles.heroGlowPrimary} />
              <View style={styles.heroGlowAccent} />
              <Text style={styles.heroEyebrow}>Biblioteca de coquetelaria</Text>
              <Text style={styles.heroTitle}>
                Drinks com atmosfera de bar nobre.
              </Text>
              <Text style={styles.heroDescription}>
                Explore receitas clássicas, descubra misturas marcantes e
                navegue por uma carta com clima noturno e elegante.
              </Text>
              <Text style={styles.heroUser}>
                Bem-vindo, {user.name?.trim() || user.email}
              </Text>
              {catalogStatus ? (
                <Text
                  accessibilityLiveRegion="polite"
                  style={styles.heroStatus}
                >
                  {catalogStatus}
                </Text>
              ) : null}
            </View>

            <View style={styles.searchWrapper}>
              <View style={styles.searchField}>
                <TextInput
                  style={styles.searchBar}
                  placeholder="Buscar um drink..."
                  placeholderTextColor={colors.textFaint}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCorrect={false}
                  autoCapitalize="none"
                  spellCheck={false}
                />
                {searchQuery.length > 0 ? (
                  <Pressable
                    accessibilityLabel="Limpar busca"
                    accessibilityRole="button"
                    onPress={() => setSearchQuery('')}
                    style={styles.clearButton}
                    hitSlop={10}
                  >
                    <Ionicons name="close" size={18} color={colors.textMuted} />
                  </Pressable>
                ) : null}
              </View>
              <Text style={styles.searchHint}>
                {filteredDrinks.length} drinks na carta
              </Text>
            </View>
          </View>
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Nenhum drink encontrado.</Text>
        }
        ListFooterComponent={
          catalogLoadingMore ? (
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
    gap: spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: 24,
  },
  loadingGlow: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.primaryDeep,
    opacity: 0.25,
  },
  loadingText: {
    marginTop: 14,
    color: colors.textMuted,
    fontSize: 16,
  },
  hero: {
    ...layout.hero,
    backgroundColor: gradients.heroBottom,
    overflow: 'hidden',
  },
  heroGlowPrimary: {
    position: 'absolute',
    top: -32,
    right: -18,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.primary,
    opacity: 0.28,
  },
  heroGlowAccent: {
    position: 'absolute',
    bottom: -42,
    left: -22,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.accent,
    opacity: 0.16,
  },
  heroEyebrow: {
    ...typography.eyebrow,
  },
  heroTitle: {
    ...typography.screenTitle,
    maxWidth: '88%',
  },
  heroDescription: {
    ...typography.screenDescription,
    maxWidth: '92%',
  },
  heroStatus: {
    color: colors.textFaint,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 14,
  },
  heroUser: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 14,
    fontWeight: '600',
  },
  searchWrapper: {
    marginBottom: spacing.xs,
  },
  searchField: {
    position: 'relative',
    justifyContent: 'center',
  },
  searchBar: {
    height: 54,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingRight: 52,
    backgroundColor: colors.inputBackground,
    color: colors.text,
    fontSize: 16,
  },
  clearButton: {
    position: 'absolute',
    right: 14,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchHint: {
    color: colors.textFaint,
    fontSize: 12,
    marginTop: 8,
    marginLeft: 4,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: colors.textMuted,
  },
  footerLoader: {
    marginVertical: 20,
  },
});
