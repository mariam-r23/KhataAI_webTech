import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { Spinner } from './components/ui.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import CustomersPage from './pages/CustomersPage.jsx';
import CustomerDetailPage from './pages/CustomerDetailPage.jsx';
import AddEntryPage from './pages/AddEntryPage.jsx';
import RemindersPage from './pages/RemindersPage.jsx';
import StockPage from './pages/StockPage.jsx';
import TrustPage from './pages/TrustPage.jsx';
export default function App() {
  const { user, booting } = useAuth();
  if (booting)
    return (
      <div className="vh-100 d-flex align-items-center justify-content-center">
        <Spinner label="Opening your khata…" />
      </div>
    ); // Logged-out visitors only see the login / register screens.
  if (!user) {
    return (
      <Routes>
        {' '}
        <Route path="/login" element={<AuthPage mode="login" />} />{' '}
        <Route path="/register" element={<AuthPage mode="register" />} />{' '}
        <Route path="*" element={<Navigate to="/login" replace />} />{' '}
      </Routes>
    );
  }
  return (
    <Routes>
      {' '}
      <Route element={<Layout />}>
        {' '}
        <Route index element={<DashboardPage />} /> <Route path="customers" element={<CustomersPage />} />{' '}
        <Route path="customers/:id" element={<CustomerDetailPage />} />{' '}
        <Route path="add" element={<AddEntryPage />} /> <Route path="reminders" element={<RemindersPage />} />{' '}
        <Route path="stock" element={<StockPage />} /> <Route path="trust" element={<TrustPage />} />{' '}
      </Route>{' '}
      <Route path="*" element={<Navigate to="/" replace />} />{' '}
    </Routes>
  );
}
