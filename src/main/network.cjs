'use strict';

// Deterministic network event assembler. Never collect request/response bodies,
// cookies, authorization headers or full query strings.
const MAX_EVENTS = 250;
const HEADER_ALLOWLIST = ['content-type', 'cache-control', 'content-encoding', 'content-length', 'server', 'vary', 'age', 'etag'];
const REQUEST_ALLOWLIST = ['accept', 'accept-language', 'content-type', 'origin', 'sec-fetch-mode', 'sec-fetch-site', 'sec-fetch-dest'];
function publicRequestHeaders(headers={}){
 const output={};
 for(const [key,value] of Object.entries(headers)){
  if(REQUEST_ALLOWLIST.includes(key.toLowerCase())&&(typeof value==='string'||typeof value==='number'))output[key.toLowerCase()]=String(value).slice(0,300);
 }
 return output;
}

function displayUrl(raw) {
  try {
    const u = new URL(raw);
    if (!['http:', 'https:'].includes(u.protocol)) return '[non-web resource]';
    u.username = '';
    u.password = '';
    u.search = ''; // strip tokens, tracking IDs and other sensitive query values
    u.hash = '';
    return u.toString();
  } catch { return '[invalid URL]'; }
}
function publicHeaders(headers = {}) {
  const output = {};
  for (const [key, value] of Object.entries(headers)) {
    if (HEADER_ALLOWLIST.includes(key.toLowerCase()) && (typeof value === 'string' || typeof value === 'number')) {
      output[key.toLowerCase()] = String(value).slice(0, 300);
    }
  }
  return output;
}
function createCapture(limit = MAX_EVENTS) {
  const requests = new Map();
  function ingest(method, params) {
    if (!params || typeof params.requestId !== 'string') return false;
    const id = params.requestId;
    if (method === 'Network.requestWillBeSent') {
      // CDP reuses the same requestId across redirects: retain the count
      // when replacing the request summary for the redirected destination.
      const previous=requests.get(id);
      const redirectCount=(previous?.redirectCount||0)+(params.redirectResponse?1:0);
      requests.set(id, {
        id, url: displayUrl(params.request?.url), method: String(params.request?.method || 'GET'),
        type: params.type || 'Other', status: null, mimeType: '', protocol: '',
        fromDiskCache: false, fromServiceWorker: false, size: 0, durationMs: null,
        startedAt: Number(params.timestamp) || 0, state: 'pending', headers: {}, requestHeaders: publicRequestHeaders(params.request?.headers), redirectCount,
        initiatorUrl: displayUrl(params.initiator?.url || params.initiator?.stack?.callFrames?.[0]?.url || ''),
        initiatorRequestId: typeof params.initiator?.requestId==='string'?params.initiator.requestId:null
      });
      while (requests.size > limit) requests.delete(requests.keys().next().value);
      return true;
    }
    const item = requests.get(id);
    if (!item) return false;
    if (method === 'Network.responseReceived') {
      const response = params.response || {};
      item.status = Number.isFinite(response.status) ? response.status : null;
      item.type = params.type || item.type;
      item.mimeType = String(response.mimeType || '');
      item.protocol = String(response.protocol || '');
      item.fromDiskCache = Boolean(response.fromDiskCache);
      item.fromServiceWorker = Boolean(response.fromServiceWorker);
      item.headers = publicHeaders(response.headers);
      item.state = 'receiving';
    } else if (method === 'Network.loadingFinished') {
      item.size = Math.max(0, Number(params.encodedDataLength) || 0);
      item.durationMs = Math.max(0, Math.round(((Number(params.timestamp) || item.startedAt) - item.startedAt) * 1000));
      item.state = 'finished';
    } else if (method === 'Network.loadingFailed') {
      item.durationMs = Math.max(0, Math.round(((Number(params.timestamp) || item.startedAt) - item.startedAt) * 1000));
      item.state = params.canceled ? 'cancelled' : 'failed';
      item.error = String(params.errorText || 'Request failed').slice(0, 120);
    } else {
      return false;
    }
    return true;
  }
  return {
    ingest,
    clear: () => requests.clear(),
    list: () => Array.from(requests.values()).reverse().map(item => ({ ...item, headers: { ...item.headers },requestHeaders:{...item.requestHeaders} })),
    size: () => requests.size
  };
}
module.exports = { createCapture, displayUrl, publicHeaders, publicRequestHeaders };
