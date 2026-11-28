import { useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { errorMessage } from '../api';
import { useAuth } from '../AuthContext';

// Couleurs de l'app livreur (bleu)
const PRIMARY = '#2563eb';
const SOFT = '#dbeafe';
const TEXT = '#1f2937';
const MUTED = '#6b7280';
const BORDER = '#e5e7eb';
const BG = '#f8fafc';
const DANGER = '#dc2626';

const PHONE_RE = /^\+?[0-9 ]{8,18}$/;

function initials(name) {
  return (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

function InfoRow({ icon, label, value, action }) {
  return (
    <View style={s.infoRow}>
      <View style={s.iconCircle}>
        <Ionicons name={icon} size={18} color={PRIMARY} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.infoLabel}>{label}</Text>
        <Text style={s.infoValue}>{value}</Text>
      </View>
      {action}
    </View>
  );
}

export default function ProfileScreen() {
  const { user, logout, updateProfile } = useAuth();
  const insets = useSafeAreaInsets();

  const [editing, setEditing] = useState(false);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function confirmLogout() {
    Alert.alert('Se déconnecter ?', 'Tu devras te reconnecter pour voir les commandes.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: () => logout() },
    ]);
  }

  function openEdit() {
    setPhone(user.phone);
    setError('');
    setEditing(true);
  }

  function closeEdit() {
    if (!saving) setEditing(false);
  }

  async function save() {
    setError('');
    const newPhone = phone.trim();

    if (!PHONE_RE.test(newPhone)) return setError('Téléphone invalide (chiffres uniquement, 8 minimum)');
    if (newPhone === user.phone) return setError('Aucune modification');

    setSaving(true);
    try {
      await updateProfile({ phone: newPhone });
      setEditing(false);
      Alert.alert('Enregistré', 'Ton numéro a été mis à jour.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={s.container} showsVerticalScrollIndicator={false}>
        <View style={s.hero}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{initials(user.full_name)}</Text>
          </View>
          <Text style={s.name}>{user.full_name}</Text>
          <Text style={s.role}>Livreur</Text>
        </View>

        <View style={s.box}>
          <InfoRow icon="mail-outline" label="Email" value={user.email} />
          <View style={s.separator} />
          <InfoRow
            icon="call-outline"
            label="Téléphone"
            value={user.phone}
            action={
              <Pressable style={s.editBtn} onPress={openEdit} hitSlop={8}>
                <Ionicons name="create-outline" size={16} color={PRIMARY} />
                <Text style={s.editText}>Modifier</Text>
              </Pressable>
            }
          />
        </View>

        <Text style={s.hint}>
          Ton numéro est visible par les clients dont tu livres la commande et par les restaurants.
        </Text>

        <Pressable style={s.logout} onPress={confirmLogout}>
          <Ionicons name="log-out-outline" size={20} color={DANGER} />
          <Text style={s.logoutText}>Se déconnecter</Text>
        </Pressable>
      </ScrollView>

      {/* Fenêtre de modification du téléphone */}
      <Modal visible={editing} animationType="slide" transparent onRequestClose={closeEdit}>
        <KeyboardAvoidingView style={s.modalWrap} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable style={s.backdrop} onPress={closeEdit} />

          <View style={[s.sheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={s.sheetHead}>
              <Text style={s.sheetTitle}>Modifier mon téléphone</Text>
              <Pressable onPress={closeEdit} hitSlop={10}>
                <Ionicons name="close" size={24} color={MUTED} />
              </Pressable>
            </View>

            {error ? <Text style={s.error}>{error}</Text> : null}

            <Text style={s.fieldLabel}>Téléphone</Text>
            <TextInput
              style={s.input}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="Ex : 22 123 456"
              placeholderTextColor="#9ca3af"
              autoFocus
            />

            <View style={s.actions}>
              <Pressable style={[s.btn, s.btnGhost]} onPress={closeEdit} disabled={saving}>
                <Text style={s.btnGhostText}>Annuler</Text>
              </Pressable>
              <Pressable style={[s.btn, s.btnPrimary, saving && { opacity: 0.6 }]} onPress={save} disabled={saving}>
                <Text style={s.btnPrimaryText}>{saving ? 'Enregistrement...' : 'Enregistrer'}</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  container: { padding: 16, gap: 14, paddingBottom: 32 },

  hero: {
    backgroundColor: '#fff', borderRadius: 20, padding: 22, alignItems: 'center',
    borderWidth: 1, borderColor: BORDER,
  },
  avatar: {
    width: 84, height: 84, borderRadius: 42, backgroundColor: PRIMARY,
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  avatarText: { color: '#fff', fontSize: 30, fontWeight: '800' },
  name: { fontSize: 21, fontWeight: '800', color: TEXT },
  role: {
    marginTop: 8, color: PRIMARY, backgroundColor: SOFT, fontWeight: '700', fontSize: 12,
    paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, overflow: 'hidden',
  },

  box: { backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: BORDER },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconCircle: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: SOFT,
    alignItems: 'center', justifyContent: 'center',
  },
  infoLabel: { color: MUTED, fontSize: 12 },
  infoValue: { color: TEXT, fontSize: 15, fontWeight: '600' },
  separator: { height: 1, backgroundColor: BORDER, marginVertical: 12 },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  editText: { color: PRIMARY, fontWeight: '700', fontSize: 14 },
  hint: { color: MUTED, fontSize: 12, paddingHorizontal: 4 },

  logout: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#fecaca',
  },
  logoutText: { color: DANGER, fontWeight: '700', fontSize: 16 },

  modalWrap: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, gap: 8,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: TEXT },
  fieldLabel: { color: MUTED, fontSize: 13, fontWeight: '600', marginTop: 6 },
  input: {
    borderWidth: 1, borderColor: BORDER, backgroundColor: '#fff', borderRadius: 12,
    padding: 14, fontSize: 16, color: TEXT,
  },
  error: { backgroundColor: '#fee2e2', color: '#991b1b', padding: 10, borderRadius: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  btn: { flex: 1, padding: 15, borderRadius: 12, alignItems: 'center' },
  btnGhost: { backgroundColor: BORDER },
  btnGhostText: { color: TEXT, fontWeight: '600', fontSize: 16 },
  btnPrimary: { backgroundColor: PRIMARY },
  btnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});