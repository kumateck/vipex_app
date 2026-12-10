import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { useListInventoryProductOptionsQuery } from '@/features/inventory/products/api/inventory-products.api';
import { useGetStockLevelQuery, useListStockMovementsQuery } from '@/features/inventory/api';
import { formatBaseQuantityWithBestUnits } from '@/shared/inventory/quantity-display';
import { useAuthStore } from '@/stores/auth-store';

/** One product at one store: level, pending figures and the last 20 movements. */
export function useStockLevelDetail() {
  const { productId = '', locationId = '' } = useParams<{
    productId: string;
    locationId: string;
  }>();
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const valid = Boolean(productId && locationId);

  const level = useGetStockLevelQuery({ productId, locationId }, { skip: !valid });
  const { data: products = [] } = useListInventoryProductOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { data: locations = [] } = useListInventoryLocationOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const movements = useListStockMovementsQuery(
    { page: 1, pageSize: 20, filters: { companyId, productId, locationId } },
    { skip: !companyId || !valid },
  );

  const productIdOfLevel = level.data?.productId;
  const locationIdOfLevel = level.data?.locationId;

  const view = useMemo(() => {
    const product = products.find((row) => row.id === productIdOfLevel);
    const conversions = (product?.unitConversions ?? []).map((conversion) => ({
      unitOfMeasure: conversion.unitOfMeasure,
      factorToBase: Number.parseInt(conversion.factorToBase, 10),
    }));
    return {
      productName: product?.name ?? 'Unknown product',
      locationName:
        locations.find((row) => row.id === locationIdOfLevel)?.name ?? 'Unknown location',
      quantity: (value: string) => formatBaseQuantityWithBestUnits(value, conversions),
    };
  }, [products, locations, productIdOfLevel, locationIdOfLevel]);

  return { valid, level, movements, view };
}
