import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import {
  archiveAdminDrink,
  checkApiHealth,
  createAdminCategory,
  fetchAdminDrinks,
  fetchCategories,
} from '../services/adminApi';
import { getApiEndpointLabel } from '../services/apiConfig';
import { colors } from '../theme/colors';
import { layout, spacing, typography } from '../theme/layout';

const STATUS_FILTERS = [
  { value: '', label: 'Todos' },
  { value: 'DRAFT', label: 'Rascunhos' },
  { value: 'PUBLISHED', label: 'Publicados' },
  { value: 'ARCHIVED', label: 'Arquivados' },
];

const STATUS_LABELS = {
  DRAFT: 'Rascunho',
  PUBLISHED: 'Publicado',
  ARCHIVED: 'Arquivado',
};

function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function ConnectionBanner({ state, onRetry }) {
  const online = state === 'online';
  const checking = state === 'checking';
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.connectionBanner,
        online && styles.connectionBannerOnline,
        state === 'offline' && styles.connectionBannerOffline,
      ]}
    >
      {checking ? (
        <ActivityIndicator color={colors.accent} size="small" />
      ) : (
        <Ionicons
          color={online ? colors.success : '#FCA5A5'}
          name={online ? 'cloud-done-outline' : 'cloud-offline-outline'}
          size={21}
        />
      )}
      <View style={styles.connectionCopy}>
        <Text style={styles.connectionTitle}>
          {checking
            ? 'Verificando API'
            : online
              ? 'API conectada'
              : 'API indisponível'}
        </Text>
        <Text style={styles.connectionMeta}>{getApiEndpointLabel()}</Text>
      </View>
      {!checking && !online ? (
        <Pressable accessibilityRole="button" onPress={onRetry}>
          <Text style={styles.retryText}>Tentar novamente</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function AdminScreen({ navigation, route }) {
  const { accessToken, refreshCatalog } = useAuth();
  const [drinks, setDrinks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [drinkMeta, setDrinkMeta] = useState(null);
  const [connectionState, setConnectionState] = useState('checking');
  const [query, setQuery] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(
    async ({ silent = false } = {}) => {
      if (!accessToken) {
        return;
      }

      if (!silent) {
        setLoading(true);
      }
      setConnectionState('checking');
      setError('');

      const [drinkResult, categoryResult, healthResult] =
        await Promise.allSettled([
          fetchAdminDrinks(accessToken, {
            page: 1,
            limit: 20,
            search: appliedSearch,
            status: statusFilter,
          }),
          fetchCategories(),
          checkApiHealth(),
        ]);

      if (drinkResult.status === 'fulfilled') {
        setDrinks(
          Array.isArray(drinkResult.value.items) ? drinkResult.value.items : [],
        );
        setDrinkMeta(drinkResult.value.meta ?? null);
      }
      if (categoryResult.status === 'fulfilled') {
        setCategories(
          Array.isArray(categoryResult.value) ? categoryResult.value : [],
        );
      }

      const firstError = [drinkResult, categoryResult].find(
        (result) => result.status === 'rejected',
      );
      if (firstError) {
        setError(
          firstError.reason?.message ?? 'Não foi possível carregar o catálogo.',
        );
      }

      setConnectionState(
        healthResult.status === 'fulfilled' ? 'online' : 'offline',
      );
      setLoading(false);
    },
    [accessToken, appliedSearch, statusFilter],
  );

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  useEffect(() => {
    if (route.params?.feedback) {
      setMessage(route.params.feedback);
    }
  }, [route.params?.feedback, route.params?.refreshedAt]);

  const publishedOnPage = useMemo(
    () => drinks.filter((drink) => drink.status === 'PUBLISHED').length,
    [drinks],
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData({ silent: true });
    setRefreshing(false);
  };

  const handleSearch = () => {
    setAppliedSearch(query.trim());
  };

  const handleCreateCategory = async () => {
    const name = categoryName.trim();
    if (name.length < 2) {
      setError('Informe um nome de categoria com pelo menos 2 caracteres.');
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');
    try {
      const category = await createAdminCategory(accessToken, {
        name,
        slug: slugify(name),
      });
      setCategories((current) =>
        [...current, category].sort((left, right) =>
          left.name.localeCompare(right.name, 'pt-BR'),
        ),
      );
      setCategoryName('');
      setShowCategoryForm(false);
      setMessage('Categoria criada com sucesso.');
    } catch (categoryError) {
      setError(categoryError.message);
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = (drink) => {
    Alert.alert(
      'Arquivar drink',
      `Deseja arquivar ${drink.name}? Ele deixará de aparecer no catálogo.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Arquivar',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            setError('');
            try {
              await archiveAdminDrink(accessToken, drink.id);
              setMessage('Drink arquivado.');
              await loadData({ silent: true });
              await refreshCatalog();
            } catch (archiveError) {
              setError(archiveError.message);
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  };

  const loadMoreDrinks = async () => {
    if (loadingMore || !drinkMeta || drinkMeta.page >= drinkMeta.totalPages) {
      return;
    }

    setLoadingMore(true);
    setError('');
    try {
      const payload = await fetchAdminDrinks(accessToken, {
        page: drinkMeta.page + 1,
        limit: drinkMeta.limit,
        search: appliedSearch,
        status: statusFilter,
      });
      setDrinks((current) => {
        const knownIds = new Set(current.map((drink) => drink.id));
        return [
          ...current,
          ...payload.items.filter((drink) => !knownIds.has(drink.id)),
        ];
      });
      setDrinkMeta(payload.meta);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          colors={[colors.accent]}
          onRefresh={handleRefresh}
          refreshing={refreshing}
          tintColor={colors.accent}
        />
      }
      style={styles.container}
    >
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Curadoria Elixir</Text>
        <Text style={styles.title}>Sua carta, organizada</Text>
        <Text style={styles.description}>
          Cadastre receitas em um fluxo guiado, revise rascunhos e publique no
          momento certo.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('AdminDrinkForm', { categories })}
          style={styles.heroButton}
        >
          <Ionicons name="add" color={colors.white} size={21} />
          <Text style={styles.heroButtonText}>Cadastrar novo drink</Text>
        </Pressable>
      </View>

      <ConnectionBanner state={connectionState} onRetry={() => loadData()} />

      {error ? (
        <View accessibilityLiveRegion="assertive" style={styles.errorBanner}>
          <Ionicons name="alert-circle-outline" color="#FCA5A5" size={20} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
      {message ? (
        <View accessibilityLiveRegion="polite" style={styles.successBanner}>
          <Ionicons
            name="checkmark-circle-outline"
            color={colors.success}
            size={20}
          />
          <Text style={styles.successText}>{message}</Text>
        </View>
      ) : null}

      <View style={styles.metricsRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricValue}>
            {drinkMeta?.total ?? drinks.length}
          </Text>
          <Text style={styles.metricLabel}>Receitas</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricValue}>{categories.length}</Text>
          <Text style={styles.metricLabel}>Categorias</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricValue}>{publishedOnPage}</Text>
          <Text style={styles.metricLabel}>Publicadas</Text>
        </View>
      </View>

      <View style={styles.categoryCard}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setShowCategoryForm((current) => !current)}
          style={styles.categoryHeader}
        >
          <View style={styles.categoryHeaderCopy}>
            <Text style={styles.cardTitle}>Categorias</Text>
            <Text style={styles.cardDescription}>
              Organize a carta antes de cadastrar receitas.
            </Text>
          </View>
          <Ionicons
            color={colors.accentSoft}
            name={showCategoryForm ? 'chevron-up' : 'add-circle-outline'}
            size={22}
          />
        </Pressable>
        {showCategoryForm ? (
          <View style={styles.categoryForm}>
            <TextInput
              accessibilityLabel="Nome da nova categoria"
              onChangeText={setCategoryName}
              onSubmitEditing={handleCreateCategory}
              placeholder="Ex.: Autorais"
              placeholderTextColor={colors.textFaint}
              returnKeyType="done"
              style={styles.input}
              value={categoryName}
            />
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              onPress={handleCreateCategory}
              style={[
                styles.createCategoryButton,
                saving && styles.buttonDisabled,
              ]}
            >
              <Text style={styles.createCategoryText}>Criar categoria</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Receitas cadastradas</Text>
        <Text style={styles.sectionDescription}>
          Busque, edite ou arquive drinks.
        </Text>
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" color={colors.textFaint} size={19} />
          <TextInput
            accessibilityLabel="Buscar drinks"
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            placeholder="Buscar por nome ou ingrediente"
            placeholderTextColor={colors.textFaint}
            returnKeyType="search"
            style={styles.searchInput}
            value={query}
          />
          {query ? (
            <Pressable
              accessibilityLabel="Limpar busca"
              onPress={() => {
                setQuery('');
                setAppliedSearch('');
              }}
            >
              <Ionicons
                name="close-circle"
                color={colors.textFaint}
                size={19}
              />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={handleSearch}
          style={styles.searchButton}
        >
          <Ionicons name="arrow-forward" color={colors.white} size={20} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.filters}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        {STATUS_FILTERS.map((filter) => {
          const selected = statusFilter === filter.value;
          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              key={filter.value || 'all'}
              onPress={() => setStatusFilter(filter.value)}
              style={[styles.filterChip, selected && styles.filterChipActive]}
            >
              <Text
                style={[
                  styles.filterText,
                  selected && styles.filterTextActive,
                ]}
              >
                {filter.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading ? (
        <View style={styles.loadingState}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.loadingText}>Carregando sua carta...</Text>
        </View>
      ) : drinks.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <Ionicons name="wine-outline" color={colors.accentSoft} size={30} />
          </View>
          <Text style={styles.emptyTitle}>Nenhuma receita encontrada</Text>
          <Text style={styles.emptyText}>
            Ajuste os filtros ou cadastre o primeiro drink desta seleção.
          </Text>
        </View>
      ) : (
        <View style={styles.drinkList}>
          {drinks.map((drink) => (
            <View key={drink.id} style={styles.drinkCard}>
              {drink.imageUrl ? (
                <Image source={{ uri: drink.imageUrl }} style={styles.drinkImage} />
              ) : (
                <View style={[styles.drinkImage, styles.drinkImageFallback]}>
                  <Ionicons
                    name="wine-outline"
                    color={colors.accentSoft}
                    size={25}
                  />
                </View>
              )}
              <View style={styles.drinkInfo}>
                <Text numberOfLines={1} style={styles.drinkName}>
                  {drink.name}
                </Text>
                <Text numberOfLines={1} style={styles.drinkMeta}>
                  {drink.category?.name ?? 'Sem categoria'} ·{' '}
                  {drink.ingredients?.length ?? 0} itens
                </Text>
                <View
                  style={[
                    styles.statusBadge,
                    drink.status === 'PUBLISHED' && styles.statusBadgePublished,
                    drink.status === 'ARCHIVED' && styles.statusBadgeArchived,
                  ]}
                >
                  <Text style={styles.statusText}>
                    {STATUS_LABELS[drink.status] ?? drink.status}
                  </Text>
                </View>
              </View>
              <View style={styles.rowActions}>
                <Pressable
                  accessibilityLabel={`Editar ${drink.name}`}
                  accessibilityRole="button"
                  onPress={() =>
                    navigation.navigate('AdminDrinkForm', { drink, categories })
                  }
                  style={styles.iconButton}
                >
                  <Ionicons name="create-outline" color={colors.text} size={20} />
                </Pressable>
                {drink.status !== 'ARCHIVED' ? (
                  <Pressable
                    accessibilityLabel={`Arquivar ${drink.name}`}
                    accessibilityRole="button"
                    onPress={() => handleArchive(drink)}
                    style={[styles.iconButton, styles.archiveButton]}
                  >
                    <Ionicons
                      name="archive-outline"
                      color="#FCA5A5"
                      size={19}
                    />
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      )}

      {drinkMeta?.page < drinkMeta?.totalPages ? (
        <Pressable
          accessibilityRole="button"
          disabled={loadingMore}
          onPress={loadMoreDrinks}
          style={[styles.loadMoreButton, loadingMore && styles.buttonDisabled]}
        >
          {loadingMore ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <Text style={styles.loadMoreText}>Carregar mais receitas</Text>
          )}
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: layout.screen,
  content: { ...layout.content, paddingBottom: 48, gap: spacing.lg },
  hero: layout.hero,
  eyebrow: typography.eyebrow,
  title: typography.screenTitle,
  description: typography.screenDescription,
  heroButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
    backgroundColor: colors.primary,
    marginTop: 20,
  },
  heroButtonText: { color: colors.white, fontSize: 14, fontWeight: '800' },
  connectionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  connectionBannerOnline: { borderColor: '#315F50', backgroundColor: '#132B2A' },
  connectionBannerOffline: { borderColor: '#713247', backgroundColor: '#351923' },
  connectionCopy: { flex: 1 },
  connectionTitle: { color: colors.text, fontSize: 12, fontWeight: '800' },
  connectionMeta: { color: colors.textFaint, fontSize: 10, marginTop: 2 },
  retryText: { color: colors.accentSoft, fontSize: 11, fontWeight: '800' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#351923',
    borderWidth: 1,
    borderColor: '#713247',
  },
  errorText: { flex: 1, color: '#FCA5A5', fontSize: 13, lineHeight: 19 },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#132B2A',
    borderWidth: 1,
    borderColor: '#315F50',
  },
  successText: { flex: 1, color: colors.success, fontSize: 13 },
  metricsRow: { flexDirection: 'row', gap: 9 },
  metricCard: {
    flex: 1,
    alignItems: 'center',
    padding: 14,
    borderRadius: 17,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricValue: { color: colors.text, fontSize: 21, fontWeight: '800' },
  metricLabel: {
    color: colors.textFaint,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 3,
  },
  categoryCard: {
    ...layout.card,
    padding: 17,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  categoryHeaderCopy: { flex: 1 },
  cardTitle: typography.cardTitle,
  cardDescription: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
  },
  categoryForm: { gap: 10, marginTop: 15 },
  input: {
    minHeight: 49,
    borderRadius: 14,
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  createCategoryButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.surfaceSoft,
  },
  createCategoryText: {
    color: colors.accentSoft,
    fontSize: 13,
    fontWeight: '800',
  },
  sectionHeader: { marginTop: 5 },
  sectionTitle: typography.sectionTitle,
  sectionDescription: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  searchRow: { flexDirection: 'row', gap: 9 },
  searchBox: {
    flex: 1,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 14,
    borderRadius: 15,
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, color: colors.text, fontSize: 13 },
  searchButton: {
    width: 50,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: colors.primary,
  },
  filters: { gap: 8, paddingRight: 12 },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  filterTextActive: { color: colors.white },
  loadingState: { alignItems: 'center', gap: 10, paddingVertical: 38 },
  loadingText: { color: colors.textMuted, fontSize: 12 },
  emptyState: {
    alignItems: 'center',
    padding: 28,
    borderRadius: 21,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: colors.primaryDeep,
    marginBottom: 13,
  },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  emptyText: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 5,
  },
  drinkList: { gap: 10 },
  drinkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  drinkImage: {
    width: 62,
    height: 62,
    borderRadius: 16,
    backgroundColor: colors.inputBackground,
  },
  drinkImageFallback: { alignItems: 'center', justifyContent: 'center' },
  drinkInfo: { flex: 1, minWidth: 0 },
  drinkName: { color: colors.text, fontSize: 15, fontWeight: '800' },
  drinkMeta: { color: colors.textFaint, fontSize: 10, marginTop: 4 },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#3A3150',
    marginTop: 7,
  },
  statusBadgePublished: { backgroundColor: '#1D493E' },
  statusBadgeArchived: { backgroundColor: '#41212C' },
  statusText: { color: colors.text, fontSize: 9, fontWeight: '800' },
  rowActions: { gap: 7 },
  iconButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.surfaceSoft,
  },
  archiveButton: { backgroundColor: '#351923' },
  loadMoreButton: {
    minHeight: 49,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  loadMoreText: { color: colors.accentSoft, fontSize: 13, fontWeight: '800' },
  buttonDisabled: { opacity: 0.6 },
});
