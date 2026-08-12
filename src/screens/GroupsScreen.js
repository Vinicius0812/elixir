import React, { useCallback, useEffect, useState } from 'react';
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
import { useAuth } from '../contexts/AuthContext';
import { createGroup, fetchGroups, joinGroup } from '../services/pantryApi';
import { colors } from '../theme/colors';

export default function GroupsScreen({ navigation }) {
  const { accessToken } = useAuth();
  const [groups, setGroups] = useState([]);
  const [name, setName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      const payload = await fetchGroups(accessToken);
      setGroups(payload.items ?? []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    if (name.trim().length < 2) {
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const group = await createGroup(accessToken, name.trim());
      setName('');
      setMessage(`Grupo criado. Convite: ${group.inviteCode}`);
      await load();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async () => {
    if (inviteCode.trim().length !== 8) {
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await joinGroup(accessToken, inviteCode.trim().toUpperCase());
      setInviteCode('');
      setMessage('Você entrou no grupo.');
      await load();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <FlatList
      data={groups}
      keyExtractor={(group) => group.id}
      style={styles.container}
      contentContainerStyle={styles.content}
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

          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Criar grupo</Text>
            <TextInput
              accessibilityLabel="Nome do grupo"
              onChangeText={setName}
              placeholder="Ex.: Festa de sábado"
              placeholderTextColor={colors.textFaint}
              style={styles.input}
              value={name}
            />
            <Pressable
              accessibilityRole="button"
              disabled={busy || name.trim().length < 2}
              onPress={handleCreate}
              style={styles.primaryButton}
            >
              <Text style={styles.primaryButtonText}>Criar e gerar convite</Text>
            </Pressable>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Entrar com código</Text>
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
                accessibilityRole="button"
                disabled={busy || inviteCode.trim().length !== 8}
                onPress={handleJoin}
                style={styles.joinButton}
              >
                {busy ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Ionicons name="enter-outline" color={colors.white} size={20} />
                )}
              </Pressable>
            </View>
          </View>

          {message ? <Text style={styles.message}>{message}</Text> : null}
          <Text style={styles.sectionTitle}>Meus grupos</Text>
          {loading ? <ActivityIndicator color={colors.accent} /> : null}
        </>
      }
      ListEmptyComponent={
        !loading ? (
          <Text style={styles.empty}>Você ainda não participa de grupos.</Text>
        ) : null
      }
      renderItem={({ item }) => (
        <Pressable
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
  formCard: {
    padding: 16,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  formTitle: { color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: 10 },
  input: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBackground,
    color: colors.text,
  },
  primaryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    borderRadius: 14,
    backgroundColor: colors.primary,
  },
  primaryButtonText: { color: colors.white, fontWeight: '800' },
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
  empty: { color: colors.textMuted, textAlign: 'center', padding: 20 },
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
  groupMeta: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
});
