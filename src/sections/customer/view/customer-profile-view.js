'use client';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Container from '@mui/material/Container';
import Tab from '@mui/material/Tab';
import Tabs, { tabsClasses } from '@mui/material/Tabs';
import { useCallback, useEffect, useState } from 'react';
import CustomBreadcrumbs from 'src/components/custom-breadcrumbs';
import Iconify from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';
import useCustomer from 'src/hooks/use-customer';
import { useParams, useRouter } from 'src/routes/hook';
import { paths } from 'src/routes/paths';

import Anamnese from '../anamnese';
import CustomerForm from '../forms/customer-form';
import SecurityForm from '../forms/security-form';
import Invoice from '../invoice';
import Notifications from '../notifications';
import ProfileCover from '../profile/profile-cover';

const TABS = [
  {
    value: 'profile',
    label: 'Perfil',
    icon: <Iconify icon="solar:user-id-bold" width={24} />,
  },
  {
    value: 'invoice',
    label: 'Faturas',
    icon: <Iconify icon="solar:dollar-bold" width={24} />,
  },
  {
    value: 'security',
    label: 'Segurança',
    icon: <Iconify icon="mdi:password" width={24} />,
  },
  {
    value: 'notifications',
    label: 'Notificações',
    icon: <Iconify icon="mdi:add-alert" width={24} />,
  },
  {
    value: 'anamnese',
    label: 'Anamnese',
    icon: <Iconify icon="ri:health-book-fill" width={24} />,
  },
  {
    value: 'lesson-packages',
    label: 'Pacotes de aulas',
    icon: <Iconify icon="solar:calendar-bold" width={24} />,
  },
  {
    value: 'anthropometry',
    label: 'Avaliação antropométrica',
    icon: <Iconify icon="solar:clipboard-heart-bold" width={24} />,
  },
];

export default function CustomerProfileView() {
  const { onCustomerById, customer, onClearCustome, changePasswordSuccess, changePasswordStatus } =
    useCustomer();
  const { enqueueSnackbar } = useSnackbar();
  const [loading, setLoading] = useState(false);
  const params = useParams();
  const router = useRouter();
  const { id } = params;

  const [currentTab, setCurrentTab] = useState('profile');

  const handleChangeTab = useCallback(
    (event, newValue) => {
      if (newValue === 'lesson-packages') {
        router.push(paths.dashboard.customer.lessonPackages(id));
        return;
      }
      if (newValue === 'anthropometry') {
        router.push(paths.dashboard.customer.anthropometry(id));
        return;
      }
      setCurrentTab(newValue);
    },
    [id, router],
  );

  useEffect(() => {
    if (id) {
      onCustomerById(id);
    }
  }, [id]);

  useEffect(() => {
    onClearCustome();
  }, []);

  useEffect(() => {
    if (changePasswordSuccess) {
      enqueueSnackbar('Senha atualizada com sucesso!', {
        autoHideDuration: 3000,
        variant: 'success',
      });
      onClearCustome();
      setLoading(false);
    }
  }, [changePasswordSuccess]);

  useEffect(() => {
    if (changePasswordStatus.error) {
      enqueueSnackbar('Não foi possivel atualizar a senha, tente novamente', {
        autoHideDuration: 3000,
        variant: 'error',
      });
      onClearCustome();
      setLoading(false);
    }
  }, [changePasswordStatus.error]);

  return (
    <Container maxWidth={'lg'}>
      <CustomBreadcrumbs
        heading="Perfil"
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          { name: 'Alunos', href: paths.dashboard.customer.root },
          { name: 'Programas', href: paths.dashboard.customer.program(id) },
          { name: customer?.name },
        ]}
        sx={{
          mb: { xs: 3, md: 5 },
        }}
      />
      <Card sx={{ mb: 3 }}>
        <Box sx={{ position: 'relative', height: 240, overflow: 'hidden' }}>
          <ProfileCover name={customer?.name} avatar={customer?.avatar} />
        </Box>
        <Tabs
          value={currentTab}
          onChange={handleChangeTab}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{
            width: 1,
            bgcolor: 'background.paper',
            [`& .${tabsClasses.flexContainer}`]: {
              px: { xs: 1, md: 3 },
              minWidth: 'max-content',
              justifyContent: {
                xs: 'flex-start',
                md: 'flex-end',
              },
            },
          }}
        >
          {TABS.map((tab) => (
            <Tab
              key={tab.value}
              value={tab.value}
              icon={tab.icon}
              label={tab.label}
              disabled={loading || tab.disabled}
            />
          ))}
        </Tabs>
      </Card>
      {currentTab === 'profile' && (
        <CustomerForm customer={customer} loading={loading} setLoading={setLoading} />
      )}
      {currentTab === 'invoice' && (
        <Invoice customer={customer} loading={loading} setLoading={setLoading} />
      )}
      {currentTab === 'security' && (
        <SecurityForm customer={customer} loading={loading} setLoading={setLoading} />
      )}
      {currentTab === 'notifications' && (
        <Notifications id={customer.id} loading={loading} setLoading={setLoading} />
      )}
      {currentTab === 'anamnese' && <Anamnese id={customer.id} />}
    </Container>
  );
}
