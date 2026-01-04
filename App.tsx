import React from 'react';
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Chatbot from './components/Chatbot';
import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import PremiumPage from './pages/PremiumPage';
import SellerDashboardPage from './pages/SellerDashboardPage';
import AdminPage from './pages/AdminPage';
import LoginPage from './pages/LoginPage';
import SignUpPage from './pages/SignUpPage';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import { CartProvider } from './contexts/CartContext';
import CartFlyout from './components/CartFlyout';
import MyOrdersPage from './pages/MyOrdersPage';
import CustomerChatCenterPage from './pages/CustomerChatCenterPage';

const App: React.FC = () => {
  return (
    <HashRouter>
      <AuthProvider>
        <CartProvider>
            <MainContent />
        </CartProvider>
      </AuthProvider>
    </HashRouter>
  );
};

const MainContent: React.FC = () => {
    const location = useLocation();
    const isAuthPage = location.pathname === '/login' || location.pathname === '/signup';
    const isDashboard = location.pathname.startsWith('/seller-dashboard') || location.pathname.startsWith('/admin') || location.pathname.startsWith('/messages');

    return (
        <div className="bg-gray-50 min-h-screen flex flex-col font-sans text-gray-800">
            {!isDashboard && !isAuthPage && <Header />}
            <main className="flex-grow">
                <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/shop/:id" element={<ShopPage />} />
                    <Route path="/premium" element={<PremiumPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/signup" element={<SignUpPage />} />
                    
                    <Route 
                      path="/seller-dashboard" 
                      element={
                        <ProtectedRoute>
                          <SellerDashboardPage />
                        </ProtectedRoute>
                      } 
                    />
                     <Route 
                      path="/my-orders" 
                      element={
                        <ProtectedRoute>
                          <MyOrdersPage />
                        </ProtectedRoute>
                      } 
                    />
                     <Route 
                      path="/messages" 
                      element={
                        <ProtectedRoute>
                          <CustomerChatCenterPage />
                        </ProtectedRoute>
                      } 
                    />
                    <Route 
                      path="/admin" 
                      element={
                        <ProtectedRoute>
                          <AdminPage />
                        </ProtectedRoute>
                      } 
                    />
                </Routes>
            </main>
            {!isDashboard && !isAuthPage && <Footer />}
            <Chatbot />
            <CartFlyout />
        </div>
    );
};

export default App;