import { ThemeProvider, CssBaseline, Box } from '@mui/material';
import { IntegrationForm } from './integration-form';
import { appTheme } from './theme';

function App() {
  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <Box
        sx={{
          minHeight: '100vh',
          background: 'linear-gradient(165deg, #eef2f6 0%, #f4f6f8 45%, #e8ecf1 100%)',
          py: { xs: 3, sm: 5 },
          px: 2,
        }}
      >
        <IntegrationForm />
      </Box>
    </ThemeProvider>
  );
}

export default App;
