import { StyleSheet, Text } from 'react-native';

export const STATUS_LABEL = {
  PENDING: 'En attente',
  ACCEPTED: 'Acceptée par un livreur',
  ON_DELIVERY: 'En livraison',
  DELIVERED: 'Livrée',
  CANCELLED: 'Annulée',
};

const STATUS_COLOR = {
  PENDING: { bg: '#fef3c7', fg: '#92400e' },
  ACCEPTED: { bg: '#dbeafe', fg: '#1e40af' },
  ON_DELIVERY: { bg: '#e0e7ff', fg: '#3730a3' },
  DELIVERED: { bg: '#dcfce7', fg: '#166534' },
  CANCELLED: { bg: '#fee2e2', fg: '#991b1b' },
};

export const money = (n) => `${Number(n).toFixed(2)} DT`;

export function paymentLabel(order) {
  if (order.payment_method === 'CASH') {
    return order.payment_status === 'PAID' ? 'Payée à la livraison' : 'À payer à la livraison';
  }
  return order.payment_status === 'PAID' ? 'Payée en ligne' : 'Paiement en ligne en attente';
}

export function StatusBadge({ status }) {
  const c = STATUS_COLOR[status] || STATUS_COLOR.PENDING;
  return (
    <Text style={[s.badge, { backgroundColor: c.bg, color: c.fg }]}>{STATUS_LABEL[status] || status}</Text>
  );
}

const s = StyleSheet.create({
  badge: { fontSize: 12, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, overflow: 'hidden', alignSelf: 'flex-start' },
});