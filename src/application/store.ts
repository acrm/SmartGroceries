import { create } from 'zustand';
import type { AppState, Product } from '../domain/types';
import { loadState, saveState } from '../infrastructure/storage';

export interface ShoppingStore extends AppState {
  addProduct: (product?: Partial<Product>, targetList?: 'assortment' | 'prepared' | 'picked') => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProducts: (ids: string[]) => void;
  setBudget: (val: number) => void;
  clearHistory: () => void;
  moveItem: (id: string, targetList: 'assortment' | 'prepared' | 'picked' | 'unpicked', overId?: string) => void;
  updatePreparedQty: (id: string, newQty: number) => void;
  updatePreparedPrice: (id: string, price: number | null, isActual: boolean) => void;
  reorderProducts: (activeId: string, overId: string) => void;
  reorderPrepared: (activeId: string, overId: string) => void;
  deletedBackup: { products: Product[], preparedItems: any[] } | null;
  undoDelete: () => void;
  completePurchases: () => void;
  restoreFromHistory: (historyId: string) => void;
  approveUnplannedFromHistory: (sessionId: string) => void;
  prepareAll: () => void;
}

const generateId = () => Math.random().toString(36).substring(2) + Date.now().toString(36);

export const useStore = create<ShoppingStore>((set) => ({
  ...loadState(),
  deletedBackup: null,

  addProduct: (p, targetList = 'assortment') => set((state) => {
    const newProduct: Product = {
      id: generateId(),
      name: p?.name || '',
      unit: p?.unit || 'pieces',
      targetQty: p?.targetQty || 1,
      orderIndex: state.products.length,
      priceHistory: p?.priceHistory || [],
      isUnplanned: targetList !== 'assortment',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    let nextState = { ...state, products: [...state.products, newProduct] };
    
    if (targetList === 'prepared' || targetList === 'picked') {
      const estimatedUnitPrice = newProduct.priceHistory.length > 0 ? Math.max(...newProduct.priceHistory) : null;
      const preparedItem = {
        id: generateId(),
        productId: newProduct.id,
        qty: newProduct.targetQty,
        orderIndex: nextState.preparedItems.length,
        estimatedUnitPrice,
        actualUnitPrice: null,
        picked: targetList === 'picked'
      };
      nextState.preparedItems = [...nextState.preparedItems, preparedItem];
    }
    
    saveState(nextState);
    return nextState;
  }),

  updateProduct: (id, updates) => set((state) => {
    const nextProducts = state.products.map(p => p.id === id ? { ...p, ...updates } : p);
    const next = { ...state, products: nextProducts };
    saveState(next);
    return next;
  }),

  undoDelete: () => set((state) => {
    if (!state.deletedBackup) return state;
    const next = {
      ...state,
      products: [...state.products, ...state.deletedBackup.products].sort((a,b) => a.orderIndex - b.orderIndex),
      preparedItems: [...state.preparedItems, ...state.deletedBackup.preparedItems].sort((a,b) => a.orderIndex - b.orderIndex),
      deletedBackup: null
    };
    saveState(next);
    return next;
  }),

  deleteProducts: (ids) => set((state) => {
    const deletedProds = state.products.filter(p => ids.includes(p.id));
    const deletedPrep = state.preparedItems.filter(p => ids.includes(p.productId));
    const noProducts = state.products.filter(p => !ids.includes(p.id));
    const noPrepared = state.preparedItems.filter(p => !ids.includes(p.productId));
    const next = { ...state, products: noProducts, preparedItems: noPrepared, deletedBackup: { products: deletedProds, preparedItems: deletedPrep } };
    saveState(next);
    return next;
  }),

  clearHistory: () => set({ history: [] }),
  setBudget: (val) => set((state) => {
    const next = { ...state, settings: { ...state.settings, defaultBudget: val } };
    saveState(next);
    return next;
  }),

  moveItem: (id, target, overId) => set((state) => {
    const pItems = [...state.preparedItems];
    const idx = pItems.findIndex(i => i.productId === id);
    const prod = state.products.find(p => p.id === id);

    if (target === 'assortment') {
      if (idx > -1) pItems.splice(idx, 1);
    } else if (target === 'prepared') {
      if (idx === -1 && prod) {
        const newItem = {
          id: generateId(),
          productId: id,
          qty: prod.targetQty || 1,
          orderIndex: pItems.length,
          estimatedUnitPrice: prod.priceHistory?.length > 0 ? Math.max(...prod.priceHistory) : null,
          actualUnitPrice: null,
          picked: false
        };

        if (overId) {
          const overIdx = pItems.findIndex(i => i.productId === overId);
          if (overIdx > -1) {
            pItems.splice(overIdx, 0, newItem);
          } else {
            pItems.push(newItem);
          }
        } else {
          pItems.push(newItem);
        }
      }
    } else if (target === 'picked') {
      if (idx > -1) pItems[idx].picked = true;
    } else if (target === 'unpicked') {
      if (idx > -1) pItems[idx].picked = false;
    }

    const next = { ...state, preparedItems: pItems.map((item, index) => ({ ...item, orderIndex: index })) };
    saveState(next);
    return next;
  }),

  reorderProducts: (activeId, overId) => set((state) => {
    const oldIndex = state.products.findIndex(i => i.id === activeId);
    const newIndex = state.products.findIndex(i => i.id === overId);
    if (oldIndex < 0 || newIndex < 0) return state;

    const items = [...state.products];
    const [moved] = items.splice(oldIndex, 1);
    items.splice(newIndex, 0, moved);

    const next = { ...state, products: items.map((i, index) => ({ ...i, orderIndex: index })) };
    saveState(next);
    return next;
  }),

  reorderPrepared: (activeId, overId) => set((state) => {
    const oldIndex = state.preparedItems.findIndex(i => i.productId === activeId);
    const newIndex = state.preparedItems.findIndex(i => i.productId === overId);
    if (oldIndex < 0 || newIndex < 0) return state;

    const items = [...state.preparedItems];
    const [moved] = items.splice(oldIndex, 1);
    items.splice(newIndex, 0, moved);

    const next = { ...state, preparedItems: items.map((i, index) => ({ ...i, orderIndex: index })) };
    saveState(next);
    return next;
  }),

  updatePreparedQty: (id, newQty) => set((state) => {
    const qtys = state.preparedItems.map(p => p.productId === id ? { ...p, qty: newQty } : p);
    const next = { ...state, preparedItems: qtys };
    saveState(next);
    return next;
  }),

  updatePreparedPrice: (id, price, isActual) => set((state) => {
    const newItems = state.preparedItems.map(p => {
      if (p.productId === id) {
        return isActual ? { ...p, actualUnitPrice: price } : { ...p, estimatedUnitPrice: price };
      }
      return p;
    });

    const newProds = state.products.map(p => {
       if (p.id === id && price !== null) {
          const hist = [...p.priceHistory];
          if (hist[hist.length - 1] !== price) hist.push(price);
          return { ...p, priceHistory: hist };
       }
       return p;
    });

    const next = { ...state, preparedItems: newItems, products: newProds };
    saveState(next);
    return next;
  }),

  completePurchases: () => set((state) => {
    const picked = state.preparedItems.filter(i => i.picked);
    if (picked.length === 0) return state;
    
    let totalSpent = 0;
    const historyItems: any[] = [];
    const newProducts = [...state.products];
    
    picked.forEach(item => {
      const prodIdx = newProducts.findIndex(p => p.id === item.productId);
      if (prodIdx === -1) return;
      const prod = newProducts[prodIdx];
      const actual = item.actualUnitPrice ?? item.estimatedUnitPrice ?? (prod.priceHistory?.length > 0 ? Math.max(...prod.priceHistory) : 0);
      const total = actual * item.qty;
      totalSpent += total;
      
      historyItems.push({
        id: generateId(),
        productId: item.productId,
        productName: prod.name,
        unit: prod.unit,
        qty: item.qty,
        estimatedUnitPrice: item.estimatedUnitPrice,
        actualUnitPrice: actual,
        total
      });
      
      if (item.actualUnitPrice !== null) {
        const hist = [...prod.priceHistory];
        if (hist[hist.length - 1] !== item.actualUnitPrice) hist.push(item.actualUnitPrice);
        newProducts[prodIdx] = { ...prod, priceHistory: hist };
      }
    });
    
    const session = {
      id: generateId(),
      completedAt: new Date().toISOString(),
      budget: state.settings.defaultBudget,
      items: historyItems,
      totalSpent
    };
    
    const next = {
      ...state,
      history: [session, ...state.history].map((s) => ({...s, id: s.id || generateId()})) as any,
      preparedItems: state.preparedItems.filter(i => !i.picked),
      products: newProducts,
    };
    saveState(next);
     window.dispatchEvent(new CustomEvent('sg:scroll-to', { detail: 'history' }));
    return next;
  }),
  
  restoreFromHistory: (historyId) => set((state) => {
    const session = state.history.find(h => h.id === historyId);
    if (!session) return state;
    
    const pItems = [...state.preparedItems];
    session.items.forEach(hItem => {
      const existing = pItems.find(p => p.productId === hItem.productId);
      if (!existing) {
        pItems.push({
          id: generateId(),
          productId: hItem.productId,
          qty: hItem.qty,
          orderIndex: pItems.length,
          estimatedUnitPrice: hItem.actualUnitPrice ?? hItem.estimatedUnitPrice,
          actualUnitPrice: null,
          picked: false
        });
      }
    });
    const next = { ...state, preparedItems: pItems.map((item, index) => ({ ...item, orderIndex: index })) };
    saveState(next);
    window.dispatchEvent(new CustomEvent('sg:scroll-to', { detail: 'preparation' }));
    return next;
  }),

  approveUnplannedFromHistory: (sessionId) => set((state) => {
    const session = state.history.find(h => h.id === sessionId);
    if (!session) return state;

    const newProducts = state.products.map(prod => {
      if (session.items.some(i => i.productId === prod.id) && prod.isUnplanned) {
        return { ...prod, isUnplanned: false };
      }
      return prod;
    });

    const next = { ...state, products: newProducts };
    saveState(next);
    return next;
  }),

  prepareAll: () => set((state) => {
    const pItems = [...state.preparedItems];
    state.products.forEach(p => {
      const existing = pItems.find(i => i.productId === p.id);
      if (!existing) {
        // Find max price from history
        const maxPrice = p.priceHistory?.length > 0 ? Math.max(...p.priceHistory) : null;
        pItems.push({
          id: generateId(),
          productId: p.id,
          qty: p.targetQty || 1,
          orderIndex: pItems.length,
          estimatedUnitPrice: maxPrice,
          actualUnitPrice: null,
          picked: false
        });
      }
    });
    const next = { ...state, preparedItems: pItems.map((item, index) => ({ ...item, orderIndex: index })) };
    saveState(next);
    window.dispatchEvent(new CustomEvent('sg:scroll-to', { detail: 'preparation' }));
    return next;
  })
}));

export const useBudgetSummary = () => {
  const store = useStore();
  const budget = store.settings.defaultBudget;
  
  const spent = store.preparedItems
    .filter(i => i.picked)
    .reduce((acc, i) => acc + (i.actualUnitPrice ?? 0) * i.qty, 0);

  let remaining = budget - spent;
  let inZoneTotal = 0;
  let noPriceCount = 0;
  
  const inZoneIds = new Set<string>();
  const overBudgetIds = new Set<string>();

  store.preparedItems.filter(i => !i.picked).forEach(item => {
    const price = item.actualUnitPrice ?? item.estimatedUnitPrice;
    if (price === null) noPriceCount++;
    const cost = (price ?? 0) * item.qty;
    if (cost <= remaining) {
      remaining -= cost;
      inZoneTotal += cost;
      inZoneIds.add(item.productId);
    } else {
      overBudgetIds.add(item.productId);
    }
  });

  return { budget, spent, remaining, inZoneTotal, noPriceCount, inZoneIds, overBudgetIds };
};
