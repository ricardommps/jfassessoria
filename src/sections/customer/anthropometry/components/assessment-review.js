import { Box, Button, Divider, Stack, Typography } from '@mui/material';

import { formatAssessmentDate, PERIMETRY_FIELDS, SKINFOLD_FIELDS } from '../utils/assessment-form';
import AssessmentResults from './assessment-results';

function Values({ rows }) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
        gap: 2,
      }}
    >
      {rows.map(([label, value]) => (
        <Box key={label}>
          <Typography component="dt" variant="body2" color="text.secondary">
            {label}
          </Typography>
          <Typography component="dd" sx={{ m: 0, overflowWrap: 'anywhere' }}>
            {value || '—'}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
export default function AssessmentReview({
  form,
  customer,
  protocol,
  results,
  onEdit,
  readOnly,
  ageYears,
}) {
  const section = (title, index) => (
    <Stack direction="row" alignItems="center" justifyContent="space-between">
      <Typography variant="h6">{title}</Typography>
      {!readOnly && (
        <Button size="small" onClick={() => onEdit(index)}>
          Editar
        </Button>
      )}
    </Stack>
  );
  return (
    <Stack spacing={3}>
      {section('Dados da avaliação', 0)}
      <Values
        rows={[
          ['Aluno', customer?.name],
          ['Data da avaliação', formatAssessmentDate(form.assessmentDate)],
          ['Nascimento', formatAssessmentDate(form.birthDate)],
          ['Idade na avaliação', ageYears == null ? '—' : `${ageYears} anos`],
          [
            'Sexo utilizado na equação',
            form.equationSex === 'male'
              ? 'Masculino'
              : form.equationSex === 'female'
              ? 'Feminino'
              : '—',
          ],
          ['Massa corporal', `${form.weightKg || '—'} kg`],
          ['Altura', `${form.heightM || '—'} m`],
          ['Protocolo', protocol?.name || '—'],
        ]}
      />
      <Divider />
      {section('Perimetria', 1)}
      <Values
        rows={PERIMETRY_FIELDS.map(([key, label]) => [label, `${form.perimetry[key] || '—'} cm`])}
      />
      <Divider />
      {section('Dobras cutâneas', 2)}
      <Values
        rows={SKINFOLD_FIELDS.map(([key, label]) => [label, `${form.skinfolds[key] || '—'} mm`])}
      />
      <Divider />
      {section('Resultados', 3)}
      <AssessmentResults results={results} />
      <Divider />
      {section('Textos da avaliação', 4)}
      {['notes', 'interpretation', 'conclusion'].map((key, index) => (
        <Box key={key}>
          <Typography variant="subtitle2">
            {['Observações', 'Interpretação', 'Conclusão'][index]}
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
          >
            {form[key] || 'Não informado.'}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
}
