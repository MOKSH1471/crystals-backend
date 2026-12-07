import axios from 'axios';

async function runAudit() {
  const BASE = 'http://localhost:5000/api/v1';
  const results: Record<string, string> = {};

  try {
    const healthRes = await axios.get('http://localhost:5000/health');
    results['GET /health'] = healthRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const readyRes = await axios.get('http://localhost:5000/ready');
    results['GET /ready'] = readyRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const loginRes = await axios.post(`${BASE}/auth/login`, {
      email: 'admin@crystalsforyou.in',
      password: 'Admin@123456',
    });
    const token = loginRes.data.data.accessToken;
    results['POST /auth/login'] = loginRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

    const meRes = await axios.get(`${BASE}/users/me`, authHeaders);
    results['GET /users/me'] = meRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const dashSumRes = await axios.get(`${BASE}/admin/dashboard/summary`, authHeaders);
    results['GET /admin/dashboard/summary'] = dashSumRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const lowStockRes = await axios.get(`${BASE}/admin/dashboard/low-stock`, authHeaders);
    results['GET /admin/dashboard/low-stock'] = lowStockRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const catGetRes = await axios.get(`${BASE}/categories`);
    results['GET /categories'] = catGetRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const testCatSlug = `test-cat-${Date.now()}`;
    const catPostRes = await axios.post(
      `${BASE}/admin/categories`,
      { name: testCatSlug, description: 'Test category' },
      authHeaders,
    );
    const catId = catPostRes.data.data._id;
    results['POST /admin/categories'] = catPostRes.status === 201 ? '✅ 201 Created' : '❌ Failed';

    const catPatchRes = await axios.patch(
      `${BASE}/admin/categories/${catId}`,
      { description: 'Updated test category' },
      authHeaders,
    );
    results['PATCH /admin/categories/:id'] = catPatchRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const prodGetRes = await axios.get(`${BASE}/products`);
    results['GET /products'] = prodGetRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const testSku = `TEST-SKU-${Date.now()}`;
    const prodPostRes = await axios.post(
      `${BASE}/admin/products`,
      {
        name: `Test Crystal ${Date.now()}`,
        description: 'A beautiful test healing crystal',
        sku: testSku,
        price: 150000,
        stock: 20,
        categoryIds: [catId],
      },
      authHeaders,
    );
    const prodId = prodPostRes.data.data._id;
    results['POST /admin/products'] = prodPostRes.status === 201 ? '✅ 201 Created' : '❌ Failed';

    const prodPatchRes = await axios.patch(
      `${BASE}/admin/products/${prodId}`,
      { price: 120000 },
      authHeaders,
    );
    results['PATCH /admin/products/:id'] = prodPatchRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const stockPatchRes = await axios.patch(
      `${BASE}/admin/products/${prodId}/stock`,
      { adjustment: 5, reason: 'Audit addition' },
      authHeaders,
    );
    results['PATCH /admin/products/:id/stock'] = stockPatchRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const prodDeleteRes = await axios.delete(`${BASE}/admin/products/${prodId}`, authHeaders);
    results['DELETE /admin/products/:id'] = prodDeleteRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const catDeleteRes = await axios.delete(`${BASE}/admin/categories/${catId}`, authHeaders);
    results['DELETE /admin/categories/:id'] = catDeleteRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const testCouponCode = `TEST${Date.now()}`;
    const couponPostRes = await axios.post(
      `${BASE}/admin/coupons`,
      { code: testCouponCode, type: 'percentage', value: 15 },
      authHeaders,
    );
    const couponId = couponPostRes.data.data._id;
    results['POST /admin/coupons'] = couponPostRes.status === 201 ? '✅ 201 Created' : '❌ Failed';

    const couponGetRes = await axios.get(`${BASE}/admin/coupons`, authHeaders);
    results['GET /admin/coupons'] = couponGetRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const couponPatchRes = await axios.patch(
      `${BASE}/admin/coupons/${couponId}`,
      { isActive: false },
      authHeaders,
    );
    results['PATCH /admin/coupons/:id'] = couponPatchRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const couponDeleteRes = await axios.delete(`${BASE}/admin/coupons/${couponId}`, authHeaders);
    results['DELETE /admin/coupons/:id'] = couponDeleteRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const ordersGetRes = await axios.get(`${BASE}/admin/orders`, authHeaders);
    results['GET /admin/orders'] = ordersGetRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    const reviewsGetRes = await axios.get(`${BASE}/admin/reviews`, authHeaders);
    results['GET /admin/reviews'] = reviewsGetRes.status === 200 ? '✅ 200 OK' : '❌ Failed';

    console.log('\n========================================');
    console.log('   ADMIN API ENDPOINTS AUDIT RESULTS    ');
    console.log('========================================');
    console.table(results);
  } catch (err: any) {
    console.error('Audit failed at step:', err.config?.method, err.config?.url, err.response?.status, err.response?.data);
  }
}

runAudit();
