import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from '../web/react-native';
import { useFocusEffect } from '../web/navigation';
import { Ionicons } from '../web/Ionicons';
import { getTransactions } from '../db/database';
import { useTheme } from '../context/ThemeContext';
import TransactionRow from '../components/TransactionRow';
import { exportTransactionsCSV } from '../utils/backup';

export default function LedgerScreen({ navigation }) {
  const { theme } = useTheme();
  const [transactions, setTransactions] = useState([]);
  const [filterType, setFilterType] = useState('all');

  const load = useCallback(async () => {
    const txs = await getTransactions({ excludeLoans: true });
    setTransactions(txs);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = transactions.filter((t) => {
    if (filterType === 'all') return true;
    if (filterType === 'transfer') return !!t.is_transfer;
    return !t.is_transfer && t.type === filterType;
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <View style={styles.filterRow}>
          {['all', 'expense', 'income', 'transfer'].map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, { backgroundColor: theme.cardAlt }, filterType === f && { backgroundColor: theme.primary }]}
              onPress={() => setFilterType(f)}
            >
              <Text style={[styles.filterText, { color: theme.textDim }, filterType === f && { color: '#fff' }]}>
                {f === 'all' ? 'All' : f === 'expense' ? 'Expenses' : f === 'income' ? 'Income' : 'Transfers'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity onPress={() => exportTransactionsCSV(transactions)} style={{ marginRight: 10 }}>
          <Ionicons name="share-outline" size={24} color={theme.primary} />
        </TouchableOpacity>
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <TransactionRow
            item={item}
            onPress={(t) => navigation.navigate('AddTransaction', { editId: t.id })}
            onDeleted={load}
          />
        )}
        ListEmptyComponent={<Text style={[styles.emptyText, { color: theme.textDim }]}>No transactions found.</Text>}
        contentContainerStyle={{ paddingBottom: 110 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, marginTop: 40, // marginTop added for safe area since header is hidden
  },
  filterRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', flexShrink: 1 },
  filterChip: { paddingVertical: 7, paddingHorizontal: 16, borderRadius: 18 },
  filterText: { fontSize: 13, fontWeight: '700' },
  emptyText: { textAlign: 'center', marginTop: 40 },
});