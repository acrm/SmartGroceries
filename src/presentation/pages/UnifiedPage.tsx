import React, { useState, useEffect } from 'react';
import { useStore } from '../../application/store';
import { formatPriceDisplay, getMaxPrice } from '../../domain/logic';
import {
  DndContext, PointerSensor, closestCorners, DragOverlay,
  useSensor, useSensors, useDroppable,
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical, Trash2, Check, PackageOpen, RotateCcw, Plus,
  ArrowDown, ArrowUp, ShoppingBag, History, ClipboardList,
  ListPlus, ListMinus, Settings, X
} from 'lucide-react';
import type { Unit } from '../../domain/types';

// ─── Helpers ────────────────────────────────────────────────────────────────

function parsePositiveInt(val: string, fallback = 1) {
  const n = parseInt(val, 10);
  return isNaN(n) || n < 1 ? fallback : n;
}

function unitLabel(unit: Unit) {
  return unit === 'pieces' ? 'шт' : unit === 'bottles' ? 'бут' : 'уп';
}

// ─── Shared UI primitives ────────────────────────────────────────────────────

const InlineEdit = ({
  value, onChange, autoFocus, style
}: { value: string; onChange: (v: string) => void; autoFocus?: boolean; style?: React.CSSProperties }) => {
  const [val, setVal] = useState(value);
  useEffect(() => { setVal(value); }, [value]);

  return (
    <input
      type="text"
      autoFocus={autoFocus}
      value={val}
      onChange={e => setVal(e.target.value)}
      onBlur={() => onChange(val)}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      style={{
        flex: 1, border: 'none', background: 'transparent', outline: 'none',
        padding: '0 4px', margin: 0, color: 'inherit', fontSize: 'inherit',
        fontWeight: 'inherit', minWidth: '50px', ...style
      }}
    />
  );
};

const InlinePriceDisplay = ({
  value, onChange, rangeText,
}: { value: number; onChange: (v: number) => void; rangeText: string }) => {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value.toString());

  if (editing) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', background: '#f1f5f9', borderRadius: 4, padding: 2 }}>
        <button className="counter-btn" onClick={() => onChange(Math.max(0, parseInt(val || '0') - 1))}>-</button>
        <input
          type="number" autoFocus min={0} value={val}
          onChange={e => setVal(e.target.value)}
          onBlur={() => { setEditing(false); onChange(parseInt(val || '0')); }}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          style={{ width: 40, border: 'none', background: 'transparent', textAlign: 'center', outline: 'none', fontSize: '0.85rem', fontWeight: 'bold', padding: 0 }}
        />
        <button className="counter-btn" onClick={() => onChange(parseInt(val || '0') + 1)}>+</button>
      </div>
    );
  }

  return (
    <div
      onClick={e => { e.stopPropagation(); setVal(value.toString()); setEditing(true); }}
      style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', minWidth: 40, justifyContent: 'flex-end', fontWeight: 'bold', fontSize: '0.85rem', color: '#475569' }}
      title="Нажмите для редактирования цены"
    >
      {rangeText || '-'}
    </div>
  );
};

const InlinePriceActual = ({
  actual, estimated, onChange,
}: { actual: number | null; estimated: number | null; onChange: (v: number | null) => void }) => {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState((actual ?? estimated ?? 0).toString());
  
  useEffect(() => {
    if (!editing) setVal((actual ?? estimated ?? 0).toString());
  }, [actual, estimated, editing]);

  const hasPrice = (actual ?? estimated ?? 0) > 0;
  const currentVisible = hasPrice ? (actual ?? estimated) : '?';

  if (editing) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', background: '#f1f5f9', borderRadius: 4, padding: 2 }}>
        <button className="counter-btn" onClick={() => onChange(Math.max(0, parseInt(val || '0') - 1))}>-</button>
        <input
          type="number" autoFocus min={0} value={val}
          onChange={e => setVal(e.target.value)}
          onBlur={() => { setEditing(false); onChange(val ? parseFloat(val) : null); }}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          style={{ width: 40, border: 'none', background: 'transparent', textAlign: 'center', outline: 'none', fontSize: '0.85rem', fontWeight: 'bold', padding: 0 }}
        />
        <button className="counter-btn" onClick={() => onChange(parseInt(val || '0') + 1)}>+</button>
      </div>
    );
  }

  return (
    <div onClick={() => { setVal((actual ?? estimated ?? 0).toString()); setEditing(true); }} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', lineHeight: 1.2 }}>
      {actual !== null && estimated !== null && actual !== estimated && (
        <span style={{ textDecoration: 'line-through', fontSize: '0.7rem', color: '#94a3b8', marginRight: 4 }}>{estimated}</span>
      )}
      <span style={{ fontWeight: 'bold', fontSize: '0.9rem', color: actual !== null ? '#0f172a' : '#475569' }}>{currentVisible}</span>
    </div>
  );
};

const DroppableZone = ({ id, children, style }: { id: string; children: React.ReactNode; style?: React.CSSProperties }) => {
  const { setNodeRef } = useDroppable({ id });
  return <div ref={setNodeRef} id={`drop-${id}`} style={style}>{children}</div>;
};

const SortableRow = ({ id, children, className }: { id: string; children: React.ReactNode; className?: string }) => {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  return (
    <div ref={setNodeRef} style={style} className={`line-row sortable-row${isDragging ? ' dragging' : ''}${className ? ' ' + className : ''}`}>
      <button type="button" className="drag-handle" ref={setActivatorNodeRef} {...attributes} {...listeners}>
        <GripVertical size={18} />
      </button>
      {children}
    </div>
  );
};

// ─── Section header ──────────────────────────────────────────────────────────

const SectionHeader = ({ title, children }: { title: React.ReactNode; children?: React.ReactNode }) => (
  <div className="section-header">
    <span className="section-header-title">{title}</span>
    {children && <div className="section-header-actions">{children}</div>}
  </div>
);

// ─── Main component ──────────────────────────────────────────────────────────

export const UnifiedPage = () => {
  const store = useStore();

  // Catalog bulk-delete state
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [toBuyExcludeMode, setToBuyExcludeMode] = useState(false);
  const [cartExcludeMode, setCartExcludeMode] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  // Derived
  const assortment = store.products.filter(p => !store.preparedItems.some(i => i.productId === p.id));
  const toPickItems = store.preparedItems.filter(i => !i.picked);
  const pickedItems = store.preparedItems.filter(i => i.picked);

  // Zone calculation for all prepared items (maintains list order)
  let totalRem = store.settings.defaultBudget;
  const preparedWithZone = store.preparedItems.map(item => {
    const price = item.actualUnitPrice ?? item.estimatedUnitPrice;
    const cost = (price ?? 0) * item.qty;
    const inZone = cost <= totalRem;
    if (inZone) totalRem -= cost;
    return { ...item, inZone };
  });

  // Zone calculation for picked items (Cart order)
  let totalRemPicked = store.settings.defaultBudget;
  const pickedWithZone = pickedItems.map(item => {
    const price = item.actualUnitPrice ?? item.estimatedUnitPrice;
    const cost = (price ?? 0) * item.qty;
    const inZone = cost <= totalRemPicked;
    if (inZone) totalRemPicked -= cost;
    return { ...item, inZone };
  });

  // ─── DnD logic ──────────────────────────────────────────────────────────────

  const onDragEnd = (e: any) => {
    setActiveId(null);
    const { active, over } = e;
    if (!over) return;

    const fromAssortment = assortment.some(p => p.id === active.id);
    const fromToPick = toPickItems.some(i => i.productId === active.id);
    const fromPicked = pickedItems.some(i => i.productId === active.id);

    const toPrep = over.id === 'preparation' || toPickItems.some(i => i.productId === over.id);
    const toAssortment = over.id === 'catalog' || assortment.some(p => p.id === over.id);
    const toPicked = over.id === 'store' || pickedItems.some(i => i.productId === over.id);
    const toUnpicked = over.id === 'preparation' || toPickItems.some(i => i.productId === over.id);

    if (fromAssortment && toPrep) {
      store.moveItem(active.id, 'prepared', over.id !== 'preparation' ? over.id : undefined);
    } else if (fromToPick && toAssortment) {
      store.moveItem(active.id, 'assortment');
    } else if (fromToPick && toPicked) {
      store.moveItem(active.id, 'picked');
    } else if (fromPicked && toUnpicked) {
      store.moveItem(active.id, 'unpicked');
    } else if (fromAssortment && toAssortment && active.id !== over.id) {
      store.reorderProducts(active.id, over.id);
    } else if (fromToPick && toPrep && active.id !== over.id) {
      store.reorderPrepared(active.id, over.id);
    } else if (fromPicked && toPicked && active.id !== over.id) {
      store.reorderPrepared(active.id, over.id);
    }
  };

  // ─── Catalog section ─────────────────────────────────────────────────────────

  const confirmBulkDelete = () => {
    if (selectedIds.size > 0) store.deleteProducts(Array.from(selectedIds));
    setSelectedIds(new Set());
    setBulkMode(false);
  };

  const catalogContent = (
    <SortableContext items={assortment.map(p => p.id)} strategy={verticalListSortingStrategy}>
      <DroppableZone id="catalog" style={{ minHeight: 20 }}>
        {store.products.length === 0 ? (
          <div className="empty-state small">
            <PackageOpen size={28} />
            <p>Ассортимент пуст</p>
            <button className="btn btn-primary" onClick={() => store.addProduct(undefined, 'assortment')}>Добавить товар</button>
          </div>
        ) : (
          store.products.map(product => {
            const pItem = store.preparedItems.find(i => i.productId === product.id);
            const isSelected = !!pItem;
            let rowClass = product.isUnplanned ? 'border-dashed' : '';
            let textDec: any = 'none';
            if (isSelected) {
              const inZoneInfo = preparedWithZone.find(z => z.productId === product.id);
              const inZone = inZoneInfo ? inZoneInfo.inZone : true;
              const hasPrice = (pItem?.actualUnitPrice ?? pItem?.estimatedUnitPrice ?? 0) > 0;
              rowClass += hasPrice ? (inZone ? ' text-zone-covered' : ' text-zone-out') : ' text-zone-unknown';
              textDec = 'line-through';
            }

            return (
              <React.Fragment key={product.id}>
                <SortableRow id={product.id} className={rowClass}>
                  <InlineEdit
                    value={product.name}
                    onChange={val => store.updateProduct(product.id, { name: val })}
                    autoFocus={product.name === ''}
                    style={{ textDecoration: textDec }}
                  />
                  <span style={{ marginLeft: 4, color: '#64748b', fontSize: '0.8rem', minWidth: 40, whiteSpace: 'nowrap', textAlign: 'right' }}>
                    {formatPriceDisplay(product.priceHistory) || '?'}
                  </span>
                  <button className="btn-icon" onClick={() => setExpandedId(expandedId === product.id ? null : product.id)}>
                    <Settings size={18} />
                  </button>
                  {bulkMode ? (
                    <input
                      type="checkbox"
                      checked={selectedIds.has(product.id)}
                      onChange={() => {
                        const next = new Set(selectedIds);
                        if (next.has(product.id)) {
                          next.delete(product.id);
                        } else {
                          next.add(product.id);
                        }
                        setSelectedIds(next);
                      }}
                      style={{ margin: '0 8px', transform: 'scale(1.2)' }}
                    />
                  ) : isSelected ? (
                    <button className="btn-icon" onClick={() => store.moveItem(product.id, 'assortment')} title="Вернуть в ассортимент" style={{ padding: 4 }}>
                      <Check size={18} style={{ color: 'var(--color-success)', marginRight: 4 }} />
                    </button>
                  ) : (
                    <button className="btn-icon" onClick={() => store.moveItem(product.id, 'prepared')} title="К покупке">
                      <ArrowDown size={18} />
                    </button>
                  )}
                </SortableRow>
                {expandedId === product.id && (
                  <div className="item-settings-panel">
                    <div className="counter-wrap" style={{ marginLeft: 4 }}>
                      <button className="counter-btn" onClick={() => store.updateProduct(product.id, { targetQty: Math.max(1, product.targetQty - 1) })}>-</button>
                      <input
                        className="counter-input" style={{ width: 24 }} type="number" min={1}
                        value={product.targetQty || 1}
                        onChange={e => store.updateProduct(product.id, { targetQty: parsePositiveInt(e.target.value, 1) })}
                      />
                      <button className="counter-btn" onClick={() => store.updateProduct(product.id, { targetQty: (product.targetQty || 1) + 1 })}>+</button>
                    </div>
                    <select
                      className="row-unit"
                      style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 4, padding: '2px 4px', fontSize: '0.8rem' }}
                      value={product.unit}
                      onChange={e => store.updateProduct(product.id, { unit: e.target.value as Unit })}
                    >
                      <option value="pieces">Шт</option>
                      <option value="bottles">Бут</option>
                      <option value="packs">Уп</option>
                    </select>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 100, borderLeft: '1px solid var(--color-border)', paddingLeft: 8 }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-light)', marginBottom: 2 }}>История цен:</div>
                      {product.priceHistory.map((price, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <InlinePriceDisplay
                            value={price}
                            rangeText={price.toString()}
                            onChange={newVal => {
                              const newHist = [...product.priceHistory];
                              newHist[idx] = newVal;
                              store.updateProduct(product.id, { priceHistory: newHist });
                            }}
                          />
                          <button
                            className="btn-icon"
                            style={{ padding: 2, height: 'auto', width: 'auto' }}
                            onClick={() => {
                              const newHist = product.priceHistory.filter((_, i) => i !== idx);
                              store.updateProduct(product.id, { priceHistory: newHist });
                            }}
                            title="Удалить цену"
                          >
                            <Trash2 size={14} color="var(--color-danger)" />
                          </button>
                        </div>
                      ))}
                      <button
                        className="btn-icon"
                        style={{ padding: 2, height: 'auto', width: 'auto', alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 2 }}
                        onClick={() => store.updateProduct(product.id, { priceHistory: [...product.priceHistory, 0] })}
                        title="Добавить цену"
                      >
                        <Plus size={14} /> <span style={{ fontSize: '0.75rem', fontWeight: 'bold' }}>Добавить</span>
                      </button>
                    </div>
                  </div>
                )}
              </React.Fragment>
            );
          })
        )}
        <button className="add-row-btn" onClick={() => store.addProduct(undefined, 'assortment')}>
          <Plus size={18} /> Добавить товар
        </button>
      </DroppableZone>
    </SortableContext>
  );

  // ─── Preparation section (К покупке) ─────────────────────────────────────

  const preparationContent = (
    <SortableContext items={store.preparedItems.map(i => i.productId)} strategy={verticalListSortingStrategy}>
      <DroppableZone id="preparation" style={{ minHeight: 20 }}>
        {store.preparedItems.length === 0 ? (
          <div className="empty-state small">
            <ClipboardList size={28} />
            <p>Список к покупке пуст — добавьте товары из ассортимента</p>
          </div>
        ) : (
          store.preparedItems.map(item => {
            const prod = store.products.find(p => p.id === item.productId);
            if (!prod) return null;

            const inZoneInfo = preparedWithZone.find(z => z.productId === prod.id);
            const inZone = inZoneInfo ? inZoneInfo.inZone : false;
            
            const hasPrice = (item.actualUnitPrice ?? item.estimatedUnitPrice ?? 0) > 0;
            let rowClass = hasPrice ? (inZone ? 'zone-covered' : 'zone-out') : 'zone-unknown';
            if (prod.isUnplanned) rowClass += ' border-dashed';
            let textDec: any = 'none';

            if (item.picked) {
              textDec = 'line-through';
            }

            return (
              <SortableRow key={prod.id} id={prod.id} className={rowClass}>
                <InlineEdit value={prod.name} onChange={val => store.updateProduct(prod.id, { name: val })} autoFocus={prod.name === ''} style={{ textDecoration: textDec }} />
                <span style={{ color: '#64748b', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>{item.qty} {unitLabel(prod.unit)}</span>
                <span style={{ marginLeft: 4, color: '#64748b', fontSize: '0.8rem', minWidth: 40, whiteSpace: 'nowrap', textAlign: 'right' }}>
                  {formatPriceDisplay(prod.priceHistory) || '?'}
                </span>
                {toBuyExcludeMode ? (
                  <button className="btn-icon" style={{ marginLeft: 8, padding: 4 }} onClick={() => store.moveItem(prod.id, 'assortment')} title="Исключить">
                    <ArrowUp size={18} />
                  </button>
                ) : item.picked ? (
                  <button className="btn-icon" onClick={() => store.moveItem(prod.id, 'unpicked')} title="Вернуть к покупкам" style={{ marginLeft: 8, padding: 4 }}>
                    <Check size={18} style={{ color: 'var(--color-success)', marginRight: 4 }} />
                  </button>
                ) : (
                  <button className="btn-icon" style={{ marginLeft: 8, padding: 4 }} onClick={() => store.moveItem(prod.id, 'picked')} title="В корзину">
                    <ArrowDown size={18} />
                  </button>
                )}
              </SortableRow>
            );
          })
        )}
        <button className="add-row-btn" onClick={() => store.addProduct(undefined, 'prepared')}>
          <Plus size={18} /> Добавить товар
        </button>
      </DroppableZone>
    </SortableContext>
  );

  // ─── Store section (В корзине) ────────────────────────────────────────────

  const storeContent = (
    <SortableContext items={pickedItems.map(i => i.productId)} strategy={verticalListSortingStrategy}>
      <DroppableZone id="store" style={{ minHeight: 20 }}>
        {pickedItems.length === 0 ? (
          <div className="empty-state small">
            <ShoppingBag size={28} />
            <p>Корзина пуста — отметьте товары кнопкой ↓ из списка</p>
          </div>
        ) : (
          pickedItems.map(item => {
            const prod = store.products.find(p => p.id === item.productId);
            if (!prod) return null;
            const inZoneInfo = pickedWithZone.find(z => z.productId === prod.id);
            const inZone = inZoneInfo ? inZoneInfo.inZone : false;
            const hasPrice = (item.actualUnitPrice ?? item.estimatedUnitPrice ?? 0) > 0;
            let rowClass = hasPrice ? (inZone ? 'zone-covered' : 'zone-out') : 'zone-unknown';
            if (prod.isUnplanned) rowClass += ' border-dashed';
            return (
              <SortableRow key={item.productId} id={item.productId} className={rowClass}>
                <InlineEdit value={prod.name} onChange={val => store.updateProduct(prod.id, { name: val })} autoFocus={prod.name === ''} />
                <span style={{ color: '#64748b', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>{item.qty} {unitLabel(prod.unit)}</span>
                <div style={{ marginLeft: 12 }}>
                  <InlinePriceActual
                    actual={item.actualUnitPrice}
                    estimated={getMaxPrice(prod.priceHistory) ?? item.estimatedUnitPrice}
                    onChange={val => store.updatePreparedPrice(prod.id, val, true)}
                  />
                </div>
                <button
                  className="btn-icon"
                  style={{ marginLeft: 8, padding: 4, visibility: cartExcludeMode ? 'visible' : 'hidden' }}
                  onClick={() => store.moveItem(item.productId, 'unpicked')}
                  title="Достать из корзины"
                >
                  <ArrowUp size={18} />
                </button>
              </SortableRow>
            );
          })
        )}
        <button className="add-row-btn" onClick={() => store.addProduct(undefined, 'picked')}>
          <Plus size={18} /> Добавить товар
        </button>
      </DroppableZone>
    </SortableContext>
  );

  // ─── History section (Чеки) ───────────────────────────────────────────────

  const historyContent = (
    <>
      {store.history.length === 0 ? (
        <div className="empty-state small">
          <History size={28} />
          <p>История покупок пуста</p>
        </div>
      ) : (
        store.history.map(trip => {
          const date = new Date(trip.completedAt).toLocaleDateString('ru-RU', {
            day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
          });
          const hasUnplanned = trip.items.some(i => {
            const p = store.products.find(prod => prod.id === i.productId);
            return p?.isUnplanned;
          });
          return (
            <React.Fragment key={trip.id}>
              <section className="history-card" style={{ marginBottom: 12 }}>
                <div className="panel-toolbar" style={{ marginBottom: 8 }}>
                  <h3 className="panel-title" style={{ fontSize: '0.9rem' }}>{date}</h3>
                  <button className="btn-icon" title="Восстановить в список" onClick={() => store.restoreFromHistory(trip.id)}>
                  <RotateCcw size={18} />
                </button>
              </div>
              <div className="list">
                {trip.items.map(item => {
                  const prod = store.products.find(p => p.id === item.productId);
                  return (
                    <div key={item.productId} className="line-row">
                      <span className="row-name static" style={{ flex: 1 }}>{prod?.name || item.productName} {prod?.isUnplanned && <span style={{ fontSize: '1.2em' }} title="Незапланированная покупка">🌟</span>}</span>
                      <span style={{ color: '#64748b', fontSize: '0.9rem', marginRight: 8 }}>{item.qty} {unitLabel(item.unit)}</span>
                      <span style={{ color: '#64748b', fontSize: '0.9rem', marginRight: 8 }}>{item.actualUnitPrice ?? item.estimatedUnitPrice ?? '?'}</span>
                      <span style={{ fontWeight: 500 }}>{item.total ?? (item.actualUnitPrice ? item.actualUnitPrice * item.qty : 0)} RSD</span>
                    </div>
                  );
                })}
              </div>
              <div style={{ marginTop: 12, textAlign: 'right', fontWeight: 'bold', borderTop: '1px solid #e2e8f0', paddingTop: 8 }}>
                Итого: {trip.items.reduce((sum, i) => sum + i.total, 0)} RSD
              </div>
            </section>
            {hasUnplanned && (
              <div style={{ marginBottom: 16, marginTop: '-8px' }}>
                 <button className="btn btn-secondary" style={{ width: '100%', padding: '12px' }} onClick={() => store.approveUnplannedFromHistory(trip.id)}>
                    <span style={{ fontSize: '1.2em', marginRight: 8 }}>🌟</span> Добавить новые из чека в Ассортимент
                 </button>
              </div>
            )}
          </React.Fragment>
        );
      })
      )}
    </>
  );

  // ─── Stats hooks ────────────────────────────────────────────────────────
  
  const catalogStats = store.products.reduce((acc, p) => { 
    const price = getMaxPrice(p.priceHistory) || 0; 
    return { 
      count: acc.count + 1, 
      sum: acc.sum + (price * p.targetQty), 
      noPrice: acc.noPrice + (price === 0 ? 1 : 0) 
    }; 
  }, {count: 0, sum: 0, noPrice: 0});

  const toPickStats = toPickItems.reduce((acc, i) => {
    const price = i.actualUnitPrice ?? i.estimatedUnitPrice ?? 0;
    return {
      count: acc.count + 1,
      sum: acc.sum + (price * i.qty),
      noPrice: acc.noPrice + (price === 0 ? 1 : 0)
    };
  }, {count: 0, sum: 0, noPrice: 0});

  const pickedStats = pickedItems.reduce((acc, i) => {
    const price = i.actualUnitPrice ?? i.estimatedUnitPrice ?? 0;
    return {
      count: acc.count + 1,
      sum: acc.sum + (price * i.qty),
      noPrice: acc.noPrice + (price === 0 ? 1 : 0)
    };
  }, {count: 0, sum: 0, noPrice: 0});

  // ─── Render ───────────────────────────────────────────────────────────────

  const draggedProduct = store.products.find(p => p.id === activeId);

  return (
    <main className="tab-content">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={e => setActiveId(e.active.id as string)}
        onDragCancel={() => setActiveId(null)}
        onDragEnd={onDragEnd}
      >
        {/* ── Ассортимент ───────────────────────────────────────────────── */}
        <section id="catalog" className="unified-section">
          <SectionHeader title={
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span>Ассортимент</span>
              <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 'normal' }}>
                {catalogStats.count} поз. | {catalogStats.sum} RSD {catalogStats.noPrice > 0 ? `| ${catalogStats.noPrice} без цены` : ''}
              </span>
            </div>
          }>
            {bulkMode ? (
              <>
                <button className="btn-icon danger" disabled={selectedIds.size === 0} onClick={confirmBulkDelete} title="Подтвердить удаление">
                  <Check size={20} />
                </button>
                <button className="btn-icon" onClick={() => { setBulkMode(false); setSelectedIds(new Set()); }} title="Отмена">
                  <X size={20} />
                </button>
              </>
            ) : (
              <button className="btn-icon" onClick={() => { setBulkMode(true); setSelectedIds(new Set()); }} title="Удалить">
                <Trash2 size={20} />
              </button>
            )}
          </SectionHeader>
          <div className="section-body">
            {catalogContent}
          </div>
        </section>

        {/* ── К покупке ────────────────────────────────────────────────── */}
        <section id="preparation" className="unified-section">
          <SectionHeader title={
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span>К покупке</span>
              <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 'normal' }}>
                {toPickStats.count} поз. | {toPickStats.sum} RSD {toPickStats.noPrice > 0 ? `| ${toPickStats.noPrice} без цены` : ''}
              </span>
            </div>
          }>
            <button className="btn-icon primary" title="Добавить весь ассортимент" onClick={() => store.prepareAll()}>
              <ListPlus size={20} />
            </button>
            {store.preparedItems.length > 0 && (
              <button className={`btn-icon ${toBuyExcludeMode ? 'danger' : ''}`} title="Режим исключения" onClick={() => setToBuyExcludeMode(!toBuyExcludeMode)}>
                <ListMinus size={16} />
              </button>
            )}
          </SectionHeader>
          <div className="section-body">
            {preparationContent}
          </div>
        </section>

        {/* ── В корзине ────────────────────────────────────────────────── */}
        <section id="store" className="unified-section">
          <SectionHeader title={
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span>В корзине</span>
              <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 'normal' }}>
                {pickedStats.count} поз. | {pickedStats.sum} RSD {pickedStats.noPrice > 0 ? `| ${pickedStats.noPrice} без цены` : ''}
              </span>
            </div>
          }>
            {pickedItems.length > 0 && (
              <button className={`btn-icon ${cartExcludeMode ? 'danger' : ''}`} title="Режим исключения" onClick={() => setCartExcludeMode(!cartExcludeMode)}>
                <ListMinus size={16} />
              </button>
            )}
          </SectionHeader>
          <div className="section-body">
            {storeContent}
            {pickedItems.length > 0 && (
              <div style={{ paddingTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn btn-primary" onClick={() => store.completePurchases()}>
                  Завершить покупки
                </button>
              </div>
            )}
          </div>
        </section>

        <DragOverlay>
          {activeId && (
            <div className="line-row dragging" style={{ background: '#fff' }}>
              <button type="button" className="drag-handle"><GripVertical size={18} /></button>
              <span className="row-name static" style={{ flex: 1, padding: '4px 6px', fontWeight: 600 }}>
                {draggedProduct?.name ?? '...'}
              </span>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* ── Чеки (вне DnD) ───────────────────────────────────────────── */}
      <section id="history" className="unified-section">
        <SectionHeader title="Чеки">
          {store.history.length > 0 && (
            <button className="btn-icon" onClick={store.clearHistory} title="Очистить историю">
              <Trash2 size={20} />
            </button>
          )}
        </SectionHeader>
        <div className="section-body">
          {historyContent}
        </div>
      </section>
    </main>
  );
};
