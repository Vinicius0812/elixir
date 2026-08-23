import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';
import { layout, spacing, typography } from '../theme/layout';

const MENU_ITEMS = [
  {
    key: 'recommendations',
    title: 'Minha bancada',
    description: 'Cadastre ingredientes e veja o que já pode preparar.',
    icon: 'flask-outline',
    screen: 'Recommendations',
  },
  {
    key: 'shopping',
    title: 'Lista de compras',
    description: 'Priorize itens que liberam mais receitas.',
    icon: 'cart-outline',
    screen: 'ShoppingList',
  },
  {
    key: 'groups',
    title: 'Modo grupo',
    description: 'Una as bancadas de amigos para festas e encontros.',
    icon: 'people-outline',
    screen: 'Groups',
    accountOnly: true,
  },
  {
    key: 'history',
    title: 'Histórico de preparos',
    description: 'Consulte avaliações, notas e drinks já preparados.',
    icon: 'time-outline',
    screen: 'PreparationHistory',
  },
];

export default function WorkbenchScreen({ navigation }) {
  const { user } = useAuth();
  const visibleItems = MENU_ITEMS.filter(
    (item) => !item.accountOnly || !user?.isGuest,
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Central de preparo</Text>
        <Text style={styles.title}>Sua bancada, do estoque ao último gole.</Text>
        <Text style={styles.description}>
          Organize ingredientes, planeje compras e prepare drinks sozinho ou em
          grupo, sem misturar essas tarefas com o catálogo.
        </Text>
      </View>

      <View style={styles.sectionBlock}>
        <Text style={styles.sectionTitle}>O que você quer fazer?</Text>
        <View style={styles.menuList}>
          {visibleItems.map((item) => (
            <Pressable
              accessibilityHint={item.description}
              accessibilityLabel={item.title}
              accessibilityRole="button"
              key={item.key}
              onPress={() => navigation.navigate(item.screen)}
              style={styles.menuItem}
            >
              <View style={styles.iconWrap}>
                <Ionicons color={colors.accent} name={item.icon} size={24} />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuDescription}>{item.description}</Text>
              </View>
              <Ionicons name="chevron-forward" color={colors.primary} size={21} />
            </Pressable>
          ))}
        </View>
      </View>

      {user?.isGuest ? (
        <View style={styles.guestNotice}>
          <Ionicons name="cloud-offline-outline" color={colors.accentSoft} size={21} />
          <Text style={styles.guestNoticeText}>
            No modo visitante, bancada, compras e histórico ficam neste aparelho.
            Entre em uma conta para sincronizar e usar grupos.
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: layout.screen,
  content: { ...layout.content, gap: spacing.xl },
  hero: layout.hero,
  eyebrow: typography.eyebrow,
  title: typography.screenTitle,
  description: typography.screenDescription,
  sectionBlock: { gap: spacing.sm },
  sectionTitle: typography.sectionTitle,
  menuList: { gap: spacing.sm },
  menuItem: {
    ...layout.card,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    minHeight: 86,
  },
  iconWrap: {
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.primaryDeep,
  },
  menuContent: { flex: 1 },
  menuTitle: typography.cardTitle,
  menuDescription: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  guestNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 8,
    padding: 15,
    borderRadius: 18,
    backgroundColor: colors.surfaceSoft,
  },
  guestNoticeText: { flex: 1, color: colors.textMuted, fontSize: 13, lineHeight: 19 },
});
