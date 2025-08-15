(function() {
    'use strict';
    
    const shouldBlockRequest = (bodyString) => {
        return bodyString && bodyString.includes('"operationName":"CLCSInterstitial');
    };
    
    const getBodyString = (body) => {
        if (!body) return '';
        if (typeof body === 'string') return body;
        if (body instanceof FormData) return '';
        try {
            return JSON.stringify(body);
        } catch {
            return '';
        }
    };
    
    const originalFetch = window.fetch;
    window.fetch = function(url, options = {}) {
        if (url?.includes('/graphql') && options.method === 'POST') {
            const bodyString = getBodyString(options.body);
            if (shouldBlockRequest(bodyString)) {
                return Promise.reject(new Error('Request blocked'));
            }
        }
        return originalFetch.apply(this, arguments);
    };
    const originalXHR = window.XMLHttpRequest;
    window.XMLHttpRequest = function() {
        const xhr = new originalXHR();
        const originalSend = xhr.send;
        const originalOpen = xhr.open;
        
        xhr.open = function(method, url, ...args) {
            xhr._method = method;
            xhr._url = url;
            return originalOpen.apply(this, arguments);
        };
        
        xhr.send = function(data) {
            if (this._method === 'POST' && this._url?.includes('/graphql')) {
                const bodyString = getBodyString(data);
                if (shouldBlockRequest(bodyString)) {
                    this.abort();
                    return;
                }
            }
            return originalSend.apply(this, arguments);
        };
        
        return xhr;
    };
    
    Object.setPrototypeOf(window.XMLHttpRequest, originalXHR);
    window.XMLHttpRequest.prototype = originalXHR.prototype;
})();
