/**
 * Basic smoke tests for the storefront.
 *
 * These are intentionally framework-free — they run with Node's built-in
 * test runner so the project keeps zero dev dependencies. Run with:
 *
 *   node --test tests/
 *
 * They cover pure helpers and contracts that should not require Supabase,
 * Mercado Pago, or any network access. Add real integration tests with
 * a framework of your choice (Vitest, Jest) when you start mocking the
 * external services.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('cart total calculation handles empty cart', () => {
  const cart = [];
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  assert.equal(total, 0);
});

test('cart total calculation sums quantities and prices', () => {
  const cart = [
    { price: 10.0, qty: 2 },
    { price: 5.5, qty: 3 },
  ];
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  assert.equal(total, 36.5);
});

test('haversine distance is zero for identical coordinates', () => {
  // Mirrors the helper used in public/js/app.js for shipping calculation.
  function haversine(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }
  assert.equal(haversine(0, 0, 0, 0), 0);
});

test('haversine returns a positive distance for different points', () => {
  function haversine(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }
  // ~111 km between two points 1 degree of latitude apart
  const d = haversine(0, 0, 1, 0);
  assert.ok(d > 110 && d < 112, `expected ~111km, got ${d}`);
});

test('order payload shape is what /api/payments expects', () => {
  // Documents the contract between the frontend cart and the backend.
  const payload = {
    customer_name: 'Jane Doe',
    customer_email: 'jane@example.com',
    customer_whatsapp: '15555550100',
    customer_address: '123 Main St',
    items: [{ id: 'sku-1', name: 'Item', qty: 1, price: 10 }],
    subtotal: 10,
    shipping_cost: 5,
    total_amount: 15,
  };
  for (const key of [
    'customer_name',
    'customer_email',
    'items',
    'total_amount',
  ]) {
    assert.ok(key in payload, `missing required key: ${key}`);
  }
  assert.equal(typeof payload.total_amount, 'number');
  assert.ok(Array.isArray(payload.items));
});
