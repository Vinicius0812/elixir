import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import DrinkCard from '../components/DrinkCard';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';
import { layout, spacing, typography } from '../theme/layout';

const FILTERS = [
  { key: 'all', label: 'Tudo' },
  { key: 'alcoholic', label: 'Alcoólicos' },
  { key: 'non-alcoholic', label: 'Sem álcool' },
];

export default function ExploreScreen({ navigation }) {
  const { drinks, isFavorite, loadMoreCatalog, catalogLoadingMore } = useAuth();
  const [activeFilter, setActiveFilter] = useState('all');
  const [activeCategory, setActiveCategory] = useState(null);

  const categories = useMemo(() => {
    const names = drinks
      .map((drink) => drink.strCategory?.trim())
      .filter(Boolean);

    return [...new Set(names)].sort((left, right) => left.localeCompare(right));
  }, [drinks]);

  const featuredCategories = categories.slice(0, 6);

  const filteredDrinks = useMemo(
    () =>
      drinks.filter((drink) => {
        const matchesAlcohol =
          activeFilter === 'all' ||
          (activeFilter === 'alcoholic' &&
            drink.strAlcoholic === 'Alcoholic') ||
          (activeFilter === 'non-alcoholic' &&
            drink.strAlcoholic !== 'Alcoholic');
        const matchesCategory =
          !activeCategory || drink.strCategory === activeCategory;

        return matchesAlcohol && matchesCategory;
      }),
    [activeCategory, activeFilter, drinks],
  );

  const handlePressDrink = (drink) => {
    navigation.navigate('DrinkDetail', { drink });
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredDrinks}
        keyExtractor={(item) => item.idDrink}
        contentContainerStyle={styles.listContent}
        onEndReached={loadMoreCatalog}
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
              <Text style={styles.eyebrow}>Rotas de descoberta</Text>
              <Text style={styles.title}>Explore o catálogo por clima e estilo.</Text>
              <Text style={styles.description}>
                Navegue pelas famílias da carta, separe receitas alcoólicas ou
                não alcoólicas e encontre novas ideias para a próxima rodada.
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {FILTERS.map((filter) => {
                const active = filter.key === activeFilter;

                return (
                  <Pressable
                    key={filter.key}
                    onPress={() => setActiveFilter(filter.key)}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                    >
                      {filter.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.categorySection}>
              <View style={styles.categoryHeading}>
                <View style={styles.categoryAccent} />
                <Text style={styles.categoryTitle}>Categorias em destaque</Text>
                <View style={styles.categoryDivider} />
              </View>
              <View style={styles.categoryGrid}>
                {featuredCategories.map((category) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: activeCategory === category }}
                    key={category}
                    onPress={() =>
                      setActiveCategory((current) =>
                        current === category ? null : category,
                      )
                    }
                    style={[
                      styles.categoryPill,
                      activeCategory === category && styles.categoryPillActive,
                    ]}
                  >
                    <Text style={styles.categoryPillText}>{category}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            Nenhum drink corresponde aos filtros selecionados.
          </Text>
        }
        ListFooterComponent={
          catalogLoadingMore ? (
            <Text style={styles.loadingMore}>Carregando mais drinks...</Text>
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
    gap: spacing.xl,
  },
  hero: layout.hero,
  eyebrow: typography.eyebrow,
  title: typography.screenTitle,
  description: typography.screenDescription,
  filterRow: {
    gap: 10,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: colors.white,
  },
  categorySection: {
    marginBottom: spacing.xs,
  },
  categoryHeading: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryAccent: {
    width: 4,
    height: 22,
    marginRight: 10,
    borderRadius: 999,
    backgroundColor: colors.accent,
  },
  categoryTitle: {
    ...typography.sectionTitle,
  },
  categoryDivider: {
    flex: 1,
    height: 1,
    marginLeft: 12,
    backgroundColor: colors.border,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  categoryPillActive: {
    borderColor: colors.accent,
    backgroundColor: colors.primaryDeep,
  },
  categoryPillText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyText: {
    margin: 24,
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  loadingMore: {
    marginVertical: 20,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
