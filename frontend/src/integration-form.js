import { useState } from 'react';
import {
    Box,
    Autocomplete,
    TextField,
    Typography,
    Card,
    CardContent,
    Container,
    Stack,
    Divider,
} from '@mui/material';
import { AirtableIntegration } from './integrations/airtable';
import { NotionIntegration } from './integrations/notion';
import { HubSpotIntegration } from './integrations/hubspot';
import { DataForm } from './data-form';

const integrationMapping = {
    'Notion': NotionIntegration,
    'Airtable': AirtableIntegration,
    'HubSpot': HubSpotIntegration,
};

export const IntegrationForm = () => {
    const [integrationParams, setIntegrationParams] = useState({});
    const [user, setUser] = useState('TestUser');
    const [org, setOrg] = useState('TestOrg');
    const [currType, setCurrType] = useState(null);
    const CurrIntegration = integrationMapping[currType];

  return (
    <Container maxWidth="sm">
        <Box sx={{ mb: 3, textAlign: 'center' }}>
            <Typography variant="h5" color="secondary" gutterBottom>
                Integrations
            </Typography>
            <Typography variant="body2" color="text.secondary">
                Connect an account, then load integration data.
            </Typography>
        </Box>

        <Card elevation={0}>
            <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                <Typography variant="subtitle2" sx={{ mb: 2 }}>
                    Session
                </Typography>
                <Stack spacing={2}>
                    <TextField
                        label="User"
                        value={user}
                        onChange={(e) => setUser(e.target.value)}
                        fullWidth
                        size="small"
                    />
                    <TextField
                        label="Organization"
                        value={org}
                        onChange={(e) => setOrg(e.target.value)}
                        fullWidth
                        size="small"
                    />
                    <Autocomplete
                        id="integration-type"
                        options={Object.keys(integrationMapping)}
                        fullWidth
                        size="small"
                        renderInput={(params) => (
                            <TextField {...params} label="Integration type" placeholder="Choose one" />
                        )}
                        onChange={(e, value) => setCurrType(value)}
                    />
                </Stack>
            </CardContent>
        </Card>

        {currType && (
            <Card elevation={0} sx={{ mt: 2 }}>
                <CardContent sx={{ p: { xs: 2.5, sm: 3 }, pt: 2 }}>
                    <CurrIntegration
                        user={user}
                        org={org}
                        integrationParams={integrationParams}
                        setIntegrationParams={setIntegrationParams}
                    />
                </CardContent>
            </Card>
        )}

        {integrationParams?.credentials && (
            <>
                <Divider sx={{ my: 3 }} />
                <Typography variant="subtitle2" sx={{ mb: 1.5, px: 0.5 }}>
                    Data
                </Typography>
                <DataForm
                    integrationType={integrationParams?.type}
                    credentials={integrationParams?.credentials}
                />
            </>
        )}
    </Container>
  );
};
