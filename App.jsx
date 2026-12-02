import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView, ActivityIndicator, useWindowDimensions,
} from './src/web/react-native';
import { AppProvider, useApp } from './src/context/AppContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { Ionicons } from './src/web/Ionicons';
import { formatMoney, monthLabel } from './src/utils/format';

import HomeScreen from './src/screens/HomeScreen';
import LedgerScreen from './src/screens/LedgerScreen';
import ReportsScreen from './src/screens/ReportsScreen';
import BudgetsScreen from './src/screens/BudgetsScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import AddTransactionScreen from './src/screens/AddTransactionScreen';
import AccountsScreen from './src/screens/AccountsScreen';
import CategoriesScreen from './src/screens/CategoriesScreen';
import TransferScreen from './src/screens/TransferScreen';
import SubscriptionsScreen from './src/screens/SubscriptionsScreen';
import OwedScreen from './src/screens/OwedScreen';

const ROOTS = {
  Home: HomeScreen,
  Ledger: LedgerScreen,
  Reports: ReportsScreen,
  Budgets: BudgetsScreen,
  Subscriptions: SubscriptionsScreen,
  Owed: OwedScreen,
  Settings: SettingsScreen,
};
const ROOT_ORDER = Object.keys(ROOTS);
const icons = { Home: 'home-outline', Ledger: 'list-outline', Reports: 'pie-chart-outline', Budgets: 'wallet-outline', Subscriptions: 'repeat-outline', Owed: 'people-outline', Settings: 'settings-outline' };
const CHILDREN = { AddTransaction: AddTransactionScreen, Accounts: AccountsScreen, Categories: CategoriesScreen, Transfer: TransferScreen };
const DEFAULT_STACK = [{ name: 'Home', params: undefined }];

function AppContent() {
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const { ready, dueSubscriptions, showDueDialog, selectedDueIds, confirmSelectedSubscriptions, toggleDueSelection, setShowDueDialog, currency, decimals } = useApp();
  const [stack, setStack] = useState(DEFAULT_STACK);
  const compact = width < 900;

  const current = stack[stack.length - 1];
  const Screen = ROOTS[current.name] || CHILDREN[current.name];
  const currentRoot = ROOTS[current.name] ? current.name : stack[0].name;

  // Keep the in-app navigation stack in sync with real browser history.
  // Without this, a mobile edge-swipe (which the browser treats as its own
  // "go back") has nothing to act on inside a single-page app and either
  // does nothing or exits/blanks the installed PWA. With this, every
  // navigate() push a history entry, and swiping back — or the hardware
  // back button/gesture — fires 'popstate', which we use to pop our stack.
  useEffect(() => {
    window.history.replaceState({ stack: DEFAULT_STACK }, '', window.location.href);
    const onPopState = (event) => {
      const nextStack = event.state?.stack;
      setStack(nextStack && nextStack.length > 0 ? nextStack : DEFAULT_STACK);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigation = useMemo(() => ({
    navigate(name, params) {
      setStack((prev) => {
        const next = ROOTS[name] ? [{ name, params }] : [...prev, { name, params }];
        window.history.pushState({ stack: next }, '', window.location.href);
        return next;
      });
    },
    goBack() {
      // Delegate to the browser so the gesture, the hardware button, and
      // this in-app back arrow all behave identically — popstate above
      // is the single source of truth for what "back" does.
      window.history.back();
    },
  }), []);

  const route = { params: current.params };
  const today = new Date();
  const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

  if (!ready) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.bg }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={{ marginTop: 12, color: theme.textDim, fontWeight: '600' }}>Loading your money…</Text>
      </View>
    );
  }

  return (
    <View style={[styles.app, { backgroundColor: theme.bg }]}>
      <View style={[styles.shell, { backgroundColor: theme.bg }]}>
        <View style={[styles.sidebar, { backgroundColor: theme.tabBarBg, borderRightColor: theme.border }, compact && styles.sidebarCompact]}>
          <View style={styles.brand}>
            <View style={[styles.logo, { backgroundColor: theme.primary }]}><Ionicons name="wallet-outline" size={22} color="#fff" /></View>
            {!compact && <View><Text style={[styles.brandName, { color: theme.text }]}>Expense</Text><Text style={[styles.brandSub, { color: theme.textDim }]}>Tracker</Text></View>}
          </View>
          <ScrollView contentContainerStyle={styles.navList} showsVerticalScrollIndicator={false}>
            {ROOT_ORDER.map((name) => (
              <TouchableOpacity key={name} onPress={() => navigation.navigate(name)} style={[styles.navItem, currentRoot === name && { backgroundColor: theme.primary + '22' }]} activeOpacity={0.8}>
                <Ionicons name={icons[name]} size={20} color={currentRoot === name ? theme.primary : theme.tabInactive} />
                {!compact && <Text style={[styles.navText, { color: currentRoot === name ? theme.primary : theme.textDim }]}>{name}</Text>}
              </TouchableOpacity>
            ))}
          </ScrollView>
          {!compact && <View style={styles.privateNote}><Ionicons name="shield-checkmark-outline" size={16} color={theme.income} /><Text style={[styles.privateText, { color: theme.textFaint }]}>Private · stored on this device</Text></View>}
        </View>

        <View style={styles.main}>
          {stack.length > 1 && (
            <View style={[styles.topbar, { borderBottomColor: theme.border, backgroundColor: theme.card }]}>
              <TouchableOpacity onPress={navigation.goBack} style={[styles.backButton, { backgroundColor: theme.cardAlt }]}>
                <Ionicons name="chevron-back" size={20} color={theme.text} />
              </TouchableOpacity>
              <Text style={[styles.topTitle, { color: theme.text }]}>{current.name === 'AddTransaction' ? 'Transaction' : current.name}</Text>
            </View>
          )}
          <View style={styles.screenWrap}>
            <Screen navigation={navigation} route={route} />
          </View>
        </View>
      </View>

      <Modal visible={showDueDialog} transparent animationType="fade" onRequestClose={() => setShowDueDialog(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <View style={styles.modalTitleRow}>
              <Ionicons name="repeat-outline" size={18} color={theme.text} />
              <Text style={[styles.modalTitle, { color: theme.text }]}>Due Subscriptions</Text>
            </View>
            <Text style={[styles.modalSubtitle, { color: theme.textDim }]}>The following subscriptions are due for {monthLabel(currentMonth)}. Confirm to add them as expenses.</Text>
            <ScrollView style={styles.subscriptionsList}>
              {dueSubscriptions.map((sub) => (
                <TouchableOpacity key={sub.id} style={[styles.subscriptionItem, { backgroundColor: theme.cardAlt, borderColor: selectedDueIds.has(sub.id) ? theme.primary : theme.border }]} onPress={() => toggleDueSelection(sub.id)}>
                  <View style={styles.subscriptionLeft}>
                    <View style={[styles.iconWrap, { backgroundColor: (sub.category_color || theme.primary) + '26' }]}><Ionicons name={sub.category_icon || 'pricetag-outline'} size={18} color={sub.category_color || theme.primary} /></View>
                    <View><Text style={[styles.subscriptionName, { color: theme.text }]}>{sub.name}</Text><Text style={[styles.subscriptionDetails, { color: theme.textDim }]}>Day {sub.billing_day} · {sub.category_name || 'Uncategorized'}</Text></View>
                  </View>
                  <View style={styles.subscriptionRight}><Text style={[styles.subscriptionAmount, { color: theme.expense }]}>{formatMoney(sub.amount, currency, decimals)}</Text><Ionicons name={selectedDueIds.has(sub.id) ? 'checkbox' : 'square-outline'} size={22} color={selectedDueIds.has(sub.id) ? theme.primary : theme.textDim} /></View>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowDueDialog(false)}><Text style={[styles.modalCancelText, { color: theme.textDim }]}>Skip for now</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.modalConfirmBtn, { backgroundColor: theme.primary }]} onPress={confirmSelectedSubscriptions}><Text style={styles.modalConfirmText}>Confirm Selected</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function App() {
  return <AppProvider><ThemeProvider><AppContent /></ThemeProvider></AppProvider>;
}

const styles = StyleSheet.create({
  app: { flex: 1, minHeight: '100vh' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', minHeight: '100vh' },
  shell: { flex: 1, flexDirection: 'row', minHeight: '100vh' },
  sidebar: { width: 245, borderRightWidth: 1, paddingVertical: 22, paddingHorizontal: 14, justifyContent: 'space-between' },
  sidebarCompact: { width: 74, paddingHorizontal: 10 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 8, marginBottom: 18 },
  logo: { width: 42, height: 42, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  brandName: { fontSize: 17, fontWeight: '900', lineHeight: 18 },
  brandSub: { fontSize: 12, fontWeight: '700' },
  navList: { gap: 6, paddingBottom: 12 },
  navItem: { minHeight: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14 },
  navText: { fontSize: 14, fontWeight: '800' },
  privateNote: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 8, paddingTop: 10 },
  privateText: { fontSize: 10, fontWeight: '700' },
  main: { flex: 1, minWidth: 0 },
  screenWrap: { flex: 1, minHeight: 0 },
  topbar: { height: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, borderBottomWidth: 1 },
  backButton: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontSize: 18, fontWeight: '900' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 24 },
  modalBox: { borderRadius: 22, padding: 20, maxWidth: 650, width: '100%', alignSelf: 'center', maxHeight: '82%' },
  modalTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  modalSubtitle: { fontSize: 13, fontWeight: '600', marginBottom: 14 },
  subscriptionsList: { maxHeight: 360, marginBottom: 16 },
  subscriptionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 14, marginBottom: 8, borderWidth: 1.5 },
  subscriptionLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  iconWrap: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  subscriptionName: { fontSize: 14, fontWeight: '700' },
  subscriptionDetails: { fontSize: 12, marginTop: 2 },
  subscriptionRight: { alignItems: 'flex-end', gap: 4 },
  subscriptionAmount: { fontSize: 15, fontWeight: '800' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  modalCancelBtn: { padding: 12, paddingHorizontal: 18 },
  modalCancelText: { fontWeight: '700' },
  modalConfirmBtn: { padding: 12, paddingHorizontal: 20, borderRadius: 12 },
  modalConfirmText: { color: '#fff', fontWeight: '800' },
});