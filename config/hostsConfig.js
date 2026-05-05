// config/hostsConfig.js
export const HOST = {
    baseUrl: process.env.BASE_URL || 'https://eclipse-java-sandbox.ukheshe.rocks',
    username: process.env.TEST_USERNAME || 'lungilem',
    password: process.env.TEST_PASSWORD || '.ojtd9rimsrr',
    adminUsername: process.env.ADMIN_USERNAME || 'SB_API',
    adminPassword: process.env.ADMIN_PASSWORD || 'AdminPassword123!',
};
export const INFO = {
    environment: process.env.ENVIRONMENT || 'test',
    version: '1.0.0',
    timeout: 30000,
};