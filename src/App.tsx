import React, { useEffect, useState } from 'react';
import { GarageProvider, useGarage } from './context/GarageContext';
import { Navigation } from './components/Navigation';
import { Dashboard } from './components/Dashboard';
import { WorkflowScanner } from './components/WorkflowScanner';
import { InterventionsList } from './components/InterventionsList';
import { VehiclesList } from './components/VehiclesList';
import { ClientsBalances } from './components/ClientsBalances';
import { CaissePaiements } from './components/CaissePaiements';
import { PaymentModal } from './components/PaymentModal';
import { AdminPanel } from './components/AdminPanel';
import { DevisList } from './components/DevisList';
import { HomeLauncher } from './components/HomeLauncher';
import { Login } from './components/Login';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ArrowLeft } from 'lucide-react';
import { api, SessionUser } from './utils/api';

const AppContent: React.FC = () => {
  const { activeTab, setActiveTab } = useGarage();

  return (
    <div className="min-h-screen bg-slate-100/60 text-slate-900 flex flex-col font-sans">
      <Navigation />

      <main className="flex-1 lg:pl-60 px-0 sm:px-0">
        {activeTab !== 'home' && (
          <div className="no-print px-4 sm:px-6 pt-3">
            <button
              onClick={() => setActiveTab('home')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:-scale-x-100" />
              Retour à l'accueil
            </button>
          </div>
        )}
        {activeTab === 'home' && <HomeLauncher />}
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'workflow' && <WorkflowScanner />}
        {activeTab === 'interventions' && <InterventionsList />}
        {activeTab === 'vehicles' && <VehiclesList />}
        {activeTab === 'clients' && <ClientsBalances />}
        {activeTab === 'caisse' && <CaissePaiements />}
        {activeTab === 'devis' && <DevisList />}
        {activeTab === 'admin' && <AdminPanel />}
      </main>

      <PaymentModal />

      <footer className="bg-white border-t border-slate-200 py-6 text-xs text-slate-500 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">MecaScan Atelier</span>
            <span>·</span>
            <span>Logiciel d’aide au garagiste et mécanicien</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => {
    api.me().then((r) => setUser(r.success ? r.user : null)).catch(() => setUser(null));
  }, []);

  if (user === undefined) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white text-sm">Chargement...</div>;
  }
  if (!user) {
    return <Login onLogin={setUser} />;
  }
  return (
    <GarageProvider user={user}>
      <ErrorBoundary>
        <AppContent />
      </ErrorBoundary>
    </GarageProvider>
  );
}
