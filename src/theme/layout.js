import { colors } from './colors';

export const spacing = Object.freeze({
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
});

export const radii = Object.freeze({
  control: 16,
  card: 20,
  hero: 24,
  pill: 999,
});

export const typography = Object.freeze({
  eyebrow: {
    color: colors.accentSoft,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  screenTitle: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  screenDescription: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.1,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
  },
  body: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  caption: {
    color: colors.textFaint,
    fontSize: 12,
    lineHeight: 17,
  },
});

export const layout = Object.freeze({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  contentWithFab: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: 104,
  },
  stack: {
    gap: spacing.lg,
  },
  hero: {
    padding: spacing.xl,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.backgroundElevated,
  },
  card: {
    padding: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  sectionHeader: {
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
});

