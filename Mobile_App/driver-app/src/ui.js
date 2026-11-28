import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput } from 'react-native';

export const colors = {
  primary: '#2563eb',
  text: '#1f2937',
  muted: '#6b7280',
  border: '#e5e7eb',
  bg: '#f8fafc',
  danger: '#dc2626',
};

export function Button({ title, onPress, loading, secondary, disabled }) {
  const off = loading || disabled;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      style={[s.button, secondary && s.buttonSecondary, off && { opacity: 0.6 }]}
    >
      {loading ? (
        <ActivityIndicator color={secondary ? colors.text : '#fff'} />
      ) : (
        <Text style={[s.buttonText, secondary && { color: colors.text }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Input(props) {
  return <TextInput placeholderTextColor="#9ca3af" {...props} style={[s.input, props.style]} />;
}

export function ErrorBox({ message }) {
  if (!message) return null;
  return <Text style={s.error}>{message}</Text>;
}

const s = StyleSheet.create({
  button: { backgroundColor: colors.primary, padding: 14, borderRadius: 10, alignItems: 'center' },
  buttonSecondary: { backgroundColor: colors.border },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  input: {
    borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff',
    borderRadius: 10, padding: 12, fontSize: 16, color: colors.text,
  },
  error: { backgroundColor: '#fee2e2', color: '#991b1b', padding: 10, borderRadius: 8, margin: 12 },
});