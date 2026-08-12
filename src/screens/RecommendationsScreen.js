import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import RecommendationCard from '../components/RecommendationCard';
import { useAuth } from '../contexts/AuthContext';
import {
  ASSUMED_BASIC_INGREDIENTS,
  loadDrinkRecommendations,
  loadIngredientOptions,
  normalizeIngredientName,
} from '../services/recommendationsApi';
import { colors } from '../theme/colors';
import {
  addShoppingListItems,
  fetchPantry,
  loadLocalPantry,
  loadLocalShoppingList,
  replacePantry,
  saveLocalPantry,
  saveLocalShoppingList,
} from '../services/pantryApi';

export default function RecommendationsScreen({ navigation }) {
  const { accessToken, drinks, user } = useAuth();
  const [ingredients, setIngredients] = useState([]);
  const [ingredientSource, setIngredientSource] = useState('local');
  const [sourceMessage, setSourceMessage] = useState('');
  const [selectedIngredients, setSelectedIngredients] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [results, setResults] = useState(null);
  const [pantryHydrated, setPantryHydrated] = useState(false);
  const [shoppingBusyDrinkId, setShoppingBusyDrinkId] = useState(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setPantryHydrated(false);
      setErrorMessage('');

      try {
        const payload = await loadIngredientOptions(drinks);

        if (!active) {
          return;
        }

        setIngredients(payload.items);
        setIngredientSource(payload.source);
        setSourceMessage(payload.statusMessage);

        let savedIngredients = await loadLocalPantry(user.id);
        if (!user.isGuest && accessToken && payload.source === 'api') {
          try {
            const remotePantry = await fetchPantry(accessToken);
            savedIngredients = remotePantry.items ?? [];
          } catch (_error) {
            // A bancada local continua disponível durante falhas de rede.
          }
        }

        const savedIds = new Set(
          savedIngredients.map((ingredient) => ingredient.id),
        );
        setSelectedIngredients(
          payload.items.filter((ingredient) => savedIds.has(ingredient.id)),
        );
        setPantryHydrated(true);
      } catch (error) {
        if (active) {
          setErrorMessage(
            error?.message || 'Não foi possível carregar os ingredientes.',
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [accessToken, drinks, user]);

  useEffect(() => {
    if (!pantryHydrated || !user) {
      return undefined;
    }

    const timeoutId = setTimeout(async () => {
      await saveLocalPantry(user.id, selectedIngredients);
      if (!user.isGuest && accessToken && ingredientSource === 'api') {
        try {
          await replacePantry(
            accessToken,
            selectedIngredients.map((ingredient) => ingredient.id),
          );
        } catch (_error) {
          setSourceMessage(
            'Bancada salva neste aparelho; a sincronização será tentada novamente.',
          );
        }
      }
    }, 450);

    return () => clearTimeout(timeoutId);
  }, [
    accessToken,
    ingredientSource,
    pantryHydrated,
    selectedIngredients,
    user,
  ]);

  const selectedIds = useMemo(
    () => new Set(selectedIngredients.map((ingredient) => ingredient.id)),
    [selectedIngredients],
  );
  const normalizedQuery = normalizeIngredientName(searchQuery);
  const filteredIngredients = useMemo(
    () =>
      ingredients.filter((ingredient) =>
        ingredient.normalizedName.includes(normalizedQuery),
      ),
    [ingredients, normalizedQuery],
  );

  const toggleIngredient = (ingredient) => {
    setSelectedIngredients((current) =>
      current.some((item) => item.id === ingredient.id)
        ? current.filter((item) => item.id !== ingredient.id)
        : [...current, ingredient],
    );
  };

  const handleRecommend = async () => {
    if (selectedIngredients.length === 0 || submitting) {
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const payload = await loadDrinkRecommendations({
        drinks,
        ingredientSource,
        selectedIngredients,
      });

      setResults(payload);
      setSourceMessage(payload.statusMessage);
    } catch (error) {
      setErrorMessage(
        error?.message || 'Não foi possível calcular as sugestões.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openDrink = (drink) => {
    navigation.navigate('DrinkDetail', { drink });
  };

  const addMissingToShoppingList = async (recommendation) => {
    const missing = recommendation.match.missingIngredients ?? [];
    if (missing.length === 0) {
      return;
    }

    setShoppingBusyDrinkId(recommendation.drink.idDrink);
    try {
      let nextItems;
      if (!user.isGuest && accessToken && ingredientSource === 'api') {
        const payload = await addShoppingListItems(
          accessToken,
          missing.map((ingredient) => ingredient.id),
        );
        nextItems = payload.items ?? [];
      } else {
        const current = await loadLocalShoppingList(user.id);
        const knownIds = new Set(
          current.map((item) => item.ingredient?.id),
        );
        nextItems = [
          ...current,
          ...missing
            .filter((ingredient) => !knownIds.has(ingredient.id))
            .map((ingredient) => ({
              id: `local:${ingredient.id}`,
              checked: false,
              ingredient,
            })),
        ];
      }

      await saveLocalShoppingList(user.id, nextItems);
      setSourceMessage('Ingredientes adicionados à lista de compras.');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setShoppingBusyDrinkId(null);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.loadingText}>Organizando os ingredientes...</Text>
      </View>
    );
  }

  if (results) {
    const hasRecommendations = results.items.length > 0;
    const nearMatches = hasRecommendations ? [] : results.nearMatches;

    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.resultsContent}
      >
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Sua seleção</Text>
          <Text style={styles.title}>
            {hasRecommendations
              ? 'Encontramos boas combinações.'
              : 'Você está quase lá.'}
          </Text>
          <Text style={styles.description}>
            {hasRecommendations
              ? `${results.items.length} receita(s) atingiram pelo menos ${results.meta.thresholdPercent}% de cobertura.`
              : `Nenhuma receita atingiu ${results.meta.thresholdPercent}%, mas estas são as opções mais próximas.`}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setResults(null)}
            style={styles.secondaryButton}
          >
            <Ionicons name="options-outline" size={18} color={colors.text} />
            <Text style={styles.secondaryButtonText}>Editar ingredientes</Text>
          </Pressable>
        </View>

        {sourceMessage ? (
          <Text accessibilityLiveRegion="polite" style={styles.sourceMessage}>
            {sourceMessage}
          </Text>
        ) : null}

        <Text style={styles.sectionTitle}>
          {hasRecommendations ? 'Recomendados' : 'Quase lá'}
        </Text>
        {(hasRecommendations ? results.items : nearMatches).map(
          (recommendation) => (
            <RecommendationCard
              key={recommendation.drink.idDrink}
              recommendation={recommendation}
              onPress={() => openDrink(recommendation.drink)}
              onAddMissing={() => addMissingToShoppingList(recommendation)}
              shoppingBusy={
                shoppingBusyDrinkId === recommendation.drink.idDrink
              }
            />
          ),
        )}

        {!hasRecommendations && nearMatches.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="flask-outline" size={28} color={colors.accent} />
            <Text style={styles.emptyTitle}>Ainda não há combinações</Text>
            <Text style={styles.emptyText}>
              Volte e selecione outros ingredientes para tentar novamente.
            </Text>
          </View>
        ) : null}
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredIngredients}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            <View style={styles.hero}>
              <Text style={styles.eyebrow}>Monte sua bancada</Text>
              <Text style={styles.title}>O que você tem disponível?</Text>
              <Text style={styles.description}>
                Selecione os ingredientes e descubra quais receitas já estão ao
                seu alcance.
              </Text>
              <View style={styles.basicNotice}>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={19}
                  color={colors.success}
                />
                <Text style={styles.basicNoticeText}>
                  {ASSUMED_BASIC_INGREDIENTS.join(', ')} já são considerados.
                </Text>
              </View>
              <View style={styles.hubActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => navigation.navigate('ShoppingList')}
                  style={styles.hubButton}
                >
                  <Ionicons name="cart-outline" size={18} color={colors.accent} />
                  <Text style={styles.hubButtonText}>Lista de compras</Text>
                </Pressable>
                {!user.isGuest ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => navigation.navigate('Groups')}
                    style={styles.hubButton}
                  >
                    <Ionicons
                      name="people-outline"
                      size={18}
                      color={colors.accent}
                    />
                    <Text style={styles.hubButtonText}>Modo grupo</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>

            {sourceMessage ? (
              <Text
                accessibilityLiveRegion="polite"
                style={styles.sourceMessage}
              >
                {sourceMessage}
              </Text>
            ) : null}

            {errorMessage ? (
              <Text accessibilityLiveRegion="assertive" style={styles.errorText}>
                {errorMessage}
              </Text>
            ) : null}

            <View style={styles.selectionHeader}>
              <Text style={styles.sectionTitle}>Ingredientes</Text>
              <Text style={styles.selectionCount}>
                {selectedIngredients.length} selecionado(s)
              </Text>
            </View>

            {selectedIngredients.length > 0 ? (
              <View style={styles.selectedRow}>
                {selectedIngredients.map((ingredient) => (
                  <Pressable
                    accessibilityLabel={`Remover ${ingredient.name}`}
                    accessibilityRole="button"
                    key={ingredient.id}
                    onPress={() => toggleIngredient(ingredient)}
                    style={styles.selectedChip}
                  >
                    <Text style={styles.selectedChipText}>{ingredient.name}</Text>
                    <Ionicons name="close" size={15} color={colors.white} />
                  </Pressable>
                ))}
              </View>
            ) : null}

            <View style={styles.searchField}>
              <Ionicons name="search" size={19} color={colors.textFaint} />
              <TextInput
                accessibilityLabel="Buscar ingrediente"
                autoCapitalize="none"
                autoCorrect={false}
                onChangeText={setSearchQuery}
                placeholder="Buscar ingrediente..."
                placeholderTextColor={colors.textFaint}
                style={styles.searchInput}
                value={searchQuery}
              />
              {searchQuery ? (
                <Pressable
                  accessibilityLabel="Limpar busca"
                  accessibilityRole="button"
                  hitSlop={10}
                  onPress={() => setSearchQuery('')}
                >
                  <Ionicons name="close-circle" size={20} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
          </>
        }
        renderItem={({ item }) => {
          const selected = selectedIds.has(item.id);

          return (
            <Pressable
              accessibilityLabel={item.name}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              onPress={() => toggleIngredient(item)}
              style={[styles.ingredientRow, selected && styles.ingredientRowActive]}
            >
              <View style={[styles.checkbox, selected && styles.checkboxActive]}>
                {selected ? (
                  <Ionicons name="checkmark" size={17} color={colors.white} />
                ) : null}
              </View>
              <Text
                style={[
                  styles.ingredientName,
                  selected && styles.ingredientNameActive,
                ]}
              >
                {item.name}
              </Text>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Nenhum ingrediente encontrado.</Text>
        }
        ListFooterComponent={
          <Pressable
            accessibilityRole="button"
            accessibilityState={{
              busy: submitting,
              disabled: selectedIngredients.length === 0,
            }}
            disabled={selectedIngredients.length === 0 || submitting}
            onPress={handleRecommend}
            style={[
              styles.primaryButton,
              selectedIngredients.length === 0 && styles.primaryButtonDisabled,
            ]}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Ionicons name="sparkles" size={19} color={colors.white} />
                <Text style={styles.primaryButtonText}>Ver recomendações</Text>
              </>
            )}
          </Pressable>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    backgroundColor: colors.background,
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: 15,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  resultsContent: {
    padding: 16,
    paddingBottom: 32,
  },
  hero: {
    marginBottom: 18,
    padding: 22,
    borderRadius: 26,
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  eyebrow: {
    color: colors.accentSoft,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    marginBottom: 9,
  },
  title: {
    color: colors.text,
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '800',
    marginBottom: 10,
  },
  description: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  basicNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 16,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#122B2A',
  },
  basicNoticeText: {
    flex: 1,
    color: colors.success,
    fontSize: 13,
    lineHeight: 18,
  },
  hubActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginTop: 12,
  },
  hubButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  hubButtonText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  sourceMessage: {
    marginBottom: 14,
    paddingHorizontal: 4,
    color: colors.textFaint,
    fontSize: 12,
    lineHeight: 18,
  },
  errorText: {
    marginBottom: 14,
    color: '#FCA5A5',
    fontSize: 14,
  },
  selectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 12,
  },
  selectionCount: {
    color: colors.accentSoft,
    fontSize: 12,
    fontWeight: '700',
  },
  selectedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  selectedChipText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 52,
    marginBottom: 12,
    paddingHorizontal: 15,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBackground,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    color: colors.text,
    fontSize: 15,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 54,
    marginBottom: 8,
    paddingHorizontal: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  ingredientRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceMuted,
  },
  checkbox: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.textFaint,
  },
  checkboxActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  ingredientName: {
    flex: 1,
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '600',
  },
  ingredientNameActive: {
    color: colors.text,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    minHeight: 54,
    marginTop: 14,
    borderRadius: 17,
    backgroundColor: colors.primary,
  },
  primaryButtonDisabled: {
    opacity: 0.45,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    minHeight: 44,
    marginTop: 16,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  secondaryButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: {
    marginTop: 10,
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  emptyText: {
    marginTop: 8,
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
