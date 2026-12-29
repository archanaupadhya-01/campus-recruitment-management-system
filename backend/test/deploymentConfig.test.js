const assert = require('node:assert/strict');
const test = require('node:test');

const { getDatabaseConfig } = require('../config/db');
const { getPublicApiBaseUrl } = require('../config/runtime');

const productionDatabaseEnv = {
    NODE_ENV: 'production',
    DB_HOST: 'mysql.example.net',
    DB_PORT: '3307',
    DB_USER: 'campus_app',
    DB_PASSWORD: 'sensitive-test-value',
    DB_NAME: 'campus_recruitment_management'
};

test('requires production database credentials without exposing their values', () => {
    assert.throws(
        () => getDatabaseConfig({ NODE_ENV: 'production', DB_PASSWORD: 'do-not-print' }),
        (error) => (
            /DB_HOST, DB_USER, DB_NAME/.test(error.message)
            && !error.message.includes('do-not-print')
        )
    );
});

test('configures production MySQL TLS with certificate verification and optional CA', () => {
    const config = getDatabaseConfig({
        ...productionDatabaseEnv,
        DB_SSL_CA: 'test-ca-certificate'
    });

    assert.equal(config.host, 'mysql.example.net');
    assert.equal(config.port, 3307);
    assert.equal(config.user, 'campus_app');
    assert.equal(config.database, 'campus_recruitment_management');
    assert.deepEqual(config.ssl, {
        rejectUnauthorized: true,
        ca: 'test-ca-certificate'
    });
});

test('allows an explicitly non-TLS local database configuration', () => {
    const config = getDatabaseConfig({ ...productionDatabaseEnv, DB_SSL: 'false' });
    assert.equal(config.ssl, undefined);
});

test('rejects invalid database ports and TLS flags', () => {
    assert.throws(
        () => getDatabaseConfig({ ...productionDatabaseEnv, DB_PORT: 'not-a-port' }),
        /DB_PORT must be an integer/
    );
    assert.throws(
        () => getDatabaseConfig({ ...productionDatabaseEnv, DB_SSL: 'sometimes' }),
        /DB_SSL must be true, false, 1, or 0/
    );
});

test('keeps the API same-origin by default and accepts a secure production origin', () => {
    assert.equal(getPublicApiBaseUrl({ NODE_ENV: 'production' }), '');
    assert.equal(
        getPublicApiBaseUrl({
            NODE_ENV: 'production',
            PUBLIC_API_BASE_URL: 'https://api.example.net'
        }),
        'https://api.example.net'
    );
});

test('rejects insecure or path-based production API base URLs', () => {
    assert.throws(
        () => getPublicApiBaseUrl({
            NODE_ENV: 'production',
            PUBLIC_API_BASE_URL: 'http://api.example.net'
        }),
        /must use HTTPS/
    );
    assert.throws(
        () => getPublicApiBaseUrl({
            NODE_ENV: 'production',
            PUBLIC_API_BASE_URL: 'https://api.example.net/v1'
        }),
        /must be an HTTP\(S\) origin/
    );
});
