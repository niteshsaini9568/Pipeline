# hubspot.py

import json
import secrets
import base64
from urllib.parse import urlencode
from fastapi import Request, HTTPException
from fastapi.responses import HTMLResponse
import httpx
import asyncio
import requests
from integrations.integration_item import IntegrationItem

from redis_client import add_key_value_redis, get_value_redis, delete_key_redis

CLIENT_ID = ''
CLIENT_SECRET = ''
REDIRECT_URI = 'http://localhost:8000/integrations/hubspot/oauth2callback'
HUBSPOT_SCOPES = 'crm.objects.contacts.read crm.objects.companies.read crm.objects.deals.read'


async def authorize_hubspot(user_id, org_id):
    state_data = {
        'state': secrets.token_urlsafe(32),
        'user_id': user_id,
        'org_id': org_id,
    }
    encoded_state = base64.urlsafe_b64encode(
        json.dumps(state_data).encode('utf-8')
    ).decode('utf-8')
    await add_key_value_redis(f'hubspot_state:{org_id}:{user_id}', json.dumps(state_data), expire=600)

    params = urlencode(
        {
            'client_id': '',
            'redirect_uri': 'http://localhost:8000/integrations/hubspot/oauth2callback',
            'scope': HUBSPOT_SCOPES,
            'state': encoded_state,
        }
    )
    return f'https://app.hubspot.com/oauth/authorize?{params}'


async def oauth2callback_hubspot(request: Request):
    if request.query_params.get('error'):
        raise HTTPException(status_code=400, detail=request.query_params.get('error_description'))

    code = request.query_params.get('code')
    encoded_state = request.query_params.get('state')
    state_data = json.loads(base64.urlsafe_b64decode(encoded_state).decode('utf-8'))

    original_state = state_data.get('state')
    user_id = state_data.get('user_id')
    org_id = state_data.get('org_id')

    saved_state = await get_value_redis(f'hubspot_state:{org_id}:{user_id}')
    if not saved_state or original_state != json.loads(saved_state).get('state'):
        raise HTTPException(status_code=400, detail='State does not match.')

    async with httpx.AsyncClient() as client:
        response, _ = await asyncio.gather(
            client.post(
                'https://api.hubapi.com/oauth/v1/token',
                data={
                    'grant_type': 'authorization_code',
                    'client_id': CLIENT_ID,
                    'client_secret': CLIENT_SECRET,
                    'redirect_uri': REDIRECT_URI,
                    'code': code,
                },
                headers={'Content-Type': 'application/x-www-form-urlencoded'},
            ),
            delete_key_redis(f'hubspot_state:{org_id}:{user_id}'),
        )

    if response.status_code != 200:
        raise HTTPException(status_code=400, detail=response.text)

    await add_key_value_redis(f'hubspot_credentials:{org_id}:{user_id}', json.dumps(response.json()), expire=600)

    close_window_script = """
    <html>
        <script>
            window.close();
        </script>
    </html>
    """
    return HTMLResponse(content=close_window_script)


async def get_hubspot_credentials(user_id, org_id):
    credentials = await get_value_redis(f'hubspot_credentials:{org_id}:{user_id}')
    if not credentials:
        raise HTTPException(status_code=400, detail='No credentials found.')
    credentials = json.loads(credentials)
    await delete_key_redis(f'hubspot_credentials:{org_id}:{user_id}')

    return credentials


def create_integration_item_metadata_object(response_json, object_type):
    properties = response_json.get('properties', {})
    item_name = (
        properties.get('firstname')
        or properties.get('name')
        or properties.get('dealname')
        or response_json.get('id')
    )
    item_url = f"https://app.hubspot.com/contacts/{response_json.get('id')}"

    return IntegrationItem(
        id=str(response_json.get('id')),
        name=item_name,
        type=object_type,
        creation_time=response_json.get('createdAt'),
        last_modified_time=response_json.get('updatedAt'),
        url=item_url,
    )


async def get_items_hubspot(credentials):
    credentials = json.loads(credentials)
    access_token = credentials.get('access_token')
    if not access_token:
        raise HTTPException(status_code=400, detail='No HubSpot access token found.')

    headers = {'Authorization': f'Bearer {access_token}'}
    endpoints = [
        ('contact', 'https://api.hubapi.com/crm/v3/objects/contacts?limit=100&properties=firstname,lastname,email'),
        ('company', 'https://api.hubapi.com/crm/v3/objects/companies?limit=100&properties=name,domain'),
        ('deal', 'https://api.hubapi.com/crm/v3/objects/deals?limit=100&properties=dealname,amount,dealstage'),
    ]

    list_of_integration_item_metadata = []
    for object_type, endpoint in endpoints:
        response = requests.get(endpoint, headers=headers)
        if response.status_code != 200:
            continue

        results = response.json().get('results', [])
        for result in results:
            list_of_integration_item_metadata.append(
                create_integration_item_metadata_object(result, object_type)
            )

    print(f'list_of_integration_item_metadata: {list_of_integration_item_metadata}')
    return list_of_integration_item_metadata