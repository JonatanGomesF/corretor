import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PublicPropertyDetailView } from './pages/PublicPropertyDetailView';
import { PublicShowcaseView } from './pages/PublicShowcaseView';
import { RealtorPanelPage } from './pages/RealtorPanelPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RealtorPanelPage />} />
        <Route path="/imoveis/:slug" element={<PublicShowcaseView />} />
        <Route
          path="/imoveis/:slug/:imovelId"
          element={<PublicPropertyDetailView />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
