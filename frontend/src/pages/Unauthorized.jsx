import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LockClosedIcon } from '@heroicons/react/24/outline';

const Unauthorized = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-md mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="bg-red-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
              <LockClosedIcon className="h-12 w-12 text-red-600" />
            </div>
            <h1 className="text-3xl font-bold mb-4">Access Denied</h1>
            <p className="text-secondary-600 mb-8">
              You don't have permission to access this page. Please contact your administrator if you believe this is a mistake.
            </p>
            <div className="space-x-4">
              <button onClick={() => navigate(-1)} className="btn-secondary">
                Go Back
              </button>
              <Link to="/" className="btn-primary">
                Go Home
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Unauthorized;