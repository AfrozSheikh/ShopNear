import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Layout = () => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (!loading && user && (user.role === 'admin' || user.role === 'shop_owner')) {
    const allowedSharedPaths = ['/profile', '/change-password', '/401', '/404'];
    const isAllowed = allowedSharedPaths.some(path => location.pathname.startsWith(path));

    if (!isAllowed) {
      if (user.role === 'admin') {
        return <Navigate to="/admin/dashboard" replace />;
      } else if (user.role === 'shop_owner') {
        return <Navigate to="/dashboard/my-shops" replace />;
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default Layout;
