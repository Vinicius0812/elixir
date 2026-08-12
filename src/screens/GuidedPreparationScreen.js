import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import {
  addLocalPreparation,
  completePreparation,
  startPreparation,
} from '../services/preparationsApi';
import { colors } from '../theme/colors';

const TIMER_PRESETS = [30, 60, 120];

function buildSteps(instructions) {
  return instructions
    .split(/(?<=[.!?])\s+/)
    .map((step) => step.trim())
    .filter(Boolean);
}

function formatSeconds(value) {
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function GuidedPreparationScreen({ navigation, route }) {
  const { drink } = route.params;
  const { accessToken, user } = useAuth();
  const steps = useMemo(() => buildSteps(drink.strInstructions), [drink]);
  const [currentStep, setCurrentStep] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerEndsAt, setTimerEndsAt] = useState(null);
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [saving, setSaving] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!user.isGuest && accessToken) {
      startPreparation(accessToken, drink.idDrink)
        .then((session) => setSessionId(session.id))
        .catch(() => {});
    }
  }, [accessToken, drink.idDrink, user.isGuest]);

  useEffect(() => {
    if (!timerRunning || !timerEndsAt) {
      return undefined;
    }
    intervalRef.current = setInterval(() => {
      const nextRemaining = Math.max(
        0,
        Math.ceil((timerEndsAt - Date.now()) / 1000),
      );
      setRemainingSeconds(() => {
        if (nextRemaining <= 0) {
          clearInterval(intervalRef.current);
          setTimerRunning(false);
          setTimerEndsAt(null);
          Alert.alert('Tempo concluído', 'Seu timer de preparo terminou.');
          return 0;
        }
        return nextRemaining;
      });
    }, 250);
    return () => clearInterval(intervalRef.current);
  }, [timerEndsAt, timerRunning]);

  const startTimer = (seconds) => {
    setRemainingSeconds(seconds);
    setTimerEndsAt(Date.now() + seconds * 1000);
    setTimerRunning(true);
  };

  const toggleTimer = () => {
    if (timerRunning) {
      setTimerRunning(false);
      setTimerEndsAt(null);
      return;
    }

    setTimerEndsAt(Date.now() + remainingSeconds * 1000);
    setTimerRunning(true);
  };

  const finish = async () => {
    setSaving(true);
    try {
      if (!user.isGuest && accessToken && sessionId) {
        await completePreparation(accessToken, sessionId, {
          rating: rating || undefined,
          notes: notes.trim() || undefined,
        });
      } else {
        await addLocalPreparation(user.id, drink, rating || null, notes.trim());
      }
      Alert.alert('Drink concluído', 'O preparo foi salvo no seu histórico.', [
        { text: 'OK', onPress: () => navigation.popToTop() },
      ]);
    } catch (error) {
      Alert.alert('Não foi possível salvar', error.message);
    } finally {
      setSaving(false);
    }
  };

  const isLastStep = currentStep >= steps.length - 1;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.progressRow}>
        {steps.map((_, index) => (
          <View
            key={index}
            style={[
              styles.progressSegment,
              index <= currentStep && styles.progressSegmentActive,
            ]}
          />
        ))}
      </View>

      <View style={styles.stepCard}>
        <Text style={styles.eyebrow}>
          Passo {currentStep + 1} de {steps.length}
        </Text>
        <Text style={styles.title}>{drink.strDrink}</Text>
        <Text style={styles.stepText}>{steps[currentStep]}</Text>
      </View>

      <View style={styles.timerCard}>
        <View style={styles.timerHeading}>
          <Ionicons name="timer-outline" color={colors.accent} size={22} />
          <Text style={styles.timerTitle}>Timer rápido</Text>
        </View>
        <Text style={styles.timerValue}>{formatSeconds(remainingSeconds)}</Text>
        <View style={styles.timerRow}>
          {TIMER_PRESETS.map((seconds) => (
            <Pressable
              accessibilityRole="button"
              key={seconds}
              onPress={() => startTimer(seconds)}
              style={styles.timerButton}
            >
              <Text style={styles.timerButtonText}>{seconds}s</Text>
            </Pressable>
          ))}
          {remainingSeconds > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={toggleTimer}
              style={styles.timerButton}
            >
              <Ionicons
                name={timerRunning ? 'pause' : 'play'}
                color={colors.text}
                size={17}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      {!isLastStep ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setCurrentStep((current) => current + 1)}
          style={styles.primaryButton}
        >
          <Text style={styles.primaryButtonText}>Próximo passo</Text>
          <Ionicons name="arrow-forward" color={colors.white} size={19} />
        </Pressable>
      ) : (
        <View style={styles.ratingCard}>
          <Text style={styles.ratingTitle}>Como ficou?</Text>
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Pressable
                accessibilityLabel={`${value} estrelas`}
                accessibilityRole="button"
                key={value}
                onPress={() => setRating(value)}
              >
                <Ionicons
                  name={value <= rating ? 'star' : 'star-outline'}
                  color={colors.accent}
                  size={30}
                />
              </Pressable>
            ))}
          </View>
          <TextInput
            accessibilityLabel="Notas do preparo"
            multiline
            onChangeText={setNotes}
            placeholder="Ajustes, observações ou ideias para a próxima vez..."
            placeholderTextColor={colors.textFaint}
            style={styles.notes}
            value={notes}
          />
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={finish}
            style={styles.primaryButton}
          >
            <Ionicons name="checkmark-circle" color={colors.white} size={20} />
            <Text style={styles.primaryButtonText}>
              {saving ? 'Salvando...' : 'Concluir preparo'}
            </Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32, gap: 16 },
  progressRow: { flexDirection: 'row', gap: 6 },
  progressSegment: { flex: 1, height: 5, borderRadius: 99, backgroundColor: colors.surfaceSoft },
  progressSegmentActive: { backgroundColor: colors.primary },
  stepCard: {
    minHeight: 250,
    justifyContent: 'center',
    padding: 24,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.backgroundElevated,
  },
  eyebrow: { color: colors.accentSoft, fontSize: 12, textTransform: 'uppercase' },
  title: { color: colors.text, fontSize: 27, fontWeight: '800', marginTop: 10 },
  stepText: { color: colors.text, fontSize: 20, lineHeight: 30, marginTop: 22 },
  timerCard: {
    padding: 18,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  timerHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timerTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  timerValue: { color: colors.text, fontSize: 40, fontWeight: '800', marginVertical: 12 },
  timerRow: { flexDirection: 'row', gap: 9 },
  timerButton: {
    minWidth: 52,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
  },
  timerButtonText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: colors.primary,
  },
  primaryButtonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
  ratingCard: {
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  ratingTitle: { color: colors.text, fontSize: 19, fontWeight: '800' },
  stars: { flexDirection: 'row', gap: 8, marginVertical: 16 },
  notes: {
    minHeight: 100,
    marginBottom: 14,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBackground,
    color: colors.text,
    textAlignVertical: 'top',
  },
});
