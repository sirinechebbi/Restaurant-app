import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api, { errorMessage } from '../api';
import { StatusBadge, money } from '../orderUtils';
import { ErrorBox, colors } from '../ui';

const ACTIVE = ['ACCEPTED', 'ON_DELIVERY'];

export default function MyDeliveriesScreen({ navigation }) {
  const [orders, setOrders] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/driver/orders/my');
      setOrders(data);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 10000);
      return () => clearInterval(timer);
    }, [load])
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const sections = [
    { title: 'En cours', data: orders.filter((o) => ACTIVE.includes(o.status)) },
    { title: 'Historique', data: orders.filter((o) => !ACTIVE.includes(o.status)) },
  ].filter((section) => section.data.length > 0);

  return (
    <View style={s.container}>
      <ErrorBox message={error} />
      <SectionList
        sections={sections}
        keyExtractor={(o) => o.id}
        stickySectionHeadersEnabled={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={error ? null : <Text style={s.empty}>Tu n'as pas encore de livraison.</Text>}
        renderSectionHeader={({ section }) => <Text style={s.section}>{section.title}</Text>}
        renderItem={({ item }) => (
          <Pressable style={s.card} onPress={() => navigation.navigate('DeliveryDetail', { orderId: item.id })}>
            <View style={s.row}>
              <Text style={s.title}>{item.restaurant?.name}</Text>
              <Text style={s.total}>{money(item.total)}</Text>
            </View>
            <Text style={s.muted}>
              #{item.id} · {item.client?.full_name} · {new Date(item.created_at).toLocaleString('fr-FR')}
            </Text>
            <StatusBadge status={item.status} />
          </Pressable>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  section: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 8, marginBottom: 8 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 6, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text, flex: 1 },
  total: { fontWeight: '700', color: colors.primary },
  muted: { color: colors.muted, fontSize: 12 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40 },
});