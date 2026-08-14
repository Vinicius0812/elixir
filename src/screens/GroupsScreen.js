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
    <FlatList
      contentContainerStyle={styles.content}
      data={groups}
      keyExtractor={(group) => group.id}
      onRefresh={load}
      refreshing={loading}
      style={styles.container}
      ListHeaderComponent={
        <>
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>Festas e encontros</Text>
            <Text style={styles.title}>Bancada compartilhada</Text>
            <Text style={styles.description}>
              O grupo combina automaticamente os ingredientes das bancadas de
              todos os participantes.
            </Text>
          </View>

          <Pressable
            accessibilityLabel="Criar novo grupo"
            accessibilityRole="button"
            onPress={() => navigation.navigate('CreateGroup')}
            style={styles.createCard}
          >
            <View style={styles.createIcon}>
              <Ionicons name="add" color={colors.white} size={24} />
            </View>
            <View style={styles.createContent}>
              <Text style={styles.createTitle}>Criar um novo grupo</Text>
              <Text style={styles.createDescription}>
                Planeje data, horário, local e detalhes do encontro.
              </Text>
            </View>
            <Ionicons name="chevron-forward" color={colors.accent} size={20} />
          </Pressable>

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
                  <Ionicons name="enter-outline" color={colors.white} size={20} />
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
        </>
      }
      ListEmptyComponent={
        !loading ? (
          <View style={styles.emptyCard}>
            <Ionicons name="people-outline" color={colors.accent} size={28} />
            <Text style={styles.emptyTitle}>Nenhum grupo por aqui</Text>
            <Text style={styles.empty}>
              Crie um evento ou entre com o código enviado por um amigo.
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
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  hero: {
    padding: 22,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.backgroundElevated,
  },
  eyebrow: { color: colors.accentSoft, fontSize: 12, textTransform: 'uppercase' },
  title: { color: colors.text, fontSize: 27, fontWeight: '800', marginTop: 8 },
  description: { color: colors.textMuted, lineHeight: 21, marginTop: 8 },
  createCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 17,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primaryDeep,
  },
  createIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: colors.primary,
  },
  createContent: { flex: 1 },
  createTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  createDescription: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  formCard: {
    padding: 16,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  formTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  formDescription: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 11,
    marginTop: 5,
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
  sectionTitle: { color: colors.text, fontSize: 19, fontWeight: '800', marginTop: 4 },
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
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
  groupName: { color: colors.text, fontSize: 16, fontWeight: '700' },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 },
  eventText: { flex: 1, color: colors.textMuted, fontSize: 12 },
  groupMeta: { color: colors.textFaint, fontSize: 11, marginTop: 6 },
});
