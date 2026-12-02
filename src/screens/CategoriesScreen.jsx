import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, Alert, ScrollView, Switch,
} from '../web/react-native';
import { useFocusEffect } from '../web/navigation';
import { Ionicons } from '../web/Ionicons';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import {
  getCategories, addCategory, updateCategory, deleteCategory,
} from '../db/database';
import { IconPicker, ColorPicker, ICON_OPTIONS, COLOR_OPTIONS } from '../components/IconColorPicker';

export default function CategoriesScreen() {
  const { refresh } = useApp();
  const { theme } = useTheme();
  const [tab, setTab] = useState('expense');
  const [categories, setCategories] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editType, setEditType] = useState('expense');
  const [name, setName] = useState('');
  const [icon, setIcon] = useState(ICON_OPTIONS[0]);
  const [color, setColor] = useState(COLOR_OPTIONS[0]);
  const [excluded, setExcluded] = useState(false);

  const load = useCallback(async () => {
    setCategories(await getCategories());
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = categories.filter((c) => c.type === tab);
  const isExpenseModal = editId ? editType === 'expense' : tab === 'expense';

  const openAdd = () => {
    setEditId(null); setEditType(tab); setName(''); setIcon(ICON_OPTIONS[0]); setColor(COLOR_OPTIONS[0]);
    setExcluded(false); setModalVisible(true);
  };

  const openEdit = (c) => {
    setEditId(c.id); setEditType(c.type); setName(c.name); setIcon(c.icon); setColor(c.color);
    setExcluded(!!c.exclude_from_budget); setModalVisible(true);
  };

  const closeModal = () => setModalVisible(false);

  const save = async () => {
    if (!name.trim()) { Alert.alert('Name required'); return; }
    if (editId) {
      await updateCategory(editId, name.trim(), icon, color, excluded);
    } else {
      await addCategory(name.trim(), tab, icon, color, excluded);
    }
    setModalVisible(false);
    load();
    refresh();
  };

  const remove = (id) => {
    Alert.alert('Delete category', 'Existing transactions will keep their record but lose this category label. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteCategory(id); load(); refresh(); } },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.tabRow, { backgroundColor: theme.cardAlt }]}>
        <TouchableOpacity style={[styles.tab, tab === 'expense' && { backgroundColor: theme.expense }]} onPress={() => setTab('expense')}>
          <Text style={[styles.tabText, { color: theme.textDim }, tab === 'expense' && styles.tabTextActive]}>Expense</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === 'income' && { backgroundColor: theme.income }]} onPress={() => setTab('income')}>
          <Text style={[styles.tabText, { color: theme.textDim }, tab === 'income' && styles.tabTextActive]}>Income</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 110 }}>
        {filtered.map((c) => (
          <TouchableOpacity key={c.id} style={[styles.card, { backgroundColor: theme.card }]} onPress={() => openEdit(c)} onLongPress={() => remove(c.id)}>
            <View style={[styles.iconWrap, { backgroundColor: c.color + '26' }]}>
              <Ionicons name={c.icon} size={20} color={c.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: theme.text }]}>{c.name}</Text>
              {!!c.exclude_from_budget && (
                <Text style={[styles.badge, { color: theme.warn }]}>Not counted in budgets</Text>
              )}
            </View>
          </TouchableOpacity>
        ))}
        <Text style={[styles.hint, { color: theme.textFaint }]}>Tap to edit, long-press to delete.</Text>
      </ScrollView>
      <TouchableOpacity style={[styles.fab, { backgroundColor: theme.primary }]} onPress={openAdd}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <ScrollView>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {editId ? 'Edit Category' : `New ${tab === 'expense' ? 'Expense' : 'Income'} Category`}
              </Text>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.text }]}
                placeholder="Category name"
                placeholderTextColor={theme.textFaint}
                value={name}
                onChangeText={setName}
              />
              {isExpenseModal && (
                <View style={[styles.switchRow, { backgroundColor: theme.cardAlt }]}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={[styles.switchTitle, { color: theme.text }]}>Don't count in budgets</Text>
                    <Text style={[styles.switchSub, { color: theme.textDim }]}>
                      Spending here is ignored by your monthly budgets but still shows in Reports and the Ledger. Handy for things like family support.
                    </Text>
                  </View>
                  <Switch
                    value={excluded}
                    onValueChange={setExcluded}
                    trackColor={{ false: theme.border, true: theme.primary }}
                    thumbColor="#fff"
                  />
                </View>
              )}
              <Text style={[styles.label, { color: theme.textDim }]}>Icon</Text>
              <IconPicker value={icon} onChange={setIcon} color={color} />
              <Text style={[styles.label, { color: theme.textDim }]}>Color</Text>
              <ColorPicker value={color} onChange={setColor} />
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={closeModal}>
                  <Text style={[styles.cancelText, { color: theme.textDim }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.saveBtn, { backgroundColor: theme.primary }]} onPress={save}>
                  <Text style={styles.saveText}>Save</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabRow: { flexDirection: 'row', margin: 14, borderRadius: 16, padding: 4 },
  tab: { flex: 1, paddingVertical: 11, borderRadius: 13, alignItems: 'center' },
  tabText: { fontWeight: '700' },
  tabTextActive: { color: '#fff' },
  card: {
    borderRadius: 16, padding: 13, marginBottom: 9,
    flexDirection: 'row', alignItems: 'center', gap: 13,
  },
  iconWrap: { width: 42, height: 42, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  name: { fontSize: 14, fontWeight: '700' },
  badge: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  hint: { fontSize: 12, textAlign: 'center', marginTop: 6 },
  fab: {
    position: 'absolute', right: 20, bottom: 90, width: 58, height: 58, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center', elevation: 6,
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalBox: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, maxHeight: '85%' },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 14 },
  input: { borderWidth: 1.5, borderRadius: 14, padding: 13, fontSize: 15, marginBottom: 6, fontWeight: '600' },
  switchRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, marginTop: 8 },
  switchTitle: { fontSize: 14, fontWeight: '800' },
  switchSub: { fontSize: 12, marginTop: 3, lineHeight: 17 },
  label: { fontSize: 13, fontWeight: '700', marginTop: 12 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginTop: 18, marginBottom: 10 },
  cancelBtn: { padding: 10 },
  cancelText: { fontWeight: '700' },
  saveBtn: { padding: 10, paddingHorizontal: 22, borderRadius: 12 },
  saveText: { color: '#fff', fontWeight: '800' },
});