'use client';

import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import CustomBreadcrumbs from 'src/components/custom-breadcrumbs';
import Iconify from 'src/components/iconify';
import LoadingProgress from 'src/components/loading-progress';
import useCustomer from 'src/hooks/use-customer';
import { useParams, useRouter } from 'src/routes/hook';
import { paths } from 'src/routes/paths';

import ProfileCover from '../profile/profile-cover';
import AssessmentHistory from './components/assessment-history';

export default function AnthropometryView() {
  const { id } = useParams();
  const router = useRouter();
  const { onCustomerById, customer, onClearCustome } = useCustomer();
  const [loading, setLoading] = useState(true);
  const currentCustomer = String(customer?.id) === String(id) ? customer : null;

  useEffect(() => {
    let active = true;
    onClearCustome();

    const initialize = async () => {
      setLoading(true);
      try {
        await onCustomerById(id);
      } catch (error) {
        console.error(error);
      } finally {
        if (active) setLoading(false);
      }
    };

    if (id) initialize();

    return () => {
      active = false;
      onClearCustome();
    };
  }, [id, onCustomerById, onClearCustome]);

  return (
    <Container maxWidth="lg">
      <CustomBreadcrumbs
        heading="Avaliação antropométrica"
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          { name: 'Alunos', href: paths.dashboard.customer.root },
          { name: 'Perfil', href: paths.dashboard.customer.profile(id) },
          { name: 'Avaliação antropométrica' },
        ]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Card sx={{ mb: 3, height: 240 }}>
        <ProfileCover
          name={
            currentCustomer?.name
              ? `Avaliação antropométrica - ${currentCustomer.name}`
              : 'Avaliação antropométrica'
          }
          avatar={currentCustomer?.avatar}
        />
        {loading && <LoadingProgress />}
      </Card>

      <Card sx={{ p: 3 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          justifyContent="space-between"
          spacing={2}
        >
          <Stack spacing={0.5}>
            <Typography variant="h6">Avaliações antropométricas</Typography>
            <Typography variant="body2" color="text.secondary">
              Gerencie as avaliações e acompanhe a evolução deste aluno.
            </Typography>
          </Stack>

          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => router.push(paths.dashboard.customer.anthropometryNew(id))}
            sx={{ width: { xs: 1, sm: 'auto' } }}
          >
            Nova avaliação
          </Button>
        </Stack>
        <AssessmentHistory customerId={id} />
      </Card>
    </Container>
  );
}
