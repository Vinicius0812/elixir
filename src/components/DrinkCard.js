import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { colors } from '../theme/colors';
import { layout, spacing, typography } from '../theme/layout';

const placeholderImage = require('../assets/placeholder.png');

export default function DrinkCard({ name, imageUrl, onPress, isFavorite }) {
  const imageSource = imageUrl || placeholderImage;

  return (
    <Pressable
      accessibilityLabel={`Abrir receita de ${name}`}
      accessibilityRole="button"
      style={styles.card}
      onPress={onPress}
      android_ripple={{ color: colors.surfaceSoft }}
    >
      <View style={styles.mainButton}>
        <Image
          cachePolicy="memory-disk"
          contentFit="cover"
          source={imageSource}
          style={styles.image}
          transition={180}
        />
        <View style={styles.content}>
          <View style={styles.metaRow}>
            <Text style={styles.eyebrow}>Coleção da noite</Text>
            {isFavorite ? (
              <Ionicons
                name="star"
                size={14}
                color={colors.accent}
                style={styles.favoriteIcon}
              />
            ) : null}
          </View>
          <Text style={styles.name}>{name}</Text>
        </View>
        <Ionicons
          accessibilityElementsHidden
          importantForAccessibility="no"
          name="chevron-forward"
          size={22}
          color={colors.primary}
          style={styles.chevron}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    ...layout.card,
    marginBottom: spacing.sm,
    marginHorizontal: spacing.md,
    shadowColor: colors.shadow,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 7,
  },
  mainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 58,
  },
  image: {
    width: 58,
    height: 58,
    borderRadius: 29,
    marginRight: 16,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  content: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  eyebrow: {
    ...typography.caption,
    color: colors.accentSoft,
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  favoriteIcon: {
    marginTop: -1,
  },
  name: {
    ...typography.cardTitle,
  },
  chevron: {
    marginLeft: 12,
  },
});
