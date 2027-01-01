import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-agriconnect-lite-integration-tests';
process.env.CLIENT_URL = 'http://localhost:5173';

const { createApp } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { Crop } = await import('../src/models/Crop.js');
const { Order } = await import('../src/models/Order.js');

let mongod;
let app;

let farmerToken;
let otherFarmerToken;
let buyerToken;
let createdCropId;
let pendingOrderId;
let acceptedOrderId;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri('agriconnect_lite_test'));
  await Promise.all([User.syncIndexes(), Crop.syncIndexes(), Order.syncIndexes()]);
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});

describe('AgriConnect Lite API', () => {
  it('GET /api/health returns healthy database status', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  it('registers farmer and buyer accounts and hides passwordHash', async () => {
    const farmerRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Suresh Kumar',
        email: 'suresh@farm.test',
        password: 'Password@123',
        role: 'farmer',
        location: 'Mysuru, Karnataka',
      })
      .expect(201);

    assert.equal(farmerRes.body.data.user.role, 'farmer');
    assert.equal(farmerRes.body.data.user.passwordHash, undefined);
    farmerToken = farmerRes.body.data.token;

    const otherFarmerRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Meena Rao',
        email: 'meena@farm.test',
        password: 'Password@123',
        role: 'farmer',
        location: 'Mandya, Karnataka',
      })
      .expect(201);
    otherFarmerToken = otherFarmerRes.body.data.token;

    const buyerRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Priya Nair',
        email: 'priya@buyer.test',
        password: 'Password@123',
        role: 'buyer',
        location: 'Bengaluru, Karnataka',
      })
      .expect(201);

    assert.equal(buyerRes.body.data.user.role, 'buyer');
    buyerToken = buyerRes.body.data.token;

    // Duplicate email rejected with 409
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Duplicate',
        email: 'suresh@farm.test',
        password: 'Password@123',
        role: 'buyer',
        location: 'Bengaluru',
      })
      .expect(409);
  });

  it('authenticates via /login and returns user from /me', async () => {
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'suresh@farm.test', password: 'WrongPassword' })
      .expect(401);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'suresh@farm.test', password: 'Password@123' })
      .expect(200);
    assert.ok(loginRes.body.data.token);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.data.token}`)
      .expect(200);
    assert.equal(meRes.body.data.user.email, 'suresh@farm.test');

    await request(app).get('/api/auth/me').expect(401);
  });

  it('enforces farmer role & ownership for crop CRUD', async () => {
    const cropPayload = {
      title: 'Fresh Baby Potatoes',
      category: 'vegetable',
      pricePerKg: 35,
      availableQtyKg: 100,
      harvestDate: '2026-12-28',
      location: 'Mysuru, Karnataka',
    };

    // Buyer cannot create crop
    await request(app)
      .post('/api/crops')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send(cropPayload)
      .expect(403);

    const createRes = await request(app)
      .post('/api/crops')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send(cropPayload)
      .expect(201);

    createdCropId = createRes.body.data._id;
    assert.equal(createRes.body.data.status, 'available');

    // Another farmer cannot edit or delete
    await request(app)
      .patch(`/api/crops/${createdCropId}`)
      .set('Authorization', `Bearer ${otherFarmerToken}`)
      .send({ pricePerKg: 999 })
      .expect(403);

    await request(app)
      .delete(`/api/crops/${createdCropId}`)
      .set('Authorization', `Bearer ${otherFarmerToken}`)
      .expect(403);

    // Invalid ObjectId yields 400
    await request(app).get('/api/crops/not-an-id').expect(400);

    // Filter crops by search, category, maxPrice
    const filteredRes = await request(app)
      .get('/api/crops?search=potato&category=vegetable&maxPrice=40')
      .expect(200);
    assert.equal(filteredRes.body.count, 1);
    assert.equal(filteredRes.body.data[0]._id, createdCropId);

    const emptyFilter = await request(app).get('/api/crops?maxPrice=10').expect(200);
    assert.equal(emptyFilter.body.count, 0);
  });

  it('returns crops sorted cheapest to highest price via ?sort=price_asc', async () => {
    // Create three crops with different prices using valid harvest dates (within 7 days)
    const validHarvestDate = new Date();
    validHarvestDate.setDate(validHarvestDate.getDate() + 5);
    const harvestStr = validHarvestDate.toISOString().slice(0, 10);

    await request(app)
      .post('/api/crops')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({
        title: 'Expensive Crop',
        category: 'fruit',
        pricePerKg: 200,
        availableQtyKg: 10,
        harvestDate: harvestStr,
        location: 'Mysuru, Karnataka',
      })
      .expect(201);

    await request(app)
      .post('/api/crops')
      .set('Authorization', `Bearer ${otherFarmerToken}`)
      .send({
        title: 'Cheap Crop',
        category: 'vegetable',
        pricePerKg: 10,
        availableQtyKg: 50,
        harvestDate: harvestStr,
        location: 'Mandya, Karnataka',
      })
      .expect(201);

    await request(app)
      .post('/api/crops')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({
        title: 'Medium Crop',
        category: 'grain',
        pricePerKg: 50,
        availableQtyKg: 30,
        harvestDate: harvestStr,
        location: 'Mysuru, Karnataka',
      })
      .expect(201);

    const res = await request(app).get('/api/crops?sort=price_asc').expect(200);
    assert.equal(res.body.success, true);
    const prices = res.body.data.map(c => Number(c.pricePerKg || 0));
    assert.ok(prices.length >= 3);
    const isNonDecreasing = prices.every((price, i, arr) => i === 0 || price >= arr[i - 1]);
    assert.ok(isNonDecreasing, `Expected non-decreasing prices, got: ${prices.join(', ')}`);
  });

  it('GET /api/crops/my-listings returns only the logged-in farmer\'s crops sorted newest first', async () => {
    // Create an additional crop for the other farmer
    const validHarvestDate = new Date();
    validHarvestDate.setDate(validHarvestDate.getDate() + 5);
    const harvestStr = validHarvestDate.toISOString().slice(0, 10);

    await request(app)
      .post('/api/crops')
      .set('Authorization', `Bearer ${otherFarmerToken}`)
      .send({
        title: 'Other Farmer Crop',
        category: 'fruit',
        pricePerKg: 100,
        availableQtyKg: 20,
        harvestDate: harvestStr,
        location: 'Mandya, Karnataka',
      })
      .expect(201);

    const res = await request(app)
      .get('/api/crops/my-listings')
      .set('Authorization', `Bearer ${farmerToken}`)
      .expect(200);
    assert.equal(res.body.success, true);
    // Only the farmer's own crop listings should appear
    const titles = res.body.data.map(c => c.title);
    assert.ok(titles.includes('Fresh Baby Potatoes'));
    // Should NOT include other farmer's crop
    assert.ok(!titles.includes('Other Farmer Crop'));
    // Newest first (createdAt descending)
    const createdAts = res.body.data.map(c => new Date(c.createdAt).getTime());
    const isDescending = createdAts.every((val, i, arr) => i === 0 || val <= arr[i - 1]);
    assert.ok(isDescending);
  });

  it('atomically deducts stock, snapshots unitPrice, and marks sold_out', async () => {
    // Farmer cannot place orders
    await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ cropId: createdCropId, quantityKg: 10 })
      .expect(403);

    // Order exceeding available stock fails cleanly
    await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ cropId: createdCropId, quantityKg: 150 })
      .expect(409);

    // First valid order deducts 40 kg (60 remaining)
    const order1 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ cropId: createdCropId, quantityKg: 40 })
      .expect(201);

    pendingOrderId = order1.body.data._id;
    assert.equal(order1.body.data.unitPrice, 35);
    assert.equal(order1.body.data.totalPrice, 1400);
    assert.equal(order1.body.data.status, 'pending');

    // Second valid order buys remaining 60 kg -> crop flips to sold_out
    const order2 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ cropId: createdCropId, quantityKg: 60 })
      .expect(201);

    acceptedOrderId = order2.body.data._id;

    const cropAfter = await request(app).get(`/api/crops/${createdCropId}`).expect(200);
    assert.equal(cropAfter.body.data.availableQtyKg, 0);
    assert.equal(cropAfter.body.data.status, 'sold_out');

    // Farmer updates price, title, and location later; old order snapshot stays unchanged
    await request(app)
      .patch(`/api/crops/${createdCropId}`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ pricePerKg: 50, title: 'Renamed Potatoes', location: 'Ooty, Tamil Nadu' })
      .expect(200);

    const myOrders = await request(app)
      .get('/api/orders/my-orders')
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(200);
    assert.equal(myOrders.body.count, 2);
    assert.equal(myOrders.body.data[0].unitPrice, 35);
    assert.equal(myOrders.body.data[0].cropTitle, 'Fresh Baby Potatoes');
    assert.equal(myOrders.body.data[0].cropLocation, 'Mysuru, Karnataka');
  });

  it('prevents deleting crops with active orders, preserves history after delete, and handles transitions safely', async () => {
    // Active pending orders block crop deletion
    await request(app)
      .delete(`/api/crops/${createdCropId}`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .expect(409);

    // Other farmer cannot update order status
    await request(app)
      .patch(`/api/orders/${pendingOrderId}/status`)
      .set('Authorization', `Bearer ${otherFarmerToken}`)
      .send({ status: 'accepted' })
      .expect(403);

    // Rejecting pendingOrderId restores 40 kg and flips crop back to available
    await request(app)
      .patch(`/api/orders/${pendingOrderId}/status`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ status: 'rejected' })
      .expect(200);

    const cropRestored = await request(app).get(`/api/crops/${createdCropId}`).expect(200);
    assert.equal(cropRestored.body.data.availableQtyKg, 40);
    assert.equal(cropRestored.body.data.status, 'available');

    // Double-reject must fail with 409 and NOT restore stock again
    await request(app)
      .patch(`/api/orders/${pendingOrderId}/status`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ status: 'rejected' })
      .expect(409);

    const cropStill40 = await request(app).get(`/api/crops/${createdCropId}`).expect(200);
    assert.equal(cropStill40.body.data.availableQtyKg, 40);

    // Invalid jump pending -> delivered blocked
    await request(app)
      .patch(`/api/orders/${acceptedOrderId}/status`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ status: 'delivered' })
      .expect(409);

    // Valid flow: pending -> accepted -> delivered
    await request(app)
      .patch(`/api/orders/${acceptedOrderId}/status`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ status: 'accepted' })
      .expect(200);

    // Buyer cannot cancel after farmer accepted
    await request(app)
      .patch(`/api/orders/${acceptedOrderId}/cancel`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(409);

    await request(app)
      .patch(`/api/orders/${acceptedOrderId}/status`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ status: 'delivered' })
      .expect(200);

    // Now no active orders remain -> delete succeeds
    await request(app)
      .delete(`/api/crops/${createdCropId}`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .expect(200);

    // Order history still retains cropTitle snapshot even after crop deletion
    const historyAfterDelete = await request(app)
      .get('/api/orders/my-orders')
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(200);
    assert.equal(historyAfterDelete.body.data[0].crop, null);
    assert.equal(historyAfterDelete.body.data[0].cropTitle, 'Fresh Baby Potatoes');
  });

  it('supports buyer cancel on pending orders and farmer cancel & restock on accepted orders', async () => {
    const cropRes = await request(app)
      .post('/api/crops')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({
        title: 'Fresh Alphonso Mangoes',
        category: 'fruit',
        pricePerKg: 180,
        availableQtyKg: 20,
        harvestDate: '2026-12-30',
        location: 'Ratnagiri, Maharashtra',
      })
      .expect(201);

    const mangoId = cropRes.body.data._id;

    // Validation rejects tiny decimal that would round to 0 & absurd harvest dates
    await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ cropId: mangoId, quantityKg: 0.004 })
      .expect(400);

    await request(app)
      .post('/api/crops')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({
        title: 'Future Crop',
        category: 'fruit',
        pricePerKg: 100,
        availableQtyKg: 10,
        harvestDate: '2099-01-01',
        location: 'Ratnagiri',
      })
      .expect(400);

    await request(app)
      .post('/api/crops')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({
        title: 'Ancient Crop',
        category: 'grain',
        pricePerKg: 50,
        availableQtyKg: 10,
        harvestDate: '1990-01-01',
        location: 'Ratnagiri',
      })
      .expect(400);

    // Order all 20 kg -> sold_out
    const buyerCancelOrder = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ cropId: mangoId, quantityKg: 20 })
      .expect(201);

    // Farmer blocked from deleting sold_out mangoes while order is pending
    await request(app)
      .delete(`/api/crops/${mangoId}`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .expect(409);

    // Farmer cannot use buyer cancel endpoint
    await request(app)
      .patch(`/api/orders/${buyerCancelOrder.body.data._id}/cancel`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .expect(403);

    // Buyer cancels pending order -> stock returns to 20 kg & status becomes available
    await request(app)
      .patch(`/api/orders/${buyerCancelOrder.body.data._id}/cancel`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(200);

    // Double cancel blocked
    await request(app)
      .patch(`/api/orders/${buyerCancelOrder.body.data._id}/cancel`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(409);

    let mangoCheck = await request(app).get(`/api/crops/${mangoId}`).expect(200);
    assert.equal(mangoCheck.body.data.availableQtyKg, 20);
    assert.equal(mangoCheck.body.data.status, 'available');

    // Place another order -> farmer accepts -> farmer cancels -> stock returns to 20 kg
    const acceptedThenCancelled = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ cropId: mangoId, quantityKg: 15 })
      .expect(201);

    await request(app)
      .patch(`/api/orders/${acceptedThenCancelled.body.data._id}/status`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ status: 'accepted' })
      .expect(200);

    await request(app)
      .patch(`/api/orders/${acceptedThenCancelled.body.data._id}/status`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ status: 'cancelled' })
      .expect(200);

    // Double cancel blocked -> stock stays 20 kg
    await request(app)
      .patch(`/api/orders/${acceptedThenCancelled.body.data._id}/status`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ status: 'cancelled' })
      .expect(409);

    mangoCheck = await request(app).get(`/api/crops/${mangoId}`).expect(200);
    assert.equal(mangoCheck.body.data.availableQtyKg, 20);
    assert.equal(mangoCheck.body.data.status, 'available');
  });

  it('prevents concurrent overselling on the last stock', async () => {
    const cropRes = await request(app)
      .post('/api/crops')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({
        title: 'Limited Organic Saffron Box',
        category: 'other',
        pricePerKg: 500,
        availableQtyKg: 10,
        harvestDate: '2026-12-30',
        location: 'Pampore, J&K',
      })
      .expect(201);

    const limitedId = cropRes.body.data._id;

    const results = await Promise.all([
      request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ cropId: limitedId, quantityKg: 7 }),
      request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ cropId: limitedId, quantityKg: 7 }),
    ]);

    const statuses = results.map((r) => r.status).sort();
    assert.deepEqual(statuses, [201, 409]);

    const checkCrop = await request(app).get(`/api/crops/${limitedId}`).expect(200);
    assert.equal(checkCrop.body.data.availableQtyKg, 3);
  });
});
