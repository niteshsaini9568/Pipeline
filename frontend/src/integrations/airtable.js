// airtable.js

import { useState, useEffect } from 'react';
import {
    Box,
    Button,
    CircularProgress,
    Typography,
    Stack,
} from '@mui/material';
import axios from 'axios';

export const AirtableIntegration = ({ user, org, integrationParams, setIntegrationParams }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);

    const handleConnectClick = async () => {
        try {
            setIsConnecting(true);
            const formData = new FormData();
            formData.append('user_id', user);
            formData.append('org_id', org);
            const response = await axios.post(`http://localhost:8000/integrations/airtable/authorize`, formData);
            const authURL = response?.data;

            const newWindow = window.open(authURL, 'Airtable Authorization', 'width=600, height=600');

            const pollTimer = window.setInterval(() => {
                if (newWindow?.closed !== false) {
                    window.clearInterval(pollTimer);
                    handleWindowClosed();
                }
            }, 200);
        } catch (e) {
            setIsConnecting(false);
            alert(e?.response?.data?.detail);
        }
    };

    const handleWindowClosed = async () => {
        try {
            const formData = new FormData();
            formData.append('user_id', user);
            formData.append('org_id', org);
            const response = await axios.post(`http://localhost:8000/integrations/airtable/credentials`, formData);
            const credentials = response.data;
            if (credentials) {
                setIsConnecting(false);
                setIsConnected(true);
                setIntegrationParams(prev => ({ ...prev, credentials: credentials, type: 'Airtable' }));
            }
            setIsConnecting(false);
        } catch (e) {
            setIsConnecting(false);
            alert(e?.response?.data?.detail);
        }
    };

    useEffect(() => {
        setIsConnected(integrationParams?.credentials ? true : false);
    }, []);

    return (
        <Stack spacing={2}>
            <Box>
                <Typography variant="subtitle2" gutterBottom>
                    OAuth
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    Authorize Airtable access in a new window.
                </Typography>
                <Button
                    variant={isConnected ? 'outlined' : 'contained'}
                    color={isConnected ? 'success' : 'primary'}
                    fullWidth
                    size="large"
                    onClick={isConnected ? () => {} : handleConnectClick}
                    disabled={isConnecting}
                    sx={{
                        pointerEvents: isConnected ? 'none' : 'auto',
                        py: 1.25,
                    }}
                >
                    {isConnected
                        ? 'Connected to Airtable'
                        : isConnecting
                          ? <CircularProgress size={22} color="inherit" />
                          : 'Connect to Airtable'}
                </Button>
            </Box>
        </Stack>
    );
};
