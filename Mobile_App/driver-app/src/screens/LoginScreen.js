import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../AuthContext';
import { errorMessage } from '../api';
import { Button, ErrorBox, Input, colors } from '../ui';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
        <Text style={s.title}>Espace livreur</Text>
        <Text style={s.subtitle}>Connecte-toi avec le compte créé par l'administration</Text>
        <ErrorBox message={error} />
        <View style={s.form}>
          <Input placeholder="Email" value={email} onChangeText={setEmail}
                 autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
          <Input placeholder="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry />
          <Button title="Se connecter" onPress={submit} loading={loading} />
          <Pressable onPress={() => navigation.navigate('ForgotPassword')}>
  <Text style={{ color: colors.primary, textAlign: 'center', marginTop: 4 }}>Mot de passe oublié ?</Text>
</Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  title: { fontSize: 32, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 16, color: colors.muted, marginBottom: 12 },
  form: { gap: 12, marginTop: 8 },
});