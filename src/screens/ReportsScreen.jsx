import React, { useCallback, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity } from '../web/react-native';
import { useFocusEffect } from '../web/navigation';
import { PieChart, LineChart, BarChart } from '../web/charts';
import { Ionicons } from '../web/Ionicons';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import {
  getIncomeVsExpense, getExpenseByCategory, getCashFlowByMonth, getAccountContribution,
} from '../db/database';
import { formatMoney, currentMonth, monthLabel, addMonths } from '../utils/format';

function SectionTitle({ icon, color, children }) {
  return (
    <View style={styles.sectionTitleRow}>
      <Ionicons name={icon} size={17} color={color} />
      <Text style={[styles.sectionTitle, { color }]}>{children}</Text>
    </View>
  );
}

export default function ReportsScreen() {
  const { currency, decimals } = useApp();
  const { theme } = useTheme();
  const [month, setMonth] = useState(currentMonth());
  const [incomeExpense, setIncomeExpense] = useState({ income: 0, expense: 0 });
  const [byCategory, setByCategory] = useState([]);
  const [cashFlow, setCashFlow] = useState([]);
  const [accountContribution, setAccountContribution] = useState([]);
  // Measured width of the content area, so charts fit next to the sidebar on any screen.
  const [contentWidth, setContentWidth] = useState(Dimensions.get('window').width - 100);
  const reqRef = useRef(0);

  const chartWidth = Math.max(240, Math.min(Math.floor(contentWidth) - 2, 900));

  const load = useCallback(async () => {
    const id = ++reqRef.current;
    const [ie, cats, flow, accts] = await Promise.all([
      getIncomeVsExpense(month),
      getExpenseByCategory(month),
      getCashFlowByMonth(month, 6),
      getAccountContribution(),
    ]);
    if (id !== reqRef.current) return; // ignore results from a month we've already left
    setIncomeExpense(ie);
    setByCategory(cats);
    setCashFlow(flow);
    setAccountContribution(accts);
  }, [month]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const shiftMonth = (delta) => setMonth((m) => addMonths(m, delta));

  const pieData = byCategory.map((c) => ({
    name: c.name,
    population: c.total,
    color: c.color,
    legendFontColor: theme.text,
    legendFontSize: 12,
  }));

  const hexToRgb = (hex) => {
    const h = hex.replace('#', '');
    const bigint = parseInt(h, 16);
    return `${(bigint >> 16) & 255}, ${(bigint >> 8) & 255}, ${bigint & 255}`;
  };

  const chartConfig = {
    backgroundGradientFrom: theme.card,
    backgroundGradientTo: theme.card,
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(${hexToRgb(theme.primary)}, ${opacity})`,
    labelColor: () => theme.text,
    propsForBackgroundLines: { stroke: theme.textFaint },
  };

  const monthsWithData = cashFlow.filter((f) => f.income > 0 || f.expense > 0).length;

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.bg }]} contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
      <View style={styles.monthNav}>
        <TouchableOpacity onPress={() => shiftMonth(-1)} style={[styles.navBtn, { backgroundColor: theme.cardAlt }]}>
          <Ionicons name="chevron-back" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.monthLabel, { color: theme.text }]}>{monthLabel(month)}</Text>
        <TouchableOpacity onPress={() => shiftMonth(1)} style={[styles.navBtn, { backgroundColor: theme.cardAlt }]}>
          <Ionicons name="chevron-forward" size={20} color={theme.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.summaryRow} onLayout={(e) => setContentWidth(e.nativeEvent.layout.width)}>
        <View style={[styles.summaryCard, { backgroundColor: theme.income + '1F', borderColor: theme.income + '55' }]}>
          <View style={styles.summaryLabelRow}>
            <Ionicons name="trending-up-outline" size={14} color={theme.income} />
            <Text style={[styles.summaryLabel, { color: theme.text }]}>Income</Text>
          </View>
          <Text style={[styles.summaryValue, { color: theme.income }]}>{formatMoney(incomeExpense.income, currency, decimals)}</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: theme.expense + '1F', borderColor: theme.expense + '55' }]}>
          <View style={styles.summaryLabelRow}>
            <Ionicons name="trending-down-outline" size={14} color={theme.expense} />
            <Text style={[styles.summaryLabel, { color: theme.text }]}>Expense</Text>
          </View>
          <Text style={[styles.summaryValue, { color: theme.expense }]}>{formatMoney(incomeExpense.expense, currency, decimals)}</Text>
        </View>
      </View>

      <SectionTitle icon="pie-chart-outline" color={theme.text}>Expenses by Category</SectionTitle>
      <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        {pieData.length > 0 ? (
          <PieChart
            data={pieData}
            width={chartWidth}
            height={220}
            chartConfig={chartConfig}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="8"
          />
        ) : (
          <Text style={[styles.emptyText, { color: theme.textDim }]}>No expense data for this month.</Text>
        )}
      </View>

      <SectionTitle icon="trending-up-outline" color={theme.text}>Cash Flow (6 months to {monthLabel(month)})</SectionTitle>
      <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        {monthsWithData > 0 ? (
          <LineChart
            data={{
              labels: cashFlow.map((f) => monthLabel(f.month).split(' ')[0]),
              datasets: [
                { data: cashFlow.map((f) => f.income), color: () => theme.income, strokeWidth: 3 },
                { data: cashFlow.map((f) => f.expense), color: () => theme.expense, strokeWidth: 3 },
              ],
              legend: ['Income', 'Expense'],
            }}
            width={chartWidth}
            height={220}
            chartConfig={chartConfig}
            bezier
            style={{ borderRadius: 12 }}
          />
        ) : (
          <Text style={[styles.emptyText, { color: theme.textDim }]}>No activity in these months.</Text>
        )}
        {monthsWithData === 1 && (
          <Text style={[styles.hintText, { color: theme.textFaint }]}>Only one month of activity in this window so far — the chart fills in as you add more.</Text>
        )}
      </View>

      <SectionTitle icon="business-outline" color={theme.text}>Account Contribution</SectionTitle>
      <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        {accountContribution.length > 0 ? (
          <BarChart
            data={{
              labels: accountContribution.map((a) => a.name),
              datasets: [{ data: accountContribution.map((a) => Math.max(a.balance, 0)) }],
            }}
            width={chartWidth}
            height={220}
            chartConfig={chartConfig}
            fromZero
            style={{ borderRadius: 12 }}
            yAxisLabel={currency}
            yAxisSuffix=""
          />
        ) : (
          <Text style={[styles.emptyText, { color: theme.textDim }]}>No accounts yet.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12 },
  monthNav: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16, marginVertical: 8,
  },
  navBtn: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  monthLabel: { fontSize: 17, fontWeight: '800' },
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  summaryCard: { flex: 1, borderRadius: 18, padding: 16, borderWidth: 1 },
  summaryLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  summaryLabel: { fontSize: 12, fontWeight: '700' },
  summaryValue: { fontSize: 21, fontWeight: '800', marginTop: 6 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 20, marginBottom: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  chartCard: { borderRadius: 20, paddingVertical: 12, alignItems: 'center', borderWidth: 1 },
  emptyText: { textAlign: 'center', paddingVertical: 30 },
  hintText: { textAlign: 'center', fontSize: 11, paddingBottom: 10, paddingHorizontal: 12 },
});