import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

const placeholderImage = require('../assets/placeholder.png');

export default function RecommendationCard({ recommendation, onPress }) {
  const { drink, match } = recommendation;
  const imageSource = drink.strDrinkThumb
    ? { uri: drink.strDrinkThumb }
    : placeholderImage;
  const missingNames = match.missingIngredients
    .map((ingredient) => ingredient.name)
    .join(', ');

  return (
    <Pressable
      accessibilityLabel={`${drink.strDrink}, ${match.coveragePercent}% dos ingredientes disponíveis`}
      accessibilityHint="Abre os detalhes da receita"
      accessibilityRole="button"
      onPress={onPress}
      style={styles.card}
      android_ripple={{ color: colors.surfaceSoft }}
    >
      <View style={styles.topRow}>
        <Image source={imageSource} style={styles.image} />
        <View style={styles.content}>
          <View style={styles.titleRow}>
            <Text numberOfLines={2} style={styles.name}>
              {drink.strDrink}
            </Text>
            <View
              accessibilityLabel={`${match.coveragePercent}% de cobertura`}
              style={[
                styles.scoreBadge,
                match.isComplete && styles.scoreBadgeComplete,
              ]}
            >
              <Text style={styles.scoreText}>{match.coveragePercent}%</Text>
            </View>
          </View>
          <Text style={styles.matchText}>
            Você tem {match.matchedCount} de {match.consideredCount} ingredientes
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.primary} />
      </View>

      {match.isComplete ? (
        <View style={styles.completeRow}>
          <Ionicons name="checkmark-circle" size={17} color={colors.success} />
          <Text style={styles.completeText}>Pronto para preparar</Text>
        </View>
      ) : (
        <Text style={styles.missingText} numberOfLines={2}>
          Falta: {missingNames}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  image: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: colors.surfaceSoft,
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  name: {
    flex: 1,
    color: colors.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
  },
  scoreBadge: {
    minWidth: 50,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    alignItems: 'center',
    backgroundColor: colors.primaryDeep,
  },
  scoreBadgeComplete: {
    backgroundColor: '#1D5944',
  },
  scoreText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
  },
  matchText: {
    marginTop: 6,
    color: colors.textMuted,
    fontSize: 13,
  },
  missingText: {
    marginTop: 12,
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  completeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 12,
  },
  completeText: {
    color: colors.success,
    fontSize: 13,
    fontWeight: '700',
  },
});
