// tests/auth-api.spec.js
const { test, expect, request } = require('@playwright/test');
const { Authenticator } = require('../helpers/authenticator');
const config = require('../config/hostsConfig');

let authenticator;
let apiContext;

test.beforeAll(async () => {
  apiContext = await request.newContext({
    baseURL: config.HOST.baseUrl,
  });
  authenticator = new Authenticator(apiContext);
});

test.afterAll(async () => {
  await apiContext.dispose();
});

test('Successfully authenticate with valid credentials', async () => {
  const response = await authenticator.postAuthLogin();
  expect(response.status()).toBe(200);

  const token = await authenticator.getAuthToken();
  expect(token).toBeTruthy();
  expect(token.length).toBeGreaterThan(20);
});