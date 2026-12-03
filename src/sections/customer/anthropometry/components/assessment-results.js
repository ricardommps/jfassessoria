import { Alert, Box, Card, Chip, Stack, Typography } from '@mui/material';

import { formatAssessmentNumber, RESULT_FIELDS } from '../utils/assessment-form';

export default function AssessmentResults({ results }) {
  if (!results)
    return <Alert severity="info">Preencha as medidas para consultar os resultados.</Alert>;
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, gap: 2 }}>
      {RESULT_FIELDS.map(([key, label, unit]) => {
        const result = results[key];
        const available = result?.value != null && result?.status === 'ready';
        return (
          <Card key={key} variant="outlined" sx={{ p: 2, boxShadow: 'none' }}>
            <Stack spacing={1} alignItems="flex-start">
              <Typography variant="body2" color="text.secondary">
                {label}
              </Typography>
              <Typography variant="h5">
                {available
                  ? formatAssessmentNumber(result.value, key === 'bodyDensity' ? 5 : 2)
                  : '—'}{' '}
                {available && unit}
              </Typography>
              {['bmi', 'waistHipRatio', 'waistHeightRatio'].includes(key) &&
                result?.classification && <Chip size="small" label={result.classification.label} />}
              {!available && (
                <Typography variant="caption" color="text.secondary">
                  {result?.reason || 'Aguardando dados e protocolo aplicável.'}
                </Typography>
              )}
            </Stack>
          </Card>
        );
      })}
    </Box>
  );
}
