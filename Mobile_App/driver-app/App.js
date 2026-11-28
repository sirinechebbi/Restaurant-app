import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useAuth } from './src/AuthContext';
import { colors } from './src/ui';
import LoginScreen from './src/screens/LoginScreen';
import AvailableScreen from './src/screens/AvailableScreen';
import MyDeliveriesScreen from './src/screens/MyDeliveriesScreen';
import DeliveryDetailScreen from './src/screens/DeliveryDetailScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const tabIcon = (name) => ({ color, size }) => <Ionicons name={name} color={color} size={size} />;

function Home() {
  return (
    <Tabs.Navigator screenOptions={{ tabBarActiveTintColor: colors.primary }}>
      <Tabs.Screen name="Available" component={AvailableScreen}
                   options={{ title: 'Disponibles', tabBarIcon: tabIcon('notifications-outline') }} />
      <Tabs.Screen name="MyDeliveries" component={MyDeliveriesScreen}
                   options={{ title: 'Mes livraisons', tabBarIcon: tabIcon('bicycle-outline') }} />
      <Tabs.Screen name="Profile" component={ProfileScreen}
                   options={{ title: 'Profil', tabBarIcon: tabIcon('person-outline') }} />
    </Tabs.Navigator>
  );
}

function Root() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator>
      {user ? (
        <>
          <Stack.Screen name="Home" component={Home} options={{ headerShown: false }} />
          <Stack.Screen name="DeliveryDetail" component={DeliveryDetailScreen} options={{ title: 'Livraison' }} />
        </>
      ) : (
        <>
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ title: 'Mot de passe oublié' }} />
    </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <Root />
        </NavigationContainer>
        <StatusBar style="auto" />
      </AuthProvider>
    </SafeAreaProvider>
  );
}