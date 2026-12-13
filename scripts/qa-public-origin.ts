import assert from 'node:assert/strict';
import { publicRedirectUrl } from '../lib/public-origin';

const loggedOutAdmin = {
  url: 'http://localhost:13184/admin',
  headers: new Headers({
    'x-forwarded-host': 'unikmo.com',
    'x-forwarded-proto': 'https',
  }),
};

assert.equal(
  publicRedirectUrl(loggedOutAdmin, '/admin/login').href,
  'https://unikmo.com/admin/login',
);

assert.equal(
  publicRedirectUrl(
    {
      url: 'http://localhost:13184/admin',
      headers: new Headers({
        'x-forwarded-host': 'localhost:13184, unikmo.com',
        'x-forwarded-proto': 'https, http',
        host: '127.0.0.1:13184',
      }),
    },
    '/admin/dashboard',
    'https://ignored.example',
  ).href,
  'https://unikmo.com/admin/dashboard',
);

assert.equal(
  publicRedirectUrl(
    {
      url: 'http://127.0.0.1:13184/admin',
      headers: new Headers({
        'x-forwarded-host': '127.0.0.1:13184',
        'x-forwarded-proto': 'http',
        host: 'localhost:13184',
      }),
    },
    '/admin/login',
    'https://unikmo.com/',
  ).href,
  'https://unikmo.com/admin/login',
);

assert.equal(
  publicRedirectUrl(
    {
      url: 'http://localhost:13184/admin',
      headers: new Headers({
        host: 'unikmo.com',
        'x-forwarded-proto': 'https',
      }),
    },
    '/admin/login',
    null,
  ).href,
  'https://unikmo.com/admin/login',
);

assert.equal(
  publicRedirectUrl(
    {
      url: 'https://preview.unikmo.com/admin',
      headers: new Headers(),
    },
    '/admin/login',
    'https://unikmo.com',
  ).href,
  'https://preview.unikmo.com/admin/login',
);

assert.equal(
  publicRedirectUrl(
    {
      url: 'http://localhost:3000/admin',
      headers: new Headers(),
    },
    '/admin/login',
    'http://localhost:3000',
  ).href,
  'http://localhost:3000/admin/login',
);

assert.equal(
  publicRedirectUrl(
    {
      url: 'http://localhost:13184/admin',
      headers: new Headers({
        'x-forwarded-host': 'unikmo.com',
        'x-forwarded-proto': 'http',
      }),
    },
    '/admin/login',
    null,
  ).href,
  'http://unikmo.com/admin/login',
);

assert.equal(
  publicRedirectUrl(
    {
      url: 'http://localhost:13184/admin',
      headers: new Headers({
        'x-forwarded-host': 'https://evil.example/phish',
        host: 'unikmo.com',
        'x-forwarded-proto': 'https',
      }),
    },
    '/admin/login',
    null,
  ).href,
  'https://unikmo.com/admin/login',
);

console.log('Offline public redirect origin checks passed.');
