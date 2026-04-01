import { useState } from 'react';
import {
    TextField,
    Button,
    Stack,
    Card,
    CardContent,
    Typography,
} from '@mui/material';
import axios from 'axios';

const endpointMapping = {
    'Notion': 'notion',
    'Airtable': 'airtable',
    'HubSpot': 'hubspot',
};

export const DataForm = ({ integrationType, credentials }) => {
    const [loadedData, setLoadedData] = useState(null);
    const endpoint = endpointMapping[integrationType];

    const handleLoad = async () => {
        try {
            const formData = new FormData();
            formData.append('credentials', JSON.stringify(credentials));
            const response = await axios.post(`http://localhost:8000/integrations/${endpoint}/load`, formData);
            const data = response.data;
            console.log('Loaded integration data:', data);
            setLoadedData(typeof data === 'string' ? data : JSON.stringify(data, null, 2));
        } catch (e) {
            alert(e?.response?.data?.detail);
        }
    };

    return (
        <Card elevation={0}>
            <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                    Response preview
                </Typography>
                <TextField
                    label="Loaded data (JSON)"
                    value={loadedData || ''}
                    placeholder="Click “Load data” to fetch items from the API…"
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    InputProps={{ readOnly: true }}
                    multiline
                    minRows={10}
                    sx={{
                        '& .MuiInputBase-input': {
                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                            fontSize: '0.8125rem',
                            lineHeight: 1.6,
                        },
                    }}
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 2 }}>
                    <Button onClick={handleLoad} variant="contained" color="primary" fullWidth>
                        Load data
                    </Button>
                    <Button
                        onClick={() => setLoadedData(null)}
                        variant="outlined"
                        color="secondary"
                        fullWidth
                    >
                        Clear
                    </Button>
                </Stack>
            </CardContent>
        </Card>
    );
};
