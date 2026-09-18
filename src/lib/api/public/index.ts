/**
 * Public (storefront) API surface.
 *
 * Split by domain — products, categories, settings — so each request has exactly
 * one owner. Everything here is an unauthenticated read of public-safe data and
 * every call goes through `../api`, the single HTTP layer.
 *
 * This is deliberately separate from `../admin`: the storefront must never be
 * able to reach an admin path, and an admin screen must not accidentally pick up
 * a cached public read.
 */
export { categoriesApi } from './categories';
export { productsApi } from './products';
export type { PublicProductQuery } from './products';
export { settingsApi } from './settings';
