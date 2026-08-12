import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchPreparationHistory,
  loadLocalPreparationHistory,
  saveLocalPreparationHistory,
} from '../services/preparationsApi';
import { colors } from '../theme/colors';

const placeholderImage = require('../assets/placeholder.png');

export default function PreparationHistoryScreen() {
  const { accessToken, user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        let nextItems = await loadLocalPreparationHistory(user.id);
        if (!user.isGuest && accessToken) {
          try {
            const payload = await fetchPreparationHistory(accessToken);
            nextItems = payload.items ?? [];
            await saveLocalPreparationHistory(user.id, nextItems);
          } catch (_error) {
            setMessage('Exibindo o histórico salvo neste aparelho.');
          }
        }
        if (active) {
          setItems(nextItems);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [accessToken, user]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      style={styles.container}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <>
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>Diário de coquetelaria</Text>
            <Text style={styles.title}>Histórico de preparos</Text>
            <Text style={styles.description}>
              Relembre avaliações e ajustes para aperfeiçoar a próxima rodada.
            </Text>
          </View>
          {message ? <Text style={styles.message}>{message}</Text> : null}
        </>
      }
      ListEmptyComponent={
        <Text style={styles.empty}>
          Conclua um preparo guiado para começar seu histórico.
        </Text>
      }
      renderItem={({ item }) => (
        <View style={styles.item}>
          <Image
            cachePolicy="memory-disk"
            contentFit="cover"
            source={item.drink.imageUrl || placeholderImage}
            style={styles.image}
          />
          <View style={styles.info}>
            <Text style={styles.name}>{item.drink.name}</Text>
            <Text style={styles.date}>
              {new Date(item.completedAt).toLocaleDateString('pt-BR')}
            </Text>
            {item.rating ? (
              <View style={styles.stars}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <Ionicons
                    color={colors.accent}
                    key={value}
                    name={value <= item.rating ? 'star' : 'star-outline'}
                    size={14}
                  />
                ))}
              </View>
            ) : null}
            {item.notes ? <Text style={styles.notes}>{item.notes}</Text> : null}
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32, gap: 11 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  hero: { padding: 22, marginBottom: 10, borderRadius: 24, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.backgroundElevated },
  eyebrow: { color: colors.accentSoft, fontSize: 12, textTransform: 'uppercase' },
  title: { color: colors.text, fontSize: 27, fontWeight: '800', marginTop: 8 },
  description: { color: colors.textMuted, lineHeight: 21, marginTop: 8 },
  message: { color: colors.textMuted, fontSize: 13 },
  empty: { color: colors.textMuted, textAlign: 'center', padding: 26 },
  item: { flexDirection: 'row', gap: 13, padding: 14, borderRadius: 19, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  image: { width: 64, height: 64, borderRadius: 18, backgroundColor: colors.surfaceSoft },
  info: { flex: 1 },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  date: { color: colors.textFaint, fontSize: 12, marginTop: 3 },
  stars: { flexDirection: 'row', gap: 3, marginTop: 7 },
  notes: { color: colors.textMuted, fontSize: 12, lineHeight: 17, marginTop: 7 },
});
