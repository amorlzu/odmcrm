import { Routes, Route } from 'react-router-dom';
import { AppLayout } from './components/layout/app-layout';
import { DashboardPage } from './pages/dashboard-page';
import { ContactsPage } from './pages/contacts-page';
import { ContactDetailPage } from './pages/contact-detail-page';
import { OrganizationsPage } from './pages/organizations-page';
import { OrganizationDetailPage } from './pages/organization-detail-page';
import { DealsPage } from './pages/deals-page';
import { DealDetailPage } from './pages/deal-detail-page';
import { ActivitiesPage } from './pages/activities-page';
import { SettingsPage } from './pages/settings-page';
import { IngestPage } from './pages/ingest-page';

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/contacts" element={<ContactsPage />} />
        <Route path="/contacts/:id" element={<ContactDetailPage />} />
        <Route path="/organizations" element={<OrganizationsPage />} />
        <Route path="/organizations/:id" element={<OrganizationDetailPage />} />
        <Route path="/deals" element={<DealsPage />} />
        <Route path="/deals/:id" element={<DealDetailPage />} />
        <Route path="/activities" element={<ActivitiesPage />} />
        <Route path="/ingest" element={<IngestPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}
