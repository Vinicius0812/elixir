import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchPantry,
  fetchShoppingList,
  clearShoppingList,
  loadLocalPantry,
  loadLocalShoppingList,
  replacePantry,
  removeShoppingListItem,
  saveLocalPantry,
  saveLocalShoppingList,
  updateShoppingListItem,
} from '../services/pantryApi';
import {
  isAssumedBasicIngredient,
  normalizeIngredientName,
} from '../services/recommendationsApi';
import { colors } from '../theme/colors';

function getEssentialIngredients(drink) {
  const ingredients = [];
  for (let slot = 1; slot <= 40; slot += 1) {
    const name = drink[`strIngredient${slot}`]?.trim();
    if (!name || drink[`ingredientRole${slot}`] === 'GARNISH') {
      continue;
    }
    if (drink[`ingredientRole${slot}`] === 'OPTIONAL') {
      continue;
    }
    ingredients.push({
      id:
        drink[`ingredientId${slot}`] ??
        `local:${normalizeIngredientName(name)}`,
      name,
    });
  }
  return ingredients;
}

export default function ShoppingListScreen({ navigation }) {
  const { accessToken, drinks, user } = useAuth();
  const [items, setItems] = useState([]);
  const [pantryIds, setPantryIds] = useState(new Set());
  const [pantry, setPantry] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        let nextItems = await loadLocalShoppingList(user.id);
        let pantry = await loadLocalPantry(user.id);
        if (!user.isGuest && accessToken) {
          try {
            const [remoteList, remotePantry] = await Promise.all([
              fetchShoppingList(accessToken),
              fetchPantry(accessToken),
            ]);
            nextItems = remoteList.items ?? [];
            pantry = remotePantry.items ?? [];
          } catch (_error) {
            setMessage('Exibindo a lista salva neste aparelho.');
          }
        }

        if (active) {
          setItems(nextItems);
          setPantry(pantry);
          setPantryIds(new Set(pantry.map((ingredient) => ingredient.id)));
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
  }, [accessToken, user]);

  const unlockedCounts = useMemo(() => {
    const counts = new Map();
    drinks.forEach((drink) => {
      const missing = getEssentialIngredients(drink).filter(
        (ingredient) =>
          !isAssumedBasicIngredient(ingredient.name) &&
          !pantryIds.has(ingredient.id),
      );
      if (missing.length === 1) {
        counts.set(missing[0].id, (counts.get(missing[0].id) ?? 0) + 1);
      }
    });
    return counts;
  }, [drinks, pantryIds]);

  const persist = useCallback(
    async (nextItems) => {
      setItems(nextItems);
      await saveLocalShoppingList(user.id, nextItems);
    },
    [user.id],
  );

  const handleClear = useCallback(() => {
    Alert.alert(
      'Limpar lista de compras?',
      'Todos os itens serão removidos. Essa ação não altera sua bancada.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar lista',
          style: 'destructive',
          onPress: async () => {
            setMessage('');
            try {
              if (!user.isGuest && accessToken) {
                await clearShoppingList(accessToken);
              }
              await persist([]);
              setMessage('Lista de compras limpa.');
            } catch (error) {
              setMessage(error.message);
            }
          },
        },
      ],
    );
  }, [accessToken, persist, user.isGuest]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          accessibilityLabel="Limpar lista de compras"
          accessibilityRole="button"
          disabled={items.length === 0}
          hitSlop={10}
          onPress={handleClear}
          style={styles.headerAction}
        >
          <Text
            style={[
              styles.headerActionText,
              items.length === 0 && styles.headerActionTextDisabled,
            ]}
          >
            Limpar
          </Text>
        </Pressable>
      ),
    });
  }, [handleClear, items.length, navigation]);

  const toggle = async (item) => {
    const ingredientId = item.ingredient.id;
    const checked = !item.checked;
    setBusyId(ingredientId);
    setMessage('');
    const nextItems = items.map((current) =>
      current.ingredient.id === ingredientId
        ? { ...current, checked }
        : current,
    );
    await persist(nextItems);

    try {
      if (!user.isGuest && accessToken) {
        await updateShoppingListItem(accessToken, ingredientId, checked);
      }

      if (checked && !pantryIds.has(ingredientId)) {
        const nextPantry = [...pantry, item.ingredient];
        setPantry(nextPantry);
        setPantryIds(
          new Set(nextPantry.map((ingredient) => ingredient.id)),
        );
        await saveLocalPantry(user.id, nextPantry);
        if (!user.isGuest && accessToken) {
          await replacePantry(
            accessToken,
            nextPantry.map((ingredient) => ingredient.id),
          );
        }
        setMessage('Item marcado como comprado e adicionado à sua bancada.');
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (item) => {
    const ingredientId = item.ingredient.id;
    setBusyId(ingredientId);
    setMessage('');
    const nextItems = items.filter(
      (current) => current.ingredient.id !== ingredientId,
    );
    await persist(nextItems);

    try {
      if (!user.isGuest && accessToken) {
        await removeShoppingListItem(accessToken, ingredientId);
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.ingredient.id}
      style={styles.container}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <>
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>Próxima rodada</Text>
            <Text style={styles.title}>Lista de compras inteligente</Text>
            <Text style={styles.description}>
              Priorize os itens que liberam mais receitas com uma única compra.
            </Text>
          </View>
          {message ? <Text style={styles.message}>{message}</Text> : null}
        </>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons name="cart-outline" color={colors.accent} size={30} />
          <Text style={styles.emptyTitle}>Sua lista está vazia</Text>
          <Text style={styles.emptyText}>
            Nas recomendações, adicione os ingredientes que faltam em um toque.
          </Text>
        </View>
      }
      renderItem={({ item }) => {
        const ingredientId = item.ingredient.id;
        const unlocked = unlockedCounts.get(ingredientId) ?? 0;
        const busy = busyId === ingredientId;

        return (
          <View style={styles.item}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: item.checked, busy }}
              disabled={busy}
              onPress={() => toggle(item)}
              style={[styles.check, item.checked && styles.checkActive]}
            >
              {item.checked ? (
                <Ionicons name="checkmark" color={colors.white} size={17} />
              ) : null}
            </Pressable>
            <View style={styles.itemContent}>
              <Text style={[styles.itemName, item.checked && styles.itemDone]}>
                {item.ingredient.name}
              </Text>
              {unlocked > 0 && !item.checked ? (
                <Text style={styles.unlockText}>
                  Compre 1 item para liberar {unlocked} drink(s)
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityLabel={`Remover ${item.ingredient.name}`}
              accessibilityRole="button"
              disabled={busy}
              hitSlop={10}
              onPress={() => remove(item)}
            >
              <Ionicons name="trash-outline" color={colors.textMuted} size={20} />
            </Pressable>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32, gap: 10 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  hero: {
    padding: 22,
    marginBottom: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.backgroundElevated,
  },
  eyebrow: {
    color: colors.accentSoft,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', marginTop: 8 },
  description: { color: colors.textMuted, lineHeight: 21, marginTop: 8 },
  message: { color: colors.textMuted, fontSize: 13, marginBottom: 8 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 68,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  check: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.textFaint,
  },
  checkActive: { borderColor: colors.success, backgroundColor: colors.success },
  itemContent: { flex: 1 },
  itemName: { color: colors.text, fontSize: 15, fontWeight: '700' },
  itemDone: { color: colors.textFaint, textDecorationLine: 'line-through' },
  unlockText: { color: colors.success, fontSize: 12, marginTop: 5 },
  empty: {
    alignItems: 'center',
    padding: 26,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '700', marginTop: 10 },
  emptyText: { color: colors.textMuted, textAlign: 'center', marginTop: 7 },
  headerAction: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  headerActionText: {
    color: colors.accentSoft,
    fontSize: 14,
    fontWeight: '800',
  },
  headerActionTextDisabled: {
    color: colors.textFaint,
    opacity: 0.55,
  },
});
