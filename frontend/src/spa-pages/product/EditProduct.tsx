// @ts-nocheck
import React from 'react';
import { useParams } from 'react-router-dom';
import LegacyCatalogNotice from '../../components/catalog/LegacyCatalogNotice';

const EditProduct = () => {
  const { shopId } = useParams();

  return (
    <LegacyCatalogNotice
      title="Product editing moved to the master catalog"
      description="This shop can no longer edit product names, images, brands, or catalog attributes directly. Those fields are now controlled by admin so product data stays consistent across shops."
      primaryTo={`/dashboard/shop/${shopId}/inventory`}
      primaryLabel="Manage inventory"
      secondaryTo={`/dashboard/shop/${shopId}/create-product`}
      secondaryLabel="Add from catalog"
    />
  );
};

export default EditProduct;

