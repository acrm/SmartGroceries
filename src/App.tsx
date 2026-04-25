 import { Layout } from './presentation/components/Layout';
 import { SectionNav } from './presentation/components/SectionNav';
 import { BudgetBar } from './presentation/components/BudgetBar';
 import { UnifiedPage } from './presentation/pages/UnifiedPage';
import './App.css';

export default function App() {
  return (
     <Layout>
       <BudgetBar />
       <UnifiedPage />
       <SectionNav />
    </Layout>
  );
}
