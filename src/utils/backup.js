import { dumpAllData, restoreAllData } from '../db/database';

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportBackupJSON() {
  const data = await dumpAllData();
  const json = JSON.stringify(data, null, 2);
  downloadBlob(json, `expense-tracker-backup-${Date.now()}.json`, 'application/json');
  return `download:expense-tracker-backup-${Date.now()}.json`;
}

export async function exportTransactionsCSV(transactions) {
  if (!transactions || transactions.length === 0) {
    window.alert('No transactions available to export.');
    return null;
  }
  const header = 'id,type,amount,category,account,date,note\n';
  const escape = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const rows = transactions.map((t) => [t.id, t.type, t.amount, escape(t.category_name), escape(t.account_name), t.date, escape(t.note)].join(','));
  const csv = header + rows.join('\n');
  downloadBlob(csv, `expense-tracker-transactions-${Date.now()}.csv`, 'text/csv;charset=utf-8');
  return true;
}

export async function importBackupJSON() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      try {
        const file = input.files?.[0];
        if (!file) return resolve(null);
        const content = await file.text();
        const data = JSON.parse(content);
        await restoreAllData(data);
        resolve(data);
      } catch (e) {
        reject(e);
      }
    };
    input.click();
  });
}
