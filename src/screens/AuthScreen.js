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
import { useAuth } from '../contexts/AuthContext';
import {
  getAuthConfigurationMessage,
  isStrongPassword,
} from '../services/authApi';
import { colors } from '../theme/colors';

const modeConfig = {
  login: {
    title: 'Entre na sua conta',
    subtitle: 'Salve seus próximos favoritos e continue de onde parou.',
    submitLabel: 'Entrar',
    switchLabel: 'Ainda não tem conta? Cadastre-se',
    switchScreen: 'Register',
  },
  register: {
    title: 'Crie sua conta',
    subtitle:
      'Comece sua biblioteca pessoal de drinks com sincronização por conta.',
    submitLabel: 'Criar conta',
    switchLabel: 'Já tem conta? Entrar',
    switchScreen: 'Login',
  },
};

export default function AuthScreen({ navigation, mode = 'login' }) {
  const config = modeConfig[mode];
  const { signIn, signUp, continueAsGuest, busy, authConfigured } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [hintMessage, setHintMessage] = useState('');
  const requiresStrongPassword = mode === 'register';
  const passwordIsValid = requiresStrongPassword
    ? isStrongPassword(password)
    : password.length >= 8;

  const disabled = useMemo(
    () =>
      busy ||
      !email.trim() ||
      (requiresStrongPassword && !name.trim()) ||
      !passwordIsValid,
    [busy, email, name, passwordIsValid, requiresStrongPassword],
  );

  const handleSubmit = async () => {
    setErrorMessage('');
    setHintMessage('');

    if (!authConfigured) {
      setErrorMessage(getAuthConfigurationMessage());
      return;
    }

    if (!passwordIsValid) {
      setHintMessage(
        requiresStrongPassword
          ? 'Use pelo menos 8 caracteres com letra maiúscula, minúscula, número e caractere especial.'
          : 'Use pelo menos 8 caracteres.',
      );
      return;
    }

    try {
      if (mode === 'login') {
        await signIn({ email, password });
        return;
      }

      await signUp({ name, email, password });
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.heroGlowPrimary} />
          <View style={styles.heroGlowAccent} />
          <Text style={styles.eyebrow}>Elixir account</Text>
          <Text style={styles.title}>{config.title}</Text>
          <Text style={styles.subtitle}>{config.subtitle}</Text>
        </View>

        <View style={styles.formCard}>
          {requiresStrongPassword ? (
            <>
              <Text style={styles.label}>Nome</Text>
              <TextInput
                accessibilityLabel="Nome"
                autoCapitalize="words"
                autoCorrect={false}
                placeholder="Como você quer aparecer no app"
                placeholderTextColor={colors.textFaint}
                style={styles.input}
                value={name}
                onChangeText={setName}
              />
            </>
          ) : null}

          <Text style={styles.label}>Email</Text>
          <TextInput
            accessibilityLabel="Email"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="você@exemplo.com"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Senha</Text>
          <TextInput
            accessibilityLabel="Senha"
            secureTextEntry
            placeholder={
              requiresStrongPassword
                ? '8+ chars com maiúscula, minúscula, número e símbolo'
                : 'No mínimo 8 caracteres'
            }
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            value={password}
            onChangeText={setPassword}
          />

          {!authConfigured ? (
            <Text style={styles.warning}>{getAuthConfigurationMessage()}</Text>
          ) : null}

          {requiresStrongPassword ? (
            <Text style={styles.passwordRule}>
              A senha do cadastro precisa ter 8+ caracteres com letra maiúscula,
              minúscula, número e caractere especial.
            </Text>
          ) : null}

          {hintMessage ? (
            <Text style={styles.warning}>{hintMessage}</Text>
          ) : null}
          {errorMessage ? (
            <Text style={styles.error}>{errorMessage}</Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={disabled}
            onPress={handleSubmit}
            style={[
              styles.submitButton,
              disabled && styles.submitButtonDisabled,
            ]}
          >
            {busy ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitButtonText}>{config.submitLabel}</Text>
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate(config.switchScreen)}
            style={styles.switchButton}
          >
            <Text style={styles.switchButtonText}>{config.switchLabel}</Text>
          </Pressable>

          {mode === 'login' ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('ForgotPassword')}
              style={styles.forgotButton}
            >
              <Text style={styles.forgotButtonText}>Esqueci minha senha</Text>
            </Pressable>
          ) : null}

          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>ou</Text>
            <View style={styles.divider} />
          </View>

          <Pressable
            accessibilityHint="Abre o catálogo com favoritos salvos somente neste aparelho"
            accessibilityRole="button"
            disabled={busy}
            onPress={continueAsGuest}
            style={styles.guestButton}
          >
            <Text style={styles.guestButtonText}>Continuar sem conta</Text>
          </Pressable>
          <Text style={styles.guestDescription}>
            Ideal para testar agora. Seus favoritos ficam apenas neste aparelho.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 16,
    justifyContent: 'center',
  },
  hero: {
    padding: 24,
    borderRadius: 28,
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
    overflow: 'hidden',
  },
  heroGlowPrimary: {
    position: 'absolute',
    top: -28,
    right: -24,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.primary,
    opacity: 0.24,
  },
  heroGlowAccent: {
    position: 'absolute',
    bottom: -34,
    left: -18,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.accent,
    opacity: 0.14,
  },
  eyebrow: {
    color: colors.accentSoft,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 10,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    marginBottom: 8,
    fontWeight: '600',
  },
  input: {
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 14,
  },
  warning: {
    color: colors.accentSoft,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 12,
  },
  passwordRule: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 12,
  },
  error: {
    color: '#FCA5A5',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 12,
  },
  submitButton: {
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  submitButtonDisabled: {
    opacity: 0.45,
  },
  submitButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  switchButton: {
    marginTop: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  switchButtonText: {
    color: colors.accentSoft,
    fontSize: 14,
    fontWeight: '600',
  },
  forgotButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  forgotButtonText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 14,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    color: colors.textFaint,
    fontSize: 12,
  },
  guestButton: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.surfaceSoft,
  },
  guestButtonText: {
    color: colors.accentSoft,
    fontSize: 16,
    fontWeight: '700',
  },
  guestDescription: {
    color: colors.textFaint,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
    textAlign: 'center',
  },
});
