import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

const PRIVACY_EMAIL = 'ricardommps@gmail.com';

// Keep this notice aligned with the features and data processing actually available in Foltz.
// Garmin is described as planned until the integration is implemented and approved.
export const PRIVACY_SECTIONS = [
  {
    id: 'responsavel',
    title: '1. Responsável e contato',
    paragraphs: [
      'A Foltz Assessoria Esportiva é operada pela empresa 58.756.137 JOANA FOLTZ MULLER - ME, inscrita no CNPJ sob o nº 58.756.137/0001-50, cuja responsável legal é Joana Foltz Muller. A empresa é a controladora dos dados pessoais utilizados na prestação de seus serviços de assessoria, no aplicativo Foltz e na plataforma web jfassessoria.',
      'Os profissionais autorizados da assessoria utilizam essas informações para atender e acompanhar seus alunos.',
      'Dúvidas, solicitações de acesso, correção ou exclusão de dados e outras questões de privacidade podem ser encaminhadas ao contato indicado no final desta página.',
    ],
  },
  {
    id: 'dados',
    title: '2. Quais dados são tratados',
    paragraphs: [
      'Conforme os serviços utilizados e as informações fornecidas por você ou pelo profissional responsável, o tratamento pode abranger:',
    ],
    items: [
      'Cadastro e perfil: nome, e-mail, telefone, data de nascimento, foto e informações necessárias à identificação e ao atendimento do aluno.',
      'Treinos e atividades: programas prescritos, exercícios, séries, repetições, cargas, duração, distância, ritmo, provas, percepção de esforço e feedbacks registrados.',
      'Avaliações e saúde: anamnese, limitações informadas, massa corporal, altura, perimetrias, dobras cutâneas, índices calculados, interpretação e conclusão profissional e relatórios em PDF. Informações referentes à saúde são dados pessoais sensíveis.',
      'Serviços contratados: pacotes de aulas, agendamentos, presença, faturas e informações de acompanhamento dos pagamentos, conforme os recursos utilizados.',
      'Dados técnicos: registros de acesso e erros, informações do dispositivo e do navegador e identificadores necessários ao funcionamento, à segurança e ao envio de notificações, quando habilitadas.',
      'Integrações opcionais: identificadores da conta conectada, autorizações e dados disponibilizados pelo serviço integrado, de acordo com as permissões concedidas.',
    ],
  },
  {
    id: 'finalidades',
    title: '3. Finalidades e bases legais',
    paragraphs: [
      'Os dados são utilizados para administrar sua conta e os serviços contratados, prescrever e acompanhar treinos, registrar avaliações e evolução, disponibilizar relatórios, organizar aulas e encaminhar comunicações relacionadas ao atendimento. Registros técnicos também podem ser utilizados para suporte, prevenção de uso indevido e correção de falhas.',
      'Para dados pessoais comuns, as bases legais aplicáveis podem incluir a execução do contrato ou de procedimentos relacionados ao serviço, o cumprimento de obrigações legais, o exercício regular de direitos e o consentimento, conforme a finalidade. O tratamento de dados sensíveis deve observar as hipóteses específicas do artigo 11 da LGPD; quando depender de consentimento, este deve ser específico e destacado.',
      'A leitura desta política, por si só, não representa consentimento para todas as operações. Quando uma funcionalidade depender de autorização ou consentimento, eles devem ser solicitados separadamente. A ausência de dados necessários pode impedir a prestação do serviço ou o uso do recurso correspondente.',
    ],
  },
  {
    id: 'compartilhamento',
    title: '4. Acesso e compartilhamento',
    paragraphs: [
      'Os dados necessários ao atendimento são acessados pelos profissionais e responsáveis autorizados da assessoria. Fornecedores de hospedagem, armazenamento, comunicação, notificações e diagnóstico podem processar informações para viabilizar o funcionamento da plataforma, conforme a atividade desempenhada.',
      'Também pode haver compartilhamento com serviços que você decidir conectar e com autoridades quando houver obrigação legal ou determinação válida. O envio de um relatório ou resultado por iniciativa do próprio aluno fica sujeito ao destino escolhido por ele. Você pode solicitar informações sobre os compartilhamentos relacionados aos seus dados pelo contato de privacidade.',
    ],
  },
  {
    id: 'integracoes',
    title: '5. Integrações e Garmin Connect',
    paragraphs: [
      'A conexão com serviços externos é opcional e depende da sua autorização no serviço correspondente. Cada fornecedor também possui sua própria política de privacidade. As informações acessadas ficam restritas às permissões concedidas e às finalidades informadas na conexão.',
      'A integração com Garmin Connect está em preparação. Enquanto ela não estiver disponível e você não autorizar a conexão, a Foltz não acessará sua conta Garmin por essa integração. Quando disponibilizada, a Training API será utilizada para enviar treinos estruturados prescritos pela assessoria ao Garmin Connect, para sincronização com dispositivos compatíveis.',
      'A Activity API será utilizada, mediante autorização, para importar atividades realizadas e vinculá-las ao cadastro do aluno e aos treinos prescritos. Os dados previstos incluem tipo e data da atividade, duração, distância, ritmo e outras métricas de desempenho abrangidas pelas permissões concedidas. Serão utilizados para acompanhar a execução dos treinos, a regularidade e a evolução individual e para auxiliar os profissionais autorizados da assessoria na revisão das prescrições.',
      'O aluno e os profissionais autorizados da assessoria poderão consultar essas informações. A Foltz não vende nem venderá os dados provenientes da Garmin. O compartilhamento previsto com os prestadores identificados abaixo tem como finalidade operar, manter e prestar suporte à integração e ao serviço de assessoria.',
      'Os seguintes terceiros estão previstos para receber, processar ou armazenar dados Garmin na operação da integração:',
    ],
    items: [
      'Vercel: hospedagem da API e da aplicação web da Foltz, processamento das requisições da integração e disponibilização das informações aos alunos e profissionais autorizados.',
      'Neon: hospedagem do banco de dados PostgreSQL para armazenar as atividades autorizadas, a associação da conta Garmin ao aluno e os registros necessários ao funcionamento da integração.',
      'Sentry: monitoramento de erros e diagnóstico de falhas do aplicativo. Relatórios técnicos podem conter contexto de requisições e erros relacionados à integração, utilizado para identificar e corrigir problemas.',
      'Ricardo Matta: desenvolvedor externo contratado pela Foltz Assessoria Esportiva, com acesso aos dados necessário ao desenvolvimento, à manutenção, à investigação de falhas e ao suporte técnico da integração, atuando a serviço da assessoria.',
    ],
    closing:
      'O acesso desses prestadores deve se limitar ao necessário à prestação dos serviços descritos. Mudanças relevantes nessa relação ou nas finalidades de compartilhamento serão refletidas nesta política antes do novo tratamento.',
  },
  {
    id: 'garmin-autorizacao',
    title: '6. Autorização Garmin, retirada e uso de IA',
    paragraphs: [
      'A autorização da conexão será realizada no ambiente da Garmin, sem solicitar que você informe sua senha Garmin à Foltz. As permissões solicitadas e os dados utilizados serão apresentados no fluxo de conexão. A integração é opcional: a recusa ou a retirada da autorização impede a sincronização com a Garmin, mas não exige o encerramento da sua conta Foltz.',
      'Você poderá retirar a autorização nas configurações da sua conta Garmin Connect, gerenciando os aplicativos conectados, ou solicitar a desconexão pelo e-mail ricardommps@gmail.com. Ao receber o pedido, a Foltz interromperá a sincronização e desativará as credenciais de autorização sob seu controle. A conexão somente poderá ser retomada mediante nova autorização.',
      'Retirar a autorização interrompe novos envios e recebimentos, mas não exclui automaticamente os registros já importados. Para excluir esses registros ou solicitar uma cópia, envie seu pedido ao mesmo e-mail. Eventual conservação de dados será limitada às hipóteses legais aplicáveis, com informação ao titular sobre seu fundamento.',
      'A Foltz não utilizará dados provenientes da Garmin, nem informações derivadas desses dados, em sistemas de inteligência artificial, inclusive para treinar, avaliar ou aprimorar modelos de IA. Não há provedores de IA previstos para receber esses dados. Os dados Garmin e seus derivados também não serão encaminhados a ferramentas de IA para suporte ou desenvolvimento.',
    ],
  },
  {
    id: 'armazenamento',
    title: '7. Armazenamento, retenção e exclusão',
    paragraphs: [
      'Os dados são mantidos pelo período necessário às finalidades do atendimento, à manutenção do histórico solicitado e ao cumprimento de obrigações legais ou ao exercício regular de direitos. O prazo depende da categoria do dado e da finalidade; você pode solicitar informações sobre os critérios aplicáveis aos seus registros.',
      'Ao solicitar o encerramento da conta ou a exclusão de informações, a Foltz avaliará quais registros podem ser eliminados e quais precisam ser conservados nas hipóteses permitidas pela LGPD. Eventual retenção e seu fundamento devem ser informados ao titular. Cópias de segurança podem seguir ciclos próprios de substituição e descarte, com acesso restrito.',
    ],
  },
  {
    id: 'seguranca',
    title: '8. Segurança e processamento no exterior',
    paragraphs: [
      'A proteção dos dados envolve medidas técnicas e administrativas compatíveis com o serviço, incluindo autenticação e restrição de acesso aos recursos da plataforma. Nenhum sistema oferece garantia absoluta contra incidentes. Se identificar uso indevido da sua conta ou exposição de dados, entre em contato para que a situação seja apurada.',
      'O uso de fornecedores de infraestrutura ou integrações pode envolver armazenamento ou processamento fora do Brasil. Quando ocorrer transferência internacional, devem ser observadas as hipóteses e garantias exigidas pela LGPD e pela regulamentação aplicável. Você pode solicitar informações sobre os fornecedores e as transferências relacionadas aos seus dados.',
    ],
  },
  {
    id: 'direitos',
    title: '9. Seus direitos e como exercê-los',
    paragraphs: [
      'Nos termos da LGPD e respeitadas as condições aplicáveis a cada direito, você pode solicitar:',
    ],
    items: [
      'Confirmação de tratamento e acesso aos seus dados pessoais.',
      'Correção de informações incompletas, inexatas ou desatualizadas.',
      'Anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade com a legislação.',
      'Exportação de uma cópia eletrônica dos seus dados, incluindo as atividades importadas da Garmin, mediante solicitação, e portabilidade nos termos da regulamentação aplicável.',
      'Informações sobre compartilhamentos e sobre as consequências de não fornecer consentimento.',
      'Revogação do consentimento e eliminação dos dados tratados com base nele, ressalvadas as hipóteses legais de conservação.',
      'Revisão de decisões tomadas unicamente com base em tratamento automatizado que afetem seus interesses, quando aplicável.',
      'Oposição a tratamento irregular e apresentação de reclamação à Autoridade Nacional de Proteção de Dados (ANPD).',
    ],
    closing:
      'Para acessar, corrigir, excluir ou exportar seus dados, ou retirar a autorização Garmin, envie um e-mail para ricardommps@gmail.com, informando o nome e o e-mail vinculado à conta e descrevendo a solicitação. Indique se o pedido abrange os registros importados da Garmin, a desconexão ou o encerramento da conta. As solicitações são atendidas pelo contato de privacidade e não dependem de uma opção automática no aplicativo. Para proteger seus dados, poderá ser necessária a confirmação da sua identidade. Não envie senhas ou documentos sensíveis sem orientação. O atendimento de direitos é gratuito e observará os prazos legais aplicáveis.',
  },
  {
    id: 'permissoes',
    title: '10. Permissões, armazenamento local e menores',
    paragraphs: [
      'Conforme os recursos utilizados, o aplicativo pode solicitar acesso a fotos, câmera, arquivos ou notificações. Você pode gerenciar essas permissões nas configurações do dispositivo. O site e o aplicativo também podem armazenar informações de sessão e preferências localmente; removê-las pode exigir um novo acesso à conta.',
      'Quando houver atendimento a crianças ou adolescentes, o tratamento de seus dados deverá observar seu melhor interesse, as regras específicas da LGPD e a participação do responsável legal quando necessária. O responsável pode utilizar o contato de privacidade para esclarecer o atendimento e exercer os direitos relativos aos dados do menor.',
    ],
  },
  {
    id: 'atualizacoes',
    title: '11. Alterações desta política',
    paragraphs: [
      'Esta política pode ser atualizada para refletir mudanças no serviço e nas operações de tratamento. A data da versão vigente aparece no início da página. Mudanças relevantes devem ser comunicadas pelos canais de atendimento ou pela plataforma; quando necessário, uma nova autorização ou consentimento deverá ser solicitado antes do novo tratamento.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <Stack component="article" spacing={4} sx={{ minWidth: 0 }}>
      {PRIVACY_SECTIONS.map(({ id, title, paragraphs, items, closing }) => (
        <Stack component="section" key={id} id={id} spacing={2} sx={{ scrollMarginTop: 32 }}>
          <Typography component="h2" variant="h5">
            {title}
          </Typography>
          {paragraphs.map((paragraph) => (
            <Typography key={paragraph} sx={{ lineHeight: 1.8 }}>
              {paragraph}
            </Typography>
          ))}
          {items && (
            <Box component="ul" sx={{ m: 0, pl: 3, '& li + li': { mt: 1.5 } }}>
              {items.map((item) => (
                <Typography component="li" key={item} sx={{ lineHeight: 1.8 }}>
                  {item}
                </Typography>
              ))}
            </Box>
          )}
          {closing && <Typography sx={{ lineHeight: 1.8 }}>{closing}</Typography>}
        </Stack>
      ))}
      <Stack
        component="section"
        aria-label="Contato de privacidade"
        spacing={1.5}
        sx={{ p: { xs: 2.5, md: 3 }, borderRadius: 2, bgcolor: 'background.neutral' }}
      >
        <Typography component="h2" variant="h5">
          Fale sobre seus dados
        </Typography>
        <Typography>
          Para dúvidas sobre privacidade, pedidos de acesso, correção, exclusão ou exportação de
          dados, retirada da autorização Garmin ou encerramento da conta:
        </Typography>
        <Link href={`mailto:${PRIVACY_EMAIL}`} sx={{ overflowWrap: 'anywhere' }}>
          {PRIVACY_EMAIL}
        </Link>
        <Typography variant="body2" color="text.secondary">
          Empresa responsável: 58.756.137 JOANA FOLTZ MULLER - ME.
        </Typography>
        <Typography variant="body2" color="text.secondary">
          CNPJ: 58.756.137/0001-50.
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Responsável legal: Joana Foltz Muller.
        </Typography>
      </Stack>
    </Stack>
  );
}
