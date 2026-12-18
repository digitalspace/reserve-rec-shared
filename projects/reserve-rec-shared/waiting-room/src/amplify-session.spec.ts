import { amplifyKeyPrefix, clockDriftMs, tokenPayload } from './amplify-session';

describe('amplify-session', () => {
  afterEach(() => localStorage.clear());

  it('names the last signed-in user\'s keys', () => {
    localStorage.setItem('CognitoIdentityServiceProvider.client-1.LastAuthUser', 'user-1');

    expect(amplifyKeyPrefix('client-1')).toBe('CognitoIdentityServiceProvider.client-1.user-1');
  });

  it('treats Amplify\'s "username" placeholder as signed out', () => {
    localStorage.setItem('CognitoIdentityServiceProvider.client-1.LastAuthUser', 'username');

    expect(amplifyKeyPrefix('client-1')).toBeNull();
  });

  it('reads a base64url JWT payload', () => {
    // '~~~' base64url-encodes to 'fn5-', which plain atob() rejects.
    const payload = btoa(JSON.stringify({ sub: '~~~' })).replace(/\+/g, '-').replace(/\//g, '_');

    expect(tokenPayload(`header.${payload}.signature`)?.['sub']).toBe('~~~');
  });

  it('ignores a clockDrift that is not a number', () => {
    localStorage.setItem('prefix.clockDrift', 'soon');

    expect(clockDriftMs('prefix')).toBeNull();
  });
});
