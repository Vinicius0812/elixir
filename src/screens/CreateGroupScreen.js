import React, { useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { createGroup } from '../services/pantryApi';
import {
  maskEventDate,
  maskEventTime,
  parseEventDateTime,
} from '../utils/groupEvent';
import { colors } from '../theme/colors';
import { layout, spacing, typography } from '../theme/layout';

export default function CreateGroupScreen({ navigation }) {
  const { accessToken } = useAuth();
  const [name, setName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [location, setLocation] = useState('');
  const [expectedGuests, setExpectedGuests] = useState('');
  const [description, setDescription] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Informe um nome com pelo menos 2 caracteres.');
      return;
    }

    const parsedDate = parseEventDateTime(eventDate, eventTime);
    if (parsedDate.error) {
      setError(parsedDate.error);
      return;
    }

    const trimmedLocation = location.trim();
    if (trimmedLocation && trimmedLocation.length < 2) {
      setError('Informe um local válido ou deixe o campo em branco.');
      return;
    }

    const guestCount = expectedGuests ? Number(expectedGuests) : undefined;
    if (
      guestCount !== undefined &&
      (!Number.isInteger(guestCount) || guestCount < 2 || guestCount > 200)
    ) {
      setError('A estimativa deve ficar entre 2 e 200 convidados.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const payload = { name: trimmedName };
      if (parsedDate.eventAt) {
        payload.eventAt = parsedDate.eventAt;
      }
      if (trimmedLocation) {
        payload.location = trimmedLocation;
      }
      if (guestCount !== undefined) {
        payload.expectedGuests = guestCount;
      }
      if (description.trim()) {
        payload.description = description.trim();
      }

      const group = await createGroup(accessToken, payload);
      navigation.replace('GroupRecommendations', { group });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 16}
      style={styles.container}
    >
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="calendar" color={colors.accent} size={24} />
          </View>
          <Text style={styles.eyebrow}>Novo encontro</Text>
          <Text style={styles.title}>Planeje a bancada do grupo</Text>
          <Text style={styles.description}>
            Comece pelo nome. Se quiser, adicione os detalhes do encontro antes
            de compartilhar o convite.
          </Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Sobre o evento</Text>

          <Text style={styles.label}>Nome do grupo *</Text>
          <TextInput
            accessibilityLabel="Nome do grupo"
            autoCapitalize="sentences"
            maxLength={60}
            onChangeText={setName}
            placeholder="Ex.: Aniversário da Ana"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            value={name}
          />

          <Pressable
            accessibilityLabel={
              showDetails ? 'Ocultar detalhes do grupo' : 'Mais detalhes'
            }
            accessibilityRole="button"
            accessibilityState={{ expanded: showDetails }}
            onPress={() => setShowDetails((current) => !current)}
            style={styles.detailsToggle}
          >
            <View style={styles.detailsToggleIcon}>
              <Ionicons
                name="options-outline"
                color={colors.accentSoft}
                size={19}
              />
            </View>
            <View style={styles.detailsToggleContent}>
              <Text style={styles.detailsToggleTitle}>
                {showDetails ? 'Ocultar detalhes' : 'Mais detalhes'}
              </Text>
              <Text style={styles.detailsToggleText}>
                Data, horário, local, convidados e observações
              </Text>
            </View>
            <Ionicons
              name={showDetails ? 'chevron-up' : 'chevron-down'}
              color={colors.textMuted}
              size={20}
            />
          </Pressable>

          {showDetails ? (
            <View style={styles.detailsFields}>
              <View style={styles.dateRow}>
                <View style={styles.dateField}>
                  <Text style={styles.label}>Data</Text>
                  <TextInput
                    accessibilityLabel="Data do evento"
                    inputMode="numeric"
                    maxLength={10}
                    onChangeText={(value) => setEventDate(maskEventDate(value))}
                    placeholder="DD/MM/AAAA"
                    placeholderTextColor={colors.textFaint}
                    style={styles.input}
                    value={eventDate}
                  />
                </View>
                <View style={styles.timeField}>
                  <Text style={styles.label}>Horário</Text>
                  <TextInput
                    accessibilityLabel="Horário do evento"
                    inputMode="numeric"
                    maxLength={5}
                    onChangeText={(value) => setEventTime(maskEventTime(value))}
                    placeholder="HH:MM"
                    placeholderTextColor={colors.textFaint}
                    style={styles.input}
                    value={eventTime}
                  />
                </View>
              </View>
              <Text style={styles.helper}>
                Preencha data e horário juntos ou deixe ambos em branco.
              </Text>

              <Text style={styles.label}>Local</Text>
              <TextInput
                accessibilityLabel="Local do evento"
                autoCapitalize="sentences"
                maxLength={120}
                onChangeText={setLocation}
                placeholder="Ex.: Salão de festas do condomínio"
                placeholderTextColor={colors.textFaint}
                style={styles.input}
                value={location}
              />

              <Text style={styles.label}>Número estimado de convidados</Text>
              <TextInput
                accessibilityLabel="Número estimado de convidados"
                inputMode="numeric"
                maxLength={3}
                onChangeText={(value) =>
                  setExpectedGuests(value.replace(/\D/g, '').slice(0, 3))
                }
                placeholder="Ex.: 20"
                placeholderTextColor={colors.textFaint}
                style={styles.input}
                value={expectedGuests}
              />

              <Text style={styles.label}>Observações</Text>
              <TextInput
                accessibilityLabel="Observações do evento"
                maxLength={280}
                multiline
                onChangeText={setDescription}
                placeholder="Tema, bebidas preferidas ou informações para os convidados"
                placeholderTextColor={colors.textFaint}
                style={[styles.input, styles.textArea]}
                textAlignVertical="top"
                value={description}
              />
              <Text style={styles.counter}>{description.length}/280</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.infoCard}>
          <Ionicons name="people-outline" color={colors.accentSoft} size={21} />
          <Text style={styles.infoText}>
            Após criar, você receberá um código de 8 caracteres para convidar
            os participantes.
          </Text>
        </View>

        {error ? (
          <Text accessibilityLiveRegion="assertive" style={styles.error}>
            {error}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={handleSubmit}
          style={[styles.primaryButton, busy && styles.buttonDisabled]}
        >
          {busy ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <Ionicons name="add-circle" color={colors.white} size={21} />
              <Text style={styles.primaryButtonText}>
                Criar grupo e gerar convite
              </Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: layout.screen,
  content: { ...layout.content, gap: spacing.lg },
  hero: layout.hero,
  heroIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: colors.primaryDeep,
    marginBottom: spacing.md,
  },
  eyebrow: typography.eyebrow,
  title: typography.screenTitle,
  description: typography.screenDescription,
  formCard: {
    ...layout.card,
    padding: spacing.lg,
  },
  sectionTitle: {
    ...typography.sectionTitle,
    marginBottom: spacing.md,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 7,
    marginTop: 13,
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
  detailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minHeight: 64,
    marginTop: 16,
    paddingHorizontal: 13,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.backgroundElevated,
  },
  detailsToggleIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.primaryDeep,
  },
  detailsToggleContent: { flex: 1 },
  detailsToggleTitle: { color: colors.text, fontSize: 14, fontWeight: '800' },
  detailsToggleText: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
  detailsFields: { marginTop: 3 },
  dateRow: { flexDirection: 'row', gap: 10 },
  dateField: { flex: 1.35 },
  timeField: { flex: 1 },
  helper: { color: colors.textFaint, fontSize: 12, lineHeight: 17, marginTop: 7 },
  textArea: { minHeight: 108, paddingTop: 13 },
  counter: { color: colors.textFaint, fontSize: 11, textAlign: 'right', marginTop: 5 },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 15,
    borderRadius: 17,
    backgroundColor: colors.primaryDeep,
  },
  infoText: { flex: 1, color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  error: { color: '#FCA5A5', fontSize: 13, lineHeight: 19 },
  primaryButton: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    borderRadius: 17,
    backgroundColor: colors.primary,
  },
  primaryButtonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
  buttonDisabled: { opacity: 0.65 },
});
