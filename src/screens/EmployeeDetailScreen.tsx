import React, {useCallback, useState} from 'react';
import {Alert, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {api} from '../api/client';
import {colors} from '../theme';
import type {Embedding, Employee, RootStackParamList} from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EmployeeDetail'>;
const poseNames = ['Reto', 'Direita', 'Esquerda', 'Cima', 'Baixo'];

export function EmployeeDetailScreen({route, navigation}: Props) {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [captures, setCaptures] = useState<Embedding[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [employeeResponse, capturesResponse] = await Promise.all([
        api<{data: Employee}>(`/tenant/employees/${route.params.employeeId}`),
        api<{data: Embedding[]}>(`/tenant/employees/${route.params.employeeId}/face-embeddings`),
      ]);
      setEmployee(employeeResponse.data);
      setCaptures(capturesResponse.data);
    } finally {
      setLoading(false);
    }
  }, [route.params.employeeId]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function removeCapture(capture: Embedding) {
    if (!capture.id) return;
    Alert.alert('Remover captura?', `A captura ${capture.slot} poderá ser cadastrada novamente.`, [
      {text: 'Cancelar', style: 'cancel'},
      {text: 'Remover', style: 'destructive', onPress: async () => {
        await api(`/tenant/employees/${route.params.employeeId}/face-embeddings/${capture.id}`, {method: 'DELETE'});
        await load();
      }},
    ]);
  }

  if (loading) return <View style={styles.center}><Text style={styles.muted}>Carregando funcionário…</Text></View>;
  if (!employee) return <View style={styles.center}><Text style={styles.muted}>Funcionário não encontrado.</Text></View>;

  return <ScrollView contentContainerStyle={styles.root}>
    <View style={styles.hero}>
      <View style={styles.avatar}><Text style={styles.initial}>{employee.name[0]}</Text></View>
      <Text style={styles.name}>{employee.name}</Text>
      <Text style={styles.muted}>{employee.position?.name || 'Sem cargo'}</Text>
    </View>

    <Text style={styles.section}>Cadastro facial</Text>
    <Text style={styles.help}>{captures.length} de 5 capturas cadastradas. Fotos com problema podem ser removidas e repetidas.</Text>
    {Array.from({length: 5}, (_, index) => {
      const capture = captures.find(item => item.slot === index + 1);
      return <View key={index} style={styles.capture}>
        <View style={styles.captureInfo}>
          <Text style={styles.captureTitle}>Captura {index + 1} · {poseNames[index]}</Text>
          <Text style={styles.muted}>{capture ? 'Cadastrada' : 'Pendente'}</Text>
        </View>
        {capture ? <>
          <Pressable onPress={() => navigation.navigate('FaceEnroll', {employeeId: employee.id, employeeName: employee.name, slot: index})} style={styles.secondaryButton}>
            <Text style={styles.secondaryText}>Repetir</Text>
          </Pressable>
          <Pressable onPress={() => void removeCapture(capture)} style={styles.removeButton}>
            <Text style={styles.removeText}>Remover</Text>
          </Pressable>
        </> : <Pressable onPress={() => navigation.navigate('FaceEnroll', {employeeId: employee.id, employeeName: employee.name, slot: index})} style={styles.primaryButton}>
          <Text style={styles.primaryText}>Cadastrar</Text>
        </Pressable>}
      </View>;
    })}
  </ScrollView>;
}

const styles = StyleSheet.create({
  root: {padding: 18, backgroundColor: colors.background, gap: 12},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background},
  hero: {alignItems: 'center', paddingVertical: 12},
  avatar: {width: 76, height: 76, borderRadius: 38, backgroundColor: '#DDF0E9', alignItems: 'center', justifyContent: 'center', marginBottom: 10},
  initial: {fontSize: 32, fontWeight: '900', color: colors.primary},
  name: {fontSize: 25, fontWeight: '900', color: colors.text},
  section: {fontSize: 20, fontWeight: '900', color: colors.text, marginTop: 8},
  help: {color: colors.muted, lineHeight: 20},
  muted: {color: colors.muted},
  capture: {minHeight: 72, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 8},
  captureInfo: {flex: 1},
  captureTitle: {fontWeight: '800', color: colors.text},
  primaryButton: {backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 11},
  primaryText: {color: '#fff', fontWeight: '800'},
  secondaryButton: {borderRadius: 10, paddingHorizontal: 10, paddingVertical: 10, backgroundColor: '#EAF6F1'},
  secondaryText: {color: colors.primary, fontWeight: '800'},
  removeButton: {paddingHorizontal: 8, paddingVertical: 10},
  removeText: {color: '#B42318', fontWeight: '800'},
});
