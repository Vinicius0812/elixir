import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import {
  archiveAdminDrink,
  createAdminCategory,
  createAdminDrink,
  fetchAdminDrinks,
  fetchCategories,
  updateAdminDrink,
} from '../services/adminApi';
import { colors } from '../theme/colors';

const STATUS_OPTIONS = ['DRAFT', 'PUBLISHED', 'ARCHIVED'];

const EMPTY_FORM = {
  name: '',
  slug: '',
  description: '',
  instructions: '',
  imageUrl: '',
  categoryId: '',
  isAlcoholic: true,
  status: 'DRAFT',
  ingredientsText: '',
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

function parseIngredients(value) {
  const ingredients = value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [name, amount, unit] = line.split('|').map((part) => part.trim());

      return {
        name,
        ...(amount ? { amount } : {}),
        ...(unit ? { unit } : {}),
        sortOrder: index,
      };
    });

  if (ingredients.some((ingredient) => !ingredient.name)) {
    throw new Error('Informe o nome de todos os ingredientes.');
  }

  return ingredients;
}

function formatIngredients(ingredients = []) {
  return ingredients
    .map((ingredient) =>
      [ingredient.name, ingredient.amount ?? '', ingredient.unit ?? '']
        .join(' | ')
        .replace(/(?:\s*\|\s*)+$/g, ''),
    )
    .join('\n');
}

function Field({ label, multiline = false, style, ...props }) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.textFaint}
        style={[styles.input, multiline && styles.multilineInput, style]}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        {...props}
      />
    </View>
  );
}

export default function AdminScreen() {
  const { accessToken, refreshCatalog } = useAuth();
  const scrollRef = useRef(null);
  const [drinks, setDrinks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [categoryName, setCategoryName] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [drinkMeta, setDrinkMeta] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!accessToken) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [drinkPayload, categoryPayload] = await Promise.all([
        fetchAdminDrinks(accessToken, { page: 1, limit: 20 }),
        fetchCategories(),
      ]);
      setDrinks(Array.isArray(drinkPayload.items) ? drinkPayload.items : []);
      setDrinkMeta(drinkPayload.meta ?? null);
      setCategories(Array.isArray(categoryPayload) ? categoryPayload : []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  const loadMoreDrinks = async () => {
    if (
      loadingMore ||
      !drinkMeta ||
      drinkMeta.page >= drinkMeta.totalPages
    ) {
      return;
    }

    setLoadingMore(true);
    setError('');
    try {
      const payload = await fetchAdminDrinks(accessToken, {
        page: drinkMeta.page + 1,
        limit: drinkMeta.limit,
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

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleCreateCategory = async () => {
    const name = categoryName.trim();
    if (!name) {
      setError('Informe o nome da categoria.');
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
          left.name.localeCompare(right.name),
        ),
      );
      setCategoryName('');
      updateForm('categoryId', category.id);
      setMessage('Categoria criada e selecionada.');
    } catch (categoryError) {
      setError(categoryError.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    setSaving(true);
    setError('');
    setMessage('');

    try {
      if (!form.categoryId) {
        throw new Error('Selecione uma categoria.');
      }

      const ingredients = parseIngredients(form.ingredientsText);
      if (ingredients.length === 0) {
        throw new Error('Adicione pelo menos um ingrediente.');
      }

      const payload = {
        name: form.name.trim(),
        ...(form.slug.trim() ? { slug: slugify(form.slug) } : {}),
        description: form.description.trim(),
        instructions: form.instructions.trim(),
        imageUrl: form.imageUrl.trim(),
        categoryId: form.categoryId,
        isAlcoholic: form.isAlcoholic,
        status: form.status,
        ingredients,
      };

      if (editingId) {
        await updateAdminDrink(accessToken, editingId, payload);
        setMessage('Drink atualizado com sucesso.');
      } else {
        await createAdminDrink(accessToken, payload);
        setMessage('Drink criado com sucesso.');
      }

      resetForm();
      await loadData();
      await refreshCatalog();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (drink) => {
    setEditingId(drink.id);
    setForm({
      name: drink.name ?? '',
      slug: drink.slug ?? '',
      description: drink.description ?? '',
      instructions: drink.instructions ?? '',
      imageUrl: drink.imageUrl ?? '',
      categoryId: drink.category?.id ?? '',
      isAlcoholic: Boolean(drink.isAlcoholic),
      status: drink.status ?? 'DRAFT',
      ingredientsText: formatIngredients(drink.ingredients),
    });
    setError('');
    setMessage('Editando drink selecionado.');
    scrollRef.current?.scrollTo({ y: 0, animated: true });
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
              await loadData();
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

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Curadoria Elixir</Text>
        <Text style={styles.title}>Administração do catálogo</Text>
        <Text style={styles.description}>
          Crie categorias, prepare receitas como rascunho e publique quando a
          ficha estiver pronta.
        </Text>
      </View>

      {error ? (
        <Text accessibilityLiveRegion="assertive" style={styles.error}>
          {error}
        </Text>
      ) : null}
      {message ? (
        <Text accessibilityLiveRegion="polite" style={styles.success}>
          {message}
        </Text>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Nova categoria</Text>
        <View style={styles.inlineRow}>
          <TextInput
            accessibilityLabel="Nome da nova categoria"
            placeholder="Ex.: Clássicos"
            placeholderTextColor={colors.textFaint}
            style={[styles.input, styles.inlineInput]}
            value={categoryName}
            onChangeText={setCategoryName}
          />
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={handleCreateCategory}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>Criar</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Text style={styles.cardTitle}>
            {editingId ? 'Editar drink' : 'Novo drink'}
          </Text>
          {editingId ? (
            <Pressable onPress={resetForm} accessibilityRole="button">
              <Text style={styles.cancelText}>Cancelar edição</Text>
            </Pressable>
          ) : null}
        </View>

        <Field
          label="Nome"
          placeholder="Nome da receita"
          value={form.name}
          onChangeText={(value) => updateForm('name', value)}
        />
        <Field
          label="Slug opcional"
          autoCapitalize="none"
          placeholder="gerado-automaticamente"
          value={form.slug}
          onChangeText={(value) => updateForm('slug', value)}
        />
        <Field
          label="Descrição"
          multiline
          placeholder="Resumo curto da receita"
          value={form.description}
          onChangeText={(value) => updateForm('description', value)}
        />
        <Field
          label="Modo de preparo"
          multiline
          placeholder="Descreva o preparo em detalhes"
          value={form.instructions}
          onChangeText={(value) => updateForm('instructions', value)}
        />
        <Field
          label="URL da imagem"
          autoCapitalize="none"
          keyboardType="url"
          placeholder="https://..."
          value={form.imageUrl}
          onChangeText={(value) => updateForm('imageUrl', value)}
        />

        <Text style={styles.label}>Categoria</Text>
        <View style={styles.chipRow}>
          {categories.map((category) => {
            const selected = form.categoryId === category.id;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                key={category.id}
                onPress={() => updateForm('categoryId', category.id)}
                style={[styles.chip, selected && styles.chipActive]}
              >
                <Text
                  style={[styles.chipText, selected && styles.chipTextActive]}
                >
                  {category.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Status</Text>
        <View style={styles.chipRow}>
          {STATUS_OPTIONS.map((status) => {
            const selected = form.status === status;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                key={status}
                onPress={() => updateForm('status', status)}
                style={[styles.chip, selected && styles.chipActive]}
              >
                <Text
                  style={[styles.chipText, selected && styles.chipTextActive]}
                >
                  {status}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchCopy}>
            <Text style={styles.label}>Receita alcoólica</Text>
            <Text style={styles.hint}>Desative para opções sem álcool.</Text>
          </View>
          <Switch
            accessibilityLabel="Receita alcoólica"
            value={form.isAlcoholic}
            onValueChange={(value) => updateForm('isAlcoholic', value)}
            trackColor={{ false: colors.surfaceSoft, true: colors.primary }}
            thumbColor={colors.text}
          />
        </View>

        <Field
          label="Ingredientes"
          multiline
          placeholder={'Um por linha: nome | quantidade | unidade\nEx.: Limão | 50 | ml'}
          value={form.ingredientsText}
          onChangeText={(value) => updateForm('ingredientsText', value)}
          style={styles.ingredientsInput}
        />

        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={handleSubmit}
          style={[styles.primaryButton, saving && styles.buttonDisabled]}
        >
          {saving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.primaryButtonText}>
              {editingId ? 'Salvar alterações' : 'Criar drink'}
            </Text>
          )}
        </Pressable>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Receitas cadastradas</Text>
        <Pressable accessibilityRole="button" onPress={loadData}>
          <Text style={styles.refreshText}>Atualizar</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.accent} style={styles.loader} />
      ) : drinks.length === 0 ? (
        <Text style={styles.emptyText}>Nenhum drink cadastrado.</Text>
      ) : (
        drinks.map((drink) => (
          <View key={drink.id} style={styles.drinkRow}>
            <View style={styles.drinkInfo}>
              <Text style={styles.drinkName}>{drink.name}</Text>
              <Text style={styles.drinkMeta}>
                {drink.category?.name} · {drink.status}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => handleEdit(drink)}
              style={styles.rowButton}
            >
              <Text style={styles.rowButtonText}>Editar</Text>
            </Pressable>
            {drink.status !== 'ARCHIVED' ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => handleArchive(drink)}
                style={[styles.rowButton, styles.archiveButton]}
              >
                <Text style={styles.archiveButtonText}>Arquivar</Text>
              </Pressable>
            ) : null}
          </View>
        ))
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
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  loadMoreButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  loadMoreText: {
    color: colors.accentSoft,
    fontSize: 14,
    fontWeight: '700',
  },
  hero: {
    padding: 22,
    borderRadius: 26,
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  eyebrow: {
    color: colors.accentSoft,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.3,
    marginBottom: 8,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
    marginBottom: 8,
  },
  description: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  card: {
    padding: 18,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 14,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 7,
  },
  input: {
    minHeight: 50,
    borderRadius: 15,
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  multilineInput: {
    minHeight: 96,
    paddingTop: 13,
    paddingBottom: 13,
  },
  ingredientsInput: {
    minHeight: 132,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inlineInput: {
    flex: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: colors.white,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  switchCopy: {
    flex: 1,
    marginRight: 12,
  },
  hint: {
    color: colors.textFaint,
    fontSize: 12,
  },
  primaryButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.primary,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryButton: {
    minHeight: 50,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  secondaryButtonText: {
    color: colors.accentSoft,
    fontWeight: '800',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  cancelText: {
    color: colors.accentSoft,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 14,
  },
  error: {
    color: '#FCA5A5',
    backgroundColor: '#3A1824',
    borderRadius: 14,
    padding: 12,
    fontSize: 13,
    lineHeight: 19,
  },
  success: {
    color: colors.success,
    backgroundColor: '#153329',
    borderRadius: 14,
    padding: 12,
    fontSize: 13,
    lineHeight: 19,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '800',
  },
  refreshText: {
    color: colors.accentSoft,
    fontSize: 13,
    fontWeight: '700',
  },
  loader: {
    marginVertical: 24,
  },
  emptyText: {
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: 24,
  },
  drinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  drinkInfo: {
    flex: 1,
  },
  drinkName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  drinkMeta: {
    color: colors.textFaint,
    fontSize: 11,
  },
  rowButton: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: colors.surfaceSoft,
  },
  rowButtonText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  archiveButton: {
    backgroundColor: '#3A1824',
  },
  archiveButtonText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '700',
  },
});
