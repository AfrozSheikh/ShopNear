// @ts-nocheck
import React from 'react';
import { useParams } from 'react-router-dom';
import LegacyCatalogNotice from '../../components/catalog/LegacyCatalogNotice';

const BulkUpload = () => {
  const { shopId } = useParams();

  return (
    <LegacyCatalogNotice
      title="Bulk product upload is now admin-managed"
      description="Bulk creation of master products is no longer available in the shop-owner dashboard. Use the catalog-driven inventory flow to add approved products to this shop."
      primaryTo={`/dashboard/shop/${shopId}/create-product`}
      primaryLabel="Add inventory from catalog"
    />
  );
};

export default BulkUpload;

