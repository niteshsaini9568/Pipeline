import { createTheme } from '@mui/material/styles';

export const appTheme = createTheme({
    palette: {
        mode: 'light',
        primary: {
            main: '#ff7a59',
            dark: '#e85c3c',
            light: '#ffa090',
        },
        secondary: {
            main: '#33475b',
        },
        background: {
            default: '#f4f6f8',
            paper: '#ffffff',
        },
        success: {
            main: '#00a88a',
        },
    },
    typography: {
        fontFamily: '"Segoe UI", system-ui, -apple-system, Roboto, Helvetica, Arial, sans-serif',
        h5: { fontWeight: 700, letterSpacing: '-0.02em' },
        subtitle2: { fontWeight: 600, color: '#516f90' },
    },
    shape: {
        borderRadius: 10,
    },
    components: {
        MuiCard: {
            styleOverrides: {
                root: {
                    boxShadow: '0 1px 3px rgba(51, 71, 91, 0.12), 0 8px 24px rgba(51, 71, 91, 0.08)',
                },
            },
        },
        MuiButton: {
            styleOverrides: {
                root: {
                    textTransform: 'none',
                    fontWeight: 600,
                },
            },
        },
    },
});
