import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  initDatabase, getAccounts, getCategories, getSetting,
  getDueSubscriptions, confirmSubscriptionPayment,
} from '../db/database';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currency, setCurrency] = useState('$');
  const [decimals, setDecimals] = useState(2);
  const [refreshCounter, setRefreshCounter] = useState(0);
  const [dueSubscriptions, setDueSubscriptions] = useState([]);
  const [showDueDialog, setShowDueDialog] = useState(false);
  const [selectedDueIds, setSelectedDueIds] = useState(new Set());

  const refresh = useCallback(() => setRefreshCounter((c) => c + 1), []);

  const checkDueSubscriptions = useCallback(async () => {
    const due = await getDueSubscriptions();
    if (due.length > 0) {
      setDueSubscriptions(due);
      setSelectedDueIds(new Set(due.map((s) => s.id)));
      setShowDueDialog(true);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await initDatabase();
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    (async () => {
      const [accs, cats, curr, dec] = await Promise.all([
        getAccounts(),
        getCategories(),
        getSetting('currency'),
        getSetting('decimals'),
      ]);
      setAccounts(accs);
      setCategories(cats);
      setCurrency(curr || '$');
      setDecimals(dec !== null ? parseInt(dec, 10) : 2);
      // Check for due subscriptions once after data loads
      await checkDueSubscriptions();
    })();
  }, [ready, refreshCounter, checkDueSubscriptions]);

  const confirmSelectedSubscriptions = useCallback(async () => {
    const today = new Date();
    const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    
    for (const sub of dueSubscriptions) {
      if (selectedDueIds.has(sub.id)) {
        await confirmSubscriptionPayment(sub.id, currentMonth);
      }
    }
    
    setShowDueDialog(false);
    setDueSubscriptions([]);
    refresh();
  }, [dueSubscriptions, selectedDueIds, refresh]);

  const toggleDueSelection = useCallback((id) => {
    setSelectedDueIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  return (
    <AppContext.Provider value={{
      ready, accounts, categories, currency, decimals, refresh,
      dueSubscriptions, showDueDialog, selectedDueIds,
      confirmSelectedSubscriptions, toggleDueSelection, setShowDueDialog,
    }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}