import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  isStrongPassword,
  requestPasswordReset,
  resetPassword,
} from '../services/authApi';
import { colors } from '../theme/colors';
import { useAuth } from '../contexts/AuthContext';
import { layout, spacing, typography } from '../theme/layout';

export default function PasswordResetScreen({ navigation, route }) {
  const { signOut, user } = useAuth();
  const token = route.params?.token?.trim() ?? '';
  const isReset = Boolean(token);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const disabled = useMemo(
    () => busy || (isReset ? !isStrongPassword(password) : !email.trim()),
    [busy, email, isReset, password],
  );

  const handleSubmit = async () => {
    setBusy(true);
    setError('');
    setMessage('');

    try {
      if (isReset) {
        await resetPassword(token, password);
        if (user) {
          await signOut();
        }
        setMessage('Senha atualizada. Entre novamente com sua nova senha.');
        return;
      }

      await requestPasswordReset(email.trim());
      setMessage(
        'Se a conta existir, enviaremos as instruções de redefinição por e-mail.',
      );
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 12}
      style={styles.container}
    >
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
        <Text style={styles.eyebrow}>Segurança da conta</Text>
        <Text style={styles.title}>
          {isReset ? 'Crie uma nova senha' : 'Esqueceu sua senha?'}
        </Text>
        <Text style={styles.description}>
          {isReset
            ? 'A nova senha encerrará todas as sessões anteriores.'
            : 'Informe seu e-mail para receber um link seguro de redefinição.'}
        </Text>

        {isReset ? (
          <TextInput
            accessibilityLabel="Nova senha"
            onChangeText={setPassword}
            placeholder="8+ caracteres, maiúscula, número e símbolo"
            placeholderTextColor={colors.textFaint}
            secureTextEntry
            style={styles.input}
            value={password}
          />
        ) : (
          <TextInput
            accessibilityLabel="E-mail da conta"
            autoCapitalize="none"
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="você@exemplo.com"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            value={email}
          />
        )}

        {message ? (
          <Text accessibilityLiveRegion="polite" style={styles.success}>
            {message}
          </Text>
        ) : null}
        {error ? (
          <Text accessibilityLiveRegion="assertive" style={styles.error}>
            {error}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={handleSubmit}
          style={[styles.button, disabled && styles.buttonDisabled]}
        >
          {busy ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.buttonText}>
              {isReset ? 'Atualizar senha' : 'Enviar instruções'}
            </Text>
          )}
        </Pressable>

        {message ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.popToTop()}
            style={styles.linkButton}
          >
            <Text style={styles.linkText}>Voltar para o login</Text>
          </Pressable>
        ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: layout.screen,
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.md,
  },
  card: {
    ...layout.card,
    padding: spacing.xl,
  },
  eyebrow: typography.eyebrow,
  title: typography.screenTitle,
  description: {
    ...typography.screenDescription,
    marginBottom: 20,
  },
  input: {
    minHeight: 54,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBackground,
    color: colors.text,
    fontSize: 15,
    marginBottom: 14,
  },
  success: {
    color: colors.success,
    lineHeight: 20,
    marginBottom: 14,
  },
  error: {
    color: '#FCA5A5',
    lineHeight: 20,
    marginBottom: 14,
  },
  button: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.primary,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  linkButton: {
    alignItems: 'center',
    padding: 12,
    marginTop: 8,
  },
  linkText: {
    color: colors.accentSoft,
    fontWeight: '700',
  },
});
