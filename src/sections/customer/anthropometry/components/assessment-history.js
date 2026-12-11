import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Pagination,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useRouter } from 'src/routes/hook';
import { paths } from 'src/routes/paths';
import { getAnthropometryHistory } from 'src/services/anthropometry.service';
import { fDateTime } from 'src/utils/format-time';

import { apiErrorMessage, formatAssessmentDate } from '../utils/assessment-form';

export default function AssessmentHistory({ customerId }) {
  const [page, setPage] = useState(1);
  const router = useRouter();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['anthropometry', String(customerId), 'history', page],
    queryFn: ({ signal }) => getAnthropometryHistory(customerId, page, signal),
    enabled: !!customerId,
  });
  if (isLoading)
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <CircularProgress size={24} aria-label="Carregando avaliações" />
      </Box>
    );
  if (error)
    return (
      <Alert
        sx={{ mt: 3 }}
        severity="error"
        action={
          <Button color="inherit" onClick={() => refetch()}>
            Tentar novamente
          </Button>
        }
      >
        {apiErrorMessage(error, 'Não foi possível carregar as avaliações.')}
      </Alert>
    );
  if (!data?.items?.length)
    return (
      <Typography color="text.secondary" variant="body2" sx={{ pt: 3 }}>
        Nenhuma avaliação cadastrada para este aluno.
      </Typography>
    );
  return (
    <Stack spacing={2} sx={{ mt: 3 }}>
      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Data</TableCell>
              <TableCell>Versão</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Última atualização</TableCell>
              <TableCell align="right">Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.items.map((item) => (
              <TableRow key={`${item.id}-${item.version}`}>
                <TableCell>{formatAssessmentDate(item.assessmentDate)}</TableCell>
                <TableCell>{item.version}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={
                      { draft: 'Rascunho', finalized: 'Finalizada', published: 'Publicada' }[
                        item.status
                      ] || item.status
                    }
                    color={item.status === 'published' ? 'success' : 'default'}
                  />
                </TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  {item.updatedAt ? fDateTime(item.updatedAt, 'dd/MM/yyyy HH:mm') : '—'}
                </TableCell>
                <TableCell align="right">
                  <Button
                    onClick={() =>
                      router.push(
                        `${paths.dashboard.customer.anthropometryNew(customerId)}?assessmentId=${
                          item.id
                        }&version=${item.version}`,
                      )
                    }
                  >
                    {item.status === 'draft' ? 'Continuar' : 'Ver avaliação'}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
      {data.pagination?.totalPages > 1 && (
        <Pagination
          page={page}
          count={data.pagination.totalPages}
          onChange={(_, value) => setPage(value)}
        />
      )}
    </Stack>
  );
}
