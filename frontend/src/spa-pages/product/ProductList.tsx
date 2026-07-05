// @ts-nocheck
import React from 'react';
import { Navigate, useParams } from 'react-router-dom';

const ProductList = () => {
  const { shopId } = useParams();
  return <Navigate to={`/dashboard/shop/${shopId}/inventory`} replace />;
};

export default ProductList;

