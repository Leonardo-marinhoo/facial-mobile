import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types';
import { useAuth } from '../auth/AuthContext';
import { LoginScreen } from '../screens/LoginScreen';
import { SetupScreen } from '../screens/SetupScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { ClockScreen } from '../screens/ClockScreen';
import { EmployeesScreen } from '../screens/EmployeesScreen';
import { EmployeeCreateScreen } from '../screens/EmployeeCreateScreen';
import { FaceEnrollScreen } from '../screens/FaceEnrollScreen';
import { EmployeeDetailScreen } from '../screens/EmployeeDetailScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { colors } from '../theme';
const Stack = createNativeStackNavigator<RootStackParamList>();
export function AppNavigator() {
  const { user, device } = useAuth();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      {!user ? (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
      ) : device?.needs_setup ? (
        <Stack.Screen
          name="Setup"
          component={SetupScreen}
          options={{ title: 'Configurar aparelho' }}
        />
      ) : (
        <>
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{ title: 'Facial Point' }}
          />
          <Stack.Screen
            name="Clock"
            component={ClockScreen}
            options={{ title: 'Registrar ponto', headerShown: false }}
          />
          <Stack.Screen
            name="Employees"
            component={EmployeesScreen}
            options={{ title: 'Funcionários' }}
          />
          <Stack.Screen
            name="EmployeeCreate"
            component={EmployeeCreateScreen}
            options={{ title: 'Novo funcionário' }}
          />
          <Stack.Screen
            name="EmployeeDetail"
            component={EmployeeDetailScreen}
            options={{ title: 'Funcionário' }}
          />
          <Stack.Screen
            name="FaceEnroll"
            component={FaceEnrollScreen}
            options={{ title: 'Cadastro facial' }}
          />
          <Stack.Screen
            name="Reports"
            component={ReportsScreen}
            options={{ title: 'Relatório' }}
          />
          <Stack.Screen
            name="Settings"
            component={SettingsScreen}
            options={{ title: 'Aparelho e sincronização' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
