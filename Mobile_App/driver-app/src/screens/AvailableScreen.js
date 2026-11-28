import { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api, { errorMessage } from '../api';
import { money } from '../orderUtils';
import { Button, ErrorBox, colors } from '../ui';

export default function AvailableScreen({ navigation }) {
  const [orders, setOrders] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/driver/orders/available');
      setOrders(data);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  // Chargement à l'ouverture, puis toutes les 8 secondes tant que l'écran est visible
  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 8000);
      return () => clearInterval(timer);
    }, [load])
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function confirmAccept(order) {
    const payment =
      order.payment_method === 'CASH'
        ? `Tu devras encaisser ${money(order.total)} auprès du client.`
        : 'Déjà payée en ligne : rien à encaisser.';
    Alert.alert(
      'Accepter cette commande ?',
      `Commande #${order.id} chez ${order.restaurant?.name}.\n${payment}`,
      [
        { text: 'Non', style: 'cancel' },
        { text: 'Accepter', onPress: () => accept(order) },
      ]
    );
  }

  async function accept(order) {
    setError('');
    setBusyId(order.id);
    try {
      await api.put(`/driver/orders/${order.id}/accept`);
      navigation.navigate('DeliveryDetail', { orderId: order.id });
      load();
    } catch (err) {
      if (err.response?.status === 409) {
        // Un autre livreur a été plus rapide (règle RG1)
        Alert.alert('Trop tard', "Cette commande n'est plus disponible : un autre livreur l'a prise ou elle a été annulée.");
        load();
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <View style={s.container}>
      <ErrorBox message={error} />
      <FlatList
        data={orders}
        keyExtractor={(o) => o.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListEmptyComponent={error ? null : <Text style={s.empty}>Aucune commande disponible pour le moment.</Text>}
        renderItem={({ item }) => (
          <View style={s.card}>
            <View style={s.row}>
              <Text style={s.title}>{item.restaurant?.name}</Text>
              <Text style={s.total}>{money(item.total)}</Text>
            </View>
            {item.restaurant?.address ? <Text style={s.muted}>{item.restaurant.address}</Text> : null}
            <Text style={s.muted}>
              Commande #{item.id} · {item.items_count} plat{item.items_count > 1 ? 's' : ''} ·{' '}
              {new Date(item.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </Text>
            <Text style={[s.payment, item.payment_method === 'CASH' ? s.cash : s.online]}>
              {item.payment_method === 'CASH' ? `À encaisser : ${money(item.total)}` : 'Payée en ligne'}
            </Text>
            <Button title="Accepter" onPress={() => confirmAccept(item)} loading={busyId === item.id} />
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 8, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  title: { fontSize: 17, fontWeight: '700', color: colors.text, flex: 1 },
  total: { fontWeight: '700', color: colors.primary },
  muted: { color: colors.muted, fontSize: 13 },
  payment: { alignSelf: 'flex-start', fontSize: 12, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  cash: { backgroundColor: '#fef3c7', color: '#92400e' },
  online: { backgroundColor: '#dcfce7', color: '#166534' },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40 },
});