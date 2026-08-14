import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import RecommendationCard from '../components/RecommendationCard';
import { useAuth } from '../contexts/AuthContext';
import { fetchGroupRecommendations } from '../services/pantryApi';
import { formatEventDateTime } from '../utils/groupEvent';
import { colors } from '../theme/colors';

export default function GroupRecommendationsScreen({ navigation, route }) {
  const { group } = route.params;
  const { accessToken } = useAuth();
  const [payload, setPayload] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchGroupRecommendations(accessToken, group.id)
      .then((result) => {
        if (active) {
          setPayload(result);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message);
        }
      });
    return () => {
      active = false;
    };
  }, [accessToken, group.id]);

  if (!payload && !error) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  const recommendations = payload?.items?.length
    ? payload.items
    : payload?.nearMatches ?? [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Bancada do grupo</Text>
        <Text style={styles.title}>{group.name}</Text>
        <View style={styles.eventDetails}>
          <View style={styles.detailRow}>
            <Ionicons
              name="calendar-outline"
              color={colors.accentSoft}
              size={17}
            />
            <Text style={styles.detailText}>
              {formatEventDateTime(group.eventAt)}
            </Text>
          </View>
          {group.location ? (
            <View style={styles.detailRow}>
              <Ionicons
                name="location-outline"
                color={colors.accentSoft}
                size={17}
              />
              <Text style={styles.detailText}>{group.location}</Text>
            </View>
          ) : null}
          {group.expectedGuests ? (
            <View style={styles.detailRow}>
              <Ionicons
                name="people-outline"
                color={colors.accentSoft}
                size={17}
              />
              <Text style={styles.detailText}>
                Cerca de {group.expectedGuests} convidados
              </Text>
            </View>
          ) : null}
        </View>
        {group.description ? (
          <Text style={styles.eventDescription}>{group.description}</Text>
        ) : null}
        <Text style={styles.description}>
          {payload
            ? `${payload.meta.memberCount} participante(s) reuniram ${payload.meta.sharedIngredientCount} ingrediente(s).`
            : error}
        </Text>
        <Text style={styles.invite}>Convite: {group.inviteCode}</Text>
      </View>

      <Text style={styles.sectionTitle}>
        {payload?.items?.length ? 'Prontos ou quase prontos' : 'Opções mais próximas'}
      </Text>
      {recommendations.map((recommendation) => (
        <RecommendationCard
          key={recommendation.drink.idDrink}
          recommendation={recommendation}
          onPress={() =>
            navigation.navigate('DrinkDetail', { drink: recommendation.drink })
          }
        />
      ))}
      {recommendations.length === 0 ? (
        <Text style={styles.empty}>
          Peça aos participantes para adicionarem itens às próprias bancadas.
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  hero: {
    padding: 22,
    marginBottom: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.backgroundElevated,
  },
  eyebrow: { color: colors.accentSoft, fontSize: 12, textTransform: 'uppercase' },
  title: { color: colors.text, fontSize: 27, fontWeight: '800', marginTop: 8 },
  description: { color: colors.textMuted, lineHeight: 21, marginTop: 8 },
  eventDetails: { gap: 8, marginTop: 16 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailText: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 20 },
  eventDescription: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 14,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  invite: { color: colors.accent, fontWeight: '700', marginTop: 12 },
  sectionTitle: { color: colors.text, fontSize: 19, fontWeight: '800', marginBottom: 12 },
  empty: { color: colors.textMuted, lineHeight: 21, textAlign: 'center', padding: 24 },
});
