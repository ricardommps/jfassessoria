'use client';

import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import PrivacyLogo from '../privacy-logo';
import PrivacyPage, { PRIVACY_SECTIONS } from '../privacy-page';

export default function PrivacyView() {
  return (
    <Container maxWidth="lg" lang="pt-BR" sx={{ pb: { xs: 6, md: 10 }, px: { xs: 3, md: 4 } }}>
      <Stack spacing={3} sx={{ mb: { xs: 4, md: 6 } }}>
        <PrivacyLogo />
        <Box>
          <Typography component="h1" variant="h3" sx={{ mb: 1 }}>
            Política de Privacidade
          </Typography>
          <Typography color="text.secondary">Foltz Assessoria Esportiva</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Última atualização: 11 de dezembro de 2026
          </Typography>
        </Box>
        <Typography sx={{ maxWidth: 800, lineHeight: 1.8 }}>
          Esta política explica como os dados pessoais dos alunos são utilizados no aplicativo Foltz
          e na plataforma web da assessoria, incluindo treinos, avaliações e integrações opcionais.
          Você pode consultar esta página sem entrar na sua conta.
        </Typography>
        <Divider />
      </Stack>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '240px minmax(0, 1fr)' },
          gap: { xs: 4, md: 7 },
          alignItems: 'start',
        }}
      >
        <Stack
          component="nav"
          aria-label="Seções da política de privacidade"
          spacing={1.5}
          sx={{ position: { md: 'sticky' }, top: { md: 32 } }}
        >
          <Typography variant="overline">Nesta página</Typography>
          {PRIVACY_SECTIONS.map(({ id, title }) => (
            <Link key={id} href={`#${id}`} color="text.secondary" variant="body2">
              {title}
            </Link>
          ))}
        </Stack>
        <PrivacyPage />
      </Box>
    </Container>
  );
}
