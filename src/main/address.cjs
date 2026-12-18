'use strict';

/**
 * Handwritten lexical scanner and address parser.
 * Kept separate from Chromium navigation so it is independently testable.
 * The lexer produces lexical categories; the parser decides URL vs search.
 */
function lexAddress(source) {
  const tokens = [];
  const input = String(source ?? '');
  let i = 0;
  while (i < input.length) {
    const start = i;
    const c = input[i];
    if (/\s/.test(c)) {
      while (i < input.length && /\s/.test(input[i])) i++;
      tokens.push({ kind: 'space', value: input.slice(start, i), start, end: i });
    } else if (/[a-zA-Z0-9_-]/.test(c)) {
      while (i < input.length && /[a-zA-Z0-9_-]/.test(input[i])) i++;
      tokens.push({ kind: 'word', value: input.slice(start, i), start, end: i });
    } else {
      i++;
      tokens.push({ kind: 'punctuation', value: c, start, end: i });
    }
  }
  return tokens;
}

function parseAddress(value) {
  const input = String(value ?? '').trim();
  const tokens = lexAddress(input);
  if (!input) return { kind: 'empty', tokens };
  if (tokens.some(token => token.kind === 'space')) {
    return { kind: 'search', url: searchUrl(input), tokens };
  }

  const localHost = /^(localhost|127(?:\.\d{1,3}){3}|\[::1\])(?::\d{1,5})?(?:[/?#].*)?$/i.test(input);
  const domain = /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d{1,5})?(?:[/?#].*)?$/i.test(input);
  const ip = /^(?:\d{1,3}\.){3}\d{1,3}(?::\d{1,5})?(?:[/?#].*)?$/.test(input);
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(input) && !localHost && !domain && !ip;
  if (hasScheme && !/^https?:\/\//i.test(input)) {
    return { kind: 'blocked', reason: 'Only HTTP and HTTPS websites can be opened.', tokens };
  }
  if (hasScheme || localHost || domain || ip) {
    try {
      const candidate = hasScheme ? input : (localHost ? 'http://' : 'https://') + input;
      const url = new URL(candidate);
      if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) throw Error('Invalid address');
      if (url.username || url.password) return { kind: 'blocked', reason: 'Credentials in addresses are not supported.', tokens };
      return { kind: 'url', url: url.toString(), tokens };
    } catch {
      return { kind: 'blocked', reason: 'Invalid website address.', tokens };
    }
  }
  return { kind: 'search', url: searchUrl(input), tokens };
}

function searchUrl(query) {
  return 'https://www.google.com/search?q=' + encodeURIComponent(query);
}

module.exports = { lexAddress, parseAddress };
