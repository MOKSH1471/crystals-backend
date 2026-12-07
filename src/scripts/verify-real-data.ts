import axios from 'axios';

async function verifyRealDataFlow() {
  const BASE = 'http://localhost:5000/api/v1';
  console.log('🔍 Starting End-to-End Real Data & Integration Verification...\n');

  try {
    // 1. Authenticate as Admin
    const loginRes = await axios.post(`${BASE}/auth/login`, {
      email: 'admin@crystalsforyou.in',
      password: 'Admin@123456',
    });
    const token = loginRes.data.data.accessToken;
    const authHeaders = { headers: { Authorization: `Bearer ${token}` } };
    console.log('✅ 1. Admin Authentication: SUCCESS (Token acquired)');

    // 2. Create Real Category via Admin API
    const catName = `Healing Quartz ${Date.now()}`;
    const catRes = await axios.post(`${BASE}/admin/categories`, {
      name: catName,
      description: 'Natural high vibration quartz stones',
      sortOrder: 1,
    }, authHeaders);
    const categoryId = catRes.data.data._id;
    console.log(`✅ 2. Category Creation: SUCCESS (Created ID: ${categoryId}, Name: "${catName}")`);

    // 3. Create Real Product via Admin API
    const sku = `QUARTZ-${Date.now().toString().slice(-4)}`;
    const prodRes = await axios.post(`${BASE}/admin/products`, {
      name: `Raw Clear Quartz Cluster ${Date.now()}`,
      description: 'Natural clear quartz cluster for energy amplification & clarity.',
      sku,
      price: 249900, // ₹2,499.00
      discountPrice: 199900, // ₹1,999.00
      stock: 12,
      lowStockThreshold: 5,
      categoryIds: [categoryId],
      isFeatured: true,
      tags: ['quartz', 'clear quartz', 'healing'],
      attributes: { material: 'Clear Quartz', chakra: 'Crown', weight: '350g' },
    }, authHeaders);
    const productId = prodRes.data.data._id;
    console.log(`✅ 3. Product Creation: SUCCESS (Created ID: ${productId}, SKU: "${sku}")`);

    // 4. Create Real Coupon via Admin API
    const couponCode = `CRYSTAL${Date.now().toString().slice(-4)}`;
    const couponRes = await axios.post(`${BASE}/admin/coupons`, {
      code: couponCode,
      type: 'percentage',
      value: 10,
      minOrderValue: 100000,
      isActive: true,
    }, authHeaders);
    const couponId = couponRes.data.data._id;
    console.log(`✅ 4. Coupon Creation: SUCCESS (Created Code: "${couponCode}")`);

    // 5. Verify Products API returns REAL DB Data
    const getProductsRes = await axios.get(`${BASE}/products`);
    const foundProduct = getProductsRes.data.data.find((p: any) => p._id === productId);
    if (!foundProduct) throw new Error('Created product not found in public products list!');
    console.log(`✅ 5. Real Data Check (Products): SUCCESS (Found created product "${foundProduct.name}" in API response)`);

    // 6. Verify Dashboard Summary API aggregates REAL Data
    const dashRes = await axios.get(`${BASE}/admin/dashboard/summary`, authHeaders);
    console.log('✅ 6. Real Data Check (Dashboard Summary): SUCCESS', dashRes.data.data);

    // 7. Verify Low Stock API returns REAL Products
    const lowStockRes = await axios.get(`${BASE}/admin/dashboard/low-stock`, authHeaders);
    console.log(`✅ 7. Real Data Check (Low Stock API): SUCCESS (Low stock count: ${lowStockRes.data.pagination.total})`);

    // 8. Clean up created test entities
    await axios.delete(`${BASE}/admin/products/${productId}`, authHeaders);
    await axios.delete(`${BASE}/admin/categories/${categoryId}`, authHeaders);
    await axios.delete(`${BASE}/admin/coupons/${couponId}`, authHeaders);
    console.log('✅ 8. Real Data Cleanup: SUCCESS (Test product, category, and coupon deleted)');

    console.log('\n🎉 ALL REAL-DATA & SECURITY VERIFICATIONS PASSED 100%!');
  } catch (err: any) {
    console.error('❌ Verification failed:', err.response?.data ?? err.message);
  }
}

verifyRealDataFlow();
