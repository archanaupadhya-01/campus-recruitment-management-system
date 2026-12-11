const DEFAULT_APP_ORIGIN = 'http://localhost:3000';
const MIN_JWT_SECRET_BYTES = 32;

function getAuthConfig() {
    const jwtSecret = process.env.JWT_SECRET;
    if (
        typeof jwtSecret !== 'string'
        || Buffer.byteLength(jwtSecret, 'utf8') < MIN_JWT_SECRET_BYTES
    ) {
        throw new Error('JWT_SECRET must contain at least 32 bytes');
    }

    const configuredOrigin = process.env.APP_ORIGIN
        || (process.env.NODE_ENV === 'production' ? '' : DEFAULT_APP_ORIGIN);

    let appOrigin;
    try {
        const parsedOrigin = new URL(configuredOrigin);
        if (
            !['http:', 'https:'].includes(parsedOrigin.protocol)
            || parsedOrigin.pathname !== '/'
            || parsedOrigin.search
            || parsedOrigin.hash
            || parsedOrigin.username
            || parsedOrigin.password
        ) {
            throw new Error();
        }

        appOrigin = parsedOrigin.origin;
    } catch {
        throw new Error('APP_ORIGIN must be an origin such as https://app.example.com');
    }

    if (process.env.NODE_ENV === 'production' && !appOrigin.startsWith('https://')) {
        throw new Error('APP_ORIGIN must use HTTPS in production');
    }

    return {
        jwtSecret,
        appOrigin,
        secureCookies: appOrigin.startsWith('https://')
    };
}

module.exports = {
    getAuthConfig
};
