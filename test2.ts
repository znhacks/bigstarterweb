
import { startOfDay, endOfDay, subDays, differenceInDays } from 'date-fns';
const now = new Date('2026-09-10T09:30:00+07:00');
const transactions = [
  { created_at: '2026-09-01T06:36:53.319+00:00', net_amount: 84110, status: 'paid' },
  { created_at: '2026-09-03T02:14:20.419+00:00', net_amount: 84110, status: 'paid' }
];
const locale = 'id';
const groups: any = {};
for (let i = 11; i >= 0; i--) {
  const d = subDays(now, i * 30);
  const monthLabel = d.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', { month: 'short' });
  groups[monthLabel] = 0;
}
transactions.forEach(tx => {
  const txDate = new Date(tx.created_at);
  if (differenceInDays(now, txDate) < 365) {
    const monthLabel = txDate.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', { month: 'short' });
    groups[monthLabel] = (groups[monthLabel] || 0) + tx.net_amount;
  }
});
console.log(JSON.stringify(groups));

