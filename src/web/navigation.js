import { useEffect } from 'react';

// Re-runs whenever the passed effect changes (e.g. when the selected month
// changes and `load` is recreated). Previously this only ran once on mount,
// which is why Reports/Budgets never reacted to the month selector.
export function useFocusEffect(effect) {
  useEffect(effect, [effect]);
}