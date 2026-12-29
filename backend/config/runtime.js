function getPublicApiBaseUrl(env = process.env) {
    const configuredUrl = typeof env.PUBLIC_API_BASE_URL === 'string'
        ? env.PUBLIC_API_BASE_URL.trim()
        : '';
    if (!configuredUrl) {
        return '';
    }

    let parsedUrl;
    try {
        parsedUrl = new URL(configuredUrl);
    } catch {
        throw new Error('PUBLIC_API_BASE_URL must be an HTTP(S) origin');
    }

    if (
        !['http:', 'https:'].includes(parsedUrl.protocol)
        || parsedUrl.pathname !== '/'
        || parsedUrl.search
        || parsedUrl.hash
        || parsedUrl.username
        || parsedUrl.password
    ) {
        throw new Error('PUBLIC_API_BASE_URL must be an HTTP(S) origin');
    }
    if (env.NODE_ENV === 'production' && parsedUrl.protocol !== 'https:') {
        throw new Error('PUBLIC_API_BASE_URL must use HTTPS in production');
    }

    return parsedUrl.origin;
}

module.exports = { getPublicApiBaseUrl };
