import { formatBaseQuantityWithBestUnits } from '@/shared/inventory/quantity-display';

export type ProductConversionsById = ReadonlyMap<
  string,
  { unitOfMeasure: number; factorToBase: string }[]
>;

/** A base quantity shown in the product's best units, as the stock tables always did. */
export function formatStockQuantity(
  quantity: string | null | undefined,
  productId: string,
  conversionsById?: ProductConversionsById,
) {
  return formatBaseQuantityWithBestUnits(
    quantity ?? '0',
    (conversionsById?.get(productId) ?? []).map((conversion) => ({
      unitOfMeasure: conversion.unitOfMeasure,
      factorToBase: Number.parseInt(conversion.factorToBase, 10),
    })),
  );
}
