import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { fetchGroups, joinGroup } from '../services/pantryApi';
import { formatEventDateTime } from '../utils/groupEvent';
import { colors } from '../theme/colors';
import { layout, spacing, typography } from '../theme/layout';

export default function GroupsScreen({ navigation }) {
  const { accessToken } = useAuth();
  const [groups, setGroups] = useState([]);
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const payload = await fetchGroups(accessToken);
      setGroups(payload.items ?? []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleJoin = async () => {
    if (inviteCode.trim().length !== 8) {
      return;
    }
    setJoining(true);
    setMessage('');
    try {
      await joinGroup(accessToken, inviteCode.trim().toUpperCase());
      setInviteCode('');
      setMessage('Você entrou no grupo.');
      await load();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setJoining(false);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        contentContainerStyle={styles.content}
        data={groups}
        keyExtractor={(group) => group.id}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        onRefresh={load}
        refreshing={loading}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <View style={styles.hero}>
              <Text style={styles.eyebrow}>Festas e encontros</Text>
              <Text style={styles.title}>Bancada compartilhada</Text>
              <Text style={styles.description}>
                O grupo combina automaticamente os ingredientes das bancadas de
                todos os participantes.
              </Text>
            </View>

            <View style={styles.formCard}>
              <Text style={styles.formTitle}>Entrar com código</Text>
              <Text style={styles.formDescription}>
                Recebeu um convite? Digite o código para juntar sua bancada ao
                evento.
              </Text>
              <View style={styles.joinRow}>
                <TextInput
                  accessibilityLabel="Código do convite"
                  autoCapitalize="characters"
                  maxLength={8}
                  onChangeText={setInviteCode}
                  placeholder="8 caracteres"
                  placeholderTextColor={colors.textFaint}
                  style={[styles.input, styles.joinInput]}
                  value={inviteCode}
                />
                <Pressable
                  accessibilityLabel="Entrar no grupo"
                  accessibilityRole="button"
                  disabled={joining || inviteCode.trim().length !== 8}
                  onPress={handleJoin}
                  style={styles.joinButton}
                >
                  {joining ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Ionicons
                      name="enter-outline"
                      color={colors.white}
                      size={20}
                    />
                  )}
                </Pressable>
              </View>
            </View>

            {message ? (
              <Text accessibilityLiveRegion="polite" style={styles.message}>
                {message}
              </Text>
            ) : null}
            <Text style={styles.sectionTitle}>Meus grupos</Text>
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyCard}>
              <Ionicons name="people-outline" color={colors.accent} size={28} />
              <Text style={styles.emptyTitle}>Nenhum grupo por aqui</Text>
              <Text style={styles.empty}>
                Crie um grupo ou entre com o código enviado por um amigo.
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityLabel={`Abrir grupo ${item.name}`}
            accessibilityRole="button"
            onPress={() =>
              navigation.navigate('GroupRecommendations', { group: item })
            }
            style={styles.groupCard}
          >
            <View style={styles.groupIcon}>
              <Ionicons name="people" color={colors.accent} size={22} />
            </View>
            <View style={styles.groupContent}>
              <Text style={styles.groupName}>{item.name}</Text>
              <View style={styles.eventRow}>
                <Ionicons
                  name="calendar-outline"
                  color={colors.accentSoft}
                  size={14}
                />
                <Text style={styles.eventText}>
                  {formatEventDateTime(item.eventAt)}
                </Text>
              </View>
              {item.location ? (
                <View style={styles.eventRow}>
                  <Ionicons
                    name="location-outline"
                    color={colors.textMuted}
                    size={14}
                  />
                  <Text numberOfLines={1} style={styles.eventText}>
                    {item.location}
                  </Text>
                </View>
              ) : null}
              <Text style={styles.groupMeta}>
                {item.memberCount} participante(s) · convite {item.inviteCode}
              </Text>
            </View>
            <Ionicons name="chevron-forward" color={colors.primary} size={20} />
          </Pressable>
        )}
      />

      <Pressable
        accessibilityLabel="Criar novo grupo"
        accessibilityRole="button"
        onPress={() => navigation.navigate('CreateGroup')}
        style={({ pressed }) => [
          styles.floatingButton,
          pressed && styles.floatingButtonPressed,
        ]}
      >
        <Ionicons name="add" color={colors.white} size={22} />
        <Text style={styles.floatingButtonText}>Criar grupo</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: layout.screen,
  content: { ...layout.contentWithFab, gap: spacing.sm },
  headerContent: { gap: spacing.lg, marginBottom: spacing.sm },
  hero: layout.hero,
  eyebrow: typography.eyebrow,
  title: typography.screenTitle,
  description: typography.screenDescription,
  floatingButton: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 56,
    paddingHorizontal: 20,
    borderRadius: 28,
    backgroundColor: colors.primary,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 10,
  },
  floatingButtonPressed: { transform: [{ scale: 0.97 }] },
  floatingButtonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
  formCard: { ...layout.card, padding: spacing.lg },
  formTitle: typography.cardTitle,
  formDescription: {
    ...typography.body,
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
  },
  input: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBackground,
    color: colors.text,
  },
  joinRow: { flexDirection: 'row', gap: 10 },
  joinInput: { flex: 1 },
  joinButton: {
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.primary,
  },
  message: { color: colors.accentSoft, fontSize: 13, lineHeight: 19 },
  sectionTitle: typography.sectionTitle,
  emptyCard: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 9 },
  empty: { color: colors.textMuted, textAlign: 'center', lineHeight: 19, marginTop: 5 },
  groupCard: {
    ...layout.card,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  groupIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.primaryDeep,
  },
  groupContent: { flex: 1 },
  groupName: typography.cardTitle,
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 },
  eventText: { flex: 1, color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  groupMeta: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 6,
  },
});
