'use strict';

window.CAMPUS_API_BASE_URL = window.location.origin;
window.campusApiUrl = (path) => window.CAMPUS_API_BASE_URL + path;
window.campusApiFetch = (path, options = {}) => fetch(window.campusApiUrl(path), {
    ...options,
    credentials: 'same-origin'
});
