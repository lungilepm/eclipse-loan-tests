// helpers/authenticator.js
const fs = require('fs');
const path = require('path');
const config = require('../config/hostsConfig');

class Authenticator {
  constructor(apiContext) {
    this.apiContext = apiContext; // ✅ This is an APIRequestContext instance
    this.baseUrl = config.HOST.baseUrl;
    this.endpoint = 'eclipse-conductor/rest/v1/authentication/login';
    this.cacheFile = path.resolve(__dirname, '../token_cache.json');
  }

  static mask(v, show = 2) {
    if (!v) return '<empty>';
    return v.slice(0, show) + '*'.repeat(Math.max(0, v.length - show));
  }

  resolveCredentials(username, password) {
    const maskedMarkers = ['************', '<env>', '<ENV>', '<masked>'];
    const envPass = process.env.API_PASSWORD;
    const useEnvPass = maskedMarkers.includes(password?.trim());
    const resolvedPass = useEnvPass ? envPass : password;
    if (!resolvedPass) {
      throw new Error('Missing username/password value.');
    }
    return { username, password: resolvedPass };
  }

  loginUrl() {
    return `${this.baseUrl}/${this.endpoint}`;
  }

  readTokenCache() {
    try {
      if (fs.existsSync(this.cacheFile)) {
        const data = fs.readFileSync(this.cacheFile, 'utf8');
        return JSON.parse(data);
      }
    } catch (err) {
      console.warn(`Failed to read token cache: ${err.message}`);
    }
    return null;
  }

  writeTokenCache(responseBody) {
    try {
      fs.writeFileSync(this.cacheFile, JSON.stringify(responseBody, null, 2));
    } catch (err) {
      console.warn(`Failed to write token cache: ${err.message}`);
    }
  }

  isExpired(cachedResponse) {
    if (!cachedResponse || !cachedResponse.expires) return true;
    const expiry = new Date(cachedResponse.expires);
    return expiry <= new Date();
  }

  async postAuthLogin(credentials = null, isRetry = false) {
    let creds = credentials || {
      identity: config.HOST.username,
      password: config.HOST.password,
    };

    const { username, password } = this.resolveCredentials(creds.identity, creds.password);
    creds = { identity: username, password };

    const payload = {
      identity: creds.identity,
      password: creds.password,
    };

    const headers = {
      'compress_token': 'true',
      'Accept': '*/*',
      'Content-Type': 'application/json',
      'User-Agent': 'automation-suite/1.0',
    };

    const cached = this.readTokenCache();
    if (cached && !this.isExpired(cached)) {
      console.log('Token still valid → loaded cached authentication.json');
      return {
        status: () => 200,
        headers: () => ({}),
        json: async () => cached,
        text: async () => JSON.stringify(cached),
      };
    }

    console.log('Token expired → new login request triggered');
    const response = await this.apiContext.post(this.endpoint, {
      data: payload,
      headers: headers,
      failOnStatusCode: false,
    });

    if (response.status() === 200) {
      const responseBody = await response.json();
      this.writeTokenCache(responseBody);
      return response;
    }

    if (!isRetry && response.status() === 401) {
      console.log('Received 401, invalidating cache and retrying');
      if (fs.existsSync(this.cacheFile)) {
        fs.unlinkSync(this.cacheFile);
      }
      return this.postAuthLogin(credentials, true);
    }

    return response;
  }

  async getAuthToken(credentials = null) {
    const response = await this.postAuthLogin(credentials);
    const body = await response.json();
    return body.headerValue;
  }
}

module.exports = { Authenticator };