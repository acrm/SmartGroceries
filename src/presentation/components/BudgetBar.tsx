import { useStore } from '../../application/store';

export const BudgetBar = () => {
  const store = useStore();
  const budget = store.settings.defaultBudget;
  const setBudget = store.setBudget;

  // Spent: already-picked items with actual price
  const spent = store.preparedItems
    .filter(i => i.picked)
    .reduce((acc, i) => acc + (i.actualUnitPrice ?? 0) * i.qty, 0);

  // In-zone: unpicked items that fit within remaining budget (greedy top-to-bottom)
  let remaining = budget - spent;
  let inZoneTotal = 0;
  let noPriceCount = 0;

  store.preparedItems.filter(i => !i.picked).forEach(item => {
    const price = item.actualUnitPrice ?? item.estimatedUnitPrice;
    if (price === null) noPriceCount++;
    const cost = (price ?? 0) * item.qty;
    if (cost <= remaining) {
      remaining -= cost;
      inZoneTotal += cost;
    }
  });

  return (
    <div className="budget-bar">
      <div className="budget-bar-inner">
        <span className="budget-label">
          Бюджет:&nbsp;
          <input
            className="field field-sm budget-input"
            type="number"
            value={budget}
            onChange={e => setBudget(parseFloat(e.target.value) || 0)}
          />
          &nbsp;RSD
        </span>
        {spent > 0 && <span className="budget-stat">Куплено: {spent} RSD</span>}
        <span className="budget-stat">В зоне: {inZoneTotal} RSD</span>
        <span
          className="budget-stat"
          style={{ color: remaining < 0 ? '#dc2626' : '#059669', fontWeight: 'bold' }}
        >
          Остаток: {remaining} RSD{remaining < 0 ? ' (перебор)' : ''}
        </span>
        {noPriceCount > 0 && (
          <span className="budget-stat" style={{ color: '#ea580c' }}>
            Без цены: {noPriceCount} шт.
          </span>
        )}
      </div>
    </div>
  );
};
