import { useStore, useBudgetSummary } from '../../application/store';

export const BudgetBar = () => {
  const store = useStore();
  const { budget, spent, remaining, inZoneTotal, noPriceCount } = useBudgetSummary();
  const setBudget = store.setBudget;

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
