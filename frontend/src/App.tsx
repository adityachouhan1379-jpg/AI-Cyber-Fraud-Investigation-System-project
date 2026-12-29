import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { InvestigationsPage } from './pages/InvestigationsPage';
import { EvidencePage } from './pages/EvidencePage';
import { EntitiesPage } from './pages/EntitiesPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { NetworkGraphPage } from './pages/NetworkGraphPage';
import { TimelinePage } from './pages/TimelinePage';
import { RiskAnalysisPage } from './pages/RiskAnalysisPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="investigations" element={<InvestigationsPage />} />
          <Route path="evidence" element={<EvidencePage />} />
          <Route path="entities" element={<EntitiesPage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="network-graph" element={<NetworkGraphPage />} />
          <Route path="timeline" element={<TimelinePage />} />
          <Route path="risk-analysis" element={<RiskAnalysisPage />} />
          <Route path="ai-assistant" element={<AIAssistantPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
