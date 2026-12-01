"""Check cookie login and dashboard navigation through the public reverse proxy."""
import argparse
import json
from pathlib import Path

import requests

parser = argparse.ArgumentParser()
parser.add_argument('--base-url', default='https://91.199.160.72')
parser.add_argument('--credentials', default='cms/local-state.json')
args = parser.parse_args()
base = args.base_url.rstrip('/')
credentials = json.loads(Path(args.credentials).read_text(encoding='utf-8'))
session = requests.Session()

response = session.post(base + '/api/users/login', json=credentials,
                        headers={'Origin': base}, timeout=30)
assert response.status_code == 200, f'Login failed: HTTP {response.status_code}'
assert 'payload-token' in session.cookies, 'Login did not set the session cookie'
if base.startswith('https://'):
    assert session.cookies.get_dict().get('payload-token'), 'Missing HTTPS session cookie'
    assert all(cookie.secure for cookie in session.cookies if cookie.name == 'payload-token'), (
        'HTTPS session cookie must have the Secure attribute')

for headers in ({}, {'Referer': base + '/admin/login'}):
    response = session.get(base + '/api/users/me', headers=headers, timeout=30)
    assert response.status_code == 200 and response.json().get('user'), (
        'Cookie rejected on HTTP GET without Origin / Sec-Fetch-Site')
    response = session.get(base + '/admin', headers=headers,
                           allow_redirects=False, timeout=30)
    assert response.status_code == 200 and '/admin/globals/homepage' in response.text, (
        'Authenticated navigation returned the login form instead of the dashboard')
print('PASS: login cookie opens dashboard, including direct navigation')

for headers in ({'Origin': 'https://untrusted.invalid'},
                {'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Mode': 'cors',
                 'Sec-Fetch-Dest': 'empty'}):
    response = session.get(base + '/api/users/me', headers=headers, timeout=30)
    assert not response.json().get('user'), 'Untrusted cross-origin request authenticated'

response = session.post(base + '/api/users/refresh-token', json={}, timeout=30)
assert response.status_code in (401, 403), 'Unsafe request without Origin authenticated'
response = session.post(base + '/api/users/refresh-token', json={},
                        headers={'Origin': 'https://untrusted.invalid'}, timeout=30)
assert response.status_code in (401, 403), 'Unsafe cross-origin request authenticated'
response = requests.get(base + '/api/users/me', timeout=30)
assert not response.json().get('user'), 'Anonymous request authenticated'
print('PASS: anonymous and untrusted requests remain unauthenticated')
