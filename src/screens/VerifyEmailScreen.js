import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { verifyEmail } from '../services/authApi';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';

export default function VerifyEmailScreen({ navigation, route }) {
  const { updateAuthenticatedUser, user } = useAuth();
  const token = route.params?.token?.trim() ?? '';
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('Confirmando seu e-mail...');

  useEffect(() => {
    let active = true;

    const confirm = async () => {
      if (!token) {
        setStatus('error');
        setMessage('O link de confirmação está incompleto. Solicite um novo.');
        return;
      }

      try {
        const response = await verifyEmail(token);
        if (active) {
          await updateAuthenticatedUser(response.user);
          setStatus('success');
          setMessage('E-mail confirmado com sucesso.');
        }
      } catch (error) {
        if (active) {
          setStatus('error');
          setMessage(error.message);
        }
      }
    };

    confirm();
    return () => {
      active = false;
    };
  }, [token, updateAuthenticatedUser]);

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        {status === 'loading' ? (
          <ActivityIndicator size="large" color={colors.accent} />
        ) : null}
        <Text
          accessibilityLiveRegion={status === 'error' ? 'assertive' : 'polite'}
          style={[styles.message, status === 'error' && styles.error]}
        >
          {message}
        </Text>
        {status !== 'loading' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              navigation.reset({
                index: 0,
                routes: [{ name: user ? 'Main' : 'Login' }],
              })
            }
            style={styles.button}
          >
            <Text style={styles.buttonText}>Continuar</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: colors.background,
  },
  card: {
    width: '100%',
    padding: 24,
    alignItems: 'center',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  message: {
    marginTop: 16,
    color: colors.success,
    fontSize: 17,
    lineHeight: 24,
    textAlign: 'center',
  },
  error: {
    color: '#FCA5A5',
  },
  button: {
    minHeight: 50,
    marginTop: 20,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.primary,
  },
  buttonText: {
    color: colors.white,
    fontWeight: '800',
  },
});
