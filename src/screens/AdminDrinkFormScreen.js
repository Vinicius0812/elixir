import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import {
  createAdminDrink,
  fetchCategories,
  uploadAdminDrinkImage,
  updateAdminDrink,
} from '../services/adminApi';
import { colors } from '../theme/colors';
import { layout, spacing, typography } from '../theme/layout';
import {
  buildDrinkPayload,
  createDrinkForm,
  createIngredient,
  validateDrinkStep,
} from '../utils/drinkForm';

const STEPS = ['Identidade', 'Receita', 'Publicação'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const INGREDIENT_ROLES = [
  { value: 'ESSENTIAL', label: 'Essencial' },
  { value: 'OPTIONAL', label: 'Opcional' },
  { value: 'GARNISH', label: 'Guarnição' },
];

function Field({ label, hint, multiline = false, required = false, ...props }) {
  return (
    <View style={styles.fieldGroup}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {required ? <Text style={styles.required}>Obrigatório</Text> : null}
      </View>
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
      <TextInput
        placeholderTextColor={colors.textFaint}
        style={[styles.input, multiline && styles.multilineInput]}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        {...props}
      />
    </View>
  );
}

function StepIndicator({ currentStep }) {
  return (
    <View accessibilityRole="progressbar" style={styles.steps}>
      {STEPS.map((label, index) => {
        const active = index === currentStep;
        const complete = index < currentStep;
        return (
          <View key={label} style={styles.stepItem}>
            <View
              style={[
                styles.stepDot,
                (active || complete) && styles.stepDotActive,
              ]}
            >
              {complete ? (
                <Ionicons name="checkmark" color={colors.white} size={14} />
              ) : (
                <Text style={[styles.stepNumber, active && styles.stepNumberActive]}>
                  {index + 1}
                </Text>
              )}
            </View>
            <Text style={[styles.stepLabel, active && styles.stepLabelActive]}>
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function IngredientCard({ ingredient, index, onChange, onRemove, canRemove }) {
  return (
    <View style={styles.ingredientCard}>
      <View style={styles.ingredientHeader}>
        <View style={styles.ingredientTitleRow}>
          <View style={styles.ingredientIndex}>
            <Text style={styles.ingredientIndexText}>{index + 1}</Text>
          </View>
          <Text style={styles.ingredientTitle}>Ingrediente</Text>
        </View>
        {canRemove ? (
          <Pressable
            accessibilityLabel={`Remover ingrediente ${index + 1}`}
            accessibilityRole="button"
            hitSlop={8}
            onPress={onRemove}
            style={styles.removeButton}
          >
            <Ionicons name="trash-outline" color="#FCA5A5" size={18} />
          </Pressable>
        ) : null}
      </View>

      <TextInput
        accessibilityLabel={`Nome do ingrediente ${index + 1}`}
        autoCapitalize="words"
        onChangeText={(value) => onChange('name', value)}
        placeholder="Ex.: Gin"
        placeholderTextColor={colors.textFaint}
        style={styles.input}
        value={ingredient.name}
      />
      <View style={styles.measureRow}>
        <TextInput
          accessibilityLabel={`Quantidade do ingrediente ${index + 1}`}
          keyboardType="decimal-pad"
          onChangeText={(value) => onChange('amount', value)}
          placeholder="Quantidade"
          placeholderTextColor={colors.textFaint}
          style={[styles.input, styles.measureInput]}
          value={ingredient.amount}
        />
        <TextInput
          accessibilityLabel={`Unidade do ingrediente ${index + 1}`}
          onChangeText={(value) => onChange('unit', value)}
          placeholder="ml, dose..."
          placeholderTextColor={colors.textFaint}
          style={[styles.input, styles.measureInput]}
          value={ingredient.unit}
        />
      </View>
      <Text style={styles.roleLabel}>Função na receita</Text>
      <View style={styles.roleRow}>
        {INGREDIENT_ROLES.map((role) => {
          const selected = ingredient.role === role.value;
          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              key={role.value}
              onPress={() => onChange('role', role.value)}
              style={[styles.roleChip, selected && styles.roleChipActive]}
            >
              <Text style={[styles.roleText, selected && styles.roleTextActive]}>
                {role.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function AdminDrinkFormScreen({ navigation, route }) {
  const editingDrink = route.params?.drink ?? null;
  const { accessToken, refreshCatalog } = useAuth();
  const scrollRef = useRef(null);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => createDrinkForm(editingDrink));
  const [categories, setCategories] = useState(route.params?.categories ?? []);
  const [loadingCategories, setLoadingCategories] = useState(
    categories.length === 0,
  );
  const [saving, setSaving] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    navigation.setOptions({
      title: editingDrink ? 'Editar drink' : 'Cadastrar drink',
    });
  }, [editingDrink, navigation]);

  useEffect(() => {
    let active = true;
    fetchCategories()
      .then((payload) => {
        if (active) {
          setCategories(Array.isArray(payload) ? payload : []);
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoadingCategories(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === form.categoryId),
    [categories, form.categoryId],
  );

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
  };

  const updateIngredient = (key, field, value) => {
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.map((ingredient) =>
        ingredient.key === key ? { ...ingredient, [field]: value } : ingredient,
      ),
    }));
    setError('');
  };

  const removeIngredient = (key) => {
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.filter(
        (ingredient) => ingredient.key !== key,
      ),
    }));
  };

  const changeStep = (nextStep) => {
    setStep(nextStep);
    setError('');
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleNext = () => {
    const validationError = validateDrinkStep(form, step);
    if (validationError) {
      setError(validationError);
      return;
    }
    changeStep(step + 1);
  };

  const applySelectedImage = (result) => {
    if (result.canceled || !result.assets?.[0]) {
      return;
    }

    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_IMAGE_SIZE_BYTES) {
      setError('A imagem deve ter no máximo 5 MB.');
      return;
    }

    setSelectedImage(asset);
    updateForm('imageUrl', '');
  };

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Permita o acesso às fotos para selecionar uma imagem.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect: [4, 3],
      mediaTypes: ['images'],
      quality: 0.82,
    });
    applySelectedImage(result);
  };

  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError('Permita o acesso à câmera para fotografar o drink.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      mediaTypes: ['images'],
      quality: 0.82,
    });
    applySelectedImage(result);
  };

  const handleSubmit = async () => {
    const validationError =
      validateDrinkStep(form, 0) || validateDrinkStep(form, 1);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError('');
    try {
      let imageUrl = form.imageUrl;
      if (selectedImage) {
        setUploadingImage(true);
        const uploadedImage = await uploadAdminDrinkImage(
          accessToken,
          selectedImage,
        );
        imageUrl = uploadedImage.url;
      }

      const payload = buildDrinkPayload({ ...form, imageUrl });
      if (editingDrink) {
        await updateAdminDrink(accessToken, editingDrink.id, payload);
      } else {
        await createAdminDrink(accessToken, payload);
      }
      await refreshCatalog();
      navigation.navigate('Admin', {
        feedback: editingDrink
          ? 'Drink atualizado com sucesso.'
          : 'Drink cadastrado com sucesso.',
        refreshedAt: Date.now(),
      });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setUploadingImage(false);
      setSaving(false);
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
        ref={scrollRef}
        contentContainerStyle={styles.content}
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Curadoria da carta</Text>
          <Text style={styles.title}>
            {editingDrink ? 'Aprimore esta receita' : 'Cadastre um novo drink'}
          </Text>
          <Text style={styles.description}>
            Organize as informações em três etapas rápidas. Você poderá salvar
            como rascunho antes de publicar.
          </Text>
        </View>

        <StepIndicator currentStep={step} />

        {error ? (
          <View accessibilityLiveRegion="assertive" style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" color="#FCA5A5" size={20} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {step === 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Identidade do drink</Text>
            <Text style={styles.sectionDescription}>
              Comece pelo que ajuda as pessoas a reconhecer a receita.
            </Text>
            <Field
              autoCapitalize="words"
              label="Nome"
              maxLength={100}
              onChangeText={(value) => updateForm('name', value)}
              placeholder="Ex.: Negroni de café"
              required
              value={form.name}
            />
            <Field
              label="Descrição curta"
              maxLength={500}
              multiline
              onChangeText={(value) => updateForm('description', value)}
              placeholder="Conte o perfil de sabor e o momento ideal para servir."
              value={form.description}
            />
            <Text style={styles.characterCount}>
              {form.description.length}/500
            </Text>
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Imagem</Text>
                <Text style={styles.optional}>Opcional</Text>
              </View>
              <Text style={styles.fieldHint}>
                Escolha uma foto, use a câmera ou mantenha uma URL externa.
              </Text>
              <View style={styles.imageActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={handlePickImage}
                  style={styles.imageActionButton}
                >
                  <Ionicons
                    color={colors.accentSoft}
                    name="images-outline"
                    size={20}
                  />
                  <Text style={styles.imageActionText}>Galeria</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={handleTakePhoto}
                  style={styles.imageActionButton}
                >
                  <Ionicons
                    color={colors.accentSoft}
                    name="camera-outline"
                    size={20}
                  />
                  <Text style={styles.imageActionText}>Câmera</Text>
                </Pressable>
              </View>
              <View style={styles.dividerRow}>
                <View style={styles.divider} />
                <Text style={styles.dividerText}>ou cole uma URL</Text>
                <View style={styles.divider} />
              </View>
              <TextInput
                accessibilityLabel="URL da imagem"
                autoCapitalize="none"
                keyboardType="url"
                onChangeText={(value) => {
                  setSelectedImage(null);
                  updateForm('imageUrl', value);
                }}
                placeholder="https://..."
                placeholderTextColor={colors.textFaint}
                style={styles.input}
                value={form.imageUrl}
              />
            </View>
            {selectedImage?.uri || form.imageUrl.trim() ? (
              <View style={styles.imagePreviewCard}>
              <Image
                accessibilityLabel="Prévia da imagem do drink"
                source={{ uri: selectedImage?.uri || form.imageUrl.trim() }}
                style={styles.imagePreview}
              />
                <View style={styles.imagePreviewFooter}>
                  <View style={styles.imagePreviewCopy}>
                    <Text style={styles.imagePreviewTitle}>
                      {selectedImage ? 'Imagem selecionada' : 'Imagem por URL'}
                    </Text>
                    <Text style={styles.imagePreviewMeta}>
                      {selectedImage
                        ? 'O upload será feito ao salvar o drink.'
                        : 'Confira se a imagem está carregando corretamente.'}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityLabel="Remover imagem"
                    accessibilityRole="button"
                    onPress={() => {
                      setSelectedImage(null);
                      updateForm('imageUrl', '');
                    }}
                    style={styles.removeImageButton}
                  >
                    <Ionicons name="close" color="#FCA5A5" size={20} />
                  </Pressable>
                </View>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Categoria</Text>
                <Text style={styles.required}>Obrigatório</Text>
              </View>
              {loadingCategories ? (
                <ActivityIndicator color={colors.accent} style={styles.loader} />
              ) : categories.length === 0 ? (
                <Text style={styles.emptyHint}>
                  Nenhuma categoria disponível. Volte e crie uma categoria.
                </Text>
              ) : (
                <View style={styles.chipRow}>
                  {categories.map((category) => {
                    const selected = category.id === form.categoryId;
                    return (
                      <Pressable
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        key={category.id}
                        onPress={() => updateForm('categoryId', category.id)}
                        style={[styles.chip, selected && styles.chipActive]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            selected && styles.chipTextActive,
                          ]}
                        >
                          {category.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchCopy}>
                <Text style={styles.label}>Contém álcool</Text>
                <Text style={styles.fieldHint}>
                  Desative para mocktails e receitas sem álcool.
                </Text>
              </View>
              <Switch
                accessibilityLabel="Drink alcoólico"
                onValueChange={(value) => updateForm('isAlcoholic', value)}
                thumbColor={colors.text}
                trackColor={{ false: colors.surfaceSoft, true: colors.primary }}
                value={form.isAlcoholic}
              />
            </View>
          </View>
        ) : null}

        {step === 1 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Monte a receita</Text>
            <Text style={styles.sectionDescription}>
              Cadastre cada ingrediente separadamente para melhorar buscas,
              recomendações e lista de compras.
            </Text>
            {form.ingredients.map((ingredient, index) => (
              <IngredientCard
                canRemove={form.ingredients.length > 1}
                index={index}
                ingredient={ingredient}
                key={ingredient.key}
                onChange={(field, value) =>
                  updateIngredient(ingredient.key, field, value)
                }
                onRemove={() => removeIngredient(ingredient.key)}
              />
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                updateForm('ingredients', [
                  ...form.ingredients,
                  createIngredient(),
                ])
              }
              style={styles.addButton}
            >
              <Ionicons name="add-circle-outline" color={colors.accentSoft} size={20} />
              <Text style={styles.addButtonText}>Adicionar ingrediente</Text>
            </Pressable>
            <Field
              accessibilityLabel="Modo de preparo"
              hint="Use uma ação por frase para facilitar o preparo guiado."
              label="Modo de preparo"
              maxLength={4000}
              multiline
              onChangeText={(value) => updateForm('instructions', value)}
              placeholder="1. Adicione os ingredientes...\n2. Misture por...\n3. Sirva em..."
              required
              value={form.instructions}
            />
          </View>
        ) : null}

        {step === 2 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Revise e publique</Text>
            <Text style={styles.sectionDescription}>
              Escolha se a receita já deve aparecer no catálogo.
            </Text>
            <View style={styles.summaryCard}>
              <View style={styles.summaryIcon}>
                <Ionicons name="wine-outline" color={colors.accentSoft} size={28} />
              </View>
              <View style={styles.summaryCopy}>
                <Text style={styles.summaryName}>{form.name}</Text>
                <Text style={styles.summaryMeta}>
                  {selectedCategory?.name ?? 'Sem categoria'} ·{' '}
                  {form.isAlcoholic ? 'Alcoólico' : 'Sem álcool'}
                </Text>
                <Text style={styles.summaryMeta}>
                  {form.ingredients.length} ingrediente
                  {form.ingredients.length === 1 ? '' : 's'}
                </Text>
              </View>
            </View>
            <View style={styles.publishOptions}>
              {[
                {
                  value: 'DRAFT',
                  title: 'Salvar como rascunho',
                  description: 'Continue revisando antes de mostrar no catálogo.',
                  icon: 'document-text-outline',
                },
                {
                  value: 'PUBLISHED',
                  title: 'Publicar agora',
                  description: 'A receita ficará disponível imediatamente.',
                  icon: 'checkmark-circle-outline',
                },
              ].map((option) => {
                const selected = form.status === option.value;
                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    key={option.value}
                    onPress={() => updateForm('status', option.value)}
                    style={[
                      styles.publishOption,
                      selected && styles.publishOptionActive,
                    ]}
                  >
                    <Ionicons
                      color={selected ? colors.accentSoft : colors.textMuted}
                      name={option.icon}
                      size={24}
                    />
                    <View style={styles.publishCopy}>
                      <Text style={styles.publishTitle}>{option.title}</Text>
                      <Text style={styles.publishDescription}>
                        {option.description}
                      </Text>
                    </View>
                    <Ionicons
                      color={selected ? colors.accent : colors.border}
                      name={selected ? 'radio-button-on' : 'radio-button-off'}
                      size={21}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <View style={styles.actions}>
          {step > 0 ? (
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              onPress={() => changeStep(step - 1)}
              style={styles.secondaryButton}
            >
              <Ionicons name="arrow-back" color={colors.text} size={18} />
              <Text style={styles.secondaryButtonText}>Voltar</Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={step === STEPS.length - 1 ? handleSubmit : handleNext}
            style={[styles.primaryButton, saving && styles.buttonDisabled]}
          >
            {saving ? (
              <View style={styles.savingContent}>
                <ActivityIndicator color={colors.white} />
                <Text style={styles.primaryButtonText}>
                  {uploadingImage ? 'Enviando imagem...' : 'Salvando...'}
                </Text>
              </View>
            ) : (
              <>
                <Text style={styles.primaryButtonText}>
                  {step === STEPS.length - 1
                    ? editingDrink
                      ? 'Salvar alterações'
                      : 'Cadastrar drink'
                    : 'Continuar'}
                </Text>
                <Ionicons
                  color={colors.white}
                  name={step === STEPS.length - 1 ? 'checkmark' : 'arrow-forward'}
                  size={19}
                />
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: layout.screen,
  content: { ...layout.content, paddingBottom: 48, gap: spacing.lg },
  hero: layout.hero,
  eyebrow: typography.eyebrow,
  title: typography.screenTitle,
  description: typography.screenDescription,
  steps: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  stepItem: { flex: 1, alignItems: 'center', gap: 6 },
  stepDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepDotActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepNumber: { color: colors.textFaint, fontSize: 12, fontWeight: '800' },
  stepNumberActive: { color: colors.white },
  stepLabel: { color: colors.textFaint, fontSize: 11, fontWeight: '700' },
  stepLabelActive: { color: colors.text },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#351923',
    borderWidth: 1,
    borderColor: '#713247',
  },
  errorText: { flex: 1, color: '#FCA5A5', fontSize: 13, lineHeight: 19 },
  section: {
    ...layout.card,
    padding: spacing.lg,
  },
  sectionTitle: typography.sectionTitle,
  sectionDescription: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 5, marginBottom: 20 },
  fieldGroup: { marginBottom: 16 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  label: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: 7 },
  required: { color: colors.accentSoft, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  optional: { color: colors.textFaint, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  fieldHint: { color: colors.textFaint, fontSize: 11, lineHeight: 16, marginBottom: 8 },
  input: {
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  multilineInput: { minHeight: 108, paddingTop: 13, paddingBottom: 13 },
  characterCount: { color: colors.textFaint, fontSize: 10, textAlign: 'right', marginTop: -12, marginBottom: 14 },
  imageActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  imageActionButton: { flex: 1, minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 15, backgroundColor: colors.backgroundElevated, borderWidth: 1, borderColor: colors.accent },
  imageActionText: { color: colors.accentSoft, fontSize: 12, fontWeight: '800' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 14 },
  divider: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { color: colors.textFaint, fontSize: 10, fontWeight: '700' },
  imagePreviewCard: { overflow: 'hidden', borderRadius: 18, marginBottom: 18, backgroundColor: colors.backgroundElevated, borderWidth: 1, borderColor: colors.border },
  imagePreview: { width: '100%', height: 180, backgroundColor: colors.inputBackground },
  imagePreviewFooter: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 },
  imagePreviewCopy: { flex: 1 },
  imagePreviewTitle: { color: colors.text, fontSize: 12, fontWeight: '800' },
  imagePreviewMeta: { color: colors.textFaint, fontSize: 10, lineHeight: 15, marginTop: 2 },
  removeImageButton: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#351923' },
  loader: { marginVertical: 18 },
  emptyHint: { color: colors.textMuted, fontSize: 13, lineHeight: 19, paddingVertical: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 13, paddingVertical: 10, borderRadius: 999, backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  chipTextActive: { color: colors.white },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, paddingTop: 4 },
  switchCopy: { flex: 1 },
  ingredientCard: { padding: 14, borderRadius: 18, backgroundColor: colors.backgroundElevated, borderWidth: 1, borderColor: colors.border, marginBottom: 12, gap: 10 },
  ingredientHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ingredientTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  ingredientIndex: { width: 25, height: 25, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryDeep },
  ingredientIndexText: { color: colors.text, fontSize: 11, fontWeight: '800' },
  ingredientTitle: { color: colors.text, fontSize: 14, fontWeight: '800' },
  removeButton: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#351923' },
  measureRow: { flexDirection: 'row', gap: 10 },
  measureInput: { flex: 1 },
  roleLabel: { color: colors.textFaint, fontSize: 11, fontWeight: '700', marginTop: 2 },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  roleChip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.surfaceSoft },
  roleChipActive: { backgroundColor: colors.primaryDeep, borderWidth: 1, borderColor: colors.primary },
  roleText: { color: colors.textMuted, fontSize: 10, fontWeight: '700' },
  roleTextActive: { color: colors.text },
  addButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 15, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.accent, marginBottom: 20 },
  addButtonText: { color: colors.accentSoft, fontSize: 13, fontWeight: '800' },
  summaryCard: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 15, borderRadius: 18, backgroundColor: colors.backgroundElevated, marginBottom: 18 },
  summaryIcon: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryDeep },
  summaryCopy: { flex: 1, gap: 3 },
  summaryName: { color: colors.text, fontSize: 17, fontWeight: '800' },
  summaryMeta: { color: colors.textMuted, fontSize: 12 },
  publishOptions: { gap: 10 },
  publishOption: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, borderRadius: 17, backgroundColor: colors.backgroundElevated, borderWidth: 1, borderColor: colors.border },
  publishOptionActive: { borderColor: colors.accent, backgroundColor: '#20294A' },
  publishCopy: { flex: 1 },
  publishTitle: { color: colors.text, fontSize: 14, fontWeight: '800', marginBottom: 3 },
  publishDescription: { color: colors.textMuted, fontSize: 11, lineHeight: 16 },
  actions: { flexDirection: 'row', gap: 10 },
  primaryButton: { flex: 1, minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, backgroundColor: colors.primary },
  primaryButtonText: { color: colors.white, fontSize: 14, fontWeight: '800' },
  savingContent: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  secondaryButton: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 18, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  secondaryButtonText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  buttonDisabled: { opacity: 0.6 },
});
