import { useCallback, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useFocusEffect } from '@react-navigation/native';
import api, { errorMessage } from '../api';
import { StatusBadge, money } from '../orderUtils';
import { Button, ErrorBox, colors } from '../ui';

const NEXT = {
  ACCEPTED: { status: 'ON_DELIVERY', label: "J'ai récupéré la commande" },
  ON_DELIVERY: { status: 'DELIVERED', label: 'Marquer comme livrée' },
};

// Région de la carte qui contient le client et, s'il a des coordonnées, le restaurant
function regionFor(points) {
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.8, 0.01),
    longitudeDelta: Math.max((maxLng - minLng) * 1.8, 0.01),
  };
}

function openNavigation(latitude, longitude) {
  const url = Platform.select({
    ios: `http://maps.apple.com/?daddr=${latitude},${longitude}&dirflg=d`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`,
  });
  Linking.openURL(url);
}

export default function DeliveryDetailScreen({ route }) {
  const { orderId } = route.params;
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/driver/orders/my');
      const found = data.find((o) => o.id === orderId);
      if (found) {
        setOrder(found);
        setError('');
      } else {
        setError('Commande introuvable');
      }
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [orderId]);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 10000);
      return () => clearInterval(timer);
    }, [load])
  );

  async function changeStatus(status) {
    setError('');
    setBusy(true);
    try {
      const { data } = await api.put(`/driver/orders/${orderId}/status`, { status });
      setOrder(data);
    } catch (err) {
      setError(errorMessage(err));
      load();
    } finally {
      setBusy(false);
    }
  }

  function confirmNext() {
    const next = NEXT[order.status];
    if (next.status === 'DELIVERED') {
      const cash = order.payment_method === 'CASH' && order.payment_status !== 'PAID';
      Alert.alert(
        'Confirmer la livraison ?',
        cash ? `Assure-toi d'avoir encaissé ${money(order.total)} auprès du client.` : 'La commande a bien été remise au client.',
        [
          { text: 'Pas encore', style: 'cancel' },
          { text: 'Oui, livrée', onPress: () => changeStatus('DELIVERED') },
        ]
      );
    } else {
      changeStatus(next.status);
    }
  }

  if (!order) {
    return <Text style={{ padding: 24, textAlign: 'center' }}>{error || 'Chargement...'}</Text>;
  }

  const client = { latitude: Number(order.latitude), longitude: Number(order.longitude) };
  const rest = order.restaurant;
  const restaurantPoint =
    rest && rest.latitude != null && rest.longitude != null
      ? { latitude: Number(rest.latitude), longitude: Number(rest.longitude) }
      : null;
  const next = NEXT[order.status];
  const cashToCollect = order.payment_method === 'CASH' && order.payment_status !== 'PAID';

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={s.container}>
      <ErrorBox message={error} />

      <View style={s.card}>
        <View style={s.row}>
          <Text style={s.title}>Commande #{order.id}</Text>
          <StatusBadge status={order.status} />
        </View>
        {order.status === 'CANCELLED' && (
          <Text style={s.cancelled}>Cette commande a été annulée : tu n'as plus rien à faire.</Text>
        )}
        {order.status === 'DELIVERED' && <Text style={s.delivered}>Livraison terminée.</Text>}
      </View>

      <MapView
        style={s.map}
        initialRegion={regionFor(restaurantPoint ? [client, restaurantPoint] : [client])}
      >
        <Marker coordinate={client} title="Client" description={order.client?.full_name} pinColor="red" />
        {restaurantPoint && <Marker coordinate={restaurantPoint} title={rest.name} pinColor="blue" />}
      </MapView>

      <View style={s.card}>
        <Text style={s.section}>Client</Text>
        <Text style={s.item}>{order.client?.full_name}</Text>
        <Text style={s.item}>Téléphone : {order.phone}</Text>
        {order.address_details ? <Text style={s.item}>Adresse : {order.address_details}</Text> : null}
        <Button title="Ouvrir l'itinéraire vers le client" onPress={() => openNavigation(client.latitude, client.longitude)} />
        <Button title={`Appeler ${order.phone}`} onPress={() => Linking.openURL(`tel:${order.phone}`)} secondary />
      </View>

      <View style={s.card}>
        <Text style={s.section}>Restaurant</Text>
        <Text style={s.item}>{rest?.name}</Text>
        {rest?.address ? <Text style={s.item}>{rest.address}</Text> : null}
        {restaurantPoint && (
          <Button title="Itinéraire vers le restaurant" onPress={() => openNavigation(restaurantPoint.latitude, restaurantPoint.longitude)} secondary />
        )}
        {rest?.phone ? <Button title={`Appeler ${rest.phone}`} onPress={() => Linking.openURL(`tel:${rest.phone}`)} secondary /> : null}
      </View>

      <View style={s.card}>
        <Text style={s.section}>Plats</Text>
        {order.items.map((i) => (
          <View style={s.row} key={i.menu_item_id}>
            <Text style={s.item}>{i.quantity} × {i.name}</Text>
            <Text style={s.item}>{money(i.unit_price * i.quantity)}</Text>
          </View>
        ))}
        <View style={[s.row, s.totalRow]}>
          <Text style={s.totalLabel}>Total</Text>
          <Text style={s.totalValue}>{money(order.total)}</Text>
        </View>
        {cashToCollect ? (
          <Text style={s.cash}>À encaisser auprès du client : {money(order.total)}</Text>
        ) : order.payment_method === 'CASH' ? (
          <Text style={s.online}>Espèces encaissées.</Text>
        ) : (
          <Text style={s.online}>Payée en ligne : rien à encaisser.</Text>
        )}
      </View>

      {next && <Button title={next.label} onPress={confirmNext} loading={busy} />}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 40 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 8, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  section: { fontWeight: '700', color: colors.text },
  item: { color: colors.text },
  map: { height: 220, borderRadius: 12 },
  totalRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 },
  totalLabel: { fontWeight: '700' },
  totalValue: { fontWeight: '700', color: colors.primary },
  cash: { backgroundColor: '#fef3c7', color: '#92400e', padding: 10, borderRadius: 8, fontWeight: '600' },
  online: { color: '#166534', fontWeight: '600' },
  cancelled: { color: '#991b1b' },
  delivered: { color: '#166534' },
});