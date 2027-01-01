import { Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar.jsx';
import { Footer } from './components/Footer.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { MarketplacePage } from './pages/MarketplacePage.jsx';
import { CropDetailPage } from './pages/CropDetailPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { BuyerOrdersPage } from './pages/BuyerOrdersPage.jsx';
import { FarmerDashboardPage } from './pages/FarmerDashboardPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <div className="page-shell">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<MarketplacePage />} />
          <Route path="/crops/:id" element={<CropDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/my-orders"
            element={
              <ProtectedRoute allowedRoles={['buyer']}>
                <BuyerOrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
