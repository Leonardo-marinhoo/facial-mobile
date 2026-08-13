import NetInfo from '@react-native-community/netinfo';
import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {api} from '../api/client';
import {useAuth} from '../auth/AuthContext';
import {pending} from '../storage/database';
import {colors} from '../theme';

type Row = {employee: {name: string; position?: {name: string}}; entries: {id: string; type: string; local_occurred_at: string}[]; worked_formatted: string; balance_formatted: string};

export function ReportsScreen() {
  const {device} = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [offline, setOffline] = useState(false);
  const [waiting, setWaiting] = useState(0);
  useEffect(() => {
    pending().then(events => setWaiting(events.length));
    NetInfo.fetch().then(network => {
      setOffline(!network.isConnected);
      if (!network.isConnected) return;
      const day = new Date().toISOString().slice(0, 10);
      const filter = device?.worksite?.id ? `&worksite_id=${device.worksite.id}` : '';
      api<{data: {employees: Row[]}}>(`/tenant/time-clock/daily?date=${day}${filter}`).then(response => setRows(response.data.employees));
    });
  }, [device]);
  return <ScrollView contentContainerStyle={styles.root}>
    <Text style={styles.title}>Pontos de hoje</Text><Text style={styles.subtitle}>{device?.worksite?.name || 'Empresa inteira'}</Text>
    {offline ? <Text style={styles.notice}>Sem internet. Mostrando as batidas pendentes deste aparelho.</Text> : null}
    {waiting > 0 ? <Text style={styles.pending}>{waiting} batida(s) aguardando sincronização</Text> : null}
    {rows.map((row, index) => <View key={`${row.employee.name}-${index}`} style={styles.card}>
      <Text style={styles.name}>{row.employee.name}</Text><Text style={styles.meta}>{row.employee.position?.name}</Text>
      <View style={styles.times}>{row.entries.map(entry => <View key={entry.id} style={styles.pill}><Text style={styles.pillText}>{entry.type === 'entry' ? 'Entrada' : 'Saída'} {new Date(entry.local_occurred_at).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}</Text></View>)}</View>
      <Text style={styles.total}>Trabalhado: {row.worked_formatted} · Saldo: {row.balance_formatted}</Text>
    </View>)}
    {!rows.length && !waiting ? <Text style={styles.empty}>Nenhuma batida registrada hoje.</Text> : null}
  </ScrollView>;
}
const styles = StyleSheet.create({root:{padding:18,gap:12,backgroundColor:colors.background,flexGrow:1},title:{fontSize:27,fontWeight:'900',color:colors.text},subtitle:{color:colors.primary,fontWeight:'700'},notice:{backgroundColor:'#FFF4E4',padding:13,borderRadius:10,color:'#7A4A09'},pending:{backgroundColor:'#EAF5F1',padding:13,borderRadius:10,color:colors.primary,fontWeight:'800'},card:{backgroundColor:'#fff',borderWidth:1,borderColor:colors.border,borderRadius:14,padding:15},name:{fontSize:18,fontWeight:'900',color:colors.text},meta:{color:colors.muted,marginTop:3},times:{flexDirection:'row',flexWrap:'wrap',gap:7,marginVertical:12},pill:{backgroundColor:'#EAF5F1',paddingVertical:7,paddingHorizontal:10,borderRadius:20},pillText:{color:colors.primaryDark,fontWeight:'700'},total:{fontWeight:'700',color:colors.text},empty:{textAlign:'center',color:colors.muted,marginTop:50}});
