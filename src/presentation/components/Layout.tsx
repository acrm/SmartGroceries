import React from 'react';
import { ShoppingCart, RotateCcw } from 'lucide-react';
import { useStore } from '../../application/store';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const store = useStore();
  
  return (
    <div className="app">
      <header className="app-header" style={{ justifyContent: 'space-between', paddingRight: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ShoppingCart className="header-icon" size={24} />
          <span>Умные покупки</span>
        </div>
        {store.deletedBackup?.products && (
          <button className="btn-icon" onClick={store.undoDelete} title="Отменить удаление" style={{ color: 'var(--color-text)' }}>
            <RotateCcw size={20} />
          </button>
        )}
      </header>
      {children}
    </div>
  );
};
