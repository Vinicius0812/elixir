import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';
import { layout, spacing, typography } from '../theme/layout';

export default function ProfileScreen({ navigation }) {
  const { user, favorites, resendVerificationEmail, signOut } = useAuth();
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState('');

  const handleResendVerification = async () => {
    setVerificationBusy(true);
    setVerificationMessage('');
    try {
      await resendVerificationEmail();
      setVerificationMessage(
        'Se o e-mail ainda precisar de confirmação, um novo link será enviado.',
      );
    } catch (error) {
      setVerificationMessage(error.message);
    } finally {
      setVerificationBusy(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.contentContainer}
      style={styles.container}
    >
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Conta do usuário</Text>
        <Text style={styles.title}>
          {user?.name?.trim() || 'Perfil Elixir'}
        </Text>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Resumo rápido</Text>
        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Favoritos salvos</Text>
          <Text style={styles.statValue}>{favorites.length}</Text>
        </View>
        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Tipo de acesso</Text>
          <Text style={styles.statValue}>
            {user?.isGuest
              ? 'Visitante'
              : user?.role === 'ADMIN'
                ? 'Administrador'
                : 'Conta sincronizada'}
          </Text>
        </View>
        {!user?.isGuest ? (
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>E-mail</Text>
            <Text style={styles.statValue}>
              {user?.emailVerified ? 'Verificado' : 'Pendente'}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Gerenciar conta</Text>
        <Text style={styles.cardDescription}>
          {user?.isGuest
            ? 'No modo visitante, seus favoritos ficam salvos somente neste aparelho.'
            : 'Sua conta mantém a sessão protegida e pode sincronizar favoritos quando o catálogo remoto estiver disponível.'}
        </Text>

        {user?.role === 'ADMIN' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('Admin')}
            style={styles.adminButton}
          >
            <Text style={styles.adminButtonText}>Gerenciar catálogo</Text>
          </Pressable>
        ) : null}

        {!user?.isGuest && !user?.emailVerified ? (
          <>
            <Pressable
              accessibilityRole="button"
              disabled={verificationBusy}
              onPress={handleResendVerification}
              style={styles.verificationButton}
            >
              <Text style={styles.verificationButtonText}>
                {verificationBusy ? 'Enviando...' : 'Reenviar confirmação'}
              </Text>
            </Pressable>
            {verificationMessage ? (
              <Text style={styles.verificationMessage}>
                {verificationMessage}
              </Text>
            ) : null}
          </>
        ) : null}

        <Pressable
          accessibilityRole="button"
          onPress={signOut}
          style={styles.logoutButton}
        >
          <Text style={styles.logoutButtonText}>
            {user?.isGuest ? 'Sair do modo visitante' : 'Sair da conta'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: layout.screen,
  contentContainer: {
    ...layout.content,
    gap: spacing.lg,
  },
  hero: layout.hero,
  eyebrow: typography.eyebrow,
  title: typography.screenTitle,
  email: {
    color: colors.textMuted,
    fontSize: 15,
    marginTop: spacing.xs,
  },
  card: {
    ...layout.card,
    padding: spacing.lg,
  },
  cardTitle: {
    ...typography.cardTitle,
    marginBottom: 14,
  },
  cardDescription: {
    ...typography.body,
    marginBottom: 18,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  statLabel: {
    flex: 1,
    color: colors.textMuted,
    fontSize: 15,
  },
  statValue: {
    flexShrink: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'right',
  },
  logoutButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.primary,
  },
  verificationButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  adminButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.primaryDeep,
  },
  adminButtonText: {
    color: colors.accentSoft,
    fontSize: 14,
    fontWeight: '800',
  },
  verificationButtonText: {
    color: colors.accentSoft,
    fontSize: 14,
    fontWeight: '700',
  },
  verificationMessage: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
  },
  logoutButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
