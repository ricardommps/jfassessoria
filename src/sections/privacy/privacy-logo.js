import Box from '@mui/material/Box';

export default function PrivacyLogo() {
  return (
    <Box
      component="img"
      alt="Foltz Assessoria Esportiva"
      src="/assets/illustrations/logo.png"
      sx={{ width: { xs: 150, md: 180 }, maxWidth: '100%', height: 'auto', objectFit: 'contain' }}
    />
  );
}
