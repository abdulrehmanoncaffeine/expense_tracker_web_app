import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert, Switch, Modal,
} from '../web/react-native';
import { Ionicons } from '../web/Ionicons';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { setSetting, resetAllData } from '../db/database';
import { exportBackupJSON, importBackupJSON } from '../utils/backup';
import { getLearnedMappings, removeLearnedMapping } from '../utils/categorysuggest';

const CURRENCY_OPTIONS = ['$', '₱', '€', '£', '¥', '₹'];

export default function SettingsScreen({ navigation }) {
  // Added 'categories' here so we can map the saved IDs back to category names
  const { currency, refresh, categories } = useApp();
  const { theme, isDark, toggleTheme } = useTheme();
  const [busy, setBusy] = useState(false);

  // State for Smart Suggestions Modal
  const [showLearnedModal, setShowLearnedModal] = useState(false);
  const [learnedData, setLearnedData] = useState({});

  const setCurrency = async (val) => {
    await setSetting('currency', val);
    refresh();
  };

  const doExport = async () => {
    setBusy(true);
    try {
      await exportBackupJSON();
    } catch (e) {
      Alert.alert('Export failed', String(e.message || e));
    }
    setBusy(false);
  };

  const doImport = async () => {
    Alert.alert('Restore backup', 'This will replace ALL current data with the backup file. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Restore',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            const data = await importBackupJSON();
            if (data) {
              refresh();
              Alert.alert('Restore complete', 'Your data has been restored.');
            }
          } catch (e) {
            Alert.alert('Restore failed', String(e.message || e));
          }
          setBusy(false);
        },
      },
    ]);
  };

  const doReset = async () => {
    Alert.alert('Reset All Data', 'This will permanently delete ALL your transactions, accounts, categories, budgets and settings. The app will be restored to factory defaults. This cannot be undone. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset Everything',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await resetAllData();
            refresh();
            Alert.alert('Reset complete', 'All data has been deleted and the app has been reset to factory defaults.');
          } catch (e) {
            Alert.alert('Reset failed', String(e.message || e));
          }
          setBusy(false);
        },
      },
    ]);
  };

  // --- Smart Suggestions Handlers ---
  const openLearnedModal = () => {
    setLearnedData(getLearnedMappings());
    setShowLearnedModal(true);
  };

  const confirmDeleteKeyword = (keyword) => {
    Alert.alert(
      'Forget Word',
      `Are you sure you want to delete "${keyword}"? The app will no longer automatically suggest this category.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive', 
          onPress: () => {
            removeLearnedMapping(keyword);
            setLearnedData(getLearnedMappings()); // Refresh the list instantly
          } 
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView style={[styles.container, { backgroundColor: theme.bg }]} contentContainerStyle={{ padding: 16, paddingBottom: 110 }}>
        <Text style={{ fontSize: 28, fontWeight: '800', color: theme.text, marginBottom: 24, marginTop: 40 }}>
          Settings
        </Text>

        <View style={[styles.row, { backgroundColor: theme.card }]}>
          <View style={[styles.rowIconWrap, { backgroundColor: theme.primary + '26' }]}>
            <Ionicons name={isDark ? 'moon' : 'sunny'} size={20} color={theme.primary} />
          </View>
          <Text style={[styles.rowText, { color: theme.text }]}>Dark Mode</Text>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: theme.border, true: theme.primary }}
            thumbColor="#fff"
          />
        </View>

        <Text style={[styles.sectionTitle, { color: theme.textDim }]}>Manage</Text>
        <TouchableOpacity style={[styles.row, { backgroundColor: theme.card }]} onPress={() => navigation.navigate('Accounts')}>
          <View style={[styles.rowIconWrap, { backgroundColor: theme.income + '26' }]}>
            <Ionicons name="wallet-outline" size={20} color={theme.income} />
          </View>
          <Text style={[styles.rowText, { color: theme.text }]}>Accounts</Text>
          <Ionicons name="chevron-forward" size={18} color={theme.textFaint} />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.row, { backgroundColor: theme.card }]} onPress={() => navigation.navigate('Categories')}>
          <View style={[styles.rowIconWrap, { backgroundColor: theme.expense + '26' }]}>
            <Ionicons name="pricetags-outline" size={20} color={theme.expense} />
          </View>
          <Text style={[styles.rowText, { color: theme.text }]}>Categories</Text>
          <Ionicons name="chevron-forward" size={18} color={theme.textFaint} />
        </TouchableOpacity>
        
        {/* New Smart Suggestions Row */}
        <TouchableOpacity style={[styles.row, { backgroundColor: theme.card }]} onPress={openLearnedModal}>
          <View style={[styles.rowIconWrap, { backgroundColor: theme.warn + '26' }]}>
            <Ionicons name="sparkles-outline" size={20} color={theme.warn} />
          </View>
          <Text style={[styles.rowText, { color: theme.text }]}>Smart Suggestions</Text>
          <Ionicons name="chevron-forward" size={18} color={theme.textFaint} />
        </TouchableOpacity>

        <Text style={[styles.sectionTitle, { color: theme.textDim }]}>Currency Symbol</Text>
        <View style={styles.chipsWrap}>
          {CURRENCY_OPTIONS.map((c) => (
            <TouchableOpacity
              key={c}
              style={[styles.chip, { backgroundColor: theme.cardAlt }, currency === c && { backgroundColor: theme.primary }]}
              onPress={() => setCurrency(c)}
            >
              <Text style={[styles.chipText, { color: theme.text }, currency === c && { color: '#fff' }]}>{c}</Text>
            </TouchableOpacity>
          ))}
          <TextInput
            style={[styles.customInput, { borderColor: theme.border, color: theme.text }]}
            placeholder="Custom"
            placeholderTextColor={theme.textFaint}
            maxLength={3}
            value={CURRENCY_OPTIONS.includes(currency) ? '' : currency}
            onChangeText={setCurrency}
          />
        </View>

        <Text style={[styles.sectionTitle, { color: theme.textDim }]}>Backup & Restore</Text>
        <TouchableOpacity style={[styles.actionRow, { backgroundColor: theme.card }]} onPress={doExport} disabled={busy}>
          <Ionicons name="cloud-upload-outline" size={20} color={theme.primary} />
          <Text style={[styles.actionText, { color: theme.primary }]}>Export Backup (JSON)</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionRow, { backgroundColor: theme.card }]} onPress={doImport} disabled={busy}>
          <Ionicons name="cloud-download-outline" size={20} color={theme.expense} />
          <Text style={[styles.actionText, { color: theme.expense }]}>Restore from Backup</Text>
        </TouchableOpacity>

        <Text style={[styles.sectionTitle, { color: theme.textDim }]}>Danger Zone</Text>
        <TouchableOpacity style={[styles.actionRow, { backgroundColor: theme.card }]} onPress={doReset} disabled={busy}>
          <Ionicons name="trash-outline" size={20} color={theme.expense} />
          <Text style={[styles.actionText, { color: theme.expense }]}>Reset All Data</Text>
        </TouchableOpacity>

        <Text style={[styles.footerNote, { color: theme.textFaint }]}>
          All data is stored locally on this device only. Export regularly to avoid data loss.
        </Text>
      </ScrollView>

      {/* Smart Suggestions Modal */}
      <Modal
        visible={showLearnedModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLearnedModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Learned Words</Text>
              <TouchableOpacity onPress={() => setShowLearnedModal(false)}>
                <Ionicons name="close" size={24} color={theme.textDim} />
              </TouchableOpacity>
            </View>
            
            <Text style={{ color: theme.textDim, fontSize: 13, marginBottom: 16 }}>
              Words the app has learned from your past transactions. <Text style={{fontWeight: '700'}}>Long-press</Text> a word to delete it.
            </Text>

            <ScrollView style={{ maxHeight: 350 }}>
              {Object.keys(learnedData).length === 0 ? (
                <Text style={{ color: theme.textFaint, textAlign: 'center', marginVertical: 30 }}>
                  No words learned yet.
                </Text>
              ) : (
                Object.entries(learnedData).map(([keyword, catId]) => {
                  const categoryName = categories.find(c => c.id === catId)?.name || 'Unknown Category';
                  return (
                    <TouchableOpacity 
                      key={keyword}
                      style={[styles.learnedItem, { backgroundColor: theme.cardAlt }]}
                      onLongPress={() => confirmDeleteKeyword(keyword)}
                      delayLongPress={300}
                      activeOpacity={0.7}
                    >
                      <View>
                        <Text style={{ color: theme.text, fontWeight: '700', fontSize: 15 }}>"{keyword}"</Text>
                        <Text style={{ color: theme.primary, fontSize: 12, marginTop: 2 }}>→ {categoryName}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  sectionTitle: { fontSize: 13, fontWeight: '800', marginTop: 22, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, borderRadius: 16, marginBottom: 8,
  },
  rowIconWrap: { width: 38, height: 38, borderRadius: 13, justifyContent: 'center', alignItems: 'center' },
  rowText: { flex: 1, fontSize: 15, fontWeight: '700' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: { paddingVertical: 9, paddingHorizontal: 18, borderRadius: 20 },
  chipText: { fontSize: 15, fontWeight: '700' },
  customInput: {
    borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, width: 90, fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, borderRadius: 16, marginBottom: 8,
  },
  actionText: { fontSize: 15, fontWeight: '700' },
  footerNote: { fontSize: 12, textAlign: 'center', marginTop: 24, lineHeight: 18 },
  
  // Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalBox: { borderRadius: 22, padding: 20, maxHeight: '80%' },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  learnedItem: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: 14, 
    borderRadius: 14, 
    marginBottom: 8 
  },
});