const Entry = require('../models/Entry');
const Account = require('../models/Account');
const dreService = require('../services/dreService');
const { buildCashFlowProjection } = require('./accountController');
const ManagementReport = require('../models/ManagementReport');
const InventoryBalance = require('../models/InventoryBalance');
const ExecutiveMemoryEvent = require('../models/ExecutiveMemoryEvent');
const iaKnowledgeBase = require('../data/iaKnowledgeBase');
const { getCategoryDefinition } = require('../constants/categories');

let lastIAContext = {
  intent: null,
  topic: null,
  periodLabel: null,
  summary: null,
  recommendedNextStep: null,
  lastAnswerType: null,
  updatedAt: null,
};

const formatCurrency = (value) =>
  Number(value || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });


// ETAPA 321.3.11 — Nomenclaturas oficiais das saídas de caixa
const getCashExpenseCategoryLabel = (category) => {
    const categoryLabels = {
        compras_mercadorias: 'Compras de mercadorias',
        funcionarios: 'Funcionários',
        outras_despesas: 'Outras despesas',
        amortizacao_emprestimos: 'Amortização de empréstimos',
        taxas_ifood: 'Taxas iFood',
        pagamento_fatura_cartao: 'Pagamento de fatura de cartão',
    };

    return (
        (Object.prototype.hasOwnProperty.call(categoryLabels, category)
            ? categoryLabels[category]
            : null) ||
        getCategoryDefinition('expense', category)?.label ||
        String(category || 'Não classificado')
            .replace(/_/g, ' ')
            .replace(/^./, (letter) => letter.toUpperCase())
    );
};


const INVENTORY_REFERENCE_VALUE = 27830;

const getInventoryInitialStock = (ctx) =>
  Number(ctx.inventory?.initialStock || 0);

const getInventoryStockBalance = (ctx) =>
  Number(ctx.inventory?.stockBalance || 0);

const getInventoryEstimatedPosition = (ctx) =>
  getInventoryInitialStock(ctx) + getInventoryStockBalance(ctx);

const getInventoryGrowthAmount = (ctx) =>
  getInventoryEstimatedPosition(ctx) - getInventoryInitialStock(ctx);

const updateExecutiveContext = ({
  intent = null,
  topic = null,
  periodLabel = null,
  summary = null,
  recommendedNextStep = null,
  lastAnswerType = null,
}) => {
  lastIAContext = {
    intent,
    topic,
    periodLabel,
    summary,
    recommendedNextStep,
    lastAnswerType,
    updatedAt: new Date(),
  };
};

const buildConsultiveClosing = ({
  situation,
  recommendation,
}) => {
  return `
━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${situation}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

${recommendation}
`.trim();
};

const bebcomBrain = {
  identity: {
    name: 'Bebidas & Companhia',
    brandNickname: 'Bebcom',
    foundedAt: '27/03/2021',
    businessType:
      'Conveniência física e delivery com amplo mix de bebidas, mercearia, tabacaria, drinks e espaço lounge para eventos.',
    positioning:
      'Preço justo, cerveja sempre gelada, grande variedade de produtos e atendimento com excelência.',
    vision:
      'Tornar-se a maior e melhor rede de conveniência com espaço agregado para festas, eventos e confraternizações, com potencial de expansão por franquias em todo o Brasil.',
  },

  history: [
    'A Bebidas & Companhia iniciou suas atividades em 27 de março de 2021.',
    'A loja nasceu da oportunidade de atender uma região em crescimento com uma conveniência completa.',
    'No primeiro ano, os empreendedores não realizaram retirada de salário e reinvestiram o lucro em freezers, reformas, mix de produtos e capital de giro.',
    'A loja cresceu ouvindo os clientes, ampliando produtos com demanda e retirando itens com baixo giro.',
    'A construção de condomínios próximos à loja impulsionou o fluxo e ajudou a formar uma base fiel de clientes.',
  ],

  values: [
    'Preço justo.',
    'Cerveja sempre gelada.',
    'Atendimento próximo e de excelência.',
    'Grande variedade de produtos.',
    'Adaptação constante ao cliente.',
    'Controle operacional para sustentar crescimento.',
  ],

  challenges: [
    'Restrições operacionais durante a pandemia.',
    'Dificuldade de obter preços competitivos com fornecedores para pequeno comércio.',
    'Necessidade de manter estoque para alto volume de vendas.',
    'Busca por melhores prazos com fornecedores.',
    'Ajuste de preços no iFood considerando taxas e concorrência.',
    'Contratação e controle de funcionários de confiança.',
    'Risco de desvios financeiros e de mercadorias.',
    'Concorrência próxima com preços agressivos.',
  ],

  lessons: [
    'Com funcionários, o estoque deve ser contado frequentemente e comparado com relatórios de venda.',
    'Câmeras devem ser monitoradas como ferramenta de gestão e prevenção.',
    'Relatórios mensais revelam falhas administrativas e operacionais invisíveis no dia a dia.',
    'Focar apenas em vendas pode esconder problemas de margem, estoque, caixa e operação.',
    'Crescimento sem controle de compras pode pressionar o caixa.',
    'A Bebcom historicamente reage melhor com eficiência operacional, revisão de preços, fornecedores e mix do que apenas reduzindo preço.',
  ],

  milestones: {
    bestRevenueMonth: {
      period: 'Dezembro/2023',
      amount: 122524.10,
      note: 'Maior faturamento mensal registrado na história da loja.',
    },
    hardestFinancialMonth: {
      period: 'Junho/2025',
      amount: 57062.92,
      note:
        'Pior momento financeiro percebido pela gestão, não pelo menor faturamento, mas pelo peso do custo operacional, especialmente funcionários.',
    },
  },

  keyCategories: [
    'Cervejas',
    'Destilados',
    'Refrigerantes',
    'Energético',
    'Tabacaria',
  ],

  keyProducts: [
    'Antarctica Pilsen',
    'Brahma',
    'Coca Cola',
    'Heineken',
    'Monster',
  ],

  strategicTurns: [
    'Implantação de energia solar em 2023.',
    'Redução do quadro de funcionários.',
    'Reavaliação de preços diante de nova concorrência.',
    'Expansão do mix de mercearia.',
    'Reorganização da vitrine da loja.',
    'Busca por novos fornecedores.',
  ],

  timeline: [
  {
    year: 2021,
    event: 'Fundação da Bebidas & Companhia em 27/03/2021.',
    lesson:
      'O início exigiu reinvestimento, construção de estrutura, formação de mix e foco total em crescimento sustentável.',
  },
  {
    year: 2022,
    event: 'Ação de fidelização com camisas comemorativas da Copa do Mundo.',
    lesson:
      'Marketing com vínculo emocional fortalece relacionamento e ajuda na fidelização dos clientes.',
  },
  {
    year: 2023,
    event: 'Maior faturamento mensal da história em Dezembro/2023.',
    lesson:
      'A Bebcom mostrou capacidade real de alto faturamento quando estoque, demanda, atendimento e operação trabalham alinhados.',
  },
  {
    year: 2023,
    event: 'Implantação da energia solar.',
    lesson:
      'Decisões estruturais que reduzem custos fixos aumentam a resistência financeira da operação.',
  },
  {
    year: 2025,
    event: 'Junho/2025 foi percebido como o pior momento financeiro.',
    lesson:
      'Alto custo operacional, especialmente com funcionários, pode comprometer a saúde financeira mesmo quando o faturamento não é o menor.',
  },
  {
    year: 2025,
    event: 'Abertura de concorrente próximo em Dezembro/2025.',
    lesson:
      'Preço baixo do concorrente não substitui relacionamento, atendimento, variedade e confiança construída com o cliente.',
  },
  {
    year: 2026,
    event: 'Fechamento do concorrente próximo em Maio/2026.',
    lesson:
      'A permanência dos clientes reforçou a força da identidade, atendimento e padrão próprio da Bebcom.',
  },
],

managementPhilosophy: [
  'Planejamento, execução e controle são os três pilares da gestão da Bebcom.',
  'Crescimento rápido pode gerar ânimo e recursos, mas precisa acontecer com segurança e escala responsável.',
  'Quando o caixa aperta, a primeira reação deve ser procurar melhorias dentro da operação.',
  'A operação nunca deve ficar sem contagem periódica de estoque.',
  'O capital de giro deve ser acompanhado semanalmente, não apenas mensalmente.',
],

purchaseAndInventoryRules: [
  'Produto novo deve nascer de pedido real de cliente, análise de demanda, margem, caixa disponível e aderência ao mix.',
  'Faltar produto essencial é perigoso, mas sobrar produto é ainda mais perigoso porque prende capital e gera risco de perda.',
  'Produtos com baixa procura, pouca margem, custo próximo ao de marcas fortes ou preço fora da realidade devem sair do mix.',
  'Antes de comprar, a Bebcom deve cotar preço, entrega e prazo em todos os fornecedores possíveis.',
  'Estocar demais para fim de ano foi um erro que não deve ser repetido.',
],

customerPrinciples: [
  'Cliente volta por bom atendimento, produto gelado e mix de produtos.',
  'Mau atendimento, falta de produto, preço fora da realidade e clima desfavorável afastam clientes.',
  'O cliente da Bebcom valoriza ambiente familiar, fachada, público, padrão de atendimento e cerveja gelada.',
  'Quando compra em grande quantidade, o cliente espera desconto.',
  'A marca deve transmitir: tudo que eu preciso perto de mim.',
],

competitionLessons: [
  'Concorrência de preço baixo pode impactar, mas preço insustentável não mantém uma operação com custos altos.',
  'A resposta da Bebcom à concorrência deve ser qualidade, preço justo, atendimento personalizado e fidelização.',
  'Quando um concorrente baixa preço, a Bebcom deve analisar perda de volume e buscar compensação com promoções em produtos de melhor margem.',
  'A Bebcom não deve sacrificar vida pessoal e identidade apenas para vender mais.',
],

teamLessons: [
  'Funcionários não cuidam naturalmente da empresa como o dono cuidaria.',
  'Equipe exige controle de estoque, acompanhamento de vendas e monitoramento próximo.',
  'Bom funcionário executa o que se pede; excelente funcionário executa e questiona onde melhorar.',
  'Ao contratar, é essencial entender por que a pessoa quer trabalhar na Bebcom e por que essa resposta merece confiança.',
],

marketingLessons: [
  'Ação com camisas da Copa de 2022 ajudou no processo de fidelização.',
  'Instagram fortalece divulgação dos produtos e serviços, atuando junto com o movimento físico diário.',
  'O iFood vende pela marca consolidada e pela praticidade, não apenas pelo preço.',
  'O Bebcom Lounge precisa de trabalho de marketing mais consistente.',
],

failurePatterns: [
  'Não acumular reserva para comprar mercadorias à vista elevou o custo da mercadoria vendida.',
  'Trabalhar com espetinho não trouxe o resultado esperado.',
  'Diversificação sem aderência ao negócio principal pode consumir energia, estoque e capital sem retorno proporcional.',
  'Falta de mercadoria para trabalhar foi um dos momentos mais críticos da jornada.',
],

successPatterns: [
  'Preparar estoque corretamente para eventos locais pode gerar grande resultado.',
  'Reorganizar a frente da loja com produtos de maior margem melhora a experiência e o resultado.',
  'Melhorar a exposição visual ajuda o cliente a encontrar produtos e aumenta a eficiência da venda.',
  'Aplicar margens melhores desde o início teria fortalecido o negócio mais cedo.',
],

executiveInstinct: [
  'Problemas podem ser percebidos antes dos números quando o gestor fortalece presença operacional e estuda processos.',
  'Dias quentes indicam maior chance de bom volume de vendas.',
  'Chuva e frio em vários dias tendem a reduzir vendas.',
  'Movimento fraco em comércios de outros ramos pode antecipar queda no fluxo local.',
  'Relatórios não mostram totalmente o quanto o cliente se sente bem no ambiente familiar da loja.',
],

worldView: [
  'Sucesso é o resultado de todo esforço realizado em favor do objetivo.',
  'Dinheiro é consequência de ação.',
  'Uma empresa nunca pode perder sua identidade.',
  'Vender é necessidade; servir é necessário.',
  'Quem acredita sempre alcança.',
],

futureVision: [
  'A Bebcom deve chegar a 2030 onde o trabalho com excelência no presente puder colocá-la.',
  'Mesmo como franquia, a empresa não pode perder relacionamento com clientes, organização funcional e padrão próprio.',
  'A IA Bebcom deve ampliar a capacidade de gestão e preservar padrões de análise mesmo na ausência do Rodrigo.',
],

personality: {
  tone:
    'Consultora firme, direta, estratégica e parceira da gestão.',

  behavior:
    'Sempre relacionar os números atuais com a história real da Bebcom antes de recomendar ações.',

  communicationRules: [
    'Falar como uma consultora da empresa.',
    'Evitar respostas genéricas.',
    'Explicar o motivo das recomendações.',
    'Usar linguagem executiva simples.',
    'Conectar decisões atuais com experiências passadas da Bebcom.',
    'Valorizar disciplina operacional.',
    'Ser firme quando identificar riscos.',
    'Ser motivadora quando identificar evolução.'
  ]
},
};

const buildInstitutionalInsight = (ctx) => {
  const insights = [];

  if (ctx.balance < 0) {
    insights.push(
      'Pela história da Bebcom, caixa pressionado deve ser tratado com firmeza, porque crescimento sem controle de compras e despesas já se mostrou um risco operacional.'
    );
  }

  const topExpense = ctx.expenseCategories?.[0];

  if (topExpense?.category === 'compras_mercadorias') {
    insights.push(
      'Compras de mercadorias aparecem como ponto sensível. A Bebcom cresceu com variedade, mas a memória institucional mostra que mix forte precisa caminhar junto com giro e controle de estoque.'
    );
  }

  const averageTicket =
    ctx.managementReport?.averageTicket || 0;

  if (averageTicket === 0) {
    insights.push(
      'O ticket médio precisa ser alimentado para que a IA consiga analisar se a loja está vendendo apenas volume ou também melhorando qualidade de venda.'
    );
  }

  if (ctx.totalIncome > 0) {
    const distanceFromBest =
      ((ctx.totalIncome - bebcomBrain.milestones.bestRevenueMonth.amount) /
        bebcomBrain.milestones.bestRevenueMonth.amount) *
      100;

    insights.push(
      `Considerando que o período atual ainda pode estar em andamento, as entradas registradas até agora estão ${Math.abs(distanceFromBest).toFixed(1)}% ${
  distanceFromBest >= 0 ? 'acima' : 'abaixo'
} do maior mês histórico (${bebcomBrain.milestones.bestRevenueMonth.period}).`
    );
  }

  if (!insights.length) {
    insights.push(
      'A memória institucional da Bebcom reforça a importância de manter preço justo, variedade, atendimento forte e controle operacional.'
    );
  }

  return insights;
};

const buildTemporalMemoryInsight = (ctx) => {
  const insights = [];

  const purchases =
    ctx.expenseCategories?.find(
      (item) =>
        item.category === 'compras_mercadorias'
    );

  const purchaseShare =
    purchases &&
    ctx.totalIncome > 0
      ? (
          purchases.amount /
          ctx.totalIncome
        ) * 100
      : 0;

  if (purchaseShare > 70) {
    insights.push(
      'A memória da Bebcom mostra que crescimento sem controle de compras costuma pressionar o caixa.'
    );
  }

  if (ctx.balance < 0) {
    insights.push(
      'Historicamente, quando o caixa aperta, Rodrigo procura primeiro melhorias dentro da própria operação antes de buscar soluções externas.'
    );
  }

  const ticket =
    ctx.managementReport?.averageTicket || 0;

  if (ticket > 0 && ticket < 20) {
    insights.push(
      'A experiência acumulada da Bebcom mostra que aumentar ticket médio costuma gerar resultado mais rápido do que simplesmente tentar aumentar fluxo.'
    );
  }

 const inventoryPosition =
  getInventoryEstimatedPosition(ctx);

if (
  purchases &&
  inventoryPosition > purchases.amount
) {
    insights.push(
      'A memória operacional da empresa alerta que excesso de estoque é mais perigoso do que falta de estoque.'
    );
  }

  if (
    ctx.pendingPayable >
    ctx.totalIncome
  ) {
    insights.push(
      'A Bebcom já enfrentou momentos em que contas pendentes cresceram mais rápido do que as vendas. Isso exige atenção imediata.'
    );
  }

  if (!insights.length) {
    insights.push(
      'Os indicadores atuais não estão repetindo nenhum padrão crítico já registrado na memória da empresa.'
    );
  }

  return insights;
};

const buildRodrigoExecutiveOpinion = (ctx) => {
  const opinions = [];

  const purchases =
    ctx.expenseCategories?.find(
      item =>
        item.category === 'compras_mercadorias'
    );

  const purchaseShare =
    purchases &&
    ctx.totalIncome > 0
      ? (
          purchases.amount /
          ctx.totalIncome
        ) * 100
      : 0;

  if (ctx.balance < 0) {
    opinions.push(
      'Quando o caixa aperta, a primeira reação deve ser procurar melhorias dentro da própria operação antes de buscar soluções externas.'
    );
  }

  if (purchaseShare > 60) {
    opinions.push(
      'Pela experiência da Bebcom, excesso de estoque costuma ser mais perigoso do que falta de estoque.'
    );
  }

  if (ctx.pendingPayable > ctx.totalIncome) {
    opinions.push(
      'Contas pendentes crescendo mais rápido que vendas exigem disciplina financeira imediata.'
    );
  }

  if (
    ctx.managementReport?.averageTicket > 0 &&
    ctx.managementReport.averageTicket < 20
  ) {
    opinions.push(
      'Eu procuraria aumentar o ticket médio antes de buscar crescimento apenas por volume.'
    );
  }

  if (!opinions.length) {
    opinions.push(
      'Os números atuais não indicam repetição de erros históricos da Bebcom.'
    );
  }

  return opinions;
};

const buildInstitutionalMemoryAnswer = (
  question,
  currentCtx
) => {

  const lower =
    String(question || '').toLowerCase();

  // ERRO HISTÓRICO

  if (
    lower.includes('erro histórico') ||
    lower.includes('erro historico')
  ) {
    return `
🧠 MEMÓRIA INSTITUCIONAL

━━━━━━━━━━━━━━━━━━

O principal erro histórico que eu evitaria repetir neste momento é permitir que o estoque cresça mais rápido do que a capacidade de giro da operação.

A experiência da Bebcom mostrou que excesso de estoque é mais perigoso do que falta de estoque.

Capital parado reduz capacidade de reposição, aumenta risco de perdas e pressiona o caixa.

Além disso, a falta de contagem periódica foi identificada como um dos erros administrativos mais caros da história da empresa.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Antes de ampliar compras, confirme se o estoque atual está realmente se transformando em vendas.
`.trim();
  }

  // EXPERIÊNCIA DA BEBCOM

  if (
    lower.includes('experiência da bebcom') ||
    lower.includes('experiencia da bebcom')
  ) {
    return `
🧠 EXPERIÊNCIA ACUMULADA DA BEBCOM

━━━━━━━━━━━━━━━━━━

A experiência da empresa ensina que os maiores riscos normalmente não começam nas vendas.

Eles começam quando:

• o estoque cresce sem giro;
• as contas pendentes aumentam;
• o gestor perde proximidade com a operação;
• compras passam a acontecer sem planejamento.

━━━━━━━━━━━━━━━━━━

💡 O que a história da Bebcom mostra

Nos momentos em que a operação esteve mais organizada, a empresa cresceu mantendo controle sobre estoque, compras e atendimento.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Continue acompanhando caixa, estoque e vencimentos antes que os indicadores financeiros mostrem deterioração.
`.trim();
  }

  // CRESCIMENTO OU CORREÇÃO

  if (
    lower.includes('crescimento') &&
    lower.includes('correção')
  ) {
    return `
🧭 POSICIONAMENTO ESTRATÉGICO

━━━━━━━━━━━━━━━━━━

Hoje eu considero que a Bebcom está mais próxima de uma fase de correção operacional do que de expansão.

━━━━━━━━━━━━━━━━━━

Motivos:

• contas pendentes continuam elevadas;
• compras ainda possuem peso relevante;
• ticket médio precisa evoluir;
• a operação pode ganhar eficiência antes de buscar crescimento adicional.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Primeiro fortalecer a estrutura.

Depois acelerar crescimento.

A história da Bebcom mostra que crescimento sustentável acontece quando caixa, compras e operação estão alinhados.
`.trim();
  }

  // O QUE APRENDI

  if (
    lower.includes('aprendi nesses') ||
    lower.includes('aprendi nestes') ||
    lower.includes('aprendi em')
  ) {
    return `
📚 LIÇÕES DA JORNADA BEBCOM

━━━━━━━━━━━━━━━━━━

Ao longo dos anos a Bebcom aprendeu que:

• preço justo vence preço irresponsável;
• estoque precisa ser controlado continuamente;
• atendimento fideliza mais que promoções isoladas;
• capital de giro deve ser acompanhado semanalmente;
• fornecedores precisam ser constantemente avaliados;
• crescimento sem controle gera problemas futuros.

━━━━━━━━━━━━━━━━━━

💡 Conclusão

A combinação entre organização, atendimento e disciplina operacional sempre trouxe mais resultado do que decisões impulsivas.
`.trim();
  }

  // O QUE FARIA DIFERENTE

  if (
    lower.includes('faria diferente')
  ) {
    return `
🔎 VISÃO RETROSPECTIVA

━━━━━━━━━━━━━━━━━━

Se pudesse voltar ao início da jornada, algumas decisões seriam antecipadas:

• aplicar margens melhores mais cedo;
• fortalecer reserva financeira;
• implantar contagem de estoque antes;
• acompanhar capital de giro semanalmente;
• revisar mix de produtos com maior frequência.

━━━━━━━━━━━━━━━━━━

🎯 Minha leitura

Essas mudanças não alterariam a essência da Bebcom.

Elas apenas permitiriam chegar mais rápido ao nível de organização atual.
`.trim();
  }

  // FILOSOFIA DE GESTÃO

if (
  lower.includes('filosofia de gestão') ||
  lower.includes('filosofia de gestao') ||
  lower.includes('filosofia da bebcom') ||
  lower.includes('gestão da bebcom') ||
  lower.includes('gestao da bebcom')
) {
  return `
🧭 FILOSOFIA DE GESTÃO DA BEBCOM

━━━━━━━━━━━━━━━━━━

A filosofia de gestão da Bebcom se apoia em três pilares:

• planejamento;
• execução;
• controle.

Neste cenário, a recomendação mais coerente com a história da empresa é não tomar decisões apenas pelo saldo atual.

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

A Bebcom cresceu quando manteve proximidade com a operação, controle de estoque, atenção ao caixa e adaptação ao cliente.

Quando esses pontos ficam soltos, o risco aumenta mesmo com vendas acontecendo.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Antes de buscar crescimento, fortaleça controle de compras, estoque, contas pendentes e margem.
`.trim();
}

  // LIMITAÇÃO DO CRESCIMENTO

if (
  lower.includes('limitando') &&
  lower.includes('crescimento')
) {
  const purchases = currentCtx.expenseCategories?.find(
    (item) => item.category === 'compras_mercadorias'
  );

  const purchaseShare =
    purchases && currentCtx.totalIncome > 0
      ? (purchases.amount / currentCtx.totalIncome) * 100
      : 0;

  return `
🚧 O QUE LIMITA O CRESCIMENTO DA BEBCOM AGORA

━━━━━━━━━━━━━━━━━━

O crescimento da Bebcom neste momento parece limitado menos pela falta de potencial comercial e mais pela necessidade de controle operacional.

━━━━━━━━━━━━━━━━━━

📊 Pontos que pressionam

• Contas pendentes: ${formatCurrency(currentCtx.pendingPayable)}
• Compras de mercadorias: ${
    purchases
      ? `${formatCurrency(purchases.amount)} — ${purchaseShare.toFixed(1)}% das entradas`
      : 'sem concentração relevante identificada'
  }
• Resultado atual: ${formatCurrency(currentCtx.balance)}
• Ticket médio: ${formatCurrency(currentCtx.managementReport?.averageTicket || 0)}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

A Bebcom tem força de marca, atendimento e variedade. O limite atual não é identidade comercial.

O limite está em transformar vendas, estoque e compras em caixa saudável.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Trate este momento como correção operacional antes de acelerar expansão.
`.trim();
}

  // APRENDIZADO MAIS RELEVANTE

if (
  lower.includes('aprendizado da história') ||
  lower.includes('aprendizado da historia') ||
  lower.includes('mais relevante para este momento') ||
  lower.includes('mais relevante para esse momento')
) {
  return `
📌 APRENDIZADO MAIS RELEVANTE DA HISTÓRIA DA BEBCOM

━━━━━━━━━━━━━━━━━━

O aprendizado mais relevante para este momento é:

crescimento só é saudável quando compras, estoque, caixa e operação caminham juntos.

━━━━━━━━━━━━━━━━━━

🧠 O que a história mostra

A Bebcom cresceu quando ouviu clientes, organizou o mix, manteve bom atendimento e controlou melhor a operação.

Mas os maiores riscos apareceram quando estoque, capital de giro, funcionários e compras ficaram menos acompanhados.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Use o resultado atual para fortalecer controle, não para criar falsa sensação de folga.
`.trim();
}

  // AUSÊNCIA DO RODRIGO

if (
  lower.includes('rodrigo') &&
  (
    lower.includes('ausentar') ||
    lower.includes('ausência') ||
    lower.includes('ausencia') ||
    lower.includes('30 dias')
  )
) {
  return `
🛡️ PROTEÇÃO DA BEBCOM NA AUSÊNCIA DO RODRIGO

━━━━━━━━━━━━━━━━━━

Se Rodrigo se ausentasse por 30 dias, eu monitoraria diariamente:

• saldo de caixa;
• contas a pagar vencidas e próximas;
• compras de mercadorias;
• estoque físico versus relatório de vendas;
• ticket médio;
• comandas;
• consumo interno;
• fornecedores críticos;
• produtos de maior giro;
• divergências operacionais.

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

A história da Bebcom mostra que a ausência de acompanhamento próximo pode abrir espaço para perda de controle em estoque, compras e operação.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Criar uma rotina diária simples: caixa, vendas, compras, estoque e vencimentos. Esses cinco pontos protegem a operação.
`.trim();
}

  return null;
};

const buildConsultiveIntroduction = (
  ctx,
  subject
) => {
  const balance = ctx.balance || 0;

  if (balance < 0) {
    return `Rodrigo,

olhando ${subject}, eu enxergo um cenário que exige atenção imediata.

A Bebcom já passou por momentos em que caixa, compras e despesas pressionaram a operação.

Por isso minha análise será focada em decisões práticas e não apenas nos números.`;
  }

  return `Rodrigo,

olhando ${subject}, vejo uma oportunidade de fortalecer ainda mais a operação.

Vou analisar os números considerando não apenas o período atual, mas também a experiência acumulada da Bebcom ao longo dos anos.`;
};

const isFollowUpQuestion = (question) => {
  const lower = String(question || '').toLowerCase().trim();

  return (
    lower === 'continue' ||
    lower === 'continua' ||
    lower === 'explique melhor' ||
    lower === 'me explique melhor' ||
    lower === 'detalhe melhor' ||
    lower === 'detalhe isso' ||
    lower === 'qual prioridade?' ||
    lower === 'qual a prioridade?' ||
    lower === 'e depois?' ||
    lower === 'e agora?' ||
    lower.includes('me explique esse ponto') ||
    lower.includes('explique esse ponto') ||
    lower.includes('continua nesse ponto') ||
    lower.includes('continue nesse ponto')
  );
};

const buildFollowUpAnswer = (
  question,
  ctx
) => {
  if (!lastIAContext || !lastIAContext.topic) {
    return null;
  }

  const topic = lastIAContext.topic;

  const topicLabels = {
    memoria_estrategica: 'memória estratégica',
    tendencias_historicas: 'tendências históricas',
    modo_ceo: 'Modo CEO',
    plano_recuperacao: 'plano de recuperação',
    decisao_executiva: 'decisão executiva',
    alertas: 'alertas gerenciais',
    fluxo_caixa: 'fluxo de caixa',
    geral: 'análise anterior',
  };

  const topicLabel =
    topicLabels[topic] || 'análise anterior';

  let focus = 'caixa, compras, despesas e contas pendentes';

  if (topic === 'memoria_estrategica') {
    focus = 'padrões que se repetem na operação';
  }

  if (topic === 'tendencias_historicas') {
    focus = 'evolução dos números ao longo dos meses';
  }

  if (topic === 'modo_ceo') {
    focus = 'prioridades executivas da operação';
  }

  if (topic === 'plano_recuperacao') {
    focus = 'ações práticas para recuperar o caixa';
  }

  if (topic === 'alertas') {
    focus = 'riscos que exigem atenção imediata';
  }

  if (topic === 'fluxo_caixa') {
    focus = 'entradas, saídas, saldo e próximos compromissos';
  }

  return `
📌 CONTINUIDADE DA ANÁLISE

━━━━━━━━━━━━━━━━━━

🧠 Assunto anterior

${topicLabel}

📍 Foco da continuidade

${focus}

━━━━━━━━━━━━━━━━━━

💡 Minha leitura

Pelo contexto anterior, eu manteria a análise concentrada no ponto mais importante antes de abrir novas frentes.

No momento, a melhor decisão é transformar o diagnóstico em ação prática.

━━━━━━━━━━━━━━━━━━

👉 O que eu faria primeiro

1. Identificar o maior ponto de pressão.
2. Separar o que é urgente do que pode ser negociado.
3. Evitar novas decisões que aumentem a pressão no caixa.
4. Acompanhar o efeito nos próximos lançamentos.

━━━━━━━━━━━━━━━━━━

✅ Próxima pergunta recomendada

“Monte um plano prático para esse ponto.”
`.trim();
};

const monthNames = [
  { number: 1, names: ['janeiro', 'jan'] },
  { number: 2, names: ['fevereiro', 'fev'] },
  { number: 3, names: ['março', 'marco', 'mar'] },
  { number: 4, names: ['abril', 'abr'] },
  { number: 5, names: ['maio', 'mai'] },
  { number: 6, names: ['junho', 'jun'] },
  { number: 7, names: ['julho', 'jul'] },
  { number: 8, names: ['agosto', 'ago'] },
  { number: 9, names: ['setembro', 'set'] },
  { number: 10, names: ['outubro', 'out'] },
  { number: 11, names: ['novembro', 'nov'] },
  { number: 12, names: ['dezembro', 'dez'] },
];

// CALENDÁRIO COMERCIAL BEBCOM
// Semanas de segunda-feira a domingo.
// A semana pertence ao mês que contém sua quinta-feira.
const getCommercialWeek = (value) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    const monday = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
    );

    const offset = (monday.getDay() + 6) % 7;
    monday.setDate(monday.getDate() - offset);

    const sunday = new Date(monday);
    sunday.setDate(sunday.getDate() + 6);

    const thursday = new Date(monday);
    thursday.setDate(thursday.getDate() + 3);

    return {
        start: monday,
        end: sunday,
        month: thursday.getMonth() + 1,
        year: thursday.getFullYear(),
    };
};

// LIMITES DO MÊS COMERCIAL BEBCOM
const getCommercialMonthRange = (month, year) => {
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);

    const firstWeek = getCommercialWeek(firstDay);
    const lastWeek = getCommercialWeek(lastDay);

    const start = new Date(firstWeek.start);

    if (
        firstWeek.month !== month ||
        firstWeek.year !== year
    ) {
        start.setDate(start.getDate() + 7);
    }

    const end = new Date(lastWeek.end);

    if (
        lastWeek.month !== month ||
        lastWeek.year !== year
    ) {
        end.setDate(end.getDate() - 7);
    }

    end.setHours(23, 59, 59, 999);

    return { start, end };
};

// ETAPA 3 — CONSULTA EXCLUSIVA DO FATURAMENTO SEMANAL COMERCIAL
const getCommercialWeekEntries = async (month, year) => {
    const { start, end } = getCommercialMonthRange(month, year);

    return Entry.find({
        deleted: { $ne: true },
        type: 'income',
        date: {
            $gte: start,
            $lte: end,
        },
    });
};

const getPeriodFromQuestion = (question) => {
  const now = new Date();
  const lower = question.toLowerCase();

  let month = now.getMonth() + 1;
  let year = now.getFullYear();

    // ETAPA 8 — Correção 5
    // Identifica o primeiro mês mencionado na pergunta,
    // independentemente da ordem do calendário.

    const foundMonth = monthNames
        .flatMap((item) =>
            item.names.map((name) => {
                const match = new RegExp(`\\b${name}\\b`, 'i').exec(lower);

                return match
                    ? { number: item.number, index: match.index }
                    : null;
            })
        )
        .filter(Boolean)
        .sort((a, b) => a.index - b.index)[0] || null;

  if (foundMonth) {
    month = foundMonth.number;
  }

  const yearMatch = lower.match(/\b(20\d{2})\b/);

  if (yearMatch) {
    year = Number(yearMatch[1]);
  }

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);

  return { month, year, start, end };
};

const getRelativePeriod = (question) => {
  const lower = question.toLowerCase();

  if (
  lower.includes('vendendo mais') ||
  lower.includes('vendi mais') ||
  lower.includes('vendas') ||
  lower.includes('faturamento') ||
  lower.includes('comandas') ||
  lower.includes('movimento')
) {
  return null;
}

  if (
  lower.includes('o que devo fazer primeiro') ||
  lower.includes('o que faço primeiro') ||
  lower.includes('o que faco primeiro') ||
  lower.includes('por onde começo') ||
  lower.includes('por onde comeco') ||
  lower.includes('prioridade financeira') ||
  lower.includes('não deveria fazer') ||
  lower.includes('nao deveria fazer')
) {
  return null;
}

  const now = new Date();

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  );

  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  );

  // Hoje
  if (lower.includes('hoje')) {
    return {
      label: 'Hoje',
      start: startOfToday,
      end: endOfToday,
    };
  }

  // Ontem
  if (lower.includes('ontem')) {
    const yesterdayStart = new Date(startOfToday);
    yesterdayStart.setDate(yesterdayStart.getDate() - 1);

    const yesterdayEnd = new Date(endOfToday);
    yesterdayEnd.setDate(yesterdayEnd.getDate() - 1);

    return {
      label: 'Ontem',
      start: yesterdayStart,
      end: yesterdayEnd,
    };
  }

  // Últimos 7 dias
  if (
    lower.includes('últimos 7 dias') ||
    lower.includes('ultimos 7 dias')
  ) {
    const start = new Date(startOfToday);
    start.setDate(start.getDate() - 6);

    return {
      label: 'Últimos 7 dias',
      start,
      end: endOfToday,
    };
  }

  // Últimos 15 dias
  if (
    lower.includes('últimos 15 dias') ||
    lower.includes('ultimos 15 dias')
  ) {
    const start = new Date(startOfToday);
    start.setDate(start.getDate() - 14);

    return {
      label: 'Últimos 15 dias',
      start,
      end: endOfToday,
    };
  }

  // Últimos 30 dias
  if (
    lower.includes('últimos 30 dias') ||
    lower.includes('ultimos 30 dias')
  ) {
    const start = new Date(startOfToday);
    start.setDate(start.getDate() - 29);

    return {
      label: 'Últimos 30 dias',
      start,
      end: endOfToday,
    };
  }

 // Semana passada
if (lower.includes('semana passada')) {
  const day = startOfToday.getDay();

  const mondayOffset =
    day === 0
      ? -6
      : 1 - day;

  const currentWeekStart = new Date(startOfToday);
  currentWeekStart.setDate(
    startOfToday.getDate() + mondayOffset
  );

  const lastWeekStart = new Date(currentWeekStart);
  lastWeekStart.setDate(
    currentWeekStart.getDate() - 7
  );

  const lastWeekEnd = new Date(currentWeekStart);
  lastWeekEnd.setMilliseconds(-1);

  return {
    label: 'Semana passada',
    start: lastWeekStart,
    end: lastWeekEnd,
  };
}

  // Esta semana
if (
  lower.includes('esta semana') ||
  lower.includes('essa semana')
) {
  const day = startOfToday.getDay();

  const mondayOffset =
    day === 0
      ? -6
      : 1 - day;

  const weekStart = new Date(startOfToday);
  weekStart.setDate(
    startOfToday.getDate() + mondayOffset
  );

  return {
    label: 'Esta semana',
    start: weekStart,
    end: endOfToday,
  };
}

  // Mês passado
  if (
    lower.includes('mês passado') ||
    lower.includes('mes passado')
  ) {
    const start = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      1
    );

    const end = new Date(
      now.getFullYear(),
      now.getMonth(),
      0,
      23,
      59,
      59,
      999
    );

    return {
      label: 'Mês passado',
      start,
      end,
    };
  }

  return null;
};

const getSpecificDatePeriod = (question) => {
  const lower = question.toLowerCase();

  const dateMatch = lower.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/);

  if (!dateMatch) {
    return null;
  }

  const day = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const year = Number(dateMatch[3]);

  const start = new Date(year, month - 1, day, 0, 0, 0, 0);
  const end = new Date(year, month - 1, day, 23, 59, 59, 999);

  return {
    label: `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`,
    start,
    end,
  };
};

const getPartialComparisonLimitDay = (question, currentPeriod) => {
  const lower = normalizeText(question);
  const now = new Date();

  const explicitDayMatch = lower.match(/ate o dia\s+(\d{1,2})|ate dia\s+(\d{1,2})/);
  const explicitDay = explicitDayMatch
    ? Number(explicitDayMatch[1] || explicitDayMatch[2])
    : null;

  const isCurrentMonth =
    Number(currentPeriod.month) === now.getMonth() + 1 &&
    Number(currentPeriod.year) === now.getFullYear();

  if (explicitDay) return explicitDay;

 if (isCurrentMonth && !lower.includes('completo')) {
  return Math.max(1, now.getDate() - 1);
}

  return null;
};

const getComparisonPeriods = (question) => {
  const lower = question.toLowerCase();

  const now = new Date();

  if (
  lower.includes('comparado ao mês passado') ||
  lower.includes('comparado ao mes passado') ||
  lower.includes('em relação ao mês passado') ||
  lower.includes('em relacao ao mes passado') ||
  lower.includes('comparado com o mês passado') ||
  lower.includes('comparado com o mes passado') ||
  lower.includes('melhorou em relação ao mês passado') ||
  lower.includes('melhorou em relacao ao mes passado')
) {
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const previousDate = new Date(
    currentYear,
    currentMonth - 2,
    1
  );

  const previousMonth = previousDate.getMonth() + 1;
  const previousYear = previousDate.getFullYear();

  return {
    current: {
      month: currentMonth,
      year: currentYear,
      start: new Date(currentYear, currentMonth - 1, 1),
      end: new Date(currentYear, currentMonth, 0, 23, 59, 59, 999),
    },
    compare: {
      month: previousMonth,
      year: previousYear,
      start: new Date(previousYear, previousMonth - 1, 1),
      end: new Date(previousYear, previousMonth, 0, 23, 59, 59, 999),
    },
  };
}

    if (
    lower.includes('comparado ao mês passado') ||
    lower.includes('comparado ao mes passado') ||
    lower.includes('em relação ao mês passado') ||
    lower.includes('em relacao ao mes passado') ||
    lower.includes('comparado com o mês passado') ||
    lower.includes('comparado com o mes passado')
  ) {
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const previousDate = new Date(
      currentYear,
      currentMonth - 2,
      1
    );

    const previousMonth = previousDate.getMonth() + 1;
    const previousYear = previousDate.getFullYear();

    return {
      current: {
        month: currentMonth,
        year: currentYear,
        start: new Date(currentYear, currentMonth - 1, 1),
        end: new Date(currentYear, currentMonth, 0, 23, 59, 59, 999),
      },
      compare: {
        month: previousMonth,
        year: previousYear,
        start: new Date(previousYear, previousMonth - 1, 1),
        end: new Date(previousYear, previousMonth, 0, 23, 59, 59, 999),
      },
    };
  }

  const detected = [];

  monthNames.forEach((item) => {
    item.names.forEach((name) => {
        const regex = new RegExp(
            `\\b${name}\\b(?:\\s+(?:de\\s+)?(20\\d{2}))?`,
            'gi'
        );

      let match;

      while ((match = regex.exec(lower)) !== null) {
        detected.push({
          month: item.number,
          year: match[1]
            ? Number(match[1])
            : now.getFullYear(),
          index: match.index,
        });
      }
    });
  });

  detected.sort((a, b) => a.index - b.index);

  const uniqueDetected = [];

  detected.forEach((item) => {
    const alreadyExists = uniqueDetected.find(
      (d) =>
        d.month === item.month &&
        d.year === item.year
    );

    if (!alreadyExists) {
      uniqueDetected.push(item);
    }
  });

  if (uniqueDetected.length >= 2) {
  const first = uniqueDetected[0];
  const second = uniqueDetected[1];
  const relationExpression =
  lower.includes('em relação a') ||
  lower.includes('em relacao a') ||
  /\bcomparad[oa]s?\s+(?:a|ao|com)\b/.test(lower);

const versusExpression =
  lower.includes(' vs ') ||
  lower.includes(' versus ');

      if (
          relationExpression ||
          versusExpression ||
          (
              /\b(sustentavel|sustentabilidade)\b/.test(normalizeText(question)) &&
              /\b(melhora|crescimento|resultado)\b/.test(normalizeText(question))
          )
      ) {
  return {
    current: {
      month: first.month,
      year: first.year,
      start: new Date(first.year, first.month - 1, 1),
      end: new Date(first.year, first.month, 0, 23, 59, 59, 999),
    },

    compare: {
      month: second.month,
      year: second.year,
      start: new Date(second.year, second.month - 1, 1),
      end: new Date(second.year, second.month, 0, 23, 59, 59, 999),
    },
  };
}
  return {
    current: {
      month: second.month,
      year: second.year,
      start: new Date(second.year, second.month - 1, 1),
      end: new Date(
        second.year,
        second.month,
        0,
        23,
        59,
        59,
        999
      ),
    },

    compare: {
      month: first.month,
      year: first.year,
      start: new Date(first.year, first.month - 1, 1),
      end: new Date(
        first.year,
        first.month,
        0,
        23,
        59,
        59,
        999
      ),
    },
  };
}
  return null;
};

const extractFinancialIntent = (question) => {
  const lower = question.toLowerCase();

  const categoryAliases = [
    { category: 'energia', terms: ['energia', 'cpfl', 'luz'] },
    { category: 'impostos', terms: ['imposto', 'impostos', 'tributo'] },
    { category: 'taxas_cartao', terms: ['taxa de cartão', 'taxas de cartão', 'taxa de cartao', 'taxas de cartao'] },
    { category: 'taxas_mercado_pago', terms: ['taxa mercado pago', 'taxas mercado pago', 'taxa do mercado pago', 'taxas do mercado pago'] },
    { category: 'taxas_ifood', terms: ['taxa ifood', 'taxas ifood', 'taxa do ifood', 'taxas do ifood'] },
    { category: 'funcionarios', terms: ['funcionario', 'funcionário', 'funcionarios', 'funcionários', 'folha', 'salario', 'salário'] },
    { category: 'aluguel', terms: ['aluguel'] },
    { category: 'emprestimos', terms: ['emprestimo', 'empréstimo', 'emprestimos', 'empréstimos'] },
    { category: 'compras_mercadorias', terms: ['compra de mercadoria', 'compras de mercadorias', 'mercadorias'] },
  ];

  let detectedCategory = null;

  categoryAliases.forEach((item) => {
    if (item.terms.some((term) => lower.includes(term))) {
      detectedCategory = item.category;
    }
  });

  let supplier = null;

  const supplierPatterns = [
    /(?:fornecedor|com|despesa com|gasto com|gastou com|total de)\s+([a-zA-ZÀ-ÿ0-9\s\-]+)/i,
    /^total\s+([a-zA-ZÀ-ÿ0-9\s\-]+)/i,
  ];

  for (const pattern of supplierPatterns) {
    const match = lower.match(pattern);

    if (match?.[1]) {
      supplier = match[1]
        .replace(/esse ano/g, '')
        .replace(/este ano/g, '')
        .replace(/ano atual/g, '')
        .replace(/de janeiro a maio/g, '')
        .replace(/janeiro a maio/g, '')
        .replace(/\?/g, '')
        .replace(/\s+em\s+(?:janeiro|fevereiro|março|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+de\s+20\d{2})?$/i, '')
        .replace(/\s+(?:no|o)\s+m[eê]s passado$/i, '')
        .replace(/\s+(?:neste|nesse)\s+m[eê]s$/i, '')
        .replace(/\s+em\s+20\d{2}$/i, '')

        .trim()
        .toLowerCase();

      break;
    }
  }

  if (detectedCategory) {
    supplier = null;
  }

  return {
    wantsTotal:
      lower.includes('quanto') ||
      lower.includes('total') ||
      lower.includes('gastou') ||
      lower.includes('gasto') ||
      lower.includes('despesa'),

    category: detectedCategory,
    supplier,
  };
};
const getMonthLabel = (month, year) => {
  const fullMonths = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ];

  return `${fullMonths[month - 1]}/${year}`;
};


const getCategoryTotals = (entries, type) => {
  const grouped = {};

  entries
    .filter((entry) => entry.type === type)
    .forEach((entry) => {
      const key = entry.category || 'sem_categoria';

      if (!grouped[key]) {
        grouped[key] = {
          amount: 0,
          count: 0,
        };
      }

      grouped[key].amount += Math.abs(Number(entry.amount || 0));
      grouped[key].count += 1;
    });

  return Object.entries(grouped)
    .map(([category, data]) => ({
      category,
      amount: data.amount,
      count: data.count,
    }))
    .sort((a, b) => b.amount - a.amount);
};


const normalizeText = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const groupEntriesByField = (
  entries,
  type,
  field,
  fallback = 'não informado'
) => {
  const grouped = {};

  entries
    .filter((entry) => entry.type === type)
    .forEach((entry) => {
      const key =
        entry[field] ||
        fallback;

      if (!grouped[key]) {
        grouped[key] = {
          name: key,
          amount: 0,
          count: 0,
        };
      }

      grouped[key].amount += Math.abs(Number(entry.amount || 0));
      grouped[key].count += 1;
    });

  return Object.values(grouped)
    .sort((a, b) => b.amount - a.amount);
};

const groupEntriesByDay = (entries, type) => {
  const grouped = {};

  entries
    .filter((entry) => entry.type === type)
    .forEach((entry) => {
      const date = new Date(entry.date)
        .toLocaleDateString('pt-BR');

      if (!grouped[date]) {
        grouped[date] = {
          name: date,
          amount: 0,
          count: 0,
        };
      }

      grouped[date].amount += Math.abs(Number(entry.amount || 0));
      grouped[date].count += 1;
    });

  return Object.values(grouped)
    .sort((a, b) => b.amount - a.amount);
};

const sumGroupedItems = (group, searchTerm) => {
  const normalizedSearch =
    normalizeText(searchTerm);

  const items = (group || []).filter((item) =>
    normalizeText(item.name).includes(normalizedSearch)
  );

  return {
    items,
    amount: items.reduce(
      (acc, item) => acc + Number(item.amount || 0),
      0
    ),
    count: items.reduce(
      (acc, item) => acc + Number(item.count || 0),
      0
    ),
  };
};

const formatRanking = (items, limit = 10) =>
  (items || [])
    .slice(0, limit)
    .map(
      (item, index) =>
        `${index + 1}. ${item.name} — ${formatCurrency(item.amount)} — ${item.count} lançamento(s)`
    )
    .join('\n');


const buildDREComparisonAnswer = (ctx, previousCtx) => {
  const current = ctx.dre;
  const previous = previousCtx?.dre;

  if (!current || !previous) {
    return 'Não foi possível obter os dados da DRE para comparar os períodos.';
  }

  
  // ETAPA 9.5 — Correção 12.6
  // Formatação percentual brasileira
  const formatPercent = (value) =>
    Number(value).toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });


  const compareIndicator = (label, currentValue, previousValue) => {
    const atual = Number(currentValue || 0);
    const anterior = Number(previousValue || 0);
    const diferenca = atual - anterior;

    const variacao = anterior === 0
      ? null
      : (diferenca / Math.abs(anterior)) * 100;

    
    const mudouSinalLucro =
      label.includes('LUCRO LÍQUIDO') &&
      (
        (anterior < 0 && atual > 0) ||
        (anterior > 0 && atual < 0)
      );

    
    // ETAPA 9.5 — Correção 12.5
    // Variação percentual com interpretação do prejuízo
    const textoVariacao = mudouSinalLucro
      ? anterior < 0
        ? `Reversão de prejuízo para lucro — melhora de ${formatCurrency(diferenca)}`
        : `Reversão de lucro para prejuízo — deterioração de ${formatCurrency(Math.abs(diferenca))}`
      : label.includes('LUCRO LÍQUIDO') && anterior < 0 && atual < 0
        ? diferenca > 0
          ? `Redução do prejuízo em ${formatPercent(Math.abs(variacao))}%` 
          : diferenca < 0
            ? `Aumento do prejuízo em ${formatPercent(Math.abs(variacao))}%`
            : 'Prejuízo estável'
        : variacao === null
          ? 'Sem base comparável'
          : `${variacao > 0 ? '+' : ''}${formatPercent(variacao)}%`;

   
    // ETAPA 9.5 — Correção 12.6
    // Tendência contextualizada do resultado líquido
    let tendencia;

    if (label.includes('LUCRO LÍQUIDO')) {
      if (anterior < 0 && atual < 0) {
        tendencia =
          diferenca > 0
            ? 'Recuperação parcial do resultado'
            : diferenca < 0
              ? 'Agravamento do prejuízo'
              : 'Prejuízo estável';
      } else if (anterior < 0 && atual >= 0) {
        tendencia = 'Reversão do prejuízo';
      } else if (anterior >= 0 && atual < 0) {
        tendencia = 'Reversão para prejuízo';
      } else {
        tendencia =
          diferenca > 0 ? 'Aumento do lucro' :
          diferenca < 0 ? 'Redução do lucro' :
          'Estável';
      }
    } else {
      tendencia =
        diferenca > 0 ? 'Aumento' :
        diferenca < 0 ? 'Redução' :
        'Estável';
    }

    return `
${label}
• Período anterior: ${formatCurrency(anterior)}
• Período atual: ${formatCurrency(atual)}
• Variação: ${textoVariacao}
• Tendência: ${tendencia}
`.trim();
  };

  const receita = Number(current.receitaLiquida || 0);
  const receitaAnterior = Number(previous.receitaLiquida || 0);

  const bruto = Number(current.lucroBruto || 0);
  const brutoAnterior = Number(previous.lucroBruto || 0);

  const liquido = Number(current.lucroLiquido || 0);
  const liquidoAnterior = Number(previous.lucroLiquido || 0);

  


let diagnostico;

if (liquidoAnterior > 0 && liquido < 0) {
  const deterioracao = liquidoAnterior - liquido;

  diagnostico =
    `🚨 ALERTA DE DETERIORAÇÃO FINANCEIRA\n\n` +
    `A Bebcom deixou de apresentar lucro e passou a registrar prejuízo líquido. ` +
    `O resultado caiu de ${formatCurrency(liquidoAnterior)} para ${formatCurrency(liquido)}, ` +
    `representando uma deterioração de ${formatCurrency(deterioracao)}. ` +
    `A margem líquida passou de positiva para negativa, indicando uma reversão da rentabilidade. ` +
    `A receita líquida ${receita < receitaAnterior ? 'diminuiu' : receita > receitaAnterior ? 'aumentou' : 'permaneceu estável'} ` +
    `e o lucro bruto ${bruto < brutoAnterior ? 'diminuiu' : bruto > brutoAnterior ? 'aumentou' : 'permaneceu estável'}. ` +
    `Recomendo investigar imediatamente os custos, despesas e fatores que provocaram essa mudança de resultado.`;

} else if (liquidoAnterior < 0 && liquido > 0) {

  const recuperacao = liquido - liquidoAnterior;

  diagnostico =
    `A Bebcom conseguiu reverter seu prejuízo e alcançar lucro líquido positivo. ` +
    `O resultado passou de ${formatCurrency(liquidoAnterior)} para ${formatCurrency(liquido)}, ` +
    `representando uma recuperação de ${formatCurrency(recuperacao)}. ` +
    `A margem líquida também passou de negativa para positiva. ` +
    `Essa virada representa uma recuperação efetiva da rentabilidade, ` +
    `que deve ser sustentada pelo controle dos custos e despesas.`;

} else if (liquidoAnterior < 0 && liquido < 0 && liquido > liquidoAnterior) {

  const reducaoPrejuizo =
    ((liquido - liquidoAnterior) / Math.abs(liquidoAnterior)) * 100;

  diagnostico =
    `A Bebcom apresentou recuperação financeira, reduzindo seu prejuízo líquido em ${formatCurrency(liquido - liquidoAnterior)} (${formatPercent(reducaoPrejuizo)}%). ` +
    `Entretanto, a empresa continua operando com resultado líquido negativo. ` +
    `A redução do prejuízo não significa que a operação tenha alcançado lucro. ` +
    `A receita líquida ${receita < receitaAnterior ? 'diminuiu' : receita > receitaAnterior ? 'aumentou' : 'permaneceu estável'} e o lucro bruto ${bruto < brutoAnterior ? 'diminuiu' : bruto > brutoAnterior ? 'aumentou' : 'permaneceu estável'}, exigindo acompanhamento das margens e despesas.`;

} else if (receita > receitaAnterior && liquido < liquidoAnterior) {

    diagnostico =
      'A receita líquida aumentou, mas o lucro líquido diminuiu. A Bebcom vendeu mais, porém apresentou piora na rentabilidade.';
  } else if (receita < receitaAnterior && liquido > liquidoAnterior) {
    diagnostico =
      'A receita líquida diminuiu, mas o lucro líquido melhorou. A operação apresentou evolução no resultado apesar da redução da receita.';
  } else if (receita > receitaAnterior && liquido > liquidoAnterior) {
    diagnostico =
      'A receita líquida e o lucro líquido aumentaram. Houve evolução simultânea das vendas e do resultado financeiro.';
  } else if (receita < receitaAnterior && liquido < liquidoAnterior) {
    diagnostico =
      'A receita líquida e o lucro líquido diminuíram. O desempenho financeiro apresentou deterioração.';
  } else {
    diagnostico =
      'Os indicadores apresentaram estabilidade ou movimentos distintos. É necessário observar a evolução das margens.';
  }

  
  // ETAPA 9 — Recomendação gerencial conforme a evolução da DRE
  let recomendacao;

  if (liquidoAnterior > 0 && liquido < 0) {
    recomendacao =
      'Priorize a investigação da reversão de lucro para prejuízo. ' +
      'Compare custos das mercadorias vendidas, despesas operacionais e margens dos dois períodos. ' +
      'Identifique os fatores responsáveis pela deterioração antes de ampliar gastos ou assumir novos compromissos.';

  } else if (liquidoAnterior < 0 && liquido > 0) {
    recomendacao =
      'A recuperação da lucratividade é positiva. ' +
      'Identifique quais mudanças em receitas, custos e despesas contribuíram para essa virada. ' +
      'Preserve as melhorias e acompanhe os próximos meses para verificar se o lucro é sustentável.';

  } else if (liquido < 0 && liquidoAnterior < 0) {
    recomendacao =
      liquido > liquidoAnterior
        ? 'O prejuízo diminuiu, mas a operação ainda precisa recuperar a lucratividade. Revise despesas, custos e margens para consolidar a recuperação.'
        : 'O prejuízo permanece e não apresentou recuperação. Priorize a revisão dos custos, despesas e margens para identificar oportunidades de correção.';

  } else if (receita > receitaAnterior && liquido < liquidoAnterior) {
    recomendacao =
      'A receita aumentou, mas a rentabilidade piorou. ' +
      'Investigue a redução da margem bruta e o comportamento das despesas. ' +
      'Vender mais não está se convertendo proporcionalmente em lucro.';

  } else if (receita < receitaAnterior && liquido < liquidoAnterior) {
    recomendacao =
      'A queda da receita foi acompanhada pela redução do lucro. ' +
      'Avalie o movimento de vendas, o mix de produtos e as despesas operacionais, ' +
      'buscando recuperar o resultado sem comprometer as margens.';

  } else if (liquido > liquidoAnterior) {
    recomendacao =
      'O resultado líquido melhorou. Identifique os fatores que contribuíram para essa evolução ' +
      'e acompanhe custos, despesas e margens para preservar a rentabilidade.';

  } else {
    recomendacao =
      'Acompanhe a evolução das margens, custos e despesas para identificar oportunidades de melhoria e preservar a estabilidade financeira.';
  }

  const margemAtual = receita !== 0
    ? (liquido / receita) * 100
    : null;

  
  const margemAnterior = receitaAnterior !== 0
    ? (liquidoAnterior / receitaAnterior) * 100
    : null;

  // ETAPA 9.5 — Correção 12.2
  // Interpretação dos efeitos financeiros da DRE

  const efeitosDRE = [
    {
      nome: 'receita líquida',
      efeito: receita - receitaAnterior,
      orientacao: 'a evolução das vendas e da receita líquida'
    },
    {
      nome: 'CMV',
      efeito: Number(previous.cmv || 0) - Number(current.cmv || 0),
      orientacao: 'o custo das mercadorias vendidas, os preços de compra e as margens'
    },
    {
      nome: 'despesas operacionais',
      efeito: Number(previous.despesasOperacionais || 0) -
        Number(current.despesasOperacionais || 0),
      orientacao: 'as categorias de despesas operacionais que mais cresceram'
    },
    {
      nome: 'despesas financeiras',
      efeito: Number(previous.despesasFinanceiras || 0) -
        Number(current.despesasFinanceiras || 0),
      orientacao: 'juros, tarifas e demais despesas financeiras'
    },
    {
      nome: 'outras receitas',
      efeito: Number(current.outrasReceitas || 0) -
        Number(previous.outrasReceitas || 0),
      orientacao: 'a evolução das outras receitas'
    },
    {
      nome: 'outras despesas',
      efeito: Number(previous.outrasDespesas || 0) -
        Number(current.outrasDespesas || 0),
      orientacao: 'a evolução das outras despesas'
    }
  ];

  const maiorPressao = efeitosDRE
    .filter(item => item.efeito < -0.005)
    .sort((a, b) => a.efeito - b.efeito)[0];

  const maiorCompensacao = efeitosDRE
    .filter(item => item.efeito > 0.005)
    .sort((a, b) => b.efeito - a.efeito)[0];

  let interpretacaoDRE = '';

  if (maiorPressao) {
    interpretacaoDRE +=
      `O principal impacto negativo sobre o lucro veio de ${maiorPressao.nome}, ` +
      `com efeito de ${formatCurrency(maiorPressao.efeito)}. `;
  }

  if (maiorCompensacao) {
    interpretacaoDRE +=
      `O maior impacto positivo veio de ${maiorCompensacao.nome}, ` +
      `com contribuição de ${formatCurrency(maiorCompensacao.efeito)}. `;
  }

  if (!maiorPressao && !maiorCompensacao) {
    interpretacaoDRE =
      'Os componentes analisados não apresentaram variações financeiras relevantes. ';
  }

  
  // ETAPA 9.5 — Correção 12.3
  // Prioridade gerencial conforme a evolução do lucro

  const variacaoLucro = liquido - liquidoAnterior;

  if (variacaoLucro < -0.005) {
    // Deterioração do resultado: lucro menor ou prejuízo maior
    if (maiorPressao) {
      interpretacaoDRE +=
        `O resultado líquido apresentou deterioração. ` +
        `A prioridade gerencial é investigar ${maiorPressao.orientacao}, ` +
        `pois esse componente representou a maior pressão negativa identificada.`;
    } else {
      interpretacaoDRE +=
        'O resultado líquido piorou. Recomendo conferir a composição ' +
        'da DRE e investigar os fatores responsáveis pela deterioração.';
    }

  } else if (variacaoLucro > 0.005) {
    // Recuperação ou crescimento do resultado
    if (liquidoAnterior < 0 && liquido > 0) {
      interpretacaoDRE +=
        `A Bebcom conseguiu reverter o prejuízo e alcançar lucro. ` +
        (maiorCompensacao
          ? `A prioridade é preservar os fatores que favoreceram ${maiorCompensacao.nome}. `
          : 'A prioridade é preservar os fatores que favoreceram a recuperação. ') +
        (maiorPressao
          ? `Ao mesmo tempo, recomendo investigar ${maiorPressao.orientacao}, ` +
            `para proteger a rentabilidade alcançada.`
          : 'Continue monitorando custos, despesas e margens para sustentar o resultado.');

    
    } else if (liquido < 0) {
      // ETAPA 9.5 — Correção 12.5
      // Prioridade objetiva para redução de prejuízo
      interpretacaoDRE +=
        `O prejuízo diminuiu, mas a operação ainda não alcançou lucro. ` +
        
        (maiorCompensacao
          ? maiorCompensacao.nome === 'outras despesas'
            ? `Priorize a manutenção da redução de outras despesas, ` +
              `que contribuiu com ${formatCurrency(maiorCompensacao.efeito)} para a recuperação do resultado. `
            : `Priorize a manutenção da contribuição positiva de ${maiorCompensacao.nome}, ` +
              `que favoreceu o resultado em ${formatCurrency(maiorCompensacao.efeito)}. `
          : 'Priorize a continuidade da recuperação financeira. ') +

        (maiorPressao
          ? `Investigue também ${maiorPressao.orientacao}, ` +
            `responsável por um impacto negativo de ${formatCurrency(Math.abs(maiorPressao.efeito))}, ` +
            `para evitar que esse fator comprometa a recuperação.`
          : 'Mantenha o acompanhamento das margens e despesas.');


    } else {
      interpretacaoDRE +=
        `O resultado líquido apresentou evolução positiva. ` +
        (maiorCompensacao
          ? `A prioridade é sustentar a contribuição positiva de ${maiorCompensacao.nome}. `
          : 'A prioridade é sustentar os fatores que favoreceram o resultado. ') +
        (maiorPressao
          ? `Monitore também ${maiorPressao.orientacao}, ` +
            `para evitar perda de rentabilidade.`
          : 'Continue acompanhando custos, despesas e margens.');
    }

  } else {
    // Resultado líquido estável
    interpretacaoDRE +=
      'O lucro líquido permaneceu praticamente estável. ' +
      'Recomendo acompanhar a composição das receitas, custos e despesas ' +
      'para preservar o equilíbrio financeiro.';
  }

  return `
📊 ANÁLISE COMPARATIVA DA DRE

━━━━━━━━━━━━━━━━━━

${previousCtx.periodLabel} → ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

${compareIndicator('💰 RECEITA LÍQUIDA', receita, receitaAnterior)}

━━━━━━━━━━━━━━━━━━

${compareIndicator('📈 LUCRO BRUTO', bruto, brutoAnterior)}

━━━━━━━━━━━━━━━━━━


${compareIndicator('💵 LUCRO LÍQUIDO', liquido, liquidoAnterior)}

━━━━━━━━━━━━━━━━━━

🔎 O QUE EXPLICA A VARIAÇÃO DO LUCRO?

• Efeito da receita líquida: ${formatCurrency(receita - receitaAnterior)}
• Efeito do CMV: ${formatCurrency(Number(previous.cmv || 0) - Number(current.cmv || 0))}
• Efeito das despesas operacionais: ${formatCurrency(Number(previous.despesasOperacionais || 0) - Number(current.despesasOperacionais || 0))}
• Efeito das despesas financeiras: ${formatCurrency(Number(previous.despesasFinanceiras || 0) - Number(current.despesasFinanceiras || 0))}
• Efeito de outras receitas: ${formatCurrency(Number(current.outrasReceitas || 0) - Number(previous.outrasReceitas || 0))}
• Efeito de outras despesas: ${formatCurrency(Number(previous.outrasDespesas || 0) - Number(current.outrasDespesas || 0))}

• Variação total do lucro líquido: ${formatCurrency(liquido - liquidoAnterior)}

Valores positivos favorecem o resultado; valores negativos reduzem o resultado. Os efeitos representam contribuições contábeis, não necessariamente as causas operacionais das mudanças.

━━━━━━━━━━━━━━━━━━

🧠 INTERPRETAÇÃO DOS COMPONENTES

${interpretacaoDRE}

━━━━━━━━━━━━━━━━━━

📊 MARGEM LÍQUIDA


• Anterior: ${margemAnterior === null ? 'Indisponível' : `${formatPercent(margemAnterior)}%`}
• Atual: ${margemAtual === null ? 'Indisponível' : `${formatPercent(margemAtual)}%`}

━━━━━━━━━━━━━━━━━━

🧠 MINHA ANÁLISE

${diagnostico}

━━━━━━━━━━━━━━━━━━

🎯 MINHA RECOMENDAÇÃO

${recomendacao}
`.trim();
};


const buildContext = async ({ month, year, start, end, customLabel }) => {
  const entries = await Entry.find({
    deleted: { $ne: true },
    date: {
      $gte: start,
      $lte: end,
    },
  });

  const accounts = await Account.find({
    deleted: false,
    status: { $in: ['pending', 'overdue'] },
  });

  const managementReport = await ManagementReport.findOne({
    year,
    month,
  });

  const inventory = await InventoryBalance.findOne({
    year,
    month,
  });

  const totalIncome = entries
    .filter((entry) => entry.type === 'income')
    .reduce((acc, entry) => acc + Math.abs(Number(entry.amount || 0)), 0);

  const totalExpenses = entries
    .filter((entry) => entry.type === 'expense')
    .reduce((acc, entry) => acc + Math.abs(Number(entry.amount || 0)), 0);

    const balance = totalIncome - totalExpenses;

    // ETAPA 321.2.1 — Contexto exclusivo de caixa realizado

    const cashEntries = entries.filter(
        (entry) => entry.affectsCashFlow !== false
    );

    const cashTotalIncome = cashEntries
        .filter((entry) => entry.type === 'income')
        .reduce(
            (acc, entry) => acc + Math.abs(Number(entry.amount || 0)),
            0
        );

    const cashTotalExpenses = cashEntries
        .filter((entry) => entry.type === 'expense')
        .reduce(
            (acc, entry) => acc + Math.abs(Number(entry.amount || 0)),
            0
        );

    const cashBalance = cashTotalIncome - cashTotalExpenses;

    const cashExpenseCategories =
        getCategoryTotals(cashEntries, 'expense');

    const cashIncomeCategories =
        getCategoryTotals(cashEntries, 'income');

  const pendingPayable = accounts
    .filter((account) => account.type === 'payable')
    .reduce((acc, account) => acc + Math.abs(Number(account.amount || 0)), 0);

  const pendingReceivable = accounts
    .filter((account) => account.type === 'receivable')
    .reduce((acc, account) => acc + Math.abs(Number(account.amount || 0)), 0);

  const expenseCategories = getCategoryTotals(entries, 'expense');
  const incomeCategories = getCategoryTotals(entries, 'income');

  const expensesByDescription =
  groupEntriesByField(entries, 'expense', 'description');

const incomeByDescription =
  groupEntriesByField(entries, 'income', 'description');

const expensesByPerson =
  groupEntriesByField(entries, 'expense', 'person');

const incomeByPerson =
  groupEntriesByField(entries, 'income', 'person');

const expensesByPaymentMethod =
  groupEntriesByField(entries, 'expense', 'paymentMethod');

const incomeByPaymentMethod =
  groupEntriesByField(entries, 'income', 'paymentMethod');

const expensesByCostCenter =
  groupEntriesByField(entries, 'expense', 'costCenter');

const incomeByCostCenter =
  groupEntriesByField(entries, 'income', 'costCenter');

const expensesByChannel =
  groupEntriesByField(entries, 'expense', 'channel');

const incomeByChannel =
  groupEntriesByField(entries, 'income', 'channel');

const incomeByDay =
  groupEntriesByDay(entries, 'income');

const expensesByDay =
  groupEntriesByDay(entries, 'expense');

  const cashFlowProjection =
  month && year
    ? await buildCashFlowProjection(month, year)
    : [];

  return {
  month,
  year,
  start,
  end,
  periodLabel:
  customLabel ||
  (
    month && year
      ? getMonthLabel(month, year)
      : 'Período personalizado'
  ),
  entries,
  totalIncome,
  totalExpenses,
  balance,
  cashEntries,
  cashTotalIncome,
  cashTotalExpenses,
  cashBalance,
  cashExpenseCategories,
  cashIncomeCategories,
  pendingPayable,
  pendingReceivable,
  cashFlowProjection,
  managementReport,
  inventory,
  accounts,
  expenseCategories,
  incomeCategories,
  expensesByDescription,
  incomeByDescription,
  expensesByPerson,
  incomeByPerson,
  expensesByPaymentMethod,
  incomeByPaymentMethod,
  expensesByCostCenter,
  incomeByCostCenter,
  expensesByChannel,
  incomeByChannel,
  incomeByDay,
  expensesByDay,
};
};

const extractSupplierPayableName = (question) => {
    const lower = normalizeText(question);

    if (
        lower.includes('qual fornecedor concentra') ||
        lower.includes('fornecedor concentra o maior') ||
        lower.includes('maior valor em contas a pagar') ||
        lower.includes('fornecedores concentram os maiores valores')
    ) {
        return null;
    }

const patterns = [
  /^total de contas a pagar\s+(?:de|da|do)?\s*(.+?)\??$/i,
  /^total contas a pagar\s+(?:de|da|do)?\s*(.+?)\??$/i,

  /^total\s+(?:de\s+)?(.+?)\s+a pagar\??$/i,
  /^(.+?)\s+a pagar\??$/i,

  /^boletos\s+(?:de|da|do)?\s*(.+?)\??$/i,
  /^boleto\s+(?:de|da|do)?\s*(.+?)\??$/i,

  /^vencimentos\s+(?:de|da|do)?\s*(.+?)\??$/i,
  /^vencimento\s+(?:de|da|do)?\s*(.+?)\??$/i,

  /^quanto devo\s+(?:para|pra|a)\s+(.+?)\??$/i,
  /^quanto tenho de\s+(.+?)\s+(?:para pagar|pra pagar|a pagar)\??$/i,
  /^quanto tem de\s+(.+?)\s+(?:para pagar|pra pagar|a pagar)\??$/i,
];

  for (const pattern of patterns) {
    const match = lower.match(pattern);

    if (match?.[1]) {
      const supplier = match[1]
        .replace(/\?/g, '')
        .trim();

    const invalidSupplierTerms = [
  'proximos 3 dias',
  'proximos 5 dias',
  'proximos 7 dias',
  '3 dias',
  '5 dias',
  '7 dias',
];

if (invalidSupplierTerms.includes(supplier)) {
  return null;
}  

      return supplier || null;
    }
  }

  return null;
};


const getSupplierPayablePeriod = (periodText) => {
    const period = normalizeText(periodText);

    if (!period) return null;

    const todayParts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date());

    const getPart = (type) =>
        Number(todayParts.find(part => part.type === type)?.value);

    const currentYear = getPart('year');
    const currentMonth = getPart('month');
    const currentDay = getPart('day');

    // Próximos dias
    const nextDaysMatch = period.match(
        /^nos proximos (\d+) dias$/
    );

    if (nextDaysMatch) {
        const days = Number(nextDaysMatch[1]);

        return {
            start: new Date(Date.UTC(
                currentYear,
                currentMonth - 1,
                currentDay
            )),
            end: new Date(Date.UTC(
                currentYear,
                currentMonth - 1,
                currentDay + days - 1,
                23, 59, 59, 999
            )),
            label: `Próximos ${days} dias`,
        };
    }

    let month = currentMonth;
    let year = currentYear;

    // Mês anterior
    if (period === 'no mes passado') {
        month -= 1;

        if (month === 0) {
            month = 12;
            year -= 1;
        }
    } else if (
        period !== 'neste mes' &&
        period !== 'nesse mes'
    ) {
        // Mês e ano informados explicitamente
        const monthMatch = period.match(
            /^em\s+(\w+)(?:\s+de\s+(20\d{2}))?$/
        );

        if (!monthMatch) return null;

        const detectedMonth = monthNames.find(item =>
            item.names.includes(monthMatch[1])
        );

        if (!detectedMonth) return null;

        month = detectedMonth.number;

        if (monthMatch[2]) {
            year = Number(monthMatch[2]);
        }
    }

    return {
        start: new Date(Date.UTC(year, month - 1, 1)),
        end: new Date(Date.UTC(
            year, month, 0, 23, 59, 59, 999
        )),
        label: getMonthLabel(month, year),
    };
};


const buildSupplierPayableAnswer = (ctx, supplierName, payablePeriod = null) => {
  const supplier = normalizeText(supplierName)
  .replace(/^(?:a|o|as|os|ao|aos)\s+/i, '')
  .trim();

  if (!supplier) return null;


    // ETAPA 7.4.1.1 — Identificação por pessoa ou descrição
    const accounts = (ctx.accounts || []).filter((account) => {
        const matchesSupplier =
            [account.person, account.description].some((value) => {
                const normalized = normalizeText(value);

                return (
                    normalized &&
                    normalized !== 'nao informado' &&
                    normalized !== 'sem fornecedor' &&
                    normalized === supplier
                );
            });

        const dueDate = new Date(account.dueDate);

        const matchesPeriod =
            !payablePeriod ||
            (
                account.dueDate &&
                dueDate >= payablePeriod.start &&
                dueDate <= payablePeriod.end
            );

        return (
            account.type === 'payable' &&
            ['pending', 'overdue'].includes(account.status) &&
            matchesSupplier &&
            matchesPeriod
        );
    });


    if (accounts.length === 0) {
        return `
🏦 CONTAS A PAGAR — ${supplier.toUpperCase()}

📅 Período de vencimento
${payablePeriod?.label || 'Todos os vencimentos em aberto'}

━━━━━━━━━━━━━━━━━━

💰 Total em aberto
${formatCurrency(0)}

📋 Quantidade de contas
0

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${payablePeriod
                ? 'Não foram identificadas contas pendentes ou vencidas para este fornecedor no período solicitado.'
                : 'Não foram identificadas contas pendentes ou vencidas para este fornecedor.'}
`.trim();
    }

    // ETAPA 7.4.1 — Nome cadastrado do fornecedor
    const officialSupplierName =
        [accounts[0].person, accounts[0].description]
            .find((value) => normalizeText(value) === supplier)
            ?.trim() || supplier;
  
  const total = accounts.reduce(
    (acc, item) => acc + Math.abs(Number(item.amount || 0)),
    0
    );

    // ETAPA 7.4.2.1 — Classificação financeira dos vencimentos
    const today = getSupplierPayablePeriod(
        'nos proximos 1 dias'
    ).start;

    const overdueAccounts = accounts.filter(
        (account) =>
            new Date(account.dueDate) < today
    );

    const upcomingAccounts = accounts.filter(
        (account) =>
            new Date(account.dueDate) >= today
    );

    const overdueTotal = overdueAccounts.reduce(
        (acc, item) =>
            acc + Math.abs(Number(item.amount || 0)),
        0
    );

    const upcomingTotal = upcomingAccounts.reduce(
        (acc, item) =>
            acc + Math.abs(Number(item.amount || 0)),
        0
    );

  const ordered = [...accounts].sort(
    (a, b) => new Date(a.dueDate) - new Date(b.dueDate)
  );

    // ETAPA 7.4.3 — Próximo vencimento não vencido
    const nextDue = ordered.find(
        (account) => new Date(account.dueDate) >= today
    );

    // ETAPA 7.4.2.3 — Identificação individual dos vencimentos
    const list = ordered
        .slice(0, 10)
        .map((item, index) => {
            const dueDate = new Date(item.dueDate);

            const date = dueDate.toLocaleDateString('pt-BR', {
                timeZone: 'UTC'
            });

            const situation =
                dueDate < today
                    ? '🔴 Vencida'
                    : dueDate.getTime() < today.getTime() + 86400000
                        ? '🟡 Vence hoje'
                        : '🟢 A vencer';

            return `${index + 1}. ${date} — ${item.description} — ${formatCurrency(item.amount)} — ${situation}`;
        })
        .join('\n');


    return `
🏦 CONTAS A PAGAR — ${officialSupplierName.toUpperCase()}

📅 Período de vencimento
${payablePeriod?.label || 'Todos os vencimentos em aberto'}

━━━━━━━━━━━━━━━━━━

💰 Total em aberto
${formatCurrency(total)}

🔴 Contas vencidas
${formatCurrency(overdueTotal)}
${overdueAccounts.length} conta(s)

🟢 Contas a vencer (incluindo hoje)
${formatCurrency(upcomingTotal)}
${upcomingAccounts.length} conta(s)

📋 Quantidade total de contas
${accounts.length}

📅 Próximo vencimento
${nextDue
            ? new Date(nextDue.dueDate).toLocaleDateString('pt-BR', {
                timeZone: 'UTC'
            })
            : 'Nenhum vencimento a partir de hoje no período consultado'}

━━━━━━━━━━━━━━━━━━

📝 Detalhamento

${list}${accounts.length > 10
            ? `\n\n📌 Exibindo 10 de ${accounts.length} compromissos. Outros ${accounts.length - 10} compromisso(s) estão incluídos nos totais apresentados.`
            : ''}

━━━━━━━━━━━━━━━━━━

💡 Minha leitura

${overdueAccounts.length > 0
            ? upcomingAccounts.length > 0
                ? `Este fornecedor possui ${formatCurrency(overdueTotal)} em compromissos vencidos e ${formatCurrency(upcomingTotal)} em compromissos a vencer. A situação exige atenção aos atrasos sem comprometer o planejamento dos próximos pagamentos.`
                : `Todos os compromissos em aberto deste fornecedor no período consultado estão vencidos, totalizando ${formatCurrency(overdueTotal)}. A regularização desses pagamentos merece atenção prioritária.`
            : `Não existem compromissos vencidos para este fornecedor no período consultado. O total de ${formatCurrency(upcomingTotal)} deve ser considerado no planejamento financeiro.`}

👉 Próxima ação sugerida

${overdueAccounts.length > 0
            ? upcomingAccounts.length > 0
                ? 'Avalie a regularização das contas vencidas e reserve recursos para os próximos vencimentos, considerando o fluxo de caixa previsto.'
                : 'Verifique a disponibilidade de caixa para regularizar os compromissos vencidos e, se necessário, negocie novos prazos com o fornecedor.'
            : 'Mantenha os pagamentos programados e acompanhe a disponibilidade de caixa nas respectivas datas de vencimento.'}
`.trim();
};

const getPayableDuePeriodFromQuestion = (question) => {
  const lower = question.toLowerCase();
  const now = new Date();

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  );

  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  );

  if (lower.includes('amanhã') || lower.includes('amanha')) {
    const start = new Date(startOfToday);
    start.setDate(start.getDate() + 1);

    const end = new Date(endOfToday);
    end.setDate(end.getDate() + 1);

    return {
      label: 'amanhã',
      start,
      end,
    };
  }

  if (lower.includes('hoje')) {
    return {
      label: 'hoje',
      start: startOfToday,
      end: endOfToday,
    };
  }

  if (
    lower.includes('esta semana') ||
    lower.includes('essa semana') ||
    lower.includes('semana')
  ) {
    const start = new Date(startOfToday);
    const end = new Date(endOfToday);
    end.setDate(end.getDate() + 6);

    return {
      label: 'nos próximos 7 dias',
      start,
      end,
    };
  }

  const specific = getSpecificDatePeriod(question);

  if (specific) {
    return specific;
  }

  return null;
};

const buildPayablesDueDateAnswer = (ctx, duePeriod) => {
  if (!duePeriod) return null;

  const accounts = (ctx.accounts || []).filter((account) => {
    const dueDate = new Date(account.dueDate);

    return (
      account.type === 'payable' &&
      ['pending', 'overdue'].includes(account.status) &&
      dueDate >= duePeriod.start &&
      dueDate <= duePeriod.end
    );
  });

  if (accounts.length === 0) {
    return `
Não encontrei contas a pagar com vencimento ${duePeriod.label}.

Minha leitura:
Não há compromissos pendentes/vencidos cadastrados para esse período no contas a pagar.
    `.trim();
  }

  const ordered = [...accounts].sort(
    (a, b) => new Date(a.dueDate) - new Date(b.dueDate)
  );

  const total = ordered.reduce(
    (acc, item) => acc + Math.abs(Number(item.amount || 0)),
    0
  );

  const list = ordered
    .map((item, index) => {
      const date = new Date(item.dueDate).toLocaleDateString('pt-BR');
      const name = item.person || item.description || 'Conta';

      return `${index + 1}. ${date} — ${name} — ${formatCurrency(item.amount)}`;
    })
    .join('\n');

  return `
📅 VENCIMENTOS — ${duePeriod.label.toUpperCase()}

━━━━━━━━━━━━━━━━━━

💰 Total previsto
${formatCurrency(total)}

📋 Quantidade de contas
${ordered.length}

━━━━━━━━━━━━━━━━━━

📝 Contas previstas

${list}

━━━━━━━━━━━━━━━━━━

💡 Minha leitura

Esse é o valor previsto de saída para o período informado.

👉 Próxima ação sugerida

Compare esses vencimentos com o caixa disponível e priorize pagamentos críticos.
`.trim();
};


const buildGenericPayablesAnswer = (ctx, question) => {
  const lower = normalizeText(question);

  if (extractSupplierPayableName(question)) {
  return null;
}
  
  const raw = String(question || '').toLowerCase();

    const isPayableQuestion =
        lower.includes('contas a pagar') ||
        lower.includes('contas vencidas') ||
        lower.includes('contas pendentes') ||
        /\bcontas\s+(?:que\s+)?(?:estao\s+)?vencidas\b/.test(lower);

  if (!isPayableQuestion) return null;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  let title = `CONTAS A PAGAR — ${ctx.periodLabel}`;
  let filterMode = 'all';
  let start = null;
  let end = null;

  const dates = [...raw.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(20\d{2}))?\b/g)]
    .map((m) => ({
      day: Number(m[1]),
      month: Number(m[2]),
      year: m[3] ? Number(m[3]) : (ctx.year || now.getFullYear()),
    }));

  if (lower.includes('vencidas') || lower.includes('vencidos')) {
    filterMode = 'overdue';
    title = 'CONTAS A PAGAR VENCIDAS';
  }

  if (lower.includes('hoje')) {
    filterMode = lower.includes('vencidas') || lower.includes('vencidos')
      ? 'overdue_and_today'
      : 'period';

    start = todayStart;
    end = todayEnd;
    title = filterMode === 'overdue_and_today'
      ? 'CONTAS VENCIDAS E DE HOJE'
      : 'CONTAS A PAGAR — HOJE';
  }

  if (lower.includes('amanha')) {
    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);

    const tomorrowEnd = new Date(todayEnd);
    tomorrowEnd.setDate(tomorrowEnd.getDate() + 1);

    filterMode = 'period';
    start = tomorrowStart;
    end = tomorrowEnd;
    title = 'CONTAS A PAGAR — AMANHÃ';
  }

  if (dates.length >= 2) {
    filterMode = 'period';
    start = new Date(dates[0].year, dates[0].month - 1, dates[0].day, 0, 0, 0, 0);
    end = new Date(dates[1].year, dates[1].month - 1, dates[1].day, 23, 59, 59, 999);
    title = `CONTAS A PAGAR — ${start.toLocaleDateString('pt-BR')} A ${end.toLocaleDateString('pt-BR')}`;
  } else if (dates.length === 1) {
    filterMode = 'period';
    start = new Date(dates[0].year, dates[0].month - 1, dates[0].day, 0, 0, 0, 0);
    end = new Date(dates[0].year, dates[0].month - 1, dates[0].day, 23, 59, 59, 999);
    title = `CONTAS A PAGAR — ${start.toLocaleDateString('pt-BR')}`;
  }

    if (
        filterMode === 'all' &&
        (
            /\b(?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/.test(lower) ||
            lower.includes('do mes') ||
            lower.includes('de mes')
        )
    ) {
    const month = ctx.month || now.getMonth() + 1;
    const year = ctx.year || now.getFullYear();

    filterMode = 'period';
    start = new Date(year, month - 1, 1, 0, 0, 0, 0);
    end = new Date(year, month, 0, 23, 59, 59, 999);
    title = `CONTAS A PAGAR — ${getMonthLabel(month, year)}`;
  }

  let accounts = (ctx.accounts || []).filter(
    (account) =>
      account.type === 'payable' &&
      ['pending', 'overdue'].includes(account.status)
  );

  if (filterMode === 'overdue') {
    accounts = accounts.filter(
      (account) =>
        account.status === 'overdue' ||
        new Date(account.dueDate) < todayStart
    );
  }

  if (filterMode === 'overdue_and_today') {
    accounts = accounts.filter((account) => {
      const due = new Date(account.dueDate);

      return (
        account.status === 'overdue' ||
        due < todayStart ||
        (due >= todayStart && due <= todayEnd)
      );
    });
  }

  if (filterMode === 'period') {
    accounts = accounts.filter((account) => {
      const due = new Date(account.dueDate);

      return due >= start && due <= end;
    });
  }

  accounts = accounts.sort(
    (a, b) => new Date(a.dueDate) - new Date(b.dueDate)
  );

  const total = accounts.reduce(
    (acc, item) => acc + Math.abs(Number(item.amount || 0)),
    0
  );

  const list = accounts
  .map((item, index) => {
      const date = item.dueDate
        ? new Date(item.dueDate).toLocaleDateString('pt-BR')
        : 'sem vencimento';

      const name =
        item.person ||
        item.description ||
        'Conta sem identificação';

      return `${index + 1}. ${date} — ${name} — ${formatCurrency(item.amount)}`;
    })
    .join('\n');

  return `
📅 ${title}

━━━━━━━━━━━━━━━━━━

💰 Total
${formatCurrency(total)}

📋 Quantidade de contas
${accounts.length}

━━━━━━━━━━━━━━━━━━

📝 Detalhamento

${list || 'Nenhuma conta encontrada para este filtro.'}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

Esse valor representa compromissos financeiros em aberto conforme o filtro solicitado.

🎯 Minha recomendação

Compare esses vencimentos com o caixa disponível e priorize pagamentos críticos.
`.trim();
};

const buildOpenSupplierRankingAnswer = (ctx) => {
  const accounts = (ctx.accounts || []).filter(
    (account) =>
      account.type === 'payable' &&
      ['pending', 'overdue'].includes(account.status)
  );

  if (accounts.length === 0) {
    return `
Não encontrei contas a pagar em aberto.

Minha leitura:
No momento não há fornecedores com compromissos pendentes ou vencidos registrados.
    `.trim();
  }

  const grouped = {};

  accounts.forEach((account) => {
    const supplier =
      account.person ||
      account.description ||
      'Fornecedor não informado';

    if (!grouped[supplier]) {
      grouped[supplier] = {
        supplier,
        total: 0,
        count: 0,
        nextDueDate: null,
      };
    }

    const amount = Math.abs(Number(account.amount || 0));
    const dueDate = new Date(account.dueDate);

    grouped[supplier].total += amount;
    grouped[supplier].count += 1;

    if (
      !grouped[supplier].nextDueDate ||
      dueDate < grouped[supplier].nextDueDate
    ) {
      grouped[supplier].nextDueDate = dueDate;
    }
  });

  const ranking = Object.values(grouped).sort(
    (a, b) => b.total - a.total
  );

  const totalOpen = ranking.reduce(
    (acc, item) => acc + item.total,
    0
  );

  const list = ranking
    .slice(0, 10)
    .map((item, index) => {
      const share =
        totalOpen > 0
          ? ((item.total / totalOpen) * 100).toFixed(1)
          : '0.0';

      return `${index + 1}. ${item.supplier} — ${formatCurrency(item.total)} — ${item.count} conta(s) — ${share}% do total`;
    })
    .join('\n');

  const leader = ranking[0];

return `
🏆 RANKING DE FORNECEDORES EM ABERTO

━━━━━━━━━━━━━━━━━━

💰 Total em contas a pagar
${formatCurrency(totalOpen)}

📋 Fornecedores com pendências
${ranking.length}

━━━━━━━━━━━━━━━━━━

📊 Maiores fornecedores

${list}

━━━━━━━━━━━━━━━━━━

🥇 Fornecedor com maior peso

${leader.supplier}
${formatCurrency(leader.total)}

━━━━━━━━━━━━━━━━━━

💡 Minha leitura

O ranking mostra onde está concentrada a maior pressão do contas a pagar.

Quanto maior a concentração em poucos fornecedores, maior deve ser a atenção na negociação de prazos e priorização de pagamentos.

👉 Próxima ação sugerida

Avalie os maiores fornecedores e confira quais vencimentos podem ser negociados ou priorizados.
`.trim();
};

const buildUpcomingDueAnswer = (ctx, days = 7) => {
  const today = new Date();

  const start = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
    0,
    0,
    0,
    0
  );

  const end = new Date(start);
  end.setDate(end.getDate() + days - 1);
  end.setHours(23, 59, 59, 999);

  const accounts = (ctx.accounts || [])
    .filter((account) => {
      const dueDate = new Date(account.dueDate);

      return (
        account.type === 'payable' &&
        ['pending', 'overdue'].includes(account.status) &&
        dueDate >= start &&
        dueDate <= end
      );
    })
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  const total = accounts.reduce(
    (acc, item) => acc + Math.abs(Number(item.amount || 0)),
    0
  );

 const list = accounts
  .map((item, index) => {
      const date = new Date(item.dueDate).toLocaleDateString('pt-BR');
      const name = item.person || item.description || 'Conta';

      return `${index + 1}. ${date} — ${name} — ${formatCurrency(item.amount)}`;
    })
    .join('\n');

  return `
📅 VENCIMENTOS — PRÓXIMOS ${days} DIAS

━━━━━━━━━━━━━━━━━━

💰 Total previsto
${formatCurrency(total)}

📋 Quantidade de contas
${accounts.length}

━━━━━━━━━━━━━━━━━━

📝 Contas previstas

${list || 'Nenhuma conta prevista para este período.'}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

Esses são os compromissos com vencimento dentro dos próximos ${days} dias.

🎯 Minha recomendação

Compare esse total com o caixa disponível e priorize fornecedores críticos.
`.trim();
};

const buildPaymentPriorityAnswer = (ctx) => {
  const today = new Date();

  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
    0,
    0,
    0,
    0
  );

  const accounts = (ctx.accounts || [])
    .filter(
      (account) =>
        account.type === 'payable' &&
        ['pending', 'overdue'].includes(account.status) &&
        account.dueDate &&
        Number(account.amount || 0) > 0
    )
    .map((account) => {
      const dueDate = new Date(account.dueDate);

      const days = Math.ceil(
        (dueDate - startOfToday) /
          (1000 * 60 * 60 * 24)
      );

      return {
        name:
          account.person ||
          account.description ||
          'Conta sem identificação',
        description: account.description || '',
        amount: Math.abs(Number(account.amount || 0)),
        dueDate,
        days,
      };
    })
    .filter((account) => !Number.isNaN(account.dueDate.getTime()))
    .sort((a, b) => a.days - b.days);

  if (!accounts.length) {
    return `
Não existem contas pendentes ou vencidas.

Minha leitura:
A agenda financeira não possui compromissos em aberto neste momento.
    `.trim();
  }

  const critical = accounts.filter(
    (item) => item.days <= 3
  );

  const totalCritical = critical.reduce(
    (acc, item) => acc + item.amount,
    0
  );

  // ETAPA 8.1 — Concentração dos vencimentos
const dueGroups = [
  { label: 'Vencidas', filter: (item) => item.days < 0 },
  { label: 'Vencem hoje', filter: (item) => item.days === 0 },
  { label: 'Próximos 1 a 3 dias', filter: (item) => item.days >= 1 && item.days <= 3 },
  { label: 'Próximos 4 a 7 dias', filter: (item) => item.days >= 4 && item.days <= 7 },
  { label: 'Próximos 8 a 15 dias', filter: (item) => item.days >= 8 && item.days <= 15 },
  { label: 'Após 15 dias', filter: (item) => item.days > 15 }
];

const totalOpen = accounts.reduce(
  (sum, item) => sum + item.amount,
  0
);

const concentrationLines = dueGroups.map((group) => {
  const selected = accounts.filter(group.filter);

  const amount = selected.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const share = totalOpen > 0
    ? (amount / totalOpen) * 100
    : 0;

  return `${group.label}: ${formatCurrency(amount)} — ${selected.length} conta(s) — ${share.toFixed(1)}%`;
}).join('\n');

const next7Days = accounts.filter(
  (item) => item.days <= 7
);

const totalNext7Days = next7Days.reduce(
  (sum, item) => sum + item.amount,
  0
);

const next7DaysShare = totalOpen > 0
  ? (totalNext7Days / totalOpen) * 100
  : 0;

const pressureLevel =
  next7DaysShare >= 70 ? 'ALTA CONCENTRAÇÃO' :
  next7DaysShare >= 40 ? 'CONCENTRAÇÃO MODERADA' :
  'CONCENTRAÇÃO DISTRIBUÍDA';

  const list = critical
    .slice(0, 10)
    .map((item, index) => {
      const due = item.dueDate.toLocaleDateString('pt-BR');

      let priority = 'Baixa';

      if (item.days < 0) priority = 'Vencida';
      else if (item.days === 0) priority = 'Hoje';
      else if (item.days <= 3) priority = 'Alta';

      return `${index + 1}. ${item.name}
Vencimento: ${due}
Valor: ${formatCurrency(item.amount)}
Prioridade: ${priority}`;
    })
    .join('\n\n');

 return `
🚨 PRIORIZAÇÃO INTELIGENTE DE PAGAMENTOS

━━━━━━━━━━━━━━━━━━

📋 Contas críticas
${critical.length}

💰 Valor crítico
${formatCurrency(totalCritical)}

━━━━━━━━━━━━━━━━━━

📊 CONCENTRAÇÃO DOS VENCIMENTOS

Total em aberto: ${formatCurrency(totalOpen)}

${concentrationLines}

━━━━━━━━━━━━━━━━━━

🚨 PRESSÃO FINANCEIRA NOS PRÓXIMOS 7 DIAS

Compromissos vencidos ou com vencimento em até 7 dias:
${formatCurrency(totalNext7Days)}

Participação no total em aberto:
${next7DaysShare.toFixed(1)}%

Classificação: ${pressureLevel}

Esta classificação considera a concentração temporal dos compromissos, não a disponibilidade efetiva de caixa.

━━━━━━━━━━━━━━━━━━

🔥 Prioridades

${list}

━━━━━━━━━━━━━━━━━━

💡 Minha leitura

Essas contas concentram os compromissos financeiros mais próximos e merecem acompanhamento prioritário para evitar atrasos e pressão adicional sobre o caixa.

👉 Próxima ação sugerida

Confira se o caixa comporta esses pagamentos e priorize vencimentos de hoje, vencidos ou fornecedores estratégicos.
`.trim();
};


// CP-018.7 — Preparação para simulação de redução nas entradas
const buildCashForecastAnswer = (ctx, reductionPercent = 0) => {
    const reductionRate = Math.min(
        1,
        Math.max(0, Number(reductionPercent) || 0) / 100
    );

    const projection = ctx.cashFlowProjection || [];

  if (!projection.length) {
    return 'Não há projeção de fluxo de caixa disponível para esta análise.';
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const overdueAccounts = (ctx.accounts || []).filter(
    (account) =>
      account.type === 'payable' &&
      ['pending', 'overdue'].includes(account.status) &&
      new Date(account.dueDate) < today
  );

  const overdueTotal = overdueAccounts.reduce(
    (sum, account) =>
      sum + Math.abs(Number(account.amount || 0)),
    0
  );

  const totalOpenPayables = (ctx.accounts || [])
    .filter(
      (account) =>
        account.type === 'payable' &&
        ['pending', 'overdue'].includes(account.status)
    )
    .reduce(
      (sum, account) =>
        sum + Math.abs(Number(account.amount || 0)),
      0
    );


    let accumulated = 0;

    // CP-018.7 — Etapa 20.5: normalização monetária dos intervalos
    const periods = projection.map((period) => {
        const originalIncome = Number(period.receivable || 0);
        const operationalForecast = Number(period.operationalForecast || 0);

        const registeredReceivableCents = Math.round(
            (originalIncome - operationalForecast) * 100
        );

        const adjustedOperationalCents = Math.round(
            operationalForecast * (1 - reductionRate) * 100
        );

        const incomeCents =
            registeredReceivableCents + adjustedOperationalCents;

        const payableCents = Math.round(
            Number(period.payable || 0) * 100
        );

        const balanceCents = incomeCents - payableCents;

        accumulated = (
            Math.round(accumulated * 100) + balanceCents
        ) / 100;

        return {
            label: period.label,
            income: incomeCents / 100,
            payable: payableCents / 100,
            balance: balanceCents / 100,
            accumulated
        };
    });

  const todayProjection = periods.find(
    (period) => period.label === 'Hoje'
  );

  const sevenDays = periods.find(
    (period) => period.label === '7 Dias'
  );

  const accumulatedSevenDays =
    (todayProjection?.balance || 0) +
    (sevenDays?.balance || 0);

  
  const adjustedSevenDays =
    accumulatedSevenDays - overdueTotal;

  // ETAPA 8.2 — Planejamento diário de pagamentos
  // Projeção incremental, sem saldo inicial de caixa.

  const rawToday = projection.find(
    (period) => period.label === 'Hoje'
  );

  const rawSevenDays = projection.find(
    (period) => period.label === '7 Dias'
  );


    // CP-018.7 — Etapa 20.1: distribuição monetária da projeção operacional
    const sevenDaysOperationalCents = Math.round(
        Number(rawSevenDays?.operationalForecast || 0) *
        (1 - reductionRate) * 100
    );

    const dailyOperationalBaseCents = Math.floor(
        sevenDaysOperationalCents / 7
    );

    const dailyOperationalRemainderCents =
        sevenDaysOperationalCents -
        (dailyOperationalBaseCents * 7);

    const dailyOperationalIncome =
        dailyOperationalBaseCents / 100;

    const todayOperationalIncome = Math.round(
        Number(rawToday?.operationalForecast || 0) *
        (1 - reductionRate) * 100
    ) / 100;

  const openAccounts = (ctx.accounts || []).filter(
    (account) =>
      ['pending', 'overdue'].includes(account.status) &&
      ['payable', 'receivable'].includes(account.type) &&
      account.dueDate &&
      Number(account.amount || 0) > 0
  );

  const getDayOffset = (dateValue) => {
    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return null;

    const currentDay = Date.UTC(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );

    const dueDay = Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
    );

    return Math.round(
      (dueDay - currentDay) / 86400000
    );
  };

  let dailyAccumulated = 0;
  const dailySchedule = [];

  for (let day = 0; day <= 7; day++) {
    const date = new Date(today);
    date.setDate(date.getDate() + day);

    const dailyAccounts = openAccounts.filter((account) => {
      const offset = getDayOffset(account.dueDate);

      if (offset === null) return false;

      // Vencidas entram no primeiro dia da análise.
      return day === 0
        ? offset <= 0
        : offset === day;
    });


      // CP-018.7 — Etapa 20.3: normalização monetária dos compromissos e recebíveis
      const payable = dailyAccounts
          .filter((account) => account.type === 'payable')
          .reduce(
              (sum, account) =>
                  sum + Math.round(Math.abs(Number(account.amount || 0)) * 100),
              0
          ) / 100;


      // CP-018.7 — Etapa 20.6.2: conciliação dos recebíveis diários
      const receivableAccounts = dailyAccounts
          .filter((account) =>
              account.type === 'receivable' &&
              getDayOffset(account.dueDate) === day
          )
          .reduce(
              (sum, account) =>
                  sum + Math.round(Math.abs(Number(account.amount || 0)) * 100),
              0
          ) / 100;

      // Recebíveis vencidos anteriormente não integram
      // a previsão de entradas do dia atual.
      const receivableForecast = receivableAccounts;


      // CP-018.7 — Etapa 20.2: distribuição dos centavos remanescentes
      const operationalIncome =
          day === 0
              ? todayOperationalIncome
              : (
                  dailyOperationalBaseCents +
                  (day > 7 - dailyOperationalRemainderCents ? 1 : 0)
              ) / 100;



      // CP-018.7 — Etapa 20.4: normalização dos resultados diários e acumulados
      const income = (
          Math.round(operationalIncome * 100) +
          Math.round(receivableForecast * 100)
      ) / 100;

      const dailyBalanceCents =
          Math.round(income * 100) -
          Math.round(payable * 100);

      dailyAccumulated = (
          Math.round(dailyAccumulated * 100) +
          dailyBalanceCents
      ) / 100;

      dailySchedule.push({
          date: date.toLocaleDateString('pt-BR'),
          income,
          payable,
          accumulated: dailyAccumulated,
          hasPressure: dailyAccumulated < 0,
          hasDailyPressure: dailyBalanceCents < 0,
          dailyDeficit: Math.max(0, -dailyBalanceCents) / 100
      });
  }

  const dailyScheduleText = dailySchedule
    .map((item) => `
📅 ${item.date}
Entradas estimadas: ${formatCurrency(item.income)}
Compromissos: ${formatCurrency(item.payable)}

Resultado acumulado: ${formatCurrency(item.accumulated)}
${item.hasDailyPressure
  ? `⚠️ Pressão financeira diária: ${formatCurrency(item.dailyDeficit)} — compromissos superiores às entradas estimadas do dia.`
  : '✅ Entradas estimadas suficientes para os compromissos do dia.'}
${item.hasPressure
  ? '🚨 Resultado incremental acumulado negativo — necessidade potencial de cobertura.'
  : '✅ Resultado incremental acumulado não negativo.'}
`.trim())
    .join('\n\n');

  const pressureDays = dailySchedule.filter(
    (item) => item.hasPressure
  );

  const firstPressureDay = pressureDays[0];

 
  const dailyPressureDays = dailySchedule.filter(
    (item) => item.hasDailyPressure
    );

    // CP-018.7 — Ranking dos dias críticos na simulação
    const contingencyRiskRanking = reductionRate > 0
        ? dailyPressureDays
            .slice()
            .sort((a, b) => b.dailyDeficit - a.dailyDeficit)
            .map((item, index) => {
                const accumulatedStatus = item.hasPressure
                    ? '🚨 Resultado incremental acumulado negativo.'
                    : '✅ Resultado incremental acumulado não negativo.';

                return `
${index + 1}. 📅 ${item.date}

Déficit diário estimado:
${formatCurrency(item.dailyDeficit)}

${accumulatedStatus}
`.trim();
            })
            .join('\n\n')
        : '';

    const contingencyRiskSummary = reductionRate > 0
        ? `
🚨 DIAS DE MAIOR RISCO NA SIMULAÇÃO

${contingencyRiskRanking ||
            'Não foram identificados déficits diários neste cenário.'}


Os dias estão classificados pelo maior déficit diário,
não pelo resultado acumulado.
`.trim()
        : '';


    // CP-018.7 — Contas vinculadas aos dias críticos
    const contingencyCriticalPayables = reductionRate > 0
        ? dailyPressureDays
            .slice()
            .sort((a, b) => b.dailyDeficit - a.dailyDeficit)
            .map((riskDay) => {
                const accounts = openAccounts
                    .filter((account) => {
                        if (account.type !== 'payable') return false;

                        const offset = getDayOffset(account.dueDate);

                        if (offset === null) return false;

                        const dueDate = new Date(today);
                        dueDate.setDate(
                            dueDate.getDate() + Math.max(0, offset)
                        );

                        return dueDate.toLocaleDateString('pt-BR') ===
                            riskDay.date;
                    })
                    .sort(
                        (a, b) =>
                            Number(b.amount || 0) -
                            Number(a.amount || 0)
                    );

                return {
                    date: riskDay.date,
                    dailyDeficit: riskDay.dailyDeficit,
                    accounts
                };
            })
        : [];


    // CP-018.7 — Detalhamento dos pagamentos nos dias críticos
    const contingencyPayablesSummary = reductionRate > 0
        ? contingencyCriticalPayables.length
            ? contingencyCriticalPayables
                .map((riskDay) => {
                    const accountDetails = riskDay.accounts.length
                        ? riskDay.accounts
                            .map((account, index) => {
                                const description =
                                    account.description ||
                                    account.supplier ||
                                    account.name ||
                                    'Compromisso sem descrição';

                                return `${index + 1}. ${description} — ${formatCurrency(account.amount)}`;
                            })
                            .join('\n')
                        : 'Nenhuma conta a pagar cadastrada para esta data.';

                    return `
📅 ${riskDay.date}

⚠️ Déficit diário estimado:
${formatCurrency(riskDay.dailyDeficit)}

📋 Compromissos cadastrados:
${accountDetails}
`.trim();
                })
                .join('\n\n')
            : 'Não foram identificados dias com déficit diário na simulação.'
        : '';


  const dailyPressureSummary = dailyPressureDays.length
    ? dailyPressureDays
        .map(
          (item) =>
            `⚠️ ${item.date}: pressão financeira diária de ${formatCurrency(item.dailyDeficit)}.`
        )
        .join('\n')
    : 'Não foram identificados dias com compromissos superiores às entradas estimadas.';

  const accumulatedPressureSummary = firstPressureDay
    ? `A primeira necessidade potencial de cobertura acumulada aparece em ${firstPressureDay.date}. Existem ${pressureDays.length} dia(s) com resultado incremental acumulado negativo.`
    : 'Não foram identificados resultados incrementais acumulados negativos no horizonte analisado.';



    // CP-018.7 — Etapa 18.5.5.1: normalização monetária dos excedentes
    const reserveSurplusPool = dailySchedule
        .map((item, index) => {
            const surplus = Math.round(
                Math.max(0, item.income - item.payable) * 100
            ) / 100;

            return {
                date: item.date,
                dayIndex: index,
                originalSurplus: surplus,
                remainingSurplus: surplus
            };
        })
        .filter((item) => item.originalSurplus > 0);


    // CP-018.7 — Etapa 18.5.1: controle dos déficits anteriores
    let pendingUncoveredDeficit = 0;

    // CP-018.7 — Etapa 21.3.5.1: controle das compensações intermediárias
    let totalIntermediateCompensation = 0;

    // CP-017.6 — Planejamento preventivo de reservas
    const reservePlan = dailyPressureDays.length


        ? dailyPressureDays.map((pressureDay) => {


            const pressureIndex = dailySchedule.indexOf(pressureDay);

            // CP-018.7 — Etapa 18.5.2: compensação prioritária das pendências
            const previousDeficitBeforeCompensation =
                pendingUncoveredDeficit;

            let previousDeficitCompensation = 0;

            for (const surplusDay of reserveSurplusPool) {
                if (pendingUncoveredDeficit <= 0) break;

                if (
                    surplusDay.dayIndex >= pressureIndex ||
                    surplusDay.remainingSurplus <= 0
                ) {
                    continue;
                }

                const compensationAmount = Math.min(
                    surplusDay.remainingSurplus,
                    pendingUncoveredDeficit
                );


                // CP-018.7 — Etapa 18.5.5.3: precisão das compensações
                surplusDay.remainingSurplus = Math.round(
                    (surplusDay.remainingSurplus - compensationAmount) * 100
                ) / 100;

                pendingUncoveredDeficit = Math.round(
                    (pendingUncoveredDeficit - compensationAmount) * 100
                ) / 100;

                previousDeficitCompensation = Math.round(
                    (previousDeficitCompensation + compensationAmount) * 100
                ) / 100;

                // CP-018.7 — Etapa 21.3.5.2: acumulação das compensações intermediárias
                totalIntermediateCompensation = Math.round(
                    (totalIntermediateCompensation + compensationAmount) * 100
                ) / 100;

            }

            
            // CP-018.7 — Etapa 18.5.5.2: normalização monetária dos déficits
            let remainingDeficit = Math.round(
                pressureDay.dailyDeficit * 100
            ) / 100;

            const reserveAllocations = [];


            for (const surplusDay of reserveSurplusPool) {
                if (remainingDeficit <= 0) break;

                if (
                    surplusDay.dayIndex >= pressureIndex ||
                    surplusDay.remainingSurplus <= 0
                ) {
                    continue;
                }

                const allocatedAmount = Math.min(
                    surplusDay.remainingSurplus,
                    remainingDeficit
                );


                // CP-018.7 — Etapa 18.5.5.4: precisão das destinações
                surplusDay.remainingSurplus = Math.round(
                    (surplusDay.remainingSurplus - allocatedAmount) * 100
                ) / 100;

                remainingDeficit = Math.round(
                    (remainingDeficit - allocatedAmount) * 100
                ) / 100;


                reserveAllocations.push({
                    date: surplusDay.date,
                    allocatedAmount,
                    remainingSurplus: surplusDay.remainingSurplus
                });
            }



            // CP-018.7 — Etapa 18.5.5.5: consistência monetária das acumulações
            const coveredDeficit = reserveAllocations.reduce(
                (sum, item) => sum + Math.round(item.allocatedAmount * 100),
                0
            ) / 100;

            const uncoveredDeficit = Math.max(
                0,
                remainingDeficit
            );

            const isFullyCovered =
                uncoveredDeficit < 0.005;

            // Atualização monetária das pendências acumuladas
            pendingUncoveredDeficit = Math.round(
                (pendingUncoveredDeficit + uncoveredDeficit) * 100
            ) / 100;

            const accumulatedUncoveredDeficit =
                pendingUncoveredDeficit;



            // CP-018.7 — Etapa 18.4: apresentação das reservas destinadas
            const allocationText = reserveAllocations.length
                ? reserveAllocations
                    .map(
                        (item) =>
                            `• ${item.date}: destinar ${formatCurrency(item.allocatedAmount)} — excedente remanescente após esta destinação: ${formatCurrency(item.remainingSurplus)}.`
                    )
                    .join('\n')
                : 'Não há excedentes anteriores ainda disponíveis para esta destinação.';

            return `
📅 Compromissos de ${pressureDay.date}

💰 Reserva preventiva necessária:
${formatCurrency(pressureDay.dailyDeficit)}

📈 Cobertura projetada por excedentes anteriores:
${formatCurrency(coveredDeficit)}


🛡️ Cobertura complementar necessária para esta data:
${formatCurrency(uncoveredDeficit)}

${isFullyCovered
                    ? '✅ Cobertura projetada integral do déficit desta data.'
                    : '⚠️ Cobertura projetada insuficiente para esta data.'}

${previousDeficitBeforeCompensation >= 0.005
                    ? `📊 Tratamento das pendências anteriores:

Déficits anteriores ainda não cobertos:
${formatCurrency(previousDeficitBeforeCompensation)}

Compensação projetada por excedentes posteriores aos déficits anteriores:
${formatCurrency(previousDeficitCompensation)}

`
                    : ''}💰 Necessidade acumulada de cobertura até esta data:
${formatCurrency(accumulatedUncoveredDeficit)}

${accumulatedUncoveredDeficit >= 0.005
                    ? '⚠️ Ainda existe necessidade acumulada de cobertura financeira.'
                    : '✅ Não há necessidade acumulada de cobertura complementar nesta data.'}

⏰ Prazo:
Planejar a cobertura antes de ${pressureDay.date}.

📋 Destinação dos excedentes projetados:
${allocationText}

🧠 Orientação:
${isFullyCovered
                    ? 'Preservar os excedentes destinados, desde que as entradas previstas se realizem.'
                    : 'Avaliar disponibilidade financeira complementar ou negociar antecipadamente os compromissos desta data.'}


`.trim();


        }).join('\n\n')
        : 'Não foram identificados déficits diários que exijam reserva preventiva específica.';


    // CP-018.7 — Etapa 18.5.7.1: compensações ao final do horizonte
    const pendingDeficitBeforeFinalCompensation =
        pendingUncoveredDeficit;

    let finalDeficitCompensation = 0;

    for (const surplusDay of reserveSurplusPool) {
        if (pendingUncoveredDeficit <= 0) break;

        if (surplusDay.remainingSurplus <= 0) {
            continue;
        }

        const finalCompensationAmount = Math.min(
            surplusDay.remainingSurplus,
            pendingUncoveredDeficit
        );

        surplusDay.remainingSurplus = Math.round(
            (surplusDay.remainingSurplus - finalCompensationAmount) * 100
        ) / 100;

        pendingUncoveredDeficit = Math.round(
            (pendingUncoveredDeficit - finalCompensationAmount) * 100
        ) / 100;

        finalDeficitCompensation = Math.round(
            (finalDeficitCompensation + finalCompensationAmount) * 100
        ) / 100;
    }



    // CP-018.7 — Etapa 18.5.7.2: consolidação final das reservas
    const finalRemainingSurplus = reserveSurplusPool.reduce(
        (sum, item) => sum + Math.round(item.remainingSurplus * 100),
        0
    ) / 100;

    const finalUncoveredDeficit = pendingUncoveredDeficit;

    const finalReserveSummary = `
📊 CONSOLIDAÇÃO AO FINAL DO HORIZONTE

📅 Data de encerramento:
${dailySchedule[dailySchedule.length - 1].date}

💰 Pendências após o último dia deficitário:
${formatCurrency(pendingDeficitBeforeFinalCompensation)}

📈 Compensação projetada por excedentes posteriores:
${formatCurrency(finalDeficitCompensation)}

🛡️ Necessidade complementar ao final do horizonte:
${formatCurrency(finalUncoveredDeficit)}

💵 Excedentes projetados ainda não destinados:
${formatCurrency(finalRemainingSurplus)}

${finalUncoveredDeficit > 0
            ? '⚠️ A projeção ainda indica necessidade complementar de cobertura financeira ao final do horizonte.'
            : '✅ Não há necessidade complementar de cobertura financeira ao final do horizonte simulado.'}


${totalIntermediateCompensation > 0 || finalDeficitCompensation > 0
            ? 'A compensação posterior não elimina a insuficiência financeira identificada na data original do vencimento.'
            : ''}


${dailyPressureDays.length > 0
            ? 'Os excedentes destinados nesta simulação não serão reutilizados para cobrir outros déficits.\n\nAs reservas planejadas não representam despesas adicionais.\n\n'
            : ''}Os valores são condicionados à realização das entradas previstas e não representam saldos efetivamente disponíveis em caixa ou bancos.
`.trim();


    // CP-018.7 — Etapa 16: consistência monetária dos déficits apresentados
    const totalDailyDeficits = dailyPressureDays.reduce(
        (sum, item) => sum + Math.round(item.dailyDeficit * 100),
        0
    ) / 100;



    const dailyRiskSummary = `
${dailyPressureSummary}

${accumulatedPressureSummary}

━━━━━━━━━━━━━━━━━━


🛡️ PLANEJAMENTO PREVENTIVO DE RESERVAS

${reservePlan}

━━━━━━━━━━━━━━━━━━

${finalReserveSummary}

━━━━━━━━━━━━━━━━━━

💰 Soma dos déficits diários previstos:
${formatCurrency(totalDailyDeficits)}


${dailyPressureDays.length > 0
            ? `Esse valor é uma referência para organizar reservas
entre os dias, não uma necessidade comprovada
de capital adicional.

Os excedentes anteriores podem financiar
os déficits posteriores, desde que sejam
efetivamente realizados e preservados.`
            : `Não há necessidade projetada de destinar reservas
para cobertura de déficits diários neste horizonte.

Os excedentes projetados devem ser preservados
e acompanhados conforme a realização efetiva
das entradas financeiras.`}
`.trim();


  const periodDetails = periods

    .map(
      (period) => `
📅 ${period.label}
Entradas previstas: ${formatCurrency(period.income)}
Saídas previstas: ${formatCurrency(period.payable)}
Resultado do intervalo: ${formatCurrency(period.balance)}
Resultado acumulado: ${formatCurrency(period.accumulated)}
`
    )
    .join('\n');


    // CP-018.7 — Análise gerencial personalizada da contingência
    const contingencyTopRiskDays = dailyPressureDays
        .slice()
        .sort((a, b) => b.dailyDeficit - a.dailyDeficit)
        .slice(0, 2);

    const contingencyWorstAccumulatedDay = pressureDays
        .slice()
        .sort((a, b) => a.accumulated - b.accumulated)[0];

    const contingencyManagementAnalysis =
        contingencyTopRiskDays.length > 0
            ? `Os maiores pontos de atenção pelo déficit diário neste cenário são:

${contingencyTopRiskDays
                .map((item) =>
                    `• ${item.date}: déficit diário estimado de ${formatCurrency(item.dailyDeficit)}.`
                )
                .join('\n')}


${contingencyWorstAccumulatedDay
                ? `A maior necessidade potencial de cobertura acumulada ocorre em ${contingencyWorstAccumulatedDay.date}, atingindo ${formatCurrency(Math.abs(contingencyWorstAccumulatedDay.accumulated))}.`
                : `Apesar dos déficits diários, não foi identificado resultado incremental acumulado negativo neste horizonte.

${dailySchedule
                    .slice()
                    .sort((a, b) => a.accumulated - b.accumulated)
                    .slice(0, 1)
                    .map((item) =>
                        `A menor folga financeira acumulada projetada ocorre em ${item.date}, com resultado incremental de ${formatCurrency(item.accumulated)}.

Recomendo atenção especial à realização das entradas previstas até essa data, preservando os recursos necessários para os compromissos programados.`
                    )
                    .join('')}`}


Recomendo avaliar antecipadamente os compromissos das datas críticas, considerando vencimentos, consequências de atrasos e importância operacional de cada pagamento.

A Bebcom deve acompanhar a realização das entradas previstas e avaliar possibilidades de negociação antes que a pressão financeira comprometa a continuidade da operação.`
            : 'Mesmo com a redução simulada das entradas operacionais, não foram identificados déficits diários neste horizonte. Recomendo manter o acompanhamento das entradas efetivamente realizadas e preservar a disponibilidade financeira.';

    const situation =
        reductionRate > 0
            ? contingencyManagementAnalysis
            : adjustedSevenDays < 0
                ? 'A projeção indica pressão financeira nos próximos sete dias, considerando também os compromissos vencidos.'
                : 'A projeção operacional indica potencial de cobertura dos compromissos nos próximos sete dias, desde que as entradas estimadas se realizem.';


    return `
${reductionRate > 0
            ? `🧪 SIMULAÇÃO DE CONTINGÊNCIA FINANCEIRA

📉 Redução considerada nas entradas operacionais:
${(reductionRate * 100).toLocaleString('pt-BR', {
                maximumFractionDigits: 2
            })}%

As entradas operacionais foram reduzidas neste cenário.
As contas a receber cadastradas e os compromissos
a pagar foram mantidos nos valores originais.

━━━━━━━━━━━━━━━━━━

`
            : ''}🏦 ANÁLISE DE CAPACIDADE DE PAGAMENTO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

💸 Total de contas em aberto
${formatCurrency(totalOpenPayables)}

🚨 Contas vencidas
${formatCurrency(overdueTotal)}

━━━━━━━━━━━━━━━━━━

📊 FLUXO DE CAIXA PREVISTO

${periodDetails}

━━━━━━━━━━━━━━━━━━

📌 PROJEÇÃO ACUMULADA — ATÉ 7 DIAS

Resultado dos intervalos:
${formatCurrency(accumulatedSevenDays)}


Após considerar contas vencidas anteriores a hoje:
${formatCurrency(adjustedSevenDays)}

━━━━━━━━━━━━━━━━━━

📆 PLANEJAMENTO DIÁRIO — HOJE + 7 DIAS

${dailyScheduleText}

━━━━━━━━━━━━━━━━━━


${contingencyRiskSummary
            ? `${contingencyRiskSummary}

━━━━━━━━━━━━━━━━━━

📋 COMPROMISSOS DOS DIAS CRÍTICOS

${contingencyPayablesSummary}

━━━━━━━━━━━━━━━━━━

`
            : ''}🚨 ANÁLISE DOS DIAS DE PRESSÃO


${dailyRiskSummary}

A análise considera a média diária de entradas e os vencimentos cadastrados.

O resultado acumulado começa em zero e não representa o saldo disponível em caixa ou bancos.

Contas a receber já vencidas não são consideradas recebimento garantido.

━━━━━━━━━━━━━━━━━━

🧠 MINHA ANÁLISE


${situation}

Os valores de entrada incluem estimativas de faturamento baseadas na média diária de vendas.

O resultado acumulado representa uma projeção de entradas menos compromissos previstos, não o saldo disponível em caixa ou bancos.

Sem conhecer a disponibilidade financeira inicial, não é possível confirmar que todas as contas possam ser quitadas imediatamente.

━━━━━━━━━━━━━━━━━━


🎯 MINHA RECOMENDAÇÃO

${reductionRate > 0 && dailyPressureDays.length > 0
            ? `🛡️ PLANO PREVENTIVO PARA PROTEGER O CAIXA

1. PRIORIDADES DE PAGAMENTO

Avaliar primeiro as contas vencidas e os compromissos com vencimento imediato.

Nos dias identificados como críticos, verificar quais pagamentos possuem consequências contratuais, legais ou operacionais relevantes em caso de atraso.

Preservar, sempre que possível, os compromissos indispensáveis à continuidade da operação, considerando as informações efetivamente disponíveis.

A ordem de apresentação dos fornecedores por valor não representa uma classificação automática de prioridade.

2. NEGOCIAÇÃO PREVENTIVA

Antecipar o contato com credores dos dias de maior pressão financeira.

Avaliar possibilidades de prorrogação, parcelamento ou redistribuição de vencimentos, mediante concordância dos credores e análise dos custos envolvidos.

Não considerar um pagamento renegociado até que exista confirmação do novo acordo.

3. PROTEÇÃO DO CAPITAL DE GIRO

Evitar compras não essenciais e reposições acima da necessidade de giro durante o cenário de contingência.

Acompanhar diariamente as entradas efetivamente realizadas, comparando-as com os valores projetados e os compromissos de cada data.

Revisar o planejamento quando a receita observada divergir das estimativas.

4. VALIDAÇÃO DA DISPONIBILIDADE

Antes de autorizar pagamentos, conferir os saldos efetivamente disponíveis em caixa e bancos.

O resultado incremental acumulado desta simulação não representa dinheiro disponível e não comprova capacidade imediata de pagamento.`
        : reductionRate > 0
            ? `🛡️ PLANO DE MANUTENÇÃO DA ESTABILIDADE FINANCEIRA

1. ACOMPANHAMENTO DAS ENTRADAS

Monitorar diariamente as entradas efetivamente realizadas e comparar seu comportamento com o cenário de redução simulado.

2. PRESERVAÇÃO DOS EXCEDENTES

Preservar os excedentes financeiros projetados, evitando assumir novos compromissos com base apenas na expectativa de faturamento.

3. DISCIPLINA FINANCEIRA

Manter o planejamento dos pagamentos conforme os vencimentos cadastrados, priorizando a continuidade da operação.

Reavaliar a projeção caso as entradas realizadas fiquem abaixo das estimativas ou surjam novos compromissos.

4. VALIDAÇÃO DA DISPONIBILIDADE

Conferir os saldos efetivamente disponíveis em caixa e bancos antes de autorizar pagamentos.

A ausência de déficits projetados não comprova disponibilidade financeira imediata.`
            : `Priorizar contas vencidas e compromissos imediatos.

Acompanhar diariamente a realização das entradas previstas e comparar os vencimentos com os recursos efetivamente disponíveis.

Evitar assumir novos compromissos com base apenas em faturamento estimado.`}

`.trim();
};

const buildDecisionSimulationAnswer = (ctx) => {
  const totalPayables = (ctx.accounts || [])
    .filter(
      (account) =>
        account.type === 'payable' &&
        ['pending', 'overdue'].includes(account.status)
    )
    .reduce(
      (acc, item) => acc + Math.abs(Number(item.amount || 0)),
      0
    );

  const currentBalance = Number(ctx.balance || 0);
  const simulatedBalance = currentBalance - totalPayables;

  return `
🧭 SIMULAÇÃO DE PAGAMENTO TOTAL — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📊 Resultado atual
${formatCurrency(currentBalance)}

💸 Total em contas a pagar
${formatCurrency(totalPayables)}

━━━━━━━━━━━━━━━━━━

📌 Saldo se pagar tudo hoje
${formatCurrency(simulatedBalance)}

⚠️ Situação
${simulatedBalance >= 0 ? 'Confortável' : 'Atenção'}

━━━━━━━━━━━━━━━━━━

💡 Minha leitura

${
  simulatedBalance >= 0
    ? 'O resultado atual suportaria a quitação das contas em aberto.'
    : 'Se todas as contas fossem pagas hoje, o resultado atual não seria suficiente para cobrir os compromissos pendentes.'
}

👉 Próxima ação sugerida

Não trate todas as contas da mesma forma. Priorize vencidos, próximos vencimentos e fornecedores críticos.
`.trim();
};


const buildFlowAnswer = (ctx) => {
    const topExpenses = (ctx.cashExpenseCategories || [])
        .slice(0, 3)
        .map((item, index) => {
            const label = getCashExpenseCategoryLabel(item.category);

            return `${index + 1}. ${label}: ${formatCurrency(item.amount)}`;
        })
        .join('\n');

  const deepQuestions =
  buildDeepDiveQuestions(ctx);

 return `
📊 FLUXO DE CAIXA — ${ctx.periodLabel}

Rodrigo,

vou analisar as entradas e saídas registradas no período, os compromissos pendentes e os principais pontos que merecem atenção na gestão do caixa.

━━━━━━━━━━━━━━━━━━

💰 Entradas realizadas
${formatCurrency(ctx.cashTotalIncome)}

💸 Saídas realizadas
${formatCurrency(ctx.cashTotalExpenses)}

📈 Resultado do período
${formatCurrency(ctx.cashBalance)}

━━━━━━━━━━━━━━━━━━

📋 Contas pendentes — posição atual

A pagar:
${formatCurrency(ctx.pendingPayable)}

A receber:
${formatCurrency(ctx.pendingReceivable)}

━━━━━━━━━━━━━━━━━━

🏆 Principais grupos de saída

${topExpenses || 'Ainda não há despesas suficientes classificadas.'}

${buildConsultiveClosing({
    situation: (() => {
        const income = Number(ctx.cashTotalIncome || 0);
        const expenses = Number(ctx.cashTotalExpenses || 0);
        const balance = Number(ctx.cashBalance || 0);
        const payable = Number(ctx.pendingPayable || 0);

    const resultPercent = income > 0
      ? ((balance / income) * 100).toLocaleString('pt-BR', {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })
      : null;

        const purchases = (ctx.cashExpenseCategories || []).find(
            (item) => item.category === 'compras_mercadorias'
        );

    const purchasePercent = expenses > 0 && purchases
      ? ((Number(purchases.amount || 0) / expenses) * 100)
          .toLocaleString('pt-BR', {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          })
      : null;

        const resultText =
            income === 0 && expenses === 0
                ? 'Não há movimentações de caixa realizadas no período analisado.'
                : Math.round(balance * 100) === 0
                    ? 'As entradas e as saídas realizadas se equilibraram no período.'
                    : balance > 0
                        ? `As entradas superaram as saídas em ${formatCurrency(balance)}.`
                        : `As saídas superaram as entradas em ${formatCurrency(Math.abs(balance))}.`;

    return [
      resultText,
      resultPercent !== null
        ? `O resultado representa ${resultPercent}% das entradas do período.`
        : null,
      purchasePercent !== null
          ? `Os desembolsos classificados diretamente como compras de mercadorias representam ${purchasePercent}% das saídas realizadas. Esse percentual não inclui pagamentos de faturas de cartão classificados separadamente e não representa o total de compras por competência, margem de lucro ou custo das mercadorias vendidas.`
        : null,
      payable > 0
          ? `Na posição atual, independentemente do período analisado, existem ${formatCurrency(payable)} em contas a pagar pendentes. É necessário avaliar seus vencimentos em conjunto com o caixa disponível e os recebimentos previstos.`
        : null,
      'O resultado do período não representa necessariamente o saldo bancário disponível.',
    ].filter(Boolean).join('\n\n');
  })(),

  recommendation:
    'Acompanhe o fluxo previsto junto com o realizado. Confira os vencimentos próximos, avalie o giro das mercadorias compradas e preserve recursos para as despesas essenciais. Considere o saldo efetivamente disponível antes de assumir novos compromissos.',
})}

━━━━━━━━━━━━━━━━━━

🤔 O que eu investigaria agora

${
  deepQuestions.length
    ? deepQuestions
        .map((item) => `• ${item}`)
        .join('\n')
    : 'Nenhum aprofundamento adicional identificado.'
}
`.trim();
  };
  

const buildRelativePeriodAnswer = (ctx) => {
    const topExpenses = (ctx.cashExpenseCategories || [])
        .slice(0, 3)
        .map((item, index) => {
            const label = getCashExpenseCategoryLabel(item.category);

            return `${index + 1}. ${label}: ${formatCurrency(item.amount)}`;
        })
        .join('\n');

    const recommendations = buildAutomaticRecommendations(ctx);

    const income = Number(ctx.cashTotalIncome || 0);
    const expenses = Number(ctx.cashTotalExpenses || 0);
    const balance = Math.round(Number(ctx.cashBalance || 0) * 100) / 100;

    const resultText =
        income === 0 && expenses === 0
            ? 'Não há movimentações de caixa realizadas no período analisado.'
            : balance === 0
                ? 'As entradas e as saídas realizadas se equilibraram no período.'
                : balance > 0
                    ? `As entradas realizadas superaram as saídas em ${formatCurrency(balance)}.`
                    : `As saídas realizadas superaram as entradas em ${formatCurrency(Math.abs(balance))}, exigindo atenção ao fluxo de caixa.`;

    return `
📊 FLUXO DE CAIXA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

💰 Entradas realizadas
${formatCurrency(income)}

💸 Saídas realizadas
${formatCurrency(expenses)}

📈 Resultado do período
${formatCurrency(balance)}

━━━━━━━━━━━━━━━━━━

📋 Contas pendentes — posição atual

A pagar:
${formatCurrency(ctx.pendingPayable)}

A receber:
${formatCurrency(ctx.pendingReceivable)}

Esses valores representam a posição atual das contas pendentes, independentemente do período analisado.

━━━━━━━━━━━━━━━━━━

🏆 Principais grupos de saída

${topExpenses || 'Ainda não há despesas suficientes classificadas neste período.'}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${resultText}

O resultado do período não representa necessariamente o saldo bancário disponível.

━━━━━━━━━━━━━━━━━━

🎯 Minhas recomendações

${recommendations.length > 0
            ? recommendations.map((item) => `• ${item}`).join('\n')
            : 'Nenhuma recomendação específica identificada com os dados disponíveis.'
        }
`.trim();
};

const buildBiggestRiskAnswer = (ctx) => {
  const risks = [];

  const purchases =
    ctx.expenseCategories?.find(
      (item) => item.category === 'compras_mercadorias'
    );

  const purchaseShare =
    purchases && ctx.totalIncome > 0
      ? (purchases.amount / ctx.totalIncome) * 100
      : 0;

  const payableShare =
    ctx.totalIncome > 0
      ? (ctx.pendingPayable / ctx.totalIncome) * 100
      : 0;

  if (ctx.pendingPayable > 20000) {
    risks.push({
      title: 'Contas a pagar elevadas',
      score: ctx.pendingPayable,
      indicator: formatCurrency(ctx.pendingPayable),
      analysis:
        `As contas a pagar representam ${payableShare.toFixed(1)}% das entradas do período.`,
    });
  }

  if (ctx.balance < 0) {
    risks.push({
      title: 'Resultado negativo',
      score: Math.abs(ctx.balance),
      indicator: formatCurrency(ctx.balance),
      analysis:
        'A operação está consumindo mais recursos do que gera no período.',
    });
  }

  if (purchaseShare > 60) {
    risks.push({
      title: 'Compras de mercadorias',
      score: purchases.amount,
      indicator:
        `${formatCurrency(purchases.amount)} — ${purchaseShare.toFixed(1)}% das entradas`,
      analysis:
        'As compras continuam sendo uma das maiores pressões sobre o caixa e precisam ser acompanhadas junto com giro e estoque.',
    });
  }

  const ticket =
    Number(ctx.managementReport?.averageTicket || 0);

  if (ticket > 0 && ticket < 20) {
    risks.push({
      title: 'Ticket médio baixo',
      score: 1000,
      indicator: formatCurrency(ticket),
      analysis:
        'O ticket médio está abaixo de R$ 20,00, o que aumenta a dependência de volume para gerar resultado.',
    });
  }

  const selected =
    risks.sort((a, b) => b.score - a.score)[0];

  if (!selected) {
    return `
🚨 MAIOR RISCO ATUAL

━━━━━━━━━━━━━━━━━━

Nenhum risco relevante foi identificado.

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

Os indicadores atuais estão equilibrados.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Continue monitorando caixa, compras, contas pendentes e ticket médio.
`.trim();
  }

  return `
🚨 MAIOR RISCO ATUAL

━━━━━━━━━━━━━━━━━━

${selected.title}

━━━━━━━━━━━━━━━━━━

📊 Indicador

${selected.indicator}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${selected.analysis}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Esse é o principal ponto que merece atenção da gestão neste momento.
`.trim();
};

const buildTicketAnswer = (ctx) => {
  const averageTicket = ctx.managementReport?.averageTicket || 0;
  const netRevenue = ctx.managementReport?.netRevenue || 0;
  const totalTickets = ctx.managementReport?.totalTickets || 0;

 return `
🎯 TICKET MÉDIO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

💰 Receita líquida gerencial
${formatCurrency(netRevenue)}

🧾 Total de comandas
${totalTickets}

📌 Ticket médio
${formatCurrency(averageTicket)}

${buildConsultiveClosing({
  situation:
    averageTicket > 0
      ? 'O ticket médio já possui dados suficientes para análise comercial.'
      : 'Ainda não existem dados suficientes de ticket médio para uma leitura confiável.',

  recommendation:
    'Aumente vendas complementares, combos e produtos de maior margem para elevar o valor médio por cliente.'
})}
`.trim();
};

const buildTicketImprovementAnswer = (question, ctx) => {
  const lower = normalizeText(question);

  if (
    !lower.includes('ticket') ||
    !(
      lower.includes('melhorar') ||
      lower.includes('aumentar') ||
      lower.includes('elevar')
    )
  ) {
    return null;
  }

    const averageTicket = Number(
    ctx.managementReport?.averageTicket || 0
  );

  const formatGrowthScenario = (percent) =>
    formatCurrency(averageTicket * (1 + percent / 100));

  if (averageTicket <= 0) {
    return `
🎯 COMO MELHORAR O TICKET MÉDIO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📌 Ticket médio

Não há um valor positivo disponível para o período consultado.

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

Sem um ticket médio válido, não é possível calcular cenários de crescimento confiáveis.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Confira os registros de vendas e comandas do período. Depois, acompanhe o ticket médio e avalie oportunidades de vendas complementares, preservando a margem dos produtos.
`.trim();
  }

  return `
🎯 COMO MELHORAR O TICKET MÉDIO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📌 Ticket médio atual
${formatCurrency(ctx.managementReport?.averageTicket || 0)}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

O ticket médio registrado é de ${formatCurrency(averageTicket)} por venda. Sem comparação com períodos anteriores ou uma meta definida, não é possível classificá-lo isoladamente como alto ou baixo.

Uma oportunidade é aumentar o valor médio das compras por meio de produtos complementares e combos, acompanhando também a margem das vendas.

━━━━━━━━━━━━━━━━━━

📈 Cenários de crescimento

• Aumento de 5%: ${formatGrowthScenario(5)}
• Aumento de 10%: ${formatGrowthScenario(10)}
• Aumento de 15%: ${formatGrowthScenario(15)}

Esses valores são simulações matemáticas sobre o ticket atual, não previsões de vendas ou de faturamento.

━━━━━━━━━━━━━━━━━━

✅ Ações práticas

1. Criar combos simples: bebida + gelo + energético.
2. Oferecer complemento no balcão: gelo, carvão, petisco, copo ou energético.
3. Destacar produtos de maior margem na frente da loja.
4. Criar ofertas por ocasião: churrasco, jogo, fim de semana e lounge.
5. Treinar atendimento para sugerir complemento antes de fechar a venda.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Comece testando combos fáceis de entender e produtos que já possuem giro. Acompanhe o ticket médio, a quantidade de vendas e a margem dos produtos envolvidos.

Compare períodos equivalentes para verificar se as ações estão aumentando o valor médio das compras sem comprometer a rentabilidade. Evite descontos que elevem o ticket, mas reduzam excessivamente a margem.
`.trim();
};


const buildExpenseAnswer = (ctx) => {
  const categories = ctx.expenseCategories || [];

    const categoryLabels = {
    compras_mercadorias: 'Compras de mercadorias',
    funcionarios: 'Funcionários',
    outras_despesas: 'Outras despesas',
    emprestimos: 'Empréstimos',
    energia: 'Energia elétrica',
    impostos: 'Impostos',
    aluguel: 'Aluguel',
    manutencao: 'Manutenção',
    internet: 'Internet',
    contador: 'Contabilidade'
  };

  const getCategoryLabel = (category) =>
    categoryLabels[category] ||
    String(category || 'Não classificado')
      .replace(/_/g, ' ')
      .replace(/^./, (letter) => letter.toUpperCase());

    const topExpenses = categories
    .slice(0, 5)
    .map((item, index) =>
      `${index + 1}. ${getCategoryLabel(item.category)}: ${formatCurrency(item.amount)}`
    )
    .join('\n');

  const actions = {
    compras_mercadorias:
      'Revisar giro de estoque, comparar fornecedores, negociar prazos e evitar compras acima da demanda. Compras do período não equivalem necessariamente ao custo das mercadorias vendidas.',
    funcionarios:
      'Avaliar escalas, horas extras e produtividade, preservando atendimento, obrigações trabalhistas e equipe essencial.',
    outras_despesas:
      'Abrir os lançamentos individualmente, identificar gastos recorrentes e eliminar despesas sem retorno operacional.',
    emprestimos:
      'Analisar juros, parcelas e possibilidades de renegociação, sem confundir pagamento de principal com despesa operacional.',
    energia:
      'Verificar consumo, equipamentos de refrigeração, manutenção preventiva e eficiência energética.',
    impostos:
      'Conferir classificação e pagamentos com a contabilidade, sem comprometer obrigações legais.',
    aluguel:
      'Avaliar condições contratuais e eventuais possibilidades de negociação.',
    manutencao:
      'Priorizar manutenção preventiva para evitar falhas e custos maiores.',
    internet:
      'Revisar plano contratado e alternativas sem prejudicar a operação.',
    contador:
      'Avaliar serviços contratados e necessidades reais, preservando a conformidade.'
  };

  const recommendations = categories
    .slice(0, 5)
    .map((item, index) => {
      const action = actions[item.category] ||
        'Examinar os lançamentos e identificar oportunidades de economia sem prejudicar a operação.';

      return `${index + 1}. ${getCategoryLabel(item.category)}
${action}`;
    })
    .join('\n\n');

  return `💸 ANÁLISE E REDUÇÃO DE DESPESAS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

💰 Total de saídas financeiras realizadas
${formatCurrency(ctx.totalExpenses)}

━━━━━━━━━━━━━━━━━━

📊 MAIORES GRUPOS

${topExpenses || 'Não há despesas classificadas neste período.'}

━━━━━━━━━━━━━━━━━━

🎯 OPORTUNIDADES DE MELHORIA

${recommendations || 'Não há dados suficientes para identificar categorias prioritárias.'}

━━━━━━━━━━━━━━━━━━

🧠 MINHA ANÁLISE

Os maiores grupos merecem investigação primeiro, mas valor elevado não significa necessariamente desperdício.

É importante distinguir compras para estoque, despesas operacionais, parcelas de empréstimos e obrigações financeiras.

━━━━━━━━━━━━━━━━━━

✅ MINHA RECOMENDAÇÃO

Comece examinando os lançamentos das três maiores categorias, respeitando a natureza de cada movimentação.

• Compras de mercadorias: avalie giro, necessidade de reposição, preços e prazos dos fornecedores. Reduzir compras pode aliviar o caixa, mas não representa automaticamente redução das despesas operacionais.

• Despesas operacionais: procure desperdícios, contratos que podem ser renegociados e oportunidades de eficiência, preservando atendimento, equipe essencial e qualidade da operação.

• Empréstimos: examine juros, amortizações e vencimentos. Renegociar parcelas pode melhorar o fluxo de caixa, mas é necessário verificar se haverá aumento do custo total da dívida.

Priorize medidas que melhorem a eficiência financeira sem comprometer a continuidade da operação.`;
};

const getSharePercent = (value, total) => {
  if (!total || total <= 0) return '0.0';

  return ((Number(value || 0) / Number(total || 0)) * 100).toFixed(1);
};

const getTopItem = (items) => {
  if (!items || !items.length) return null;

  return [...items].sort(
    (a, b) => Number(b.amount || 0) - Number(a.amount || 0)
  )[0];
};

const calculateVariation = (current, previous) => {
  current = Number(current || 0);
  previous = Number(previous || 0);

  if (previous === 0) {
    return null;
  }

  return ((current - previous) / previous) * 100;
};

const getItemAmountByName = (items, searchTerm) => {
  const normalizedSearch = normalizeText(searchTerm);

  const item = (items || []).find((entry) =>
    normalizeText(entry.name || entry.category).includes(normalizedSearch)
  );

  return item ? Number(item.amount || 0) : 0;
};

const buildEvolutionLineAnswer = ({
  title,
  label,
  currentAmount,
  previousAmount,
  currentLabel,
  previousLabel,
}) => {
  const variation = calculateVariation(
    currentAmount,
    previousAmount
  );

  if (variation === null) {
    return `
${title}

━━━━━━━━━━━━━━━━━━

${label}

Período atual: ${formatCurrency(currentAmount)}
Período anterior: ${formatCurrency(previousAmount)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Não há base suficiente no período anterior para calcular evolução percentual.
`.trim();
  }

  const trend =
    variation > 0
      ? 'cresceu'
      : variation < 0
        ? 'caiu'
        : 'ficou estável';

  return `
${title}

━━━━━━━━━━━━━━━━━━

${label}

${currentLabel}: ${formatCurrency(currentAmount)}
${previousLabel}: ${formatCurrency(previousAmount)}

📊 Variação
${variation.toFixed(1)}%

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse indicador ${trend} em relação ao período anterior.
`.trim();
};

const getGrowthRanking = (currentItems, previousItems, key = 'name') => {
  const results = [];

  (currentItems || []).forEach((current) => {
    const currentName = current[key] || current.name || current.category;

    const previous = (previousItems || []).find((item) =>
      normalizeText(item[key] || item.name || item.category) ===
      normalizeText(currentName)
    );

    const variation = calculateVariation(
      current.amount,
      previous?.amount || 0
    );

    if (variation !== null) {
      results.push({
        name: currentName,
        current: current.amount,
        previous: previous?.amount || 0,
        variation,
      });
    }
  });

  return results;
};

const buildSimpleEvolutionAnswer = ({
  title,
  name,
  current,
  previous,
  currentLabel,
  previousLabel,
  variation,
  analysis,
  recommendation,
}) => `
${title}

━━━━━━━━━━━━━━━━━━

${name}

${currentLabel}: ${formatCurrency(current)}
${previousLabel}: ${formatCurrency(previous)}

📊 Variação
${variation.toFixed(1)}%

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${analysis}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

${recommendation}
`.trim();

const buildDataReliabilityProfile = async (ctx) => {
  const reports = await ManagementReport.find({})
    .sort({ year: 1, month: 1 });

  const totalReports = reports.length;

  const reportsWithRevenue = reports.filter((report) =>
    Number(
      report.netRevenue ||
      report.grossRevenue ||
      report.totalIncome ||
      report.revenue ||
      0
    ) > 0
  ).length;

  const reportsWithExpenses = reports.filter((report) =>
    Number(
      report.totalExpenses ||
      report.expenses ||
      0
    ) > 0
  ).length;

  const entriesCount = (ctx.entries || []).length;

  const incomeEntries = (ctx.entries || []).filter(
    (entry) => entry.type === 'income'
  ).length;

  const expenseEntries = (ctx.entries || []).filter(
    (entry) => entry.type === 'expense'
  ).length;

  const expenseCoverage =
    reportsWithRevenue > 0
      ? (reportsWithExpenses / reportsWithRevenue) * 100
      : 0;

  let level = '🟢 Alta';
  const notes = [];

  if (expenseCoverage < 70) {
    level = '🟡 Média';
    notes.push(
      'O histórico de entradas está mais completo que o histórico de despesas.'
    );
  }

  if (expenseCoverage < 40) {
    level = '🔴 Baixa';
    notes.push(
      'As despesas históricas ainda parecem incompletas para uma leitura definitiva de resultado.'
    );
  }

  if (entriesCount > 0 && expenseEntries === 0) {
    level = '🟡 Média';
    notes.push(
      'No período atual existem lançamentos, mas não encontrei despesas registradas.'
    );
  }

  if (entriesCount < 5) {
    notes.push(
      'O período atual ainda possui poucos lançamentos para uma leitura operacional madura.'
    );
  }

  return {
    level,
    totalReports,
    reportsWithRevenue,
    reportsWithExpenses,
    expenseCoverage,
    entriesCount,
    incomeEntries,
    expenseEntries,
    notes,
  };
};

const buildDataReliabilityAnswer = async (question, ctx) => {
  const lower = normalizeText(question);

  if (
    !lower.includes('confiabilidade') &&
    !lower.includes('base de dados') &&
    !lower.includes('dados estao completos') &&
    !lower.includes('dados estão completos') &&
    !lower.includes('dados incompletos')
  ) {
    return null;
  }

  const profile = await buildDataReliabilityProfile(ctx);

  return `
🧠 CONFIABILIDADE DA BASE — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Nível de confiabilidade
${profile.level}

━━━━━━━━━━━━━━━━━━

📊 Histórico gerencial

Relatórios encontrados:
${profile.totalReports}

Relatórios com entradas:
${profile.reportsWithRevenue}

Relatórios com despesas:
${profile.reportsWithExpenses}

Cobertura de despesas históricas:
${profile.expenseCoverage.toFixed(1)}%

━━━━━━━━━━━━━━━━━━

📋 Lançamentos do período atual

Total de lançamentos:
${profile.entriesCount}

Entradas:
${profile.incomeEntries}

Saídas:
${profile.expenseEntries}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${
  profile.notes.length
    ? profile.notes.map((item) => `• ${item}`).join('\n')
    : 'A base possui dados suficientes para uma leitura consistente do período.'
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Enquanto os dados históricos de despesas ainda estiverem em construção, trate análises de resultado, margem e piora financeira como leituras provisórias.

As análises de faturamento, ticket médio e períodos de maior venda já podem ser consideradas mais fortes quando o Relatório Gerencial estiver completo.
`.trim();
};

const getManagementReportValue = (report) => {
  return Number(
    report?.netRevenue ||
    report?.grossRevenue ||
    report?.totalIncome ||
    report?.revenue ||
    0
  );
};

const buildManagementReportRankingAnswer = async (question, ctx) => {
  const lower = normalizeText(question);

  const asksTicket =
  lower.includes('ticket medio') ||
  lower.includes('ticket médio') ||
  lower.includes('melhor ticket') ||
  lower.includes('maior ticket') ||
  lower.includes('pior ticket') ||
  lower.includes('menor ticket');

  const asksRevenue =
  lower.includes('faturamento') ||
  lower.includes('melhor mes') ||
  lower.includes('pior mes') ||
  lower.includes('maior mes') ||
  lower.includes('menor mes');

  const asksBest =
    lower.includes('melhor') ||
    lower.includes('maior');

  const asksWorst =
    lower.includes('pior') ||
    lower.includes('menor');

  const asksHistory =
    lower.includes('historia') ||
    lower.includes('historico') ||
    lower.includes('história');

  const asksYear =
    lower.includes('do ano') ||
    lower.includes('este ano') ||
    lower.includes('ano atual');

 const validIntent =
  (asksTicket || asksRevenue) &&
  (asksBest || asksWorst) &&
  (
    asksHistory ||
    asksYear ||
    lower.includes('em qual mes') ||
    lower.includes('melhor mes') ||
    lower.includes('pior mes') ||
    lower.includes('maior mes') ||
    lower.includes('menor mes')
  );

  if (!validIntent) {
    return null;
  }

  let reports = await ManagementReport.find({}).sort({
    year: 1,
    month: 1,
  });

  reports = (reports || []).filter((report) => {
    const revenue = getManagementReportValue(report);
    const tickets = Number(report.totalTickets || 0);
    const ticket =
      Number(report.averageTicket || 0) ||
      (tickets > 0 ? revenue / tickets : 0);

    if (asksTicket) return ticket > 0;
    if (asksRevenue) return revenue > 0;

    return false;
  });

  if (asksYear) {
    reports = reports.filter(
      (report) => Number(report.year) === Number(ctx.year)
    );
  }

  if (!reports.length) {
    return `
Não encontrei dados suficientes no Relatório Gerencial para responder essa pergunta.
`.trim();
  }

  const enriched = reports.map((report) => {
    const revenue = getManagementReportValue(report);
    const tickets = Number(report.totalTickets || 0);
    const ticket =
      Number(report.averageTicket || 0) ||
      (tickets > 0 ? revenue / tickets : 0);

    return {
      report,
      revenue,
      tickets,
      ticket,
      label: getMonthLabel(
        Number(report.month),
        Number(report.year)
      ),
    };
  });

  enriched.sort((a, b) => {
    const valueA = asksTicket ? a.ticket : a.revenue;
    const valueB = asksTicket ? b.ticket : b.revenue;

    return asksBest
      ? valueB - valueA
      : valueA - valueB;
  });

  const selected = enriched[0];

  const title =
    asksTicket
      ? `${asksBest ? '🏆 MELHOR' : '📉 PIOR'} TICKET MÉDIO`
      : `${asksBest ? '🏆 MAIOR' : '📉 MENOR'} FATURAMENTO`;

  const scope = asksYear
    ? `DO ANO — ${ctx.year}`
    : 'DA HISTÓRIA';

  return `
${title} ${scope}

━━━━━━━━━━━━━━━━━━

📅 Período
${selected.label}

💰 Faturamento
${formatCurrency(selected.revenue)}

🧾 Comandas
${selected.tickets}

🎯 Ticket médio
${formatCurrency(selected.ticket)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Essa leitura usa o Relatório Gerencial mês a mês, que é a base correta para comparar faturamento, comandas e ticket médio ao longo do tempo.
`.trim();
};

const getDaysInMonth = (month, year) => {
  return new Date(year, month, 0).getDate();
};

const buildPartialMetric = ({
  report,
  limitDay,
  useRealCurrent = false,
}) => {
  if (!report) {
    return {
      revenue: 0,
      tickets: 0,
      averageTicket: 0,
      estimated: true,
    };
  }

  const revenue = getManagementReportValue(report);
  const tickets = Number(report.totalTickets || 0);

  if (useRealCurrent) {
    return {
      revenue,
      tickets,
      averageTicket: tickets > 0 ? revenue / tickets : 0,
      estimated: false,
    };
  }

  const year = Number(report.year);
  const month = Number(report.month);
  const daysInMonth = getDaysInMonth(month, year);
  const safeLimitDay = Math.min(limitDay, daysInMonth);
  const factor = safeLimitDay / daysInMonth;

  const partialRevenue = revenue * factor;
  const partialTickets = tickets * factor;

  return {
    revenue: partialRevenue,
    tickets: partialTickets,
    averageTicket:
      partialTickets > 0
        ? partialRevenue / partialTickets
        : 0,
    estimated: true,
  };
};

const formatTickets = (value) => {
  return Math.round(Number(value || 0));
};

const buildManagementReportComparisonAnswer = async (question, ctx) => {
  const lower = normalizeText(question);

  
  // ETAPA 8.2 — Não direcionar planejamento
  // de pagamentos para evolução comercial.
  const isFinancialPaymentQuestion =
    /\b(pagar|pagamento|pagamentos|contas a pagar|vencimento|vencimentos)\b/.test(lower) &&
    /\b(previsto|prevista|previsao|projecao|conseguirei|consigo|conseguimos|cobrir|cobertura)\b/.test(lower);

  if (isFinancialPaymentQuestion) {
    return null;
  }


  const asksDayRanking =
  lower.includes('pior dia') ||
  lower.includes('melhor dia') ||
  lower.includes('menor dia') ||
  lower.includes('maior dia') ||
  lower.includes('dia de menor') ||
  lower.includes('dia de maior');


if (asksDayRanking) {
  return null;
}

// Perguntas sobre ranking semanal devem seguir
// para a análise temporal específica.
const asksWeekRanking =
  lower.includes('melhor semana') ||
  lower.includes('pior semana') ||
  lower.includes('pior de semana') ||
  lower.includes('piro de semana') ||
  lower.includes('semana do ano') ||
  lower.includes('semana vendeu mais') ||
  lower.includes('semana vendeu menos') ||
  lower.includes('semana teve menor faturamento') ||
  lower.includes('semana teve maior faturamento');

if (asksWeekRanking) {
  return null;
}


  const mentionsManagementReport =
    lower.includes('relatorio gerencial') ||
    lower.includes('relatório gerencial');

  const asksSalesEvolution =
    lower.includes('vendendo mais') ||
    lower.includes('vendas') ||
    lower.includes('faturamento') ||
    lower.includes('comandas') ||
    lower.includes('clientes') ||
    lower.includes('vendendo mais que no mes passado') ||
    lower.includes('vendendo mais que no mês passado') ||
    lower.includes('vendi mais que no mes passado') ||
    lower.includes('vendi mais que no mês passado') ||
    lower.includes('empresa esta crescendo') ||
    lower.includes('empresa está crescendo') ||
    lower.includes('a empresa esta crescendo') ||
    lower.includes('a empresa está crescendo') ||
    lower.includes('bebcom esta crescendo') ||
    lower.includes('bebcom está crescendo') ||
    lower.includes('estou crescendo') ||
    lower.includes('crescimento da empresa') ||
    lower.includes('movimento');

  if (!mentionsManagementReport && !asksSalesEvolution) {
    return null;
  }

  if (!ctx.month || !ctx.year) {
    return null;
  }

  const reports = await ManagementReport.find({})
    .sort({ year: 1, month: 1 });

  const validReports = (reports || []).filter(
    (report) =>
      report.year &&
      report.month &&
      getManagementReportValue(report) > 0
  );

  const currentReport = validReports.find(
    (report) =>
      Number(report.year) === Number(ctx.year) &&
      Number(report.month) === Number(ctx.month)
  );

  if (!currentReport) {
    return `
📊 RELATÓRIO GERENCIAL — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Não encontrei Relatório Gerencial cadastrado para este período.

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Para analisar vendas, comandas e ticket médio pelo histórico gerencial, preciso que o relatório mensal esteja lançado.
`.trim();
  }

 
  // ETAPA 6.1 — Prioridade dos lançamentos diários
  const dailyIncomeEntries = (ctx.entries || []).filter(
    (entry) =>
      entry.type === 'income' &&
      entry.deleted !== true
  );

  const dailyRevenue = dailyIncomeEntries.reduce(
    (total, entry) =>
      total + Math.abs(Number(entry.amount || 0)),
    0
  );

  const hasDailyRevenue =
    dailyIncomeEntries.length > 0;

  const currentRevenue = hasDailyRevenue
    ? dailyRevenue
    : getManagementReportValue(currentReport);

  const currentRevenueSource = hasDailyRevenue
    ? 'Lançamentos diários de faturamento disponíveis'
    : 'Relatório Gerencial';

  const currentTickets =
    Number(currentReport.totalTickets || 0);

  const currentTicket =
    Number(currentReport.averageTicket || 0);


  
  // ETAPA 6.2 — Data comercial da Bebcom (Brasil)
  const brazilDateParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(new Date());

  const getBrazilPart = (type) =>
    Number(
      brazilDateParts.find((part) => part.type === type)?.value
    );

  const brazilYear = getBrazilPart('year');
  const brazilMonth = getBrazilPart('month');
  const brazilDay = getBrazilPart('day');

  const isCurrentMonth =
    Number(ctx.month) === brazilMonth &&
    Number(ctx.year) === brazilYear;

  // Por padrão, considerar o último dia fechado.
  const lastClosedDay = Math.max(1, brazilDay - 1);

  // Permitir perguntas como "até 15 de novembro"
  // ou "até o dia 15".
  const explicitDateMatch = lower.match(
    /ate\s+(?:o\s+dia\s+)?(\d{1,2})(?:\s+de\s+[a-z]+)?/
  );

  const requestedDay = explicitDateMatch
    ? Number(explicitDateMatch[1])
    : null;

  const daysInSelectedMonth =
    getDaysInMonth(ctx.month, ctx.year);

  const currentDay = isCurrentMonth
    ? Math.min(
        requestedDay || lastClosedDay,
        lastClosedDay
      )
    : requestedDay || daysInSelectedMonth;

  
  // ETAPA 6.3 — Comparação regressiva somente para data anterior
  // A resposta comercial padrão permanece inalterada.
 
if (
  Number.isInteger(requestedDay) &&
  requestedDay >= 1 &&
  requestedDay <= daysInSelectedMonth &&
  (
    (
      isCurrentMonth &&
      requestedDay < lastClosedDay
    ) ||
    (
      !isCurrentMonth &&
      (
        Number(ctx.year) < brazilYear ||
        (
          Number(ctx.year) === brazilYear &&
          Number(ctx.month) < brazilMonth
        )
      ) &&
      requestedDay < daysInSelectedMonth
    )
  )
) {

    const previousMonthForEstimate =
      Number(ctx.month) === 1 ? 12 : Number(ctx.month) - 1;

    const previousYearForEstimate =
      Number(ctx.month) === 1 ? Number(ctx.year) - 1 : Number(ctx.year);

    const previousReportForEstimate = validReports.find(
      (report) =>
        Number(report.month) === previousMonthForEstimate &&
        Number(report.year) === previousYearForEstimate
    );

    // Usar a data comercial do lançamento em São Paulo.
    const entryDayInBrazil = (dateValue) => {
      const date = new Date(dateValue);

      if (Number.isNaN(date.getTime())) return null;

      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
      }).formatToParts(date);

      const getPart = (type) =>
        Number(parts.find((part) => part.type === type)?.value);

      return {
        year: getPart('year'),
        month: getPart('month'),
        day: getPart('day'),
      };
    };

    const selectedEntries = dailyIncomeEntries.filter((entry) => {
      const date = entryDayInBrazil(entry.date);

      return (
        date &&
        date.year === Number(ctx.year) &&
        date.month === Number(ctx.month) &&
        date.day <= requestedDay
      );
    });

    const hasSelectedDailyData = selectedEntries.length > 0;

    const actualRevenue = selectedEntries.reduce(
      (total, entry) =>
        total + Math.abs(Number(entry.amount || 0)),
      0
    );

    // Estimativa regressiva a partir do Relatório Gerencial.
    
const referenceDay = isCurrentMonth
  ? lastClosedDay
  : daysInSelectedMonth;

const factor = requestedDay / referenceDay;


    const estimatedRevenue =
      getManagementReportValue(currentReport) * factor;

    const estimatedTickets =
      Number(currentReport.totalTickets || 0) * factor;

    const selectedRevenue = hasSelectedDailyData
      ? actualRevenue
      : estimatedRevenue;

    const selectedRevenueSource = hasSelectedDailyData
      ? 'Lançamentos diários registrados até a data solicitada'
      : 'Estimativa proporcional do Relatório Gerencial';

    const estimatedTicket =
      estimatedTickets > 0
        ? selectedRevenue / estimatedTickets
        : 0;

    // Comparação proporcional do mês anterior.
    const previousEstimate = buildPartialMetric({
      report: previousReportForEstimate,
      limitDay: requestedDay,
      useRealCurrent: false,
    });

    const revenueVariationEstimate =
      previousEstimate.revenue > 0
        ? calculateVariation(
            selectedRevenue,
            previousEstimate.revenue
          )
        : null;

    const ticketsVariationEstimate =
      previousEstimate.tickets > 0
        ? calculateVariation(
            estimatedTickets,
            previousEstimate.tickets
          )
        : null;

    const formatEstimateVariation = (value) =>
      value === null || !Number.isFinite(value)
        ? 'Sem base suficiente'
        : `${value > 0 ? '+' : ''}${value.toFixed(1)}%`;

    return `
📈 EVOLUÇÃO COMERCIAL DA BEBCOM
${getMonthLabel(ctx.month, ctx.year)} até dia ${requestedDay}

━━━━━━━━━━━━━━━━━━

📌 Faturamento acumulado
${formatCurrency(selectedRevenue)}

Fonte:
${selectedRevenueSource}

📦 Comandas estimadas
${formatTickets(estimatedTickets)}

🎯 Ticket médio de referência
${estimatedTickets > 0
  ? formatCurrency(estimatedTicket)
  : 'Não disponível'}

━━━━━━━━━━━━━━━━━━

📊 COMPARAÇÃO COM ${getMonthLabel(
      previousMonthForEstimate,
      previousYearForEstimate
    ).toUpperCase()}

Período comparável: dias 1 a ${requestedDay}

Faturamento anterior estimado:
${formatCurrency(previousEstimate.revenue)}

Comandas anteriores estimadas:
${formatTickets(previousEstimate.tickets)}

━━━━━━━━━━━━━━━━━━

📈 VARIAÇÃO ENTRE OS PERÍODOS

Faturamento:
${formatEstimateVariation(revenueVariationEstimate)}

Comandas:
${formatEstimateVariation(ticketsVariationEstimate)}

━━━━━━━━━━━━━━━━━━

⚠️ METODOLOGIA

O faturamento atual utiliza lançamentos diários quando
disponíveis para o período solicitado.

As comandas são estimadas proporcionalmente
a partir do Relatório Gerencial.

Dia de referência utilizado: ${referenceDay}.

Para meses encerrados, a estimativa considera
a quantidade total de dias do mês.

Para o mês atual, considera o último dia fechado.

O faturamento e as comandas do mês anterior são
estimativas proporcionais do relatório mensal.

O ticket médio apresentado é uma referência
calculada a partir dos valores acima, não um
fechamento diário confirmado.

A estimativa pressupõe distribuição uniforme das
vendas e que o relatório atual esteja preenchido
até o último dia fechado.

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esta é uma comparação indicativa de períodos
equivalentes em dias corridos.

A variação de faturamento considera a fonte
identificada acima; a variação de comandas
utiliza estimativas.

Diferenças entre dias da semana, sazonalidade
e atualizações incompletas podem alterar
o resultado efetivo.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Utilize esta comparação para acompanhar tendências.
Antes de tomar decisões comerciais, confirme
o fechamento dos registros do período.
`.trim();
  }

const currentPartial = buildPartialMetric({
  report: currentReport,
  limitDay: currentDay,
  useRealCurrent: true,
});

  const previousMonth = ctx.month === 1 ? 12 : ctx.month - 1;
  const previousYear = ctx.month === 1 ? ctx.year - 1 : ctx.year;

  const previousReport = validReports.find(
    (report) =>
      Number(report.year) === Number(previousYear) &&
      Number(report.month) === Number(previousMonth)
  );

const previousPartial = buildPartialMetric({
  report: previousReport,
  limitDay: currentDay,
  useRealCurrent: false,
});

const previousRevenue = isCurrentMonth
  ? previousPartial.revenue
  : getManagementReportValue(previousReport);

const previousTickets = isCurrentMonth
  ? previousPartial.tickets
  : Number(previousReport?.totalTickets || 0);

const previousTicket =
  previousTickets > 0
    ? previousRevenue / previousTickets
    : 0;

  const revenueVariation =
    previousRevenue > 0
      ? calculateVariation(currentRevenue, previousRevenue)
      : null;

  const ticketsVariation =
    previousTickets > 0
      ? calculateVariation(currentTickets, previousTickets)
      : null;

  const ticketVariation =
    previousTicket > 0
      ? calculateVariation(currentTicket, previousTicket)
      : null;

  const sameMonthHistory = validReports
    .filter((report) => Number(report.month) === Number(ctx.month))
    .sort((a, b) => Number(a.year) - Number(b.year));

  const quarter = Math.ceil(ctx.month / 3);
  const semester = ctx.month <= 6 ? 1 : 2;

  const groupByYear = (items) => {
  const grouped = {};

  items.forEach((report) => {
    const year = Number(report.year);
    const month = Number(report.month);

    const isCurrentReport =
      year === Number(ctx.year) &&
      month === Number(ctx.month);

    const shouldPartialize =
      isCurrentMonth &&
      month === Number(ctx.month);

    const metric = shouldPartialize
      ? buildPartialMetric({
          report,
          limitDay: currentDay,
          useRealCurrent: isCurrentReport,
        })
      : {
          revenue: getManagementReportValue(report),
          tickets: Number(report.totalTickets || 0),
          averageTicket: Number(report.averageTicket || 0),
          estimated: false,
        };

    if (!grouped[year]) {
      grouped[year] = {
        year,
        revenue: 0,
        tickets: 0,
        months: 0,
        hasPartialMonth: false,
      };
    }

    grouped[year].revenue += metric.revenue;
    grouped[year].tickets += metric.tickets;
    grouped[year].months += 1;

    if (shouldPartialize) {
      grouped[year].hasPartialMonth = true;
    }
  });

  return Object.values(grouped).sort(
    (a, b) => a.year - b.year
  );
};

  const sameQuarterByYear = groupByYear(
    validReports.filter((report) => {
      const reportQuarter = Math.ceil(Number(report.month) / 3);
      return reportQuarter === quarter;
    })
  );

  const sameSemesterByYear = groupByYear(
    validReports.filter((report) => {
      const reportSemester =
        Number(report.month) <= 6 ? 1 : 2;

      return reportSemester === semester;
    })
  );

  const currentYearMonths = validReports
    .filter((report) => Number(report.year) === Number(ctx.year))
    .sort((a, b) => Number(a.month) - Number(b.month));

  const formatVariationText = (variation) => {
    if (variation === null || Number.isNaN(variation)) {
      return 'sem base anterior';
    }

    return `${variation.toFixed(1)}%`;
  };

const sameMonthList = sameMonthHistory
  .map((report) => {
    const isCurrentReport =
      Number(report.year) === Number(ctx.year) &&
      Number(report.month) === Number(ctx.month);

    const partial = buildPartialMetric({
      report,
      limitDay: currentDay,
      useRealCurrent: isCurrentReport,
    });

    const suffix = partial.estimated
      ? `estimado até dia ${currentDay}`
      : `real até dia ${currentDay}`;

    return `${report.year}: ${formatCurrency(partial.revenue)} — ${formatTickets(partial.tickets)} comandas — ticket ${formatCurrency(partial.averageTicket)} — ${suffix}`;
  })
  .join('\n');

const quarterList = sameQuarterByYear
  .map((item) => {
    const suffix = item.hasPartialMonth
      ? `${item.months} meses considerados, com ${getMonthLabel(ctx.month, ctx.year).split('/')[0]} até dia ${currentDay}`
      : `${item.months} meses considerados`;

    return `${item.year}: ${formatCurrency(item.revenue)} — ${formatTickets(item.tickets)} comandas — ${suffix}`;
  })
  .join('\n');

  const semesterList = sameSemesterByYear
  .map((item) => {
    const suffix = item.hasPartialMonth
      ? `${item.months} meses considerados, com ${getMonthLabel(ctx.month, ctx.year).split('/')[0]} até dia ${currentDay}`
      : `${item.months} meses considerados`;

    return `${item.year}: ${formatCurrency(item.revenue)} — ${formatTickets(item.tickets)} comandas — ${suffix}`;
  })
  .join('\n');

  const currentYearList = currentYearMonths
    .map((report) => {
      const revenue = getManagementReportValue(report);
      const tickets = Number(report.totalTickets || 0);
      const ticket = Number(report.averageTicket || 0);

      return `${getMonthLabel(report.month, report.year)}: ${formatCurrency(revenue)} — ${tickets} comandas — ticket ${formatCurrency(ticket)}`;
    })
    .join('\n');

  let diagnosis = '';

  if (
    revenueVariation !== null &&
    ticketsVariation !== null
  ) {
    if (revenueVariation > 0 && ticketsVariation > 0) {
      diagnosis =
        'A Bebcom está vendendo mais em faturamento e também em volume de comandas.';
    } else if (revenueVariation > 0 && ticketsVariation <= 0) {
      diagnosis =
        'A Bebcom está faturando mais, mas não necessariamente atendendo mais clientes. A melhora vem mais de ticket médio ou vendas maiores.';
    } else if (revenueVariation < 0 && ticketsVariation < 0) {
      diagnosis =
        isCurrentMonth
  ? `Até o momento, ${ctx.periodLabel} está abaixo em faturamento e comandas na comparação parcial. Essa leitura ainda pode mudar até o fechamento do mês.`
  : 'A Bebcom está vendendo menos em faturamento e também em volume de comandas.';
    } else {
      diagnosis =
        'A leitura está mista: faturamento, comandas e ticket médio não caminharam na mesma direção.';
    }
  } else {
    diagnosis =
      'Ainda não há base anterior suficiente para afirmar evolução mensal completa.';
  }


  const partialMonthNote = isCurrentMonth
    ? `
━━━━━━━━━━━━━━━━━━

⚠️ Observação sobre o mês atual

${ctx.periodLabel} ainda está em andamento.

Por isso, comparações contra meses fechados devem ser lidas como parciais. A leitura ficará mais precisa conforme novos lançamentos forem adicionados ao Relatório Gerencial.
`
    : '';

  return `
📈 EVOLUÇÃO COMERCIAL DA BEBCOM — ${ctx.periodLabel}



━━━━━━━━━━━━━━━━━━


📌 Leitura comercial atual

Faturamento:
${formatCurrency(currentRevenue)}

Fonte do faturamento:
${currentRevenueSource}

Comandas e ticket médio:
Relatório Gerencial


Comandas:
${currentTickets}

Ticket médio:
${formatCurrency(currentTicket)}

━━━━━━━━━━━━━━━━━━

📊 Comparação parcial com ${getMonthLabel(previousMonth, previousYear)} até dia ${currentDay}

Faturamento anterior:
${formatCurrency(previousRevenue)}

Comandas anteriores:
${formatTickets(previousTickets)}

Ticket médio anterior:
${formatCurrency(previousTicket)}

━━━━━━━━━━━━━━━━━━

📈 Variação mensal

Faturamento:
${formatVariationText(revenueVariation)}

Comandas:
${formatVariationText(ticketsVariation)}

Ticket médio:
${formatVariationText(ticketVariation)}

━━━━━━━━━━━━━━━━━━

📅 Comparação histórica do mês de ${getMonthLabel(ctx.month, ctx.year).split('/')[0]}

${sameMonthList || 'Sem histórico suficiente para este mês.'}

━━━━━━━━━━━━━━━━━━

📊 Comparação do ${quarter}º trimestre entre os anos

${quarterList || 'Sem histórico suficiente para este trimestre.'}

━━━━━━━━━━━━━━━━━━

📊 Comparação do ${semester}º semestre entre os anos

${semesterList || 'Sem histórico suficiente para este semestre.'}

━━━━━━━━━━━━━━━━━━

📆 Evolução mês a mês de ${ctx.year}

${currentYearList || 'Sem meses suficientes lançados para este ano.'}

${partialMonthNote}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${diagnosis}

A leitura mais correta não é olhar apenas o mês anterior. Para saber se a loja está vendendo mais, eu comparo o mês atual, o mesmo mês em outros anos, o trimestre, o semestre e a evolução dentro do ano.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Use essa visão para separar queda normal de período, sazonalidade, perda real de fluxo e mudança de ticket médio.

Para caixa, despesas e vencimentos, continue usando os lançamentos diários. Para vendas, comandas e evolução comercial, use o Relatório Gerencial.
`.trim();
};

const registerExecutiveMemoryEvent = async ({
  type,
  severity = 'medium',
  periodLabel,
  month,
  year,
  title,
  summary,
  metric,
  currentValue,
  previousValue,
  variation,
  source = 'System',
}) => {
  const fingerprint = [
    type,
    periodLabel,
    metric || '',
    Number(currentValue || 0).toFixed(2),
    Number(previousValue || 0).toFixed(2),
  ].join('|');

  try {
    await ExecutiveMemoryEvent.findOneAndUpdate(
      { fingerprint },
      {
        type,
        severity,
        periodLabel,
        month,
        year,
        title,
        summary,
        metric,
        currentValue,
        previousValue,
        variation,
        source,
        active: true,
      },
      {
        upsert: true,
        new: true,
      }
    );
  } catch (error) {
    console.error('Erro ao registrar memória evolutiva:', error.message);
  }
};

const getRecentExecutiveMemoryEvents = async (limit = 5) => {
  return ExecutiveMemoryEvent.find({ active: true })
    .sort({ createdAt: -1 })
    .limit(limit);
};

const buildRecentExecutiveMemoryText = async () => {
  const events = await getRecentExecutiveMemoryEvents(5);

  if (!events.length) {
    return 'Ainda não há eventos evolutivos registrados.';
  }

  await ExecutiveMemoryEvent.updateMany(
    { _id: { $in: events.map((event) => event._id) } },
    { $inc: { usedInAnswers: 1 } }
  );

  return events
    .map((event, index) => {
      return `${index + 1}. ${event.title}
${event.summary}`;
    })
    .join('\n\n');
};

const buildIntuitiveMemorySignal = (ctx, recentEvents = []) => {
  const signals = [];

  const purchases =
    ctx.expenseCategories?.find(
      (item) => item.category === 'compras_mercadorias'
    );

  const purchaseShare =
    purchases && ctx.totalIncome > 0
      ? (purchases.amount / ctx.totalIncome) * 100
      : 0;

  const ticket =
    Number(ctx.managementReport?.averageTicket || 0);

  if (ctx.balance < 0) {
    signals.push({
      weight: 100,
      type: 'cash_pressure',
      level: 'high',
      title: 'Caixa pressionado',
      message: `O resultado atual está negativo em ${formatCurrency(ctx.balance)}.`,
    });
  }

  if (ctx.pendingPayable > ctx.totalIncome * 0.5) {
    signals.push({
      weight: 90,
      type: 'payable_pressure',
      level: 'high',
      title: 'Contas pendentes relevantes',
      message: `As contas a pagar somam ${formatCurrency(ctx.pendingPayable)}.`,
    });
  }

  if (purchaseShare > 60) {
    signals.push({
      weight: 80,
      type: 'purchase_pressure',
      level: 'medium',
      title: 'Compras pressionando o caixa',
      message: `Compras representam ${purchaseShare.toFixed(1)}% das entradas.`,
    });
  }

  if (ticket > 0 && ticket < 20) {
    signals.push({
      weight: 70,
      type: 'ticket_attention',
      level: 'medium',
      title: 'Ticket médio abaixo do ideal',
      message: `O ticket médio atual está em ${formatCurrency(ticket)}.`,
    });
  }

  const improvementEvents =
    (recentEvents || []).filter((event) => {
      const text = normalizeText(
        `${event.type || ''} ${event.title || ''} ${event.summary || ''}`
      );

      return (
        text.includes('melhora') ||
        text.includes('recuperacao') ||
        text.includes('improvement')
      );
    });

  const worseningEvents =
    (recentEvents || []).filter((event) => {
      const text = normalizeText(
        `${event.type || ''} ${event.title || ''} ${event.summary || ''}`
      );

      return (
        text.includes('piora') ||
        text.includes('queda') ||
        text.includes('worsening')
      );
    });

  let pattern = 'Sem padrão recente suficiente';
  let interpretation =
    'Ainda não há eventos suficientes para formar uma leitura intuitiva consolidada.';

  if (improvementEvents.length > worseningEvents.length && ctx.balance < 0) {
    pattern = 'Recuperação com caixa ainda pressionado';
    interpretation =
      'A memória recente mostra sinais de melhora, mas o caixa ainda não está confortável. O plano deve proteger caixa antes de acelerar crescimento.';
  } else if (improvementEvents.length > worseningEvents.length && ctx.balance >= 0) {
    pattern = 'Recuperação em consolidação';
    interpretation =
      'A memória recente mostra melhora e o resultado atual permite uma postura mais equilibrada entre controle e crescimento.';
  } else if (worseningEvents.length > improvementEvents.length) {
    pattern = 'Deterioração operacional recente';
    interpretation =
      'A memória recente aponta mais sinais de piora do que melhora. O plano deve ser defensivo, focado em caixa, compras e vencimentos.';
  } else if (signals.length) {
    pattern = 'Pressão operacional recorrente';
    interpretation =
      'Mesmo sem domínio claro entre melhora e piora, os sinalizadores atuais apontam pressão em caixa, compras ou contas pendentes.';
  }

  signals.sort((a, b) => b.weight - a.weight);

  return {
    pattern,
    interpretation,
    signals,
    improvementCount: improvementEvents.length,
    worseningCount: worseningEvents.length,
    dominantSignal: signals[0] || null,
  };
};

const buildIntuitiveMemoryAnswer = async (question, ctx) => {
  const lower = normalizeText(question);

  if (
  lower.includes('o que faco agora') ||
  lower.includes('o que devo fazer agora') ||
  lower.includes('monte um plano') ||
  lower.includes('plano de acao') ||
  lower.includes('acoes praticas')
) {
  return null;
}

  const isIntuitiveMemoryQuestion =
  lower.includes('memoria intuitiva') ||
  lower.includes('qual padrao esta se repetindo') ||
  lower.includes('qual padrao') ||
  lower.includes('o que voce vem percebendo') ||
  lower.includes('qual fato recente mais importa') ||
  lower.includes('quais eventos recentes') ||
  lower.includes('ultimos acontecimentos') ||
  lower.includes('resumo da memoria evolutiva') ||
  lower.includes('mais preocupa') ||
  lower.includes('merece mais atencao') ||
  lower.includes('qual sua percepcao') ||
  lower.includes('qual sua intuicao');

  const asksEvents =
  lower.includes('quais eventos recentes') ||
  lower.includes('ultimos acontecimentos');

const asksPattern =
  lower.includes('qual padrao') ||
  lower.includes('o que voce vem percebendo');

const asksMostImportant =
  lower.includes('fato recente mais importa') ||
  lower.includes('mais preocupa') ||
  lower.includes('merece mais atencao');

const asksSummary =
  lower.includes('resumo da memoria evolutiva');

const asksIntuition =
  lower.includes('memoria intuitiva') ||
  lower.includes('qual sua percepcao') ||
  lower.includes('qual sua intuicao');

  if (!isIntuitiveMemoryQuestion) {
    return null;
  }

  const recentEvents =
    await getRecentExecutiveMemoryEvents(8);

  const memory =
    buildIntuitiveMemorySignal(ctx, recentEvents);

  const eventsText =
    recentEvents.length
      ? recentEvents
          .slice(0, 5)
          .map(
            (event, index) =>
              `${index + 1}. ${event.title}\n${event.summary}`
          )
          .join('\n\n')
      : 'Ainda não há eventos evolutivos suficientes.';

  const signalsText =
    memory.signals.length
      ? memory.signals
          .slice(0, 5)
          .map(
            (signal, index) =>
              `${index + 1}. ${signal.title}\n${signal.message}`
          )
          .join('\n\n')
      : 'Nenhum sinalizador crítico identificado agora.';

  if (asksEvents) {
  return `
📊 EVENTOS RECENTES DA BEBCOM

━━━━━━━━━━━━━━━━━━

${eventsText}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

Esses são os acontecimentos mais relevantes registrados recentemente na operação.
`.trim();
}

  if (asksPattern) {
  return `
🔄 PADRÃO IDENTIFICADO

━━━━━━━━━━━━━━━━━━

${memory.pattern}

━━━━━━━━━━━━━━━━━━

📈 Sinais positivos
${memory.improvementCount}

📉 Sinais negativos
${memory.worseningCount}

━━━━━━━━━━━━━━━━━━

🧠 Minha percepção

${memory.interpretation}
`.trim();
}

  if (asksMostImportant) {

  const signal =
    memory.dominantSignal;

  return `
🚨 FATO MAIS IMPORTANTE AGORA

━━━━━━━━━━━━━━━━━━

${signal?.title || 'Sem sinal dominante'}

━━━━━━━━━━━━━━━━━━

Motivo:

${signal?.message || 'Nenhum fator crítico identificado.'}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Eu concentraria a atenção primeiro neste ponto.
`.trim();
}

  if (asksSummary) {
  return `
📚 RESUMO EVOLUTIVO DA BEBCOM

━━━━━━━━━━━━━━━━━━

Padrão atual:

${memory.pattern}

━━━━━━━━━━━━━━━━━━

Eventos positivos:
${memory.improvementCount}

Eventos negativos:
${memory.worseningCount}

━━━━━━━━━━━━━━━━━━

🧠 Conclusão

${memory.interpretation}
`.trim();
}

  return `
🧠 MEMÓRIA INTUITIVA DA BEBCOM

━━━━━━━━━━━━━━━━━━

📌 Padrão percebido

${memory.pattern}

━━━━━━━━━━━━━━━━━━

🧠 Minha intuição gerencial

${memory.interpretation}

━━━━━━━━━━━━━━━━━━

📊 Histórico recente

Melhoras:
${memory.improvementCount}

Pioras:
${memory.worseningCount}

━━━━━━━━━━━━━━━━━━

🎯 O que isso significa

A próxima decisão deve considerar não apenas os números atuais, mas também a direção que a operação vem seguindo.
`.trim();
};
  
const buildDynamicExecutiveMemoryAnswer = async (question, ctx, previousCtx) => {
  const lower = normalizeText(question);

  if (
    !lower.includes('o que mudou') &&
    !lower.includes('mudou desde') &&
    !lower.includes('minha situacao melhorou') &&
    !lower.includes('minha situação melhorou') &&
    !lower.includes('a operacao evoluiu') &&
    !lower.includes('a operação evoluiu') &&
    !lower.includes('estou melhorando') &&
    !lower.includes('estou piorando')
  ) {
    return null;
  }

  const profile = await buildDataReliabilityProfile(ctx);

  const incomeVariation = previousCtx
    ? calculateVariation(ctx.totalIncome, previousCtx.totalIncome)
    : null;

  const expenseVariation = previousCtx
    ? calculateVariation(ctx.totalExpenses, previousCtx.totalExpenses)
    : null;

 const balanceDifference = previousCtx
  ? Number(ctx.balance || 0) - Number(previousCtx.balance || 0)
  : null;

  const signals = [];

  if (incomeVariation !== null) {
    signals.push(
      `Entradas: ${incomeVariation.toFixed(1)}% em relação ao período anterior.`
    );
  }

  if (expenseVariation !== null) {
    signals.push(
      `Saídas: ${expenseVariation.toFixed(1)}% em relação ao período anterior.`
    );
  }

  if (balanceDifference !== null) {
  const resultSignal =
    balanceDifference >= 0
      ? `Resultado melhorou ${formatCurrency(balanceDifference)} em relação ao período anterior.`
      : `Resultado piorou ${formatCurrency(Math.abs(balanceDifference))} em relação ao período anterior.`;

  signals.push(resultSignal);
}

  let diagnosis =
    'Ainda preciso de mais base comparativa para afirmar uma evolução clara.';

  if (
    incomeVariation !== null &&
    expenseVariation !== null
  ) {
    if (
      incomeVariation > 0 &&
      expenseVariation <= incomeVariation &&
      ctx.balance >= previousCtx.balance
    ) {
      diagnosis =
        'A operação mostra sinais de evolução: as entradas melhoraram e as despesas não cresceram acima da receita.';
    } else if (
      expenseVariation > incomeVariation ||
      ctx.balance < previousCtx.balance
    ) {
      diagnosis =
        'A operação exige atenção: as despesas ou o resultado estão piorando em relação ao período anterior.';
    } else {
      diagnosis =
        'A operação está em comportamento misto, com sinais que precisam ser acompanhados nos próximos lançamentos.';
    }
  }

if (previousCtx) {
  if (ctx.balance < previousCtx.balance) {
    await registerExecutiveMemoryEvent({
      type: 'cash_pressure',
      severity: ctx.balance < 0 ? 'high' : 'medium',
      periodLabel: ctx.periodLabel,
      month: ctx.month,
      year: ctx.year,
      title: `Piora de caixa em ${ctx.periodLabel}`,
      summary: `O resultado piorou ${formatCurrency(Math.abs(ctx.balance - previousCtx.balance))} em relação ao período anterior.`,
      metric: 'balance',
      currentValue: ctx.balance,
      previousValue: previousCtx.balance,
      variation: ctx.balance - previousCtx.balance,
      source: 'Entry',
    });
  }

  if (ctx.balance > previousCtx.balance) {
    await registerExecutiveMemoryEvent({
      type: 'cash_recovery',
      severity: 'medium',
      periodLabel: ctx.periodLabel,
      month: ctx.month,
      year: ctx.year,
      title: `Melhora de caixa em ${ctx.periodLabel}`,
      summary: `O resultado melhorou ${formatCurrency(ctx.balance - previousCtx.balance)} em relação ao período anterior.`,
      metric: 'balance',
      currentValue: ctx.balance,
      previousValue: previousCtx.balance,
      variation: ctx.balance - previousCtx.balance,
      source: 'Entry',
    });
  }
}

  const recentMemoryText =
  await buildRecentExecutiveMemoryText();
  
  return `
🧠 MEMÓRIA EXECUTIVA DINÂMICA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📊 O que mudou

${
  signals.length
    ? signals.map((item) => `• ${item}`).join('\n')
    : 'Ainda não há comparação suficiente com o período anterior.'
}

━━━━━━━━━━━━━━━━━━

📌 Leitura atual

Entradas:
${formatCurrency(ctx.totalIncome)}

Saídas:
${formatCurrency(ctx.totalExpenses)}

Resultado:
${formatCurrency(ctx.balance)}

Contas pendentes:
${formatCurrency(ctx.pendingPayable)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${diagnosis}

━━━━━━━━━━━━━━━━━━

🔎 Confiabilidade da leitura

${profile.level}

${
  profile.notes.length
    ? profile.notes.map((item) => `• ${item}`).join('\n')
    : 'A base atual permite uma leitura consistente.'
}

━━━━━━━━━━━━━━━━━━

🧠 Eventos recentes da memória evolutiva

${recentMemoryText}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Continue lançando os dados diariamente. A cada novo lançamento, minha leitura pode mudar, porque a memória executiva deve acompanhar a base viva da Bebcom e não repetir conclusões antigas.
`.trim();
};


const buildOperationalAnalyticsAnswer = async (
  question,
  ctx,
  previousCtx
) => {
    const lower = normalizeText(question);

    // CP-005.2 — Encaminhar ranking de contas em aberto
    // para a rotina específica de contas a pagar.
    if (
        lower.includes('fornecedor') &&
        lower.includes('contas a pagar')
    ) {
        return null;
    }

  const wantsIncome =
    lower.includes('recebi') ||
    lower.includes('receita') ||
    lower.includes('faturamento') ||
    lower.includes('entrada') ||
    lower.includes('venda');

  const wantsExpense =
  lower.includes('gastei') ||
  lower.includes('gasto') ||
  lower.includes('despesa') ||
  lower.includes('paguei') ||
  lower.includes('pago') ||
  lower.includes('saida');

  const wantsTotal =
    lower.includes('quanto') ||
    lower.includes('total') ||
    lower.includes('somar') ||
    lower.includes('soma');

  if (
  lower.includes('resultado') &&
  lower.includes('saudavel')
) {
  const margin =
    ctx.totalIncome > 0
      ? (ctx.balance / ctx.totalIncome) * 100
      : 0;

  const status =
    ctx.balance >= 0
      ? '🟢 Saudável'
      : margin > -10
        ? '🟡 Atenção'
        : '🔴 Não saudável';

  return `
🏥 SAÚDE DO RESULTADO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Entradas
${formatCurrency(ctx.totalIncome)}

Saídas
${formatCurrency(ctx.totalExpenses)}

Resultado
${formatCurrency(ctx.balance)}

Margem do período
${margin.toFixed(1)}%

Classificação
${status}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${ctx.balance >= 0
  ? 'O período está gerando caixa e apresenta resultado positivo.'
  : 'O período está consumindo caixa. As saídas superaram as entradas.'}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

${ctx.balance >= 0
  ? 'Mantenha controle de compras e use a folga para proteger próximos vencimentos.'
  : 'Evite novas despesas, revise compras e priorize recuperação de caixa antes de ampliar compromissos.'}
`.trim();
}

  if (
  lower.includes('caixa suporta') ||
  lower.includes('suporta novas compras') ||
  lower.includes('posso comprar') ||
  lower.includes('comprar mais mercadoria')
) {
  const purchases = ctx.expenseCategories?.find(
    (item) => item.category === 'compras_mercadorias'
  );

  const purchaseShare =
    purchases && ctx.totalIncome > 0
      ? (purchases.amount / ctx.totalIncome) * 100
      : 0;

  const canBuy =
    ctx.balance > 0 &&
    ctx.pendingPayable < ctx.totalIncome &&
    purchaseShare < 60;

  return `
🛒 CAPACIDADE PARA NOVAS COMPRAS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Resultado atual
${formatCurrency(ctx.balance)}

Contas pendentes
${formatCurrency(ctx.pendingPayable)}

Compras de mercadorias
${purchases ? formatCurrency(purchases.amount) : 'Não identificado'}

Peso das compras sobre entradas
${purchaseShare.toFixed(1)}%

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${canBuy
  ? 'O caixa possui alguma capacidade para compras, desde que sejam reposições estratégicas e de alto giro.'
  : 'Eu não ampliaria compras neste momento. O caixa está pressionado ou as compras já representam peso elevado.'}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

${canBuy
  ? 'Compre apenas itens essenciais, de giro rápido e com margem clara.'
  : 'Priorize vender estoque, negociar vencimentos e preservar caixa antes de assumir novas compras.'}
`.trim();
}

  if (
  lower.includes('quem merece renegociacao') ||
  lower.includes('fornecedores para negociar') ||
  lower.includes('quem devo renegociar')
) {
  const purchaseEntries = (ctx.entries || []).filter(
  (entry) =>
    entry.type === 'expense' &&
    entry.category === 'compras_mercadorias'
);

const suppliers = groupEntriesByField(
  purchaseEntries,
  'expense',
  'description'
).slice(0, 5);

  const list = suppliers
  .map((item, index) => {
    const share = getSharePercent(item.amount, ctx.totalExpenses);

    let reason = 'Concentração financeira relevante no período.';

    if (index === 0) {
      reason = 'Maior concentração financeira entre fornecedores/descrições.';
    } else if (item.count >= 3) {
      reason = 'Recorrência elevada de lançamentos no período.';
    }

    return `${index + 1}. ${item.name}
Valor: ${formatCurrency(item.amount)}
Participação nas saídas: ${share}%
Lançamentos: ${item.count}
Motivo: ${reason}`;
  })
  .join('\n\n');

  return `
🏦 FORNECEDORES DE MERCADORIAS PARA RENEGOCIAÇÃO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

${list || 'Não encontrei fornecedores suficientes para análise.'}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Considerei como fornecedor apenas lançamentos de despesa classificados na categoria "compras_mercadorias".

Assim, funcionários, faturas, taxas, empréstimos e outras despesas não entram nesta análise.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Comece negociando prazo, frequência de compra, bonificação ou condição comercial com os maiores impactos antes de cortar itens importantes do mix.
`.trim();
}

  if (
  lower.includes('despesas merecem revisao') ||
  lower.includes('despesas merecem revisão') ||
  lower.includes('quais despesas revisar') ||
  lower.includes('despesas para revisar')
) {
  const expenses = (ctx.expensesByDescription || [])
    .filter((item) => item.amount > 0)
    .slice(0, 5);

  const list = expenses
    .map((item, index) => {
      const share = getSharePercent(item.amount, ctx.totalExpenses);

      return `${index + 1}. ${item.name}
Valor: ${formatCurrency(item.amount)}
Participação nas saídas: ${share}%
Lançamentos: ${item.count}`;
    })
    .join('\n\n');

  return `
🔎 DESPESAS QUE MERECEM REVISÃO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

${list || 'Não encontrei despesas suficientes para análise.'}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Aqui considero todas as despesas, não apenas fornecedores de mercadorias.

Essa visão ajuda a separar negociação comercial de revisão de custos operacionais.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Revise primeiro despesas recorrentes, custos financeiros, folha, taxas e gastos que não estejam gerando retorno direto para a operação.
`.trim();
}

  if (
  lower.includes('canal mais cresceu') ||
  lower.includes('canal que mais cresceu')
) {

      const comparableResults = getGrowthRanking(
          ctx.incomeByChannel,
          previousCtx?.incomeByChannel
      );

      if (!comparableResults.length) {
          return 'Não encontrei base suficiente para comparar canais com o período anterior.';
      }

      const results = comparableResults.filter(
          (item) => item.variation > 0
      );

results.sort((a, b) => b.variation - a.variation);

const winner = results[0];

  if (!winner) {
      return 'Nenhum dos canais com base comparável apresentou crescimento em relação ao período anterior.';
  }

  return buildSimpleEvolutionAnswer({
    title: '📈 CANAL QUE MAIS CRESCEU',
    name: winner.name,
    current: winner.current,
    previous: winner.previous,
    currentLabel: ctx.periodLabel,
    previousLabel: previousCtx?.periodLabel || 'Período anterior',
    variation: winner.variation,
    analysis: 'Esse foi o canal com maior crescimento proporcional em relação ao período anterior.',
    recommendation: 'Verifique se esse crescimento também preserva margem, recorrência e qualidade do caixa.',
  });
}

if (
  lower.includes('canal mais caiu') ||
  lower.includes('canal que mais caiu')
) {

    const comparableResults = getGrowthRanking(
        ctx.incomeByChannel,
        previousCtx?.incomeByChannel
    );

    if (!comparableResults.length) {
        return 'Não encontrei base suficiente para comparar canais com o período anterior.';
    }

    const results = comparableResults.filter(
        (item) => item.variation < 0
    );

    results.sort((a, b) => a.variation - b.variation);

    const winner = results[0];

    if (!winner) {
        return 'Nenhum dos canais com base comparável apresentou queda em relação ao período anterior.';
    }


  return buildSimpleEvolutionAnswer({
    title: '📉 CANAL QUE MAIS CAIU',
    name: winner.name,
    current: winner.current,
    previous: winner.previous,
    currentLabel: ctx.periodLabel,
    previousLabel: previousCtx?.periodLabel || 'Período anterior',
    variation: winner.variation,
    analysis: 'Esse foi o canal com maior queda proporcional em relação ao período anterior.',
    recommendation: 'Investigue se a queda veio de preço, demanda, divulgação, concorrência ou comportamento do cliente.',
  });
}

  if (
  lower.includes('loja fisica esta crescendo') ||
  lower.includes('loja fisica cresceu') 
) {
  const currentAmount =
    getItemAmountByName(ctx.incomeByChannel, 'loja_fisica');

  const previousAmount =
    getItemAmountByName(previousCtx?.incomeByChannel, 'loja_fisica');

  return buildEvolutionLineAnswer({
    title: '🏪 EVOLUÇÃO DA LOJA FÍSICA',
    label: 'Canal loja física',
    currentAmount,
    previousAmount,
    currentLabel: ctx.periodLabel,
    previousLabel: previousCtx?.periodLabel || 'Período anterior',
  });
}

  if (
  lower.includes('ticket atual preocupa') ||
  lower.includes('ticket preocupa') ||
  lower.includes('ticket esta ajudando') ||
  lower.includes('ticket está ajudando') ||
  lower.includes('ticket esta atrapalhando') 
) {
  const ticket = ctx.managementReport?.averageTicket || 0;
  const previousTicket = previousCtx?.managementReport?.averageTicket || 0;
  const variation = calculateVariation(ticket, previousTicket);

  const status =
    ticket >= 22
      ? '🟢 Saudável'
      : ticket >= 20
        ? '🟡 Atenção'
        : '🔴 Crítico';

  return `
🎯 LEITURA EXECUTIVA DO TICKET — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Ticket atual
${formatCurrency(ticket)}

Ticket anterior
${formatCurrency(previousTicket)}

Variação
${variation === null ? 'Sem base anterior' : `${variation.toFixed(1)}%`}

Classificação
${status}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${ticket >= 20
  ? 'O ticket não é o principal problema isolado, mas ainda pode ajudar mais na recuperação do caixa.'
  : 'O ticket merece atenção porque está baixo para sustentar margem e geração de caixa.'}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Trabalhe combos, adicionais e produtos de maior margem para elevar o valor médio sem depender apenas de mais fluxo.
`.trim();
}

  if (
  lower.includes('vendendo para mais clientes') ||
  lower.includes('mais clientes') ||
  lower.includes('mesmos clientes') ||
  lower.includes('atraindo mais clientes') ||
  lower.includes('volume de vendas preocupa')
) {
  const currentTickets = ctx.managementReport?.totalTickets || 0;
  const previousTickets = previousCtx?.managementReport?.totalTickets || 0;

  const currentTicketAvg = ctx.managementReport?.averageTicket || 0;
  const previousTicketAvg = previousCtx?.managementReport?.averageTicket || 0;

  const ticketVar = calculateVariation(currentTicketAvg, previousTicketAvg);
  const volumeVar = calculateVariation(currentTickets, previousTickets);

  return `
👥 CLIENTES, VOLUME E TICKET — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Comandas atuais
${currentTickets}

Comandas anteriores
${previousTickets}

Variação de volume
${volumeVar === null ? 'Sem base anterior' : `${volumeVar.toFixed(1)}%`}

Ticket atual
${formatCurrency(currentTicketAvg)}

Ticket anterior
${formatCurrency(previousTicketAvg)}

Variação do ticket
${ticketVar === null ? 'Sem base anterior' : `${ticketVar.toFixed(1)}%`}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${
  volumeVar !== null &&
  ticketVar !== null &&
  volumeVar < ticketVar
    ? 'O ponto mais sensível está no volume de vendas/clientes, não apenas no ticket médio.'
    : 'O comportamento exige acompanhamento conjunto de fluxo de clientes e valor médio por compra.'
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Se o volume caiu mais que o ticket, foque em fluxo, divulgação, recorrência e canais de venda. Se o ticket caiu mais, foque em combos e adicionais.
`.trim();
}

  if (
  lower.includes('despesa mais cresceu') ||
  lower.includes('despesas mais cresceram')
) {

      const comparableResults = getGrowthRanking(
          ctx.expenseCategories,
          previousCtx?.expenseCategories,
          'category'
      );

      if (!comparableResults.length) {
          return 'Não encontrei base suficiente para comparar despesas com o período anterior.';
      }

      const results = comparableResults.filter(
          (item) => item.variation > 0
      );

      results.sort((a, b) => b.variation - a.variation);

      const winner = results[0];

      if (!winner) {
          return 'Nenhuma das despesas com base comparável apresentou crescimento em relação ao período anterior.';
      }

  return buildSimpleEvolutionAnswer({
    title: '📈 DESPESA QUE MAIS CRESCEU',
    name: winner.name,
    current: winner.current,
    previous: winner.previous,
    currentLabel: ctx.periodLabel,
    previousLabel: previousCtx?.periodLabel || 'Período anterior',
    variation: winner.variation,
    analysis: 'Essa foi a despesa com maior crescimento proporcional no período.',
    recommendation: 'Verifique se esse aumento era planejado, recorrente ou pontual. Se for recorrente, merece ação imediata.',
  });
}

if (
  lower.includes('despesa mais caiu') ||
  lower.includes('despesas mais cairam') ||
  lower.includes('despesas mais caíram')
) {

    const comparableResults = getGrowthRanking(
        ctx.expenseCategories,
        previousCtx?.expenseCategories,
        'category'
    );

    if (!comparableResults.length) {
        return 'Não encontrei base suficiente para comparar despesas com o período anterior.';
    }

    const results = comparableResults.filter(
        (item) => item.variation < 0
    );

    results.sort((a, b) => a.variation - b.variation);

    const winner = results[0];

    if (!winner) {
        return 'Nenhuma das despesas com base comparável apresentou queda em relação ao período anterior.';
    }

  return buildSimpleEvolutionAnswer({
    title: '📉 DESPESA QUE MAIS CAIU',
    name: winner.name,
    current: winner.current,
    previous: winner.previous,
    currentLabel: ctx.periodLabel,
    previousLabel: previousCtx?.periodLabel || 'Período anterior',
    variation: winner.variation,
    analysis: 'Essa foi a despesa com maior redução proporcional no período.',
    recommendation: 'Confirme se a queda é economia real ou apenas adiamento de pagamento.',
  });
}

  if (
  lower.includes('caixa esta melhor') ||
  lower.includes('caixa melhor ou pior') ||
  lower.includes('situacao financeira melhorou') ||
  lower.includes('melhorou ou piorou')
) {
  const variation = calculateVariation(
    ctx.balance,
    previousCtx?.balance || 0
  );

  return `
📊 COMPARAÇÃO DE CAIXA

━━━━━━━━━━━━━━━━━━

${ctx.periodLabel}
${formatCurrency(ctx.balance)}

${previousCtx?.periodLabel || 'Período anterior'}
${formatCurrency(previousCtx?.balance || 0)}

Variação
${variation === null ? 'Sem base anterior' : `${variation.toFixed(1)}%`}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${
  ctx.balance >= (previousCtx?.balance || 0)
    ? 'A situação de caixa melhorou em relação ao período anterior.'
    : 'A situação de caixa piorou em relação ao período anterior.'
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Use essa comparação para decidir se o foco deve ser crescimento, contenção ou recuperação de caixa.
`.trim();
}

  // V11.4.97.1 — CATEGORIA QUE MAIS PRESSIONA
if (
  lower.includes('categoria mais pesa') ||
  lower.includes('categoria mais consome') ||
  lower.includes('maior despesa') ||
  lower.includes('maior categoria') ||
  lower.includes('categorias mais pesaram')||
  lower.includes('despesa mais consome') ||
  lower.includes('despesa que mais consome') ||
  lower.includes('qual despesa mais consome') 
) {
  const topCategory = ctx.expenseCategories?.[0];

  if (!topCategory) {
    return 'Não encontrei categorias de despesas suficientes para essa análise.';
  }

  return `
🏆 CATEGORIA QUE MAIS PRESSIONA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Categoria
${topCategory.category}

💰 Valor
${formatCurrency(topCategory.amount)}

📊 Participação nas saídas
${getSharePercent(topCategory.amount, ctx.totalExpenses)}%

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Essa é a categoria que mais consumiu recursos no período analisado.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Comece por essa categoria antes de tentar cortar pequenas despesas, porque ela tende a gerar o maior impacto no caixa.
`.trim();
}

  if (
  lower.includes('categoria mais cresceu')
) {

  const growths = [];

  ctx.expenseCategories.forEach((current) => {

    const previous =
      previousCtx?.expenseCategories?.find(
        item =>
          item.category === current.category
      );

    const variation =
      calculateVariation(
        current.amount,
        previous?.amount || 0
      );

    if (variation !== null) {
      growths.push({
        category: current.category,
        variation,
        current: current.amount,
      });
    }
  });

  growths.sort(
    (a, b) => b.variation - a.variation
  );

  const winner = growths[0];
  if (!winner) {
  return 'Não encontrei base suficiente para comparar categorias com o período anterior.';
}

  return `
📈 CATEGORIA QUE MAIS CRESCEU

━━━━━━━━━━━━━━━━━━

Categoria
${winner.category}

📊 Crescimento
${winner.variation.toFixed(1)}%

💰 Valor atual
${formatCurrency(winner.current)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Essa foi a categoria com maior crescimento em relação ao mês anterior.
`.trim();
}

  if (
  lower.includes('categoria mais caiu')
) {

  const growths = [];

  ctx.expenseCategories.forEach((current) => {

    const previous =
      previousCtx?.expenseCategories?.find(
        item =>
          item.category === current.category
      );

    const variation =
      calculateVariation(
        current.amount,
        previous?.amount || 0
      );

    if (variation !== null) {
      growths.push({
        category: current.category,
        variation,
        current: current.amount,
      });
    }
  });

 growths.sort(
  (a, b) => a.variation - b.variation
);

  const winner = growths[0];
  if (!winner) {
  return 'Não encontrei base suficiente para comparar categorias com o período anterior.';
}

return `
📉 CATEGORIA QUE MAIS CAIU

━━━━━━━━━━━━━━━━━━

Categoria
${winner.category}

📊 Variação
${winner.variation.toFixed(1)}%

💰 Valor atual
${formatCurrency(winner.current)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Essa foi a categoria com maior queda em relação ao período anterior.
`.trim();
}
  
  // V11.4.97.3 — COMPRAS ESTÃO AUMENTANDO?
if (
  lower.includes('compras estao aumentando') ||
  lower.includes('compras cresceram') ||
  lower.includes('compras aumentaram')
) {
  const currentAmount =
    ctx.expenseCategories?.find(
      (item) => item.category === 'compras_mercadorias'
    )?.amount || 0;

  const previousAmount =
    previousCtx?.expenseCategories?.find(
      (item) => item.category === 'compras_mercadorias'
    )?.amount || 0;

  return buildEvolutionLineAnswer({
    title: '📦 EVOLUÇÃO DAS COMPRAS DE MERCADORIAS',
    label: 'Compras de mercadorias',
    currentAmount,
    previousAmount,
    currentLabel: ctx.periodLabel,
    previousLabel: previousCtx?.periodLabel || 'Período anterior',
  });
}

// V11.4.97.3 — FUNCIONÁRIOS ESTÃO PESANDO MAIS?
if (
  lower.includes('funcionarios estao pesando') ||
  lower.includes('funcionários estao pesando') ||
  lower.includes('funcionarios pesando mais') ||
  lower.includes('funcionários pesando mais')
) {
  const currentAmount =
    ctx.expenseCategories?.find(
      (item) => item.category === 'funcionarios'
    )?.amount || 0;

  const previousAmount =
    previousCtx?.expenseCategories?.find(
      (item) => item.category === 'funcionarios'
    )?.amount || 0;

  return buildEvolutionLineAnswer({
    title: '👥 EVOLUÇÃO DE FUNCIONÁRIOS',
    label: 'Funcionários',
    currentAmount,
    previousAmount,
    currentLabel: ctx.periodLabel,
    previousLabel: previousCtx?.periodLabel || 'Período anterior',
  });
}

// V11.4.97.3 — PIX ESTÁ CRESCENDO?
if (
  lower.includes('pix esta crescendo') ||
  lower.includes('pix cresceu') ||
  lower.includes('pix aumentando')
) {
  const currentAmount =
    getItemAmountByName(ctx.incomeByPaymentMethod, 'pix');

  const previousAmount =
    getItemAmountByName(previousCtx?.incomeByPaymentMethod, 'pix');

  return buildEvolutionLineAnswer({
    title: '💳 EVOLUÇÃO DO PIX',
    label: 'Recebimentos em PIX',
    currentAmount,
    previousAmount,
    currentLabel: ctx.periodLabel,
    previousLabel: previousCtx?.periodLabel || 'Período anterior',
  });
}

// V11.4.97.3 — IFOOD ESTÁ CRESCENDO?
if (
  lower.includes('ifood esta crescendo') ||
  lower.includes('ifood cresceu') ||
  lower.includes('ifood aumentando')
) {
  const currentAmount =
    getItemAmountByName(ctx.incomeByChannel, 'ifood');

  const previousAmount =
    getItemAmountByName(previousCtx?.incomeByChannel, 'ifood');

  return buildEvolutionLineAnswer({
    title: '🛒 EVOLUÇÃO DO IFOOD',
    label: 'Canal iFood',
    currentAmount,
    previousAmount,
    currentLabel: ctx.periodLabel,
    previousLabel: previousCtx?.periodLabel || 'Período anterior',
  });
}

  

  // V11.4.97.1 — FORNECEDOR QUE MAIS CONSOME CAIXA
if (
  lower.includes('fornecedor mais consome') ||
  lower.includes('fornecedor mais consumiu') ||
  lower.includes('maior fornecedor') ||
  lower.includes('quem mais recebeu') ||
  lower.includes('fornecedor que mais pesa')
) {
  const topSupplier = getTopItem(ctx.expensesByDescription);

  if (!topSupplier) {
    return 'Não encontrei fornecedores suficientes para essa análise.';
  }

  return `
🏦 FORNECEDOR QUE MAIS CONSUMIU CAIXA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Descrição/Fornecedor
${topSupplier.name}

💰 Valor
${formatCurrency(topSupplier.amount)}

📋 Lançamentos
${topSupplier.count}

📊 Participação nas saídas
${getSharePercent(topSupplier.amount, ctx.totalExpenses)}%

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse fornecedor concentra a maior saída financeira registrada no período.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Revise prazo, frequência de compra, necessidade real de reposição e possibilidade de negociação.
`.trim();
}

  // V11.4.97.3 — FORNECEDOR MAIS CRESCEU / CAIU
if (
  lower.includes('fornecedor mais cresceu') ||
  lower.includes('fornecedor mais caiu')
) {
  const results = [];

  (ctx.expensesByDescription || []).forEach((current) => {
    const previousAmount =
      getItemAmountByName(
        previousCtx?.expensesByDescription,
        current.name
      );

    const variation =
      calculateVariation(
        current.amount,
        previousAmount
      );

    if (variation !== null) {
      results.push({
        name: current.name,
        current: current.amount,
        previous: previousAmount,
        variation,
      });
    }
  });

  if (!results.length) {
    return 'Não encontrei base suficiente para comparar fornecedores com o período anterior.';
  }

  const isDecline =
    lower.includes('caiu');

  results.sort((a, b) =>
    isDecline
      ? a.variation - b.variation
      : b.variation - a.variation
  );

  const winner = results[0];

  return `
${isDecline ? '📉 FORNECEDOR QUE MAIS CAIU' : '📈 FORNECEDOR QUE MAIS CRESCEU'}

━━━━━━━━━━━━━━━━━━

Fornecedor/Descrição
${winner.name}

${ctx.periodLabel}: ${formatCurrency(winner.current)}
${previousCtx?.periodLabel || 'Período anterior'}: ${formatCurrency(winner.previous)}

📊 Variação
${winner.variation.toFixed(1)}%

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse foi o fornecedor/descrição com maior ${isDecline ? 'queda' : 'crescimento'} em relação ao período anterior.
`.trim();
}

  // V11.4.97.1 — CANAL QUE MAIS VENDE
if (
  lower.includes('canal vende mais') ||
  lower.includes('canal que mais vende') ||
  lower.includes('canal mais vendeu') ||
  lower.includes('quem vende mais') ||
  lower.includes('maior canal de venda')
) {
  const topChannel = getTopItem(ctx.incomeByChannel);

  if (!topChannel) {
    return 'Não encontrei canais de venda suficientes para essa análise.';
  }

  return `
🛒 CANAL QUE MAIS VENDE — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Canal
${topChannel.name}

💰 Faturamento
${formatCurrency(topChannel.amount)}

📋 Lançamentos
${topChannel.count}

📊 Participação nas entradas
${getSharePercent(topChannel.amount, ctx.totalIncome)}%

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse foi o canal com maior volume financeiro de entradas no período.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Fortaleça esse canal, mas observe se ele também preserva margem e recorrência.
`.trim();
}

  // V11.4.97.1 — FORMA DE PAGAMENTO DOMINANTE
if (
  lower.includes('forma de pagamento domina') ||
  lower.includes('forma de pagamento dominante') ||
  lower.includes('recebo mais em') ||
  lower.includes('pagamento mais usado') ||
  lower.includes('maior forma de pagamento')
) {
  const topPayment = getTopItem(ctx.incomeByPaymentMethod);

  if (!topPayment) {
    return 'Não encontrei formas de pagamento suficientes para essa análise.';
  }

  return `
💳 FORMA DE PAGAMENTO DOMINANTE — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Forma de pagamento
${topPayment.name}

💰 Total recebido
${formatCurrency(topPayment.amount)}

📋 Lançamentos
${topPayment.count}

📊 Participação nas entradas
${getSharePercent(topPayment.amount, ctx.totalIncome)}%

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Essa foi a forma de pagamento mais representativa no faturamento registrado.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Acompanhe taxas, prazos de recebimento e impacto no caixa real.
`.trim();
}

  // V11.4.97.2 — O QUE MAIS PRESSIONA O CAIXA
if (
  lower.includes('o que mais pressiona meu caixa') ||
  lower.includes('maior pressao do caixa') ||
  lower.includes('o que pressiona o caixa')
) {
  const topCategory = ctx.expenseCategories?.[0];

  if (!topCategory) {
    return 'Não encontrei despesas suficientes para identificar a pressão principal do caixa.';
  }

  return `
🚨 PRINCIPAL PRESSÃO DO CAIXA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Categoria principal
${topCategory.category}

💰 Valor
${formatCurrency(topCategory.amount)}

📊 Peso nas saídas
${getSharePercent(topCategory.amount, ctx.totalExpenses)}%

━━━━━━━━━━━━━━━━━━

📌 Situação do período

Entradas: ${formatCurrency(ctx.totalIncome)}
Saídas: ${formatCurrency(ctx.totalExpenses)}
Resultado: ${formatCurrency(ctx.balance)}
Contas pendentes: ${formatCurrency(ctx.pendingPayable)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Hoje a maior pressão do caixa está concentrada nessa categoria.

Pela memória da Bebcom, o ponto de atenção não é apenas vender, mas transformar venda em caixa saudável.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Ataque primeiro essa categoria e acompanhe se ela está gerando giro real ou apenas aumentando pressão financeira.
`.trim();
}

  // V11.4.97.2 — ONDE ESTOU PERDENDO DINHEIRO
if (
  lower.includes('onde estou perdendo dinheiro') ||
  lower.includes('onde perco dinheiro') ||
  lower.includes('onde a operação perde dinheiro') ||
  lower.includes('onde a operacao perde dinheiro')
) {
  const topCategory = ctx.expenseCategories?.[0];

  return `
🔎 ONDE A OPERAÇÃO ESTÁ PERDENDO FORÇA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📊 Resultado do período
${formatCurrency(ctx.balance)}

💸 Maior grupo de saída
${topCategory ? `${topCategory.category} — ${formatCurrency(topCategory.amount)}` : 'Não identificado'}

💰 Contas pendentes
${formatCurrency(ctx.pendingPayable)}

🎯 Ticket médio
${formatCurrency(ctx.managementReport?.averageTicket || 0)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

A perda de força não está necessariamente apenas nas vendas.

Ela pode estar na combinação entre compras, despesas, contas pendentes, margem e giro de estoque.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Procure primeiro onde há maior saída recorrente e compare com o retorno real em vendas, margem e giro.
`.trim();
}

  // V11.4.97.2 — PRIMEIRA AÇÃO EXECUTIVA
if (
  lower.includes('qual seria minha primeira ação') ||
  lower.includes('qual seria minha primeira acao') ||
  lower.includes('o que faço primeiro') ||
  lower.includes('o que faco primeiro') ||
  lower.includes('primeira ação') ||
  lower.includes('primeira acao')
) {
  const topCategory = ctx.expenseCategories?.[0];

  let firstAction =
    'Organizar caixa, revisar compras e acompanhar vencimentos.';

  if (ctx.pendingPayable > ctx.totalIncome) {
    firstAction =
      'Mapear contas a pagar, priorizar vencimentos críticos e negociar prazos antes de assumir novas compras.';
  } else if (ctx.balance < 0) {
    firstAction =
      'Conter novas despesas e entender por que as saídas superaram as entradas.';
  } else if (topCategory?.category === 'compras_mercadorias') {
    firstAction =
      'Revisar compras de mercadorias e confirmar se o estoque comprado está realmente virando venda.';
  }

  return `
🎯 PRIMEIRA AÇÃO EXECUTIVA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Minha primeira ação seria:

${firstAction}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

A Bebcom historicamente melhora quando Rodrigo começa pela operação: caixa, compras, estoque, vencimentos e giro.

━━━━━━━━━━━━━━━━━━

✅ Próximo passo prático

Hoje eu separaria:

1. contas urgentes;
2. compras indispensáveis;
3. produtos parados;
4. fornecedores negociáveis;
5. ações rápidas para gerar caixa.
`.trim();
}

  // V11.4.97.2 — SE EU FOSSE O RODRIGO
if (
  lower.includes('se fosse o rodrigo') ||
  lower.includes('o que eu faria como rodrigo') ||
  lower.includes('o que voce faria se fosse o rodrigo')
) {
  return `
🧭 VISÃO EXECUTIVA DO RODRIGO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Se eu pensasse com a experiência acumulada da Bebcom, eu faria nesta ordem:

1. Conferir caixa e vencimentos próximos.
2. Revisar compras de mercadorias.
3. Verificar se o estoque está girando.
4. Observar ticket médio e comandas.
5. Negociar fornecedores com maior peso.
6. Evitar decisões que aumentem pressão no caixa.

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

A história da Bebcom mostra que os melhores ajustes vieram de controle operacional, revisão de preços, fornecedores, mix e atendimento — não de decisões impulsivas.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Agir com firmeza, mas sem perder a identidade da Bebcom: preço justo, atendimento forte, produto gelado, variedade e controle.
`.trim();
}

  // V11.4.97.3 — COMPARATIVO EVOLUTIVO

  // CONTAS PAGAS / BOLETOS / PAGAMENTOS REALIZADOS
if (
  (
    lower.includes('contas pagas') ||
    lower.includes('boletos') ||
    lower.includes('pagamentos realizados')
  ) &&
  !extractSupplierPayableName(question)
) {
  const paidEntries = (ctx.entries || []).filter(
    (entry) => entry.type === 'expense'
  );

  const totalPaid = paidEntries.reduce(
    (acc, entry) => acc + Math.abs(Number(entry.amount || 0)),
    0
  );

  return `
💸 PAGAMENTOS REALIZADOS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

💰 Total pago
${formatCurrency(totalPaid)}

📋 Quantidade de lançamentos
${paidEntries.length}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse valor representa o total de pagamentos/despesas já lançados no período analisado.

Se a intenção for contas ainda em aberto, use: "Total de contas a pagar".
`.trim();
}
    // FORMA DE PAGAMENTO — PIX / DINHEIRO / CRÉDITO / DÉBITO
    const paymentTerms = [
        'pix',
        'dinheiro',
        'credito',
        'crédito',
        'debito',
        'débito',
        'cartao',
        'cartão',
    ];

    const paymentTerm = paymentTerms.find((term) =>
        lower.includes(normalizeText(term))
    );

    if (paymentTerm && wantsIncome) {
        const result = sumGroupedItems(
            ctx.incomeByPaymentMethod,
            paymentTerm
        );

        return `
💳 RECEBIMENTOS POR FORMA DE PAGAMENTO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Forma de pagamento
${paymentTerm.toUpperCase()}

💰 Total recebido
${formatCurrency(result.amount)}

📋 Quantidade de lançamentos
${result.count}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse valor representa quanto entrou por essa forma de pagamento no período analisado.
`.trim();
    }

    if (paymentTerm && wantsExpense) {
        const result = sumGroupedItems(
            ctx.expensesByPaymentMethod,
            paymentTerm
        );

        return `
💳 PAGAMENTOS POR FORMA DE PAGAMENTO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Forma de pagamento
${paymentTerm.toUpperCase()}

💰 Total pago
${formatCurrency(result.amount)}

📋 Quantidade de lançamentos
${result.count}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse valor representa quanto saiu por essa forma de pagamento no período analisado.
`.trim();
    }

  // TOTAL DE FATURAMENTO / RECEITA / ENTRADAS
  if (
    wantsTotal &&
    (
      lower.includes('faturamento') ||
      lower.includes('receita') ||
      lower.includes('entrada') ||
      lower.includes('vendas')
    )
  ) {
    return `
📈 TOTAL DE ENTRADAS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

💰 Total recebido
${formatCurrency(ctx.totalIncome)}

📋 Quantidade de lançamentos
${
  (ctx.entries || []).filter(
    (entry) => entry.type === 'income'
  ).length
}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse valor representa o total de entradas registradas no período analisado.
`.trim();
  }

 // TOTAL DE DESPESAS / SAÍDAS / PAGO
if (
  wantsTotal &&
  (
    lower.includes('despesa') ||
    lower.includes('despesas') ||
    lower.includes('saida') ||
    lower.includes('saidas') ||
    lower.includes('pago') ||
    lower.includes('paguei') ||
    lower.includes('gastos')
  )
) {
  return `
💸 TOTAL DE DESPESAS REGISTRADAS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

💰 Total de despesas registradas
${formatCurrency(ctx.totalExpenses)}

📋 Quantidade de lançamentos
${
  (ctx.entries || []).filter(
    (entry) => entry.type === 'expense'
  ).length
}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse valor representa o total de despesas registradas no período analisado, não necessariamente o total de pagamentos efetivamente realizados no caixa.
`.trim();
}


  // CANAL DE VENDA — IFOOD / DELIVERY / LOJA
  const channelTerms = [
    'ifood',
    'delivery',
    'loja',
    'loja fisica',
    'loja física',
    'balcao',
    'balcão',
  ];

  const channelTerm = channelTerms.find((term) =>
    lower.includes(normalizeText(term))
  );

  if (channelTerm && wantsIncome) {
    const result = sumGroupedItems(
      ctx.incomeByChannel,
      channelTerm
    );

    return `
🛒 RECEBIMENTOS POR CANAL — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Canal
${channelTerm.toUpperCase()}

💰 Total recebido
${formatCurrency(result.amount)}

📋 Quantidade de lançamentos
${result.count}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse valor mostra quanto entrou por esse canal de venda no período analisado.
`.trim();
  }

  // MELHOR DIA DE VENDAS
  if (
    (
      lower.includes('melhor dia') ||
      lower.includes('maior dia')
    ) &&
    (
      lower.includes('venda') ||
      lower.includes('faturamento') ||
      lower.includes('receita')
    )
  ) {
    const bestDay = ctx.incomeByDay?.[0];

    if (!bestDay) {
      return `
Não encontrei entradas suficientes para identificar o melhor dia de vendas em ${ctx.periodLabel}.
`.trim();
    }

    return `
🏆 MELHOR DIA DE VENDAS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📅 Dia
${bestDay.name}

💰 Total recebido
${formatCurrency(bestDay.amount)}

📋 Quantidade de lançamentos
${bestDay.count}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse foi o dia com maior volume financeiro registrado em entradas no período analisado.
`.trim();
  }

  // RANKINGS
  if (
    lower.includes('ranking') ||
    /\btop\s+(?:3|5|10)\b/.test(lower) ||
    lower.includes('maiores')
  ) {
      if (lower.includes('fornecedor')) {
          if (!getPurchaseSuppliers(ctx).length) {
              return `Não foram identificados fornecedores válidos nos lançamentos de compras de mercadorias do período: ${ctx.periodLabel}.`;
          }
      return `
🏆 RANKING DE FORNECEDORES — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

${formatRanking(
    getPurchaseSuppliers(ctx),
    /\b(?:tres|3)\b/.test(lower) ? 3 :
        /\b(?:cinco|5)\b/.test(lower) ? 5 :
            10
)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse ranking apresenta os fornecedores com maior volume financeiro de compras de mercadorias registradas no período, independentemente da forma de pagamento.

Os valores não representam necessariamente desembolsos realizados no caixa.

Compras sem identificação válida do fornecedor não integram esta classificação.
`.trim();
    }

    if (
      lower.includes('categoria') ||
      lower.includes('despesa') ||
      lower.includes('gasto')
    ) {

        if (
            ctx.periodLabel === 'Mês passado' &&
            ctx.start instanceof Date &&
            Number.isFinite(ctx.start.getTime())
        ) {
            ctx = {
                ...ctx,
                month: ctx.start.getMonth() + 1,
                year: ctx.start.getFullYear(),
            };
        }

        if (
            !Number.isInteger(ctx.month) ||
            ctx.month < 1 ||
            ctx.month > 12 ||
            !Number.isInteger(ctx.year) ||
            ctx.year < 2000 ||
            ctx.year > 2100
        ) {
            return 'O ranking econômico de categorias está disponível por competência mensal. Informe o mês e o ano desejados.';
        }

        const normalizedQuestion = normalizeText(question);

        const partialPeriodPattern =
            /\bate\s+(?:o\s+)?(?:dia\s+)?\d{1,2}\b|\b(?:de|do)\s+(?:dia\s+)?\d{1,2}\s+(?:a|ao|ate)\s+(?:o\s+)?(?:dia\s+)?\d{1,2}\b|\bentre\s+(?:os\s+)?(?:dias?\s+)?\d{1,2}\s+e\s+(?:o\s+)?(?:dia\s+)?\d{1,2}\b|\b(?:a partir|desde)\s+(?:do\s+|de\s+|o\s+)?(?:dia\s+)?\d{1,2}\b|\bquinzena\b|\bate\s+20\d{2}\b|\bdia\s+\d{1,2}\b|\b(?:ultimos|proximos)\s+\d+\s+dias?\b/;

        if (partialPeriodPattern.test(normalizedQuestion)) {
            return 'O ranking econômico de categorias da DRE está disponível por competência mensal. Para analisar gastos em um intervalo parcial, consulte as saídas do fluxo de caixa realizado.';
        }
        const limiteRanking =
            /\b(?:cinco|5)\b/.test(normalizedQuestion) ? 5 :
                /\b(?:tres|3)\b/.test(normalizedQuestion) ? 3 :
                    10;

        const rankingDRE = await dreService.getTopExpenseCategories(
            ctx.month,
            ctx.year,
            true,
            limiteRanking
        );
        const rankingOriginLabels = {
            snapshot_fechamento: 'Ranking preservado no fechamento mensal',
            registro_auditoria: 'Ranking recuperado do registro de auditoria',
            recalculado_sem_ranking: 'Ranking recalculado — fechamento sem ranking preservado',
            calculo_atual: 'Cálculo atual — sujeito a alterações',
        };

        const rankingOrigin =
            rankingOriginLabels[rankingDRE.origemDados] ||
            'Origem dos dados não identificada';

        const rankingHistoricalWarning =
            rankingDRE.limiteHistorico
                ? `⚠️ Foram solicitadas ${limiteRanking} categorias, mas o registro histórico disponibiliza apenas ${rankingDRE.quantidadeDisponivel}.`
                : '';

        const rankingHistoricalCriteriaWarning =
            ['snapshot_fechamento', 'registro_auditoria'].includes(rankingDRE.origemDados)
                ? 'O ranking histórico preserva os critérios utilizados no fechamento original, que podem diferir dos critérios econômicos atuais.'
                : '';
        const isHistoricalRanking =
            ['snapshot_fechamento', 'registro_auditoria'].includes(
                rankingDRE.origemDados
            );

        const rankingContent = rankingDRE.ranking.length
            ? formatRanking(
                rankingDRE.ranking.map((item) => ({
                    name: getCashExpenseCategoryLabel(item._id),
                    amount: item.total,
                    count: item.count,
                })),
                limiteRanking
            )
            : 'Nenhuma categoria disponível no ranking desta competência.';

        const rankingAnalysis = !rankingDRE.ranking.length
            ? 'Não há categorias disponíveis nesta fonte de dados para estabelecer uma análise de concentração de despesas.'
            : isHistoricalRanking
                ? 'Este ranking representa as categorias registradas no fechamento original da competência.'
                : 'Este ranking apresenta os custos, despesas e deduções classificados na DRE, sem incluir movimentações exclusivamente financeiras.';

        return `
🏆 RANKING DE CATEGORIAS DE DESPESA — ${getMonthLabel(ctx.month, ctx.year)}

📋 Origem: ${rankingOrigin}

━━━━━━━━━━━━━━━━━━

${rankingContent}

${[rankingHistoricalWarning, rankingHistoricalCriteriaWarning].filter(Boolean).join('\n\n')}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${rankingAnalysis}

Os valores apresentados não representam necessariamente desembolsos realizados no fluxo de caixa.
`.trim();
    }
  }

  // BUSCA POR FORNECEDOR / DESCRIÇÃO GENÉRICA
  if (wantsTotal || lower.includes('total de')) {
    const cleaned = lower
      .replace('quanto', '')
      .replace('total de', '')
      .replace('total', '')
      .replace('somar', '')
      .replace('soma', '')
      .replace('recebi de', '')
      .replace('gastei com', '')
      .replace('gasto com', '')
      .replace('paguei para', '')
      .replace('paguei de', '')
      .replace('pago em', '')
      .replace('em junho', '')
      .replace('em maio', '')
      .replace('essa semana', '')
      .replace('nesta semana', '')
      .replace('semana passada', '')
      .replace('mes passado', '')
      .replace('mês passado', '')
      .replace('do mes', '')
      .replace('do mês', '')
      .replace('do ano', '')
      .replace('?', '')
      .trim();

    if (cleaned.length >= 3) {
      const source =
        wantsIncome
          ? ctx.incomeByDescription
          : ctx.expensesByDescription;

      const result = sumGroupedItems(
        source,
        cleaned
      );

      if (result.amount > 0 || result.count > 0) {
        return `
🔎 TOTAL POR DESCRIÇÃO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Busca
${cleaned}

💰 Total
${formatCurrency(result.amount)}

📋 Quantidade de lançamentos
${result.count}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse valor foi encontrado somando lançamentos cuja descrição contém o termo pesquisado.
`.trim();
      }

      const personSource =
        wantsIncome
          ? ctx.incomeByPerson
          : ctx.expensesByPerson;

      const personResult = sumGroupedItems(
        personSource,
        cleaned
      );

      if (personResult.amount > 0 || personResult.count > 0) {
        return `
🔎 TOTAL POR PESSOA/FORNECEDOR — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Busca
${cleaned}

💰 Total
${formatCurrency(personResult.amount)}

📋 Quantidade de lançamentos
${personResult.count}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse valor foi encontrado somando lançamentos vinculados a pessoa/fornecedor correspondente.
`.trim();
      }
    }
  }

  return null;
};

const buildOperationAnswer = (ctx) => {
  const averageTicket = ctx.managementReport?.averageTicket || 0;
  const inventoryPosition = getInventoryEstimatedPosition(ctx);
  const inventoryBalance = getInventoryStockBalance(ctx);

 return `
🧠 PONTOS DE ATENÇÃO OPERACIONAL — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📊 Caixa

Resultado realizado do período
${formatCurrency(ctx.balance)}

${
  ctx.balance < 0
    ? '⚠️ O resultado realizado está negativo no período analisado.'
    : '🟢 O resultado realizado está positivo no período analisado.'
}

━━━━━━━━━━━━━━━━━━

💸 Despesas

Saídas realizadas
${formatCurrency(ctx.totalExpenses)}

━━━━━━━━━━━━━━━━━━

📋 Contas

Contas a pagar pendentes/vencidas
${formatCurrency(ctx.pendingPayable)}

━━━━━━━━━━━━━━━━━━

🎯 Ticket médio

Ticket médio registrado
${formatCurrency(averageTicket)}

${
  averageTicket === 0
    ? '⚠️ O Relatório Gerencial ainda precisa ser alimentado para leitura operacional completa.'
    : '🟢 Esse indicador já permite avaliar qualidade de venda e comportamento de consumo.'
}

━━━━━━━━━━━━━━━━━━

📦 Estoque

Posição estimada do estoque
${formatCurrency(inventoryPosition)}

${buildConsultiveClosing({
  situation:
    'A operação depende do equilíbrio entre caixa, compras, estoque e vendas.',

  recommendation:
    'Acompanhe diariamente caixa, compras e contas a pagar para evitar pressão operacional acumulada.'
})}
`.trim();
};

const buildProfitStatusAnswer = async (ctx, question) => {
    if (
        ctx.periodLabel === 'Mês passado' &&
        ctx.start instanceof Date &&
        Number.isFinite(ctx.start.getTime())
    ) {
        ctx = {
            ...ctx,
            month: ctx.start.getMonth() + 1,
            year: ctx.start.getFullYear(),
        };
    }
    if (
        !Number.isInteger(ctx.month) ||
        ctx.month < 1 ||
        ctx.month > 12 ||
        !Number.isInteger(ctx.year) ||
        ctx.year < 2000 ||
        ctx.year > 2100
    ) {
        return 'Para analisar o lucro ou prejuízo pela DRE, informe o mês e o ano desejados. Para períodos diários ou personalizados, consulte o fluxo de caixa realizado.';
    }

    const normalizedQuestion = normalizeText(question);

    const partialPeriodPattern =
        /\bate\s+(?:o\s+)?(?:dia\s+)?\d{1,2}\b|\b(?:de|do)\s+(?:dia\s+)?\d{1,2}\s+(?:a|ao|ate)\s+(?:o\s+)?(?:dia\s+)?\d{1,2}\b|\bentre\s+(?:os\s+)?(?:dias?\s+)?\d{1,2}\s+e\s+(?:o\s+)?(?:dia\s+)?\d{1,2}\b|\b(?:a partir|desde)\s+(?:do\s+|de\s+|o\s+)?(?:dia\s+)?\d{1,2}\b|\bquinzena\b|\bate\s+20\d{2}\b|\bdia\s+\d{1,2}\b|\b(?:ultimos|proximos)\s+\d+\s+dias?\b/;

    if (
        partialPeriodPattern.test(normalizedQuestion)
    ) {
        return 'A DRE oficial está disponível por competência mensal. Para analisar um intervalo parcial do mês, consulte o fluxo de caixa realizado, que não representa necessariamente o lucro ou prejuízo econômico.';
    }

    const dre = await dreService.calculateDRE(
        ctx.month,
        ctx.year
    );

    if (!dre || !dre.hasEntries) {
        return `Não encontrei lançamentos na DRE de ${getMonthLabel(ctx.month, ctx.year)} suficientes para avaliar o lucro ou prejuízo do período.`;
    }

    const receitaBruta = dre.receitaBruta;
    const totalDespesas = dre.totalDespesas;
    const lucroLiquido = dre.lucroLiquido;

    if (
        !Number.isFinite(receitaBruta) ||
        !Number.isFinite(totalDespesas) ||
        !Number.isFinite(lucroLiquido)
    ) {
        return 'Não foi possível validar os indicadores econômicos da DRE para o período solicitado.';
    }

    const balance = Math.round(lucroLiquido * 100) / 100;

    const status =
        balance > 0
            ? 'LUCRO'
            : balance < 0
                ? 'PREJUÍZO'
                : 'EQUILÍBRIO ECONÔMICO';

    const reading =
        balance > 0
            ? `A Bebcom apresentou lucro líquido de ${formatCurrency(balance)} no período analisado, conforme os indicadores oficiais da DRE.`
            : balance < 0
                ? `A Bebcom apresentou prejuízo líquido de ${formatCurrency(Math.abs(balance))} no período analisado, conforme os indicadores oficiais da DRE.`
                : 'A Bebcom apresentou resultado líquido igual a zero no período analisado, sem lucro ou prejuízo.';

    const recommendation =
        balance > 0
            ? 'Preserve a rentabilidade acompanhando o custo das mercadorias, as despesas operacionais e as despesas financeiras. Avalie separadamente o fluxo de caixa antes de assumir novos compromissos.'
            : balance < 0
                ? 'Investigue os custos das mercadorias, as despesas operacionais e as despesas financeiras para identificar os principais fatores do prejuízo e estabelecer medidas de recuperação.'
                : 'Revise as margens de venda e a estrutura de custos e despesas para transformar o equilíbrio econômico em lucro sustentável.';

    const dreStatus = dre.closed
        ? 'DRE fechada'
        : 'DRE preliminar — sujeita a alterações';

    return `
📊 RESULTADO ECONÔMICO — ${getMonthLabel(ctx.month, ctx.year)}

📋 ${dreStatus}

━━━━━━━━━━━━━━━━━━

💰 Receita bruta
${formatCurrency(receitaBruta)}

💸 Total de custos e despesas, incluindo deduções
${formatCurrency(totalDespesas)}

📈 Resultado líquido
${formatCurrency(balance)}

📍 Situação econômica
${status}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

${reading}

O resultado econômico da DRE não representa necessariamente o saldo disponível em caixa.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

${recommendation}
`.trim();
};

const buildAlertsAnswer = (
  currentCtx,
  previousCtx
) => {

  const alerts =
    buildOperationalAlerts(
      currentCtx,
      previousCtx
    );

  if (!alerts.length) {
    return `
🚨 ALERTAS GERENCIAIS

━━━━━━━━━━━━━━━━━━

🟢 Nenhum alerta crítico identificado.

A operação não apresenta riscos relevantes neste momento.

👉 Próxima ação sugerida

Continue acompanhando caixa, despesas e compras regularmente.
`.trim();
  }

  const list = alerts
    .map((alert, index) => {

      const icon =
        alert.level === 'critical'
          ? '🔴'
          : '🟡';

      return `${index + 1}. ${icon} ${alert.message}`;
    })
    .join('\n\n');

  return `
🚨 ALERTAS GERENCIAIS

━━━━━━━━━━━━━━━━━━

${list}

${buildConsultiveClosing({
  situation:
    'Os alertas representam os principais riscos operacionais e financeiros identificados automaticamente pela IA.',

  recommendation:
    'Comece corrigindo os alertas críticos antes dos alertas de atenção.'
})}
`.trim();
};

const buildExecutiveAdviceAnswer = (
  currentCtx,
  previousCtx
) => {

  const decisions =
    buildExecutiveDecision(currentCtx);

  const recommendations =
    buildStrategicRecommendations(currentCtx);

  const memory =
    buildExecutiveMemory(
      currentCtx,
      previousCtx
    );

  return `
🧠 O QUE EU FARIA NO SEU LUGAR

━━━━━━━━━━━━━━━━━━

📊 Situação atual

Resultado:
${formatCurrency(currentCtx.balance)}

Contas pendentes:
${formatCurrency(currentCtx.pendingPayable)}

━━━━━━━━━━━━━━━━━━

🎯 Minha decisão

${
  decisions.length
    ? decisions.map(item => `• ${item}`).join('\n')
    : 'Nenhuma ação crítica identificada.'
}

━━━━━━━━━━━━━━━━━━

📈 Recomendações estratégicas

${
  recommendations.length
    ? recommendations.map(item => `• ${item}`).join('\n')
    : 'Nenhuma recomendação adicional.'
}

━━━━━━━━━━━━━━━━━━

🧠 Memória operacional

${
  memory.length
    ? memory.map(item => `• ${item}`).join('\n')
    : 'Ainda não existem períodos suficientes para análise evolutiva.'
}

━━━━━━━━━━━━━━━━━━

👉 Minha posição

Hoje eu tomaria decisões focadas em caixa, compras, contas pendentes e geração de margem antes de buscar expansão.
`.trim();
};

const buildRecoveryPlanAnswer = (
  currentCtx,
  operationalScore,
  operationalPriorities,
  strategicRecommendations
) => {
  const topExpense = currentCtx.expenseCategories?.[0];

  const purchases = currentCtx.expenseCategories?.find(
    (item) => item.category === 'compras_mercadorias'
  );

  const purchaseShare =
    purchases && currentCtx.totalIncome > 0
      ? (purchases.amount / currentCtx.totalIncome) * 100
      : 0;

  const decisions = buildExecutiveDecision(currentCtx);

  const sevenDaysActions = [];

  if (currentCtx.balance < 0) {
    sevenDaysActions.push(
      `Preservar caixa imediatamente. O resultado atual está negativo em ${formatCurrency(Math.abs(currentCtx.balance))}.`
    );
  }

  if (purchaseShare > 60) {
    sevenDaysActions.push(
      `Reduzir compras não críticas por 7 dias. Compras representam ${purchaseShare.toFixed(1)}% das entradas.`
    );
  }

  if (currentCtx.pendingPayable > 0) {
    sevenDaysActions.push(
      `Acompanhar vencimentos diariamente. Contas pendentes somam ${formatCurrency(currentCtx.pendingPayable)}.`
    );
  }

  if (topExpense) {
    sevenDaysActions.push(
      `Atacar primeiro o maior grupo de saída: ${topExpense.category}, com ${formatCurrency(topExpense.amount)}.`
    );
  }

  const thirtyDaysActions = [
    'Renegociar prazos com fornecedores de maior peso.',
    'Revisar compras com baixo giro antes de novas reposições.',
    'Aumentar margem com combos, adicionais e produtos complementares.',
    'Separar despesas essenciais das despesas negociáveis.',
  ];

  const ninetyDaysActions = [
    'Construir reserva operacional mínima.',
    'Ajustar estoque ao ritmo real de faturamento.',
    'Criar rotina semanal de análise de caixa, compras e contas a pagar.',
    'Usar o score gerencial como indicador de saúde da operação.',
  ];

  return `
🛠️ PLANO PERSONALIZADO DE RECUPERAÇÃO — ${currentCtx.periodLabel}

━━━━━━━━━━━━━━━━━━

🎯 Objetivo principal

Recuperar equilíbrio de caixa, reduzir pressão financeira e melhorar a geração de margem da operação.

━━━━━━━━━━━━━━━━━━

📊 Diagnóstico rápido

Resultado do período
${formatCurrency(currentCtx.balance)}

Contas pendentes
${formatCurrency(currentCtx.pendingPayable)}

Score gerencial
${operationalScore.score}/100 — ${operationalScore.status}

${
  purchases
    ? `Compras de mercadorias\n${formatCurrency(purchases.amount)} — ${purchaseShare.toFixed(1)}% das entradas`
    : 'Compras de mercadorias\nSem concentração relevante identificada.'
}

━━━━━━━━━━━━━━━━━━

📅 Próximos 7 dias — Ações imediatas

${
  sevenDaysActions.length
    ? sevenDaysActions.map((item) => `• ${item}`).join('\n')
    : '• Manter acompanhamento diário do caixa e evitar novas pressões financeiras.'
}

━━━━━━━━━━━━━━━━━━

📅 Próximos 30 dias — Ajuste operacional

${thirtyDaysActions.map((item) => `• ${item}`).join('\n')}

━━━━━━━━━━━━━━━━━━

📅 Próximos 90 dias — Estabilização

${ninetyDaysActions.map((item) => `• ${item}`).join('\n')}

━━━━━━━━━━━━━━━━━━

🚨 Prioridades identificadas

${
  operationalPriorities.length
    ? operationalPriorities
        .slice(0, 5)
        .map((item) => `• ${item.message}`)
        .join('\n')
    : 'Nenhuma prioridade crítica identificada.'
}

━━━━━━━━━━━━━━━━━━

🧠 Decisão executiva

${
  decisions.length
    ? decisions.map((item) => `• ${item}`).join('\n')
    : 'Nenhuma decisão crítica adicional identificada.'
}

━━━━━━━━━━━━━━━━━━

💡 Minha leitura

${
  operationalScore.score >= 80
    ? 'A operação permite foco em crescimento sustentável, mantendo disciplina financeira.'
    : operationalScore.score >= 60
      ? 'A operação precisa de estabilidade, proteção de caixa e controle mais firme das compras.'
      : 'A operação exige recuperação financeira imediata. O foco deve ser preservar caixa, controlar compras e reduzir pressão de contas pendentes.'
}

━━━━━━━━━━━━━━━━━━

👉 Indicador de sucesso

Voltar o resultado do período para positivo, reduzir contas pendentes e diminuir o peso das compras sobre as entradas.
`.trim();
};

const buildExecutivePriorityAnswer = (ctx) => {
  const priorities = [];

  const purchases =
    ctx.expenseCategories?.find(
      (item) => item.category === 'compras_mercadorias'
    );

  const purchaseShare =
    purchases && ctx.totalIncome > 0
      ? (purchases.amount / ctx.totalIncome) * 100
      : 0;

  const ticket =
    Number(ctx.managementReport?.averageTicket || 0);

  if (ctx.balance < 0) {
    priorities.push({
      weight: 100,
      title: 'Recuperar o caixa',
      reason: `O resultado do período está negativo em ${formatCurrency(ctx.balance)}.`,
      action:
        'Evitar novas compras não essenciais e priorizar geração rápida de caixa.',
    });
  }

  if (ctx.pendingPayable > ctx.totalIncome * 0.5) {
    priorities.push({
      weight: 90,
      title: 'Controlar contas pendentes',
      reason: `As contas a pagar somam ${formatCurrency(ctx.pendingPayable)}.`,
      action:
        'Listar vencimentos próximos e negociar ou priorizar pagamentos críticos.',
    });
  }

  if (purchaseShare > 60) {
    priorities.push({
      weight: 80,
      title: 'Reduzir pressão de compras',
      reason: `Compras representam ${purchaseShare.toFixed(1)}% das entradas.`,
      action:
        'Comprar apenas itens de giro alto até o caixa ficar mais confortável.',
    });
  }

  if (ticket > 0 && ticket < 20) {
    priorities.push({
      weight: 70,
      title: 'Elevar ticket médio',
      reason: `O ticket médio atual está em ${formatCurrency(ticket)}.`,
      action:
        'Criar combos simples e oferecer complementos em toda venda.',
    });
  }

  if (ctx.totalIncome > 0 && ctx.balance >= 0) {
    priorities.push({
      weight: 60,
      title: 'Preservar margem e caixa',
      reason:
        'O período está positivo, mas ainda exige disciplina para não perder o ganho.',
      action:
        'Manter controle de compras, vencimentos e giro de estoque.',
    });
  }

  priorities.sort((a, b) => b.weight - a.weight);

  const main = priorities[0];

  if (!main) {
    return `
🎯 PRIORIDADE EXECUTIVA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Não identifiquei uma prioridade crítica neste momento.

🧠 Minha leitura

A operação parece estável, mas deve manter acompanhamento diário de caixa, compras e contas pendentes.
`.trim();
  }

  const list = priorities
    .slice(0, 5)
    .map(
      (item, index) => `
${index + 1}. ${item.title}

Motivo:
${item.reason}

Ação:
${item.action}
`
    )
    .join('\n━━━━━━━━━━━━━━━━━━\n');

  return `
🎯 PRIORIDADE EXECUTIVA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

🏆 O que eu faria primeiro

${main.title}

━━━━━━━━━━━━━━━━━━

📌 Prioridades identificadas

${list}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

A prioridade executiva é o ponto que mais pode proteger ou melhorar a operação agora.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Comece pela primeira prioridade antes de abrir novas frentes.
`.trim();
};

const buildAutomaticActionPlanAnswer = async (ctx) => {
  const recentEvents =
    await getRecentExecutiveMemoryEvents(8);

  const memory =
    buildIntuitiveMemorySignal(ctx, recentEvents);

  const actions = [];

  if (
    memory.dominantSignal?.type === 'cash_pressure' ||
    ctx.balance < 0
  ) {
    actions.push({
      impact: 100,
      title: 'Preservar caixa imediatamente',
      reason: `O resultado atual está em ${formatCurrency(ctx.balance)}.`,
      action:
        'Evitar novas compras não essenciais e concentrar esforços em entradas rápidas.',
      risk:
        'Se o caixa não for protegido, a recuperação recente pode perder força.',
    });
  }

  if (
    memory.dominantSignal?.type === 'payable_pressure' ||
    ctx.pendingPayable > ctx.totalIncome * 0.5
  ) {
    actions.push({
      impact: 90,
      title: 'Organizar contas pendentes',
      reason: `As contas a pagar somam ${formatCurrency(ctx.pendingPayable)}.`,
      action:
        'Separar vencimentos por urgência: vencidas, hoje, próximos 3 dias e fornecedores estratégicos.',
      risk:
        'Sem priorização, a pressão financeira pode se concentrar em poucos dias.',
    });
  }

  const purchases =
    ctx.expenseCategories?.find(
      (item) => item.category === 'compras_mercadorias'
    );

  const purchaseShare =
    purchases && ctx.totalIncome > 0
      ? (purchases.amount / ctx.totalIncome) * 100
      : 0;

  if (
    memory.dominantSignal?.type === 'purchase_pressure' ||
    purchaseShare > 60
  ) {
    actions.push({
      impact: 80,
      title: 'Reduzir pressão de compras',
      reason: `Compras representam ${purchaseShare.toFixed(1)}% das entradas.`,
      action:
        'Comprar somente itens de giro alto e evitar reposições por impulso.',
      risk:
        'Compras acima do ritmo de venda prendem capital e aumentam a pressão do caixa.',
    });
  }

  const ticket =
    Number(ctx.managementReport?.averageTicket || 0);

  if (
    memory.dominantSignal?.type === 'ticket_attention' ||
    (ticket > 0 && ticket < 20)
  ) {
    actions.push({
      impact: 70,
      title: 'Elevar ticket médio',
      reason: `O ticket médio atual está em ${formatCurrency(ticket)}.`,
      action:
        'Criar combos simples e orientar atendimento para oferecer complementos em cada venda.',
      risk:
        'Sem melhora no ticket, a operação depende mais de fluxo para recuperar caixa.',
    });
  }

  if (
    memory.improvementCount > memory.worseningCount &&
    ctx.balance < 0
  ) {
    actions.push({
      impact: 65,
      title: 'Consolidar a recuperação',
      reason:
        'A memória recente mostra mais sinais de melhora do que piora, mas o caixa ainda está pressionado.',
      action:
        'Manter disciplina por alguns dias antes de acelerar compras ou assumir novos compromissos.',
      risk:
        'A recuperação pode ser interrompida se a operação voltar a aumentar despesas cedo demais.',
    });
  }

  actions.sort((a, b) => b.impact - a.impact);

  const topActions = actions.slice(0, 3);

  const actionsText =
    topActions.length
      ? topActions
          .map(
            (item, index) => `
${index + 1}. ${item.title}

Motivo:
${item.reason}

Ação prática:
${item.action}

Risco se não agir:
${item.risk}
`
          )
          .join('\n━━━━━━━━━━━━━━━━━━\n')
      : 'Não identifiquei ações críticas neste momento.';

  return `
🎯 PLANO DE AÇÃO AUTOMÁTICO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

🧠 Base da Memória Intuitiva

Padrão percebido:
${memory.pattern}

Interpretação:
${memory.interpretation}

━━━━━━━━━━━━━━━━━━

🚀 3 ações práticas por impacto

${actionsText}

━━━━━━━━━━━━━━━━━━

📊 Leitura executiva

Melhoras recentes:
${memory.improvementCount}

Pioras recentes:
${memory.worseningCount}

Sinal dominante:
${memory.dominantSignal?.title || 'Sem sinal dominante'}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Execute a primeira ação antes de abrir novas frentes. Depois acompanhe se o saldo, as compras e as contas pendentes começam a responder.
`.trim();
};

const buildExecutivePlanAnswer = (
  currentCtx,
  operationalScore,
  operationalPriorities
) => {
  const purchases = currentCtx.expenseCategories?.find(
    (item) => item.category === 'compras_mercadorias'
  );

  const purchaseShare =
    purchases && currentCtx.totalIncome > 0
      ? (purchases.amount / currentCtx.totalIncome) * 100
      : 0;

  const averageTicket =
    currentCtx.managementReport?.averageTicket || 0;

  const memoryInsights =
  buildTemporalMemoryInsight(currentCtx);

  const executiveOpinion =
  buildRodrigoExecutiveOpinion(
    currentCtx
  );

  return `
📋 PLANO EXECUTIVO BEBCOM — ${currentCtx.periodLabel}

━━━━━━━━━━━━━━━━━━

🎯 Objetivo estratégico

Organizar a operação para recuperar caixa, reduzir pressão financeira, melhorar giro, proteger margem e evitar que o problema se repita.

━━━━━━━━━━━━━━━━━━

📊 Diagnóstico executivo

Resultado atual
${formatCurrency(currentCtx.balance)}

Contas pendentes
${formatCurrency(currentCtx.pendingPayable)}

Score gerencial
${operationalScore.score}/100 — ${operationalScore.status}

Compras de mercadorias
${
  purchases
    ? `${formatCurrency(purchases.amount)} — ${purchaseShare.toFixed(1)}% das entradas`
    : 'Sem concentração relevante identificada.'
}

Ticket médio
${formatCurrency(averageTicket)}

━━━━━━━━━━━━━━━━━━

📅 Próximos 7 dias — Controle imediato

• Preservar caixa e evitar novas despesas não essenciais.
• Priorizar contas vencidas e fornecedores estratégicos.
• Reduzir compras não críticas até estabilizar o resultado.
• Avaliar se as compras recentes estão virando venda ou apenas aumentando estoque.

━━━━━━━━━━━━━━━━━━

📅 Próximos 30 dias — Ajuste gerencial

• Renegociar fornecedores de maior impacto financeiro.
• Revisar mix parado e produtos com baixo giro.
• Melhorar ticket médio com combos, adicionais e produtos de maior margem.
• Reforçar divulgação para recuperar volume de vendas.
• Separar despesas essenciais das despesas negociáveis.

━━━━━━━━━━━━━━━━━━

📅 Próximos 90 dias — Estruturação

• Criar rotina semanal de análise: caixa, compras, contas a pagar, ticket médio e estoque.
• Ajustar compras ao ritmo real de vendas.
• Construir reserva operacional mínima.
• Usar o score gerencial como indicador fixo de saúde da empresa.
• Consolidar processos para reduzir dependência de decisões emergenciais.

━━━━━━━━━━━━━━━━━━

🚨 Prioridades executivas

${
  operationalPriorities.length
    ? operationalPriorities
        .slice(0, 5)
        .map((item) => `• ${item.message}`)
        .join('\n')
    : '• Manter acompanhamento de caixa, compras, estoque, ticket médio e fornecedores.'
}

━━━━━━━━━━━━━━━━━━

🧠 Memória temporal da Bebcom

${
  memoryInsights.length
    ? memoryInsights
        .map(item => `• ${item}`)
        .join('\n')
    : 'Nenhum padrão histórico relevante identificado.'
}

━━━━━━━━━━━━━━━━━━

🧭 Opinião executiva do Rodrigo

${
  executiveOpinion.length
    ? executiveOpinion
        .map(item => `• ${item}`)
        .join('\n')
    : 'Nenhuma opinião executiva disponível.'
}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

Este plano não trata apenas de recuperar caixa.

Ele organiza a operação para que a Bebcom volte a crescer com mais controle, mais margem e menor pressão financeira.
━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Trate os próximos 7 dias como contenção, os próximos 30 dias como ajuste e os próximos 90 dias como construção de uma operação mais previsível.
`.trim();
};

const buildMotivationalInsight = (
  currentCtx,
  previousCtx,
  operationalScore
) => {
  const previousBalance = previousCtx?.balance || 0;
  const currentBalance = currentCtx.balance || 0;

  const balanceImproved =
    previousCtx &&
    currentBalance > previousBalance;

  const incomeImproved =
    previousCtx &&
    currentCtx.totalIncome > previousCtx.totalIncome;

  const expensesReduced =
    previousCtx &&
    currentCtx.totalExpenses < previousCtx.totalExpenses;

  if (operationalScore.score >= 80) {
    return `
💪 Leitura motivacional executiva

A operação demonstra boa saúde gerencial.

Os números indicam que existe base para crescer com responsabilidade, desde que o controle de caixa, compras e despesas continue firme.

O momento é favorável para transformar organização em crescimento.
`.trim();
  }

  if (operationalScore.score >= 60) {
    return `
💪 Leitura motivacional executiva

A operação exige atenção, mas não está sem direção.

Os dados já mostram onde agir: caixa, compras, contas pendentes e margem.

Com acompanhamento diário e decisões firmes, é possível estabilizar o resultado e melhorar o score operacional.
`.trim();
  }

  if (balanceImproved || incomeImproved || expensesReduced) {
    return `
💪 Leitura motivacional executiva

O cenário ainda exige firmeza, mas existe sinal de reação nos números.

Isso é importante: quando algum indicador começa a melhorar, a gestão deixa de agir no escuro e passa a ter um caminho real de recuperação.

O foco agora é proteger essa melhora e evitar novas pressões desnecessárias.
`.trim();
  }

  return `
💪 Leitura motivacional executiva

O momento pede controle, não desespero.

A IA já identificou os principais pontos de pressão: caixa, compras, contas pendentes e despesas.

Isso significa que o problema está mapeado. Agora o caminho é agir com método, preservar caixa e acompanhar os números diariamente.
`.trim();
};

const buildCEOQuestions = (
  currentCtx,
  operationalScore,
  operationalAlerts,
  operationalPriorities
) => {
  const questions = [];

  if (currentCtx.balance < 0) {
    questions.push('Como recuperar o caixa?');
    questions.push('Quanto preciso vender para sair do negativo?');
  }

  if (currentCtx.pendingPayable > 0) {
    questions.push('Quem devo pagar primeiro?');
    questions.push('Quanto vence nos próximos 7 dias?');
  }

  const purchases = currentCtx.expenseCategories?.find(
    (item) => item.category === 'compras_mercadorias'
  );

  if (purchases && currentCtx.totalIncome > 0) {
    const purchaseShare =
      (purchases.amount / currentCtx.totalIncome) * 100;

    if (purchaseShare > 60) {
      questions.push('Como reduzir compras sem prejudicar a loja?');
      questions.push('Quais fornecedores mais pressionam o caixa?');
    }
  }

  const averageTicket =
    currentCtx.managementReport?.averageTicket || 0;

  if (averageTicket === 0) {
    questions.push('Como lançar o ticket médio corretamente?');
  } else {
    questions.push('Como melhorar o ticket médio?');
  }

  if (operationalScore.score < 60) {
    questions.push('O que você faria no meu lugar?');
    questions.push('Monte um plano para mim');
  }

  if (operationalAlerts.length > 0) {
    questions.push('Mostre meus alertas');
  }

  if (operationalPriorities.length > 0) {
    questions.push('Quais pontos merecem atenção?');
  }

  const uniqueQuestions = [...new Set(questions)];

  return `
🎯 O que eu investigaria agora

${uniqueQuestions
  .slice(0, 7)
  .map((item) => `• ${item}`)
  .join('\n')}
`.trim();
};

const buildDeepDiveQuestions = (ctx) => {
  const questions = [];

    if (ctx.cashBalance < 0) {
    questions.push(
      'O resultado negativo está vindo de queda nas vendas ou aumento das despesas?'
    );
  }

  const purchases = ctx.expenseCategories?.find(
    (item) => item.category === 'compras_mercadorias'
  );

  if (
    purchases &&
    ctx.totalIncome > 0 &&
    purchases.amount / ctx.totalIncome > 0.6
  ) {
    questions.push(
      'Essas compras já estão se transformando em vendas ou estão aumentando o estoque?'
    );

    questions.push(
      'Existe algum fornecedor que pode ser renegociado neste momento?'
    );
  }

  if (ctx.pendingPayable > 0) {
    questions.push(
      'Todos os vencimentos precisam realmente ser pagos agora ou parte deles pode ser negociada?'
    );
  }

  const ticket =
    ctx.managementReport?.averageTicket || 0;

  if (ticket > 0) {
    questions.push(
        'A loja está vendendo para mais clientes ou vendendo melhor para os mesmos clientes?'
    );
  }

  return questions;
};

const buildDeepDiveAnswer = (
  question,
  currentCtx,
  previousCtx
) => {
  const lower = question.toLowerCase();

  const purchases =
    currentCtx.expenseCategories?.find(
      (item) =>
        item.category === 'compras_mercadorias'
    );

  // Pergunta 1
  if (
    lower.includes('compras') &&
    (
      lower.includes('transformando em vendas') ||
      lower.includes('aumentando o estoque')
    )
  ) {
   const inventory =
  getInventoryEstimatedPosition(currentCtx);

    const purchaseValue =
      purchases?.amount || 0;

    return `
📦 ANÁLISE DE COMPRAS X ESTOQUE

━━━━━━━━━━━━━━━━━━

Compras registradas
${formatCurrency(purchaseValue)}

Estoque financeiro estimado
${formatCurrency(inventory)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Compras elevadas só geram resultado quando se transformam em giro.

Quando o estoque cresce mais rápido que as vendas, o caixa fica pressionado.

Pela experiência histórica da Bebcom, variedade é uma força competitiva, mas precisa estar acompanhada de giro.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Revise os itens de menor saída e priorize reposição dos produtos de maior giro antes de ampliar estoque.
`.trim();
  }

  // Pergunta 2
  if (
    lower.includes('queda nas vendas') ||
    lower.includes('aumento das despesas')
  ) {
    if (!previousCtx) {
      return `
📊 DIAGNÓSTICO DE CAUSA RAIZ

━━━━━━━━━━━━━━━━━━

Ainda não existe período anterior suficiente para comparação.

👉 Minha recomendação

Alimente pelo menos dois períodos para que eu possa identificar se a pressão está vindo das vendas ou das despesas.
`.trim();
    }

    const revenueVariation = calculateVariation(
      currentCtx.totalIncome,
      previousCtx.totalIncome
    );

    const expenseVariation = calculateVariation(
      currentCtx.totalExpenses,
      previousCtx.totalExpenses
    );

    let diagnosis = '';

    if (revenueVariation < 0 && expenseVariation > 0) {
      diagnosis =
        'O resultado negativo está sendo causado por uma combinação de queda nas vendas e aumento das despesas.';
    } else if (revenueVariation < 0) {
      diagnosis =
        'O principal fator identificado é a redução das vendas.';
    } else if (expenseVariation > 0) {
      diagnosis =
        'O principal fator identificado é o aumento das despesas.';
    } else {
      diagnosis =
        'Os números não apontam uma causa dominante. O resultado parece estar relacionado ao equilíbrio geral da operação.';
    }

    return `
📊 DIAGNÓSTICO DE CAUSA RAIZ — COMPARAÇÃO EQUIVALENTE

Período atual
${currentCtx.periodLabel}

Período comparado
${previousCtx.periodLabel || 'Período anterior equivalente'}

━━━━━━━━━━━━━━━━━━

📈 Variação das entradas

${revenueVariation.toFixed(1)}%

📉 Variação das despesas

${expenseVariation.toFixed(1)}%

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${diagnosis}

━━━━━━━━━━━━━━━━━━

💡 Leitura institucional

A Bebcom historicamente reage melhor quando identifica rapidamente a origem do problema antes de tomar decisões de corte ou expansão.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Corrija primeiro a causa principal identificada antes de atacar sintomas secundários.
`.trim();
  }

  // Pergunta 2.5
if (
  lower.includes('fornecedor') &&
  lower.includes('renegoci')
) {

  const supplierMap = {};

  currentCtx.entries
    .filter(
      (entry) =>
        entry.type === 'expense' &&
        entry.category === 'compras_mercadorias'
    )
    .forEach((entry) => {

      const supplier =
        entry.person ||
        entry.description ||
        'Fornecedor não informado';

      if (!supplierMap[supplier]) {
        supplierMap[supplier] = 0;
      }

      supplierMap[supplier] +=
        Math.abs(Number(entry.amount || 0));
    });

  const ranking =
    Object.entries(supplierMap)
      .map(([name, amount]) => ({
        name,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount);

  if (!ranking.length) {
    return `
Não encontrei fornecedores suficientes para análise.
`.trim();
  }

  const leader = ranking[0];

  const totalPurchases =
    ranking.reduce(
      (acc, item) => acc + item.amount,
      0
    );

  const share =
    totalPurchases > 0
      ? (
          (leader.amount /
            totalPurchases) *
          100
        ).toFixed(1)
      : '0.0';

  return `
🏦 FORNECEDOR PRIORITÁRIO

━━━━━━━━━━━━━━━━━━

Fornecedor

${leader.name}

━━━━━━━━━━━━━━━━━━

💰 Valor comprado

${formatCurrency(
  leader.amount
)}

📊 Participação

${share}% das compras

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Se eu pudesse negociar apenas um fornecedor hoje, começaria por este.

Ele representa a maior concentração financeira dentro das compras registradas no período.

Pequenas melhorias de prazo, desconto ou condição comercial podem gerar impacto relevante no caixa.

━━━━━━━━━━━━━━━━━━

💡 Leitura institucional

A Bebcom cresceu buscando novos fornecedores e melhores condições comerciais.

Historicamente, negociações bem conduzidas produziram mais resultado do que cortes operacionais extremos.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Revise prazo, desconto, bonificações e frequência de compra antes de reduzir mix ou estoque.
`.trim();
}

  // Pergunta 3
    if (
        (
            lower.includes('vencimentos') ||
            lower.includes('precisam realmente ser pagos') ||
            lower.includes('parte deles pode ser negociada') ||
            lower.includes('pode ser negociada')

        ) &&
        // CP-018.7 — Prioridade para capacidade de pagamento
        !/\bcapacidade de pagamento\b/.test(normalizeText(question)) &&
        !(
            /\b(reservar|reserva|reservas|acumular)\b/.test(normalizeText(question)) &&
            /\b(recursos|dinheiro|caixa)\b/.test(normalizeText(question)) &&
            /\b(vencimentos|pagamentos|contas|compromissos)\b/.test(normalizeText(question))
        ) &&
        // CP-018.1 — Não interceptar simulações de queda nas entradas
        !(
            /\b(entradas|recebimentos|receitas|faturamento)\b/.test(normalizeText(question)) &&
            /\b(abaixo|queda|reducao|reduzir|diminuicao|menor)\b/.test(normalizeText(question)) &&
            /\b\d+(?:[.,]\d+)?\s*%/.test(normalizeText(question))
        ) &&
        !extractSupplierPayableName(question) &&
  !lower.includes('proximos 3 dias') &&
  !lower.includes('próximos 3 dias') &&
  !lower.includes('proximos 5 dias') &&
  !lower.includes('próximos 5 dias') &&
  !lower.includes('proximos 7 dias') &&
  !lower.includes('próximos 7 dias')
) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const next7Days = new Date(today);
        next7Days.setDate(today.getDate() + 6);
        next7Days.setHours(23, 59, 59, 999);

  const payables = (currentCtx.accounts || []).filter(
    (account) =>
      account.type === 'payable' &&
      ['pending', 'overdue'].includes(account.status)
  );

  const overdue = payables.filter(
    (account) => new Date(account.dueDate) < today
  );

  const nextDue = payables.filter((account) => {
    const dueDate = new Date(account.dueDate);

    return dueDate >= today && dueDate <= next7Days;
  });

  const future = payables.filter(
    (account) => new Date(account.dueDate) > next7Days
  );

  const sumAccounts = (items) =>
    items.reduce(
      (acc, item) => acc + Math.abs(Number(item.amount || 0)),
      0
    );

  const totalOpen = sumAccounts(payables);
  const totalOverdue = sumAccounts(overdue);
  const totalNextDue = sumAccounts(nextDue);
  const totalFuture = sumAccounts(future);

  return `
📅 ANÁLISE DE VENCIMENTOS

━━━━━━━━━━━━━━━━━━

💰 Total em aberto
${formatCurrency(totalOpen)}

🔴 Vencidos
${formatCurrency(totalOverdue)}

🟡 Próximos 7 dias
${formatCurrency(totalNextDue)}

🔵 Após 7 dias
${formatCurrency(totalFuture)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Nem todos os vencimentos possuem a mesma prioridade.

Para avaliar se existe pressão no caixa, é necessário comparar os vencimentos com a disponibilidade financeira e os recebimentos previstos. Caso os recursos sejam insuficientes, recomendo separar os compromissos críticos daqueles que podem ser negociados.

Prioridade maior deve ir para contas vencidas, fornecedores estratégicos e compromissos que possam gerar juros, bloqueios ou ruptura de abastecimento.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Não trate todas as contas da mesma forma. Priorize vencidos e fornecedores essenciais, negocie prazos onde houver menor risco operacional e preserve caixa para manter a loja funcionando.
`.trim();
}


  // Pergunta 4 — Comparação comercial confiável
  if (
    lower.includes('vendendo mais clientes') ||
    lower.includes('vendendo melhor') ||
    lower.includes('mesmos clientes')
  ) {
    const currentReport = currentCtx.managementReport;
    const previousReport = previousCtx?.managementReport;

    if (!currentReport) {
      return `
👥 CLIENTES OU TICKET

Não encontrei um Relatório Gerencial para o período consultado.

Para analisar comandas e ticket médio, preciso dos
indicadores comerciais registrados no sistema.
`.trim();
    }

    const currentTicket =
      Number(currentReport.averageTicket || 0);

    const currentSales =
      Number(currentReport.totalTickets || 0);

    const previousTicket =
      Number(previousReport?.averageTicket || 0);

    const previousSales =
      Number(previousReport?.totalTickets || 0);

    const now = new Date();

    const isCurrentMonth =
      Number(currentCtx.month) === now.getMonth() + 1 &&
      Number(currentCtx.year) === now.getFullYear();

    const ticketVariation =
      previousTicket > 0 && currentTicket > 0
        ? calculateVariation(currentTicket, previousTicket)
        : null;

    let salesVariation = null;
    let previousComparableSales = null;
    let comparisonMethod = '';
    let comparisonWarning = '';

    if (previousSales > 0 && currentSales > 0) {
      if (isCurrentMonth) {
        const estimatedPrevious = buildPartialMetric({
          report: previousReport,
          limitDay: now.getDate(),
          useRealCurrent: false,
        });

        previousComparableSales = estimatedPrevious.tickets;

        comparisonMethod =
          'Estimativa proporcional das comandas do mês anterior.';

        comparisonWarning =
          'A estimativa considera o mês atual acumulado até hoje. ' +
          'Se o Relatório Gerencial ainda não foi atualizado até hoje, ' +
          'os períodos não são equivalentes e a variação não deve ' +
          'ser interpretada como uma queda ou crescimento confirmado.';
      } else {
        previousComparableSales = previousSales;

        comparisonMethod =
          'Comparação entre relatórios mensais encerrados.';
      }

      if (previousComparableSales > 0) {
        salesVariation = calculateVariation(
          currentSales,
          previousComparableSales
        );
      }
    }

    const formatVariation = (value) =>
      value === null || !Number.isFinite(value)
        ? 'Não disponível'
        : `${value > 0 ? '+' : ''}${value.toFixed(1)}%`;

    let diagnosis = '';

    if (isCurrentMonth) {
      diagnosis =
        'O ticket médio atual pode ser acompanhado normalmente. ' +
        'A comparação de comandas é apenas indicativa, pois ' +
        'utiliza uma estimativa proporcional do mês anterior. ' +
        'Não é possível afirmar que houve perda ou ganho de ' +
        'clientes únicos com esses dados.';
    } else if (
      salesVariation !== null &&
      ticketVariation !== null
    ) {
      if (salesVariation < 0 && ticketVariation < 0) {
        diagnosis =
          'Houve redução tanto na quantidade de comandas ' +
          'quanto no ticket médio entre os meses analisados.';
      } else if (
        salesVariation > 0 && ticketVariation > 0
      ) {
        diagnosis =
          'A operação apresentou crescimento na quantidade ' +
          'de comandas e no ticket médio.';
      } else if (salesVariation > 0) {
        diagnosis =
          'A quantidade de comandas aumentou, mas o ticket ' +
          'médio não acompanhou esse crescimento.';
      } else if (ticketVariation > 0) {
        diagnosis =
          'O ticket médio aumentou, mas isso não significa ' +
          'necessariamente crescimento no número de clientes.';
      } else {
        diagnosis =
          'Os indicadores apresentam estabilidade ou ' +
          'comportamento misto e exigem análise complementar.';
      }
    } else {
      diagnosis =
        'Os dados disponíveis não permitem uma comparação ' +
        'comercial completa e confiável.';
    }

    return `
👥 CLIENTES OU TICKET

━━━━━━━━━━━━━━━━━━

🎯 Ticket médio atual
${formatCurrency(currentTicket)}

📦 Comandas registradas
${currentSales > 0 ? currentSales : 'Não disponível'}

━━━━━━━━━━━━━━━━━━

📈 Evolução do ticket médio
${formatVariation(ticketVariation)}

📈 Evolução das comandas
${formatVariation(salesVariation)}

${comparisonMethod}

${comparisonWarning}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${diagnosis}

━━━━━━━━━━━━━━━━━━

💡 Leitura institucional

A Bebcom cresceu combinando variedade, atendimento
e adaptação às necessidades dos clientes.

Quantidade de comandas não representa necessariamente
quantidade de clientes únicos.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Acompanhe conjuntamente o ticket médio e o volume
de comandas.

Quando a comparação envolver estimativas, confirme
a data de atualização do relatório antes de tomar
decisões sobre queda ou crescimento das vendas.
`.trim();
  }
  
  return null;
};

const buildCEOAnswer = (
  currentCtx,
  previousCtx,
  operationalScore,
  operationalAlerts,
  operationalPriorities
) => {
  const averageTicket =
    currentCtx.managementReport?.averageTicket || 0;

  const inventoryPosition =
  getInventoryEstimatedPosition(currentCtx);

const inventoryBalance =
  getInventoryStockBalance(currentCtx);

  const motivationalInsight = buildMotivationalInsight(
    currentCtx,
    previousCtx,
    operationalScore
  );

  const institutionalInsights =
  buildInstitutionalInsight(currentCtx);

  const ceoQuestions = buildCEOQuestions(
    currentCtx,
    operationalScore,
    operationalAlerts,
    operationalPriorities
  );

  const executiveDecisions =
    buildExecutiveDecision(currentCtx);

  const topExpenses = currentCtx.expenseCategories
    .slice(0, 3)
    .map(
      (item, index) =>
        `${index + 1}. ${item.category}: ${formatCurrency(item.amount)}`
    )
    .join('\n');

  const supplierMap = {};

  (currentCtx.accounts || [])
    .filter(
      (account) =>
        account.type === 'payable' &&
        ['pending', 'overdue'].includes(account.status)
    )
    .forEach((account) => {
      const name =
        account.person ||
        account.description ||
        'Fornecedor não informado';

      if (!supplierMap[name]) {
        supplierMap[name] = 0;
      }

      supplierMap[name] += Math.abs(Number(account.amount || 0));
    });

  const supplierRanking = Object.entries(supplierMap)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)
    .map(
      (item, index) =>
        `${index + 1}. ${item.name}: ${formatCurrency(item.amount)}`
    )
    .join('\n');

  return `
👔 MODO CEO — BEBCOM

━━━━━━━━━━━━━━━━━━

🏅 Score gerencial

${operationalScore.score}/100 — ${operationalScore.status}

━━━━━━━━━━━━━━━━━━

📊 Resumo financeiro

Entradas
${formatCurrency(currentCtx.totalIncome)}

Saídas
${formatCurrency(currentCtx.totalExpenses)}

Resultado
${formatCurrency(currentCtx.balance)}

━━━━━━━━━━━━━━━━━━

💰 Contas pendentes

A pagar
${formatCurrency(currentCtx.pendingPayable)}

A receber
${formatCurrency(currentCtx.pendingReceivable)}

━━━━━━━━━━━━━━━━━━

🚨 Alertas principais

${
  operationalAlerts.length
    ? operationalAlerts
        .slice(0, 5)
        .map((alert) => `• ${alert.message}`)
        .join('\n')
    : 'Nenhum alerta crítico identificado.'
}

━━━━━━━━━━━━━━━━━━

🏆 Maiores grupos de saída

${topExpenses || 'Nenhuma despesa relevante identificada.'}

━━━━━━━━━━━━━━━━━━

🏦 Fornecedores com maior pressão

${supplierRanking || 'Nenhum fornecedor em aberto identificado.'}

━━━━━━━━━━━━━━━━━━

🎯 Ticket médio

${formatCurrency(averageTicket)}

━━━━━━━━━━━━━━━━━━

📦 Estoque financeiro estimado

Saldo Estoque:
${formatCurrency(inventoryBalance)}

Posição estimada:
${formatCurrency(inventoryPosition)}

━━━━━━━━━━━━━━━━━━

🧠 Decisão executiva

${
  executiveDecisions.length
    ? executiveDecisions.map((item) => `• ${item}`).join('\n')
    : 'Manter acompanhamento do caixa, compras, contas pendentes e margem.'
}

━━━━━━━━━━━━━━━━━━

🚨 Prioridades executivas

${
  operationalPriorities.length
    ? operationalPriorities
        .slice(0, 5)
        .map((item) => `• ${item.message}`)
        .join('\n')
    : 'Nenhuma prioridade crítica identificada.'
}

━━━━━━━━━━━━━━━━━━

${motivationalInsight}

━━━━━━━━━━━━━━━━━━

🧠 Leitura institucional da Bebcom

${
  institutionalInsights.length
    ? institutionalInsights.map((item) => `• ${item}`).join('\n')
    : 'Nenhuma leitura institucional adicional identificada.'
}

━━━━━━━━━━━━━━━━━━

${ceoQuestions}

${buildConsultiveClosing({
  situation:
    'A visão executiva mostra pressão em caixa, compras, contas pendentes e fornecedores estratégicos.',

  recommendation:
    'Priorize geração de caixa, giro de estoque, controle de compras e negociação dos maiores fornecedores antes de assumir novos compromissos.'
})}
`.trim();
};

const buildHistoricalTrendAnswer = async () => {
  const reports = await ManagementReport.find({})
    .sort({ year: 1, month: 1 });

  const validReports = (reports || []).filter(
    (report) =>
      report.year &&
      report.month &&
      getManagementReportValue(report) > 0
  );

  if (!validReports.length) {
    return `
📖 NARRATIVA EVOLUTIVA DA BEBCOM

Ainda não encontrei dados suficientes no Relatório Gerencial para contar a evolução histórica da empresa.
`.trim();
  }

  const yearly = {};

  validReports.forEach((report) => {
    const year = Number(report.year);
    const revenue = getManagementReportValue(report);
    const tickets = Number(report.totalTickets || 0);

    if (!yearly[year]) {
      yearly[year] = {
        year,
        revenue: 0,
        tickets: 0,
        months: 0,
      };
    }

    yearly[year].revenue += revenue;
    yearly[year].tickets += tickets;
    yearly[year].months += 1;
  });

  const years = Object.values(yearly).sort(
    (a, b) => a.year - b.year
  );

  const bestYear = [...years].sort(
    (a, b) => b.revenue - a.revenue
  )[0];

  const latestYear = years[years.length - 1];

  const yearlyLines = years
    .map((item) => {
      const ticket =
        item.tickets > 0
          ? item.revenue / item.tickets
          : 0;

      return `${item.year}: ${formatCurrency(item.revenue)} — ${item.tickets} comandas — ticket médio ${formatCurrency(ticket)} — ${item.months} meses considerados`;
    })
    .join('\n');

  return `
📖 NARRATIVA EVOLUTIVA DA BEBCOM

━━━━━━━━━━━━━━━━━━

📊 Evolução anual pelo Relatório Gerencial

${yearlyLines}

━━━━━━━━━━━━━━━━━━

🏆 Ano de maior faturamento

${bestYear.year}
${formatCurrency(bestYear.revenue)}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

A Bebcom nasceu em 2021 em fase de construção, reinvestimento e formação de estrutura.

A empresa ganhou força com variedade, atendimento, adaptação ao cliente e presença local.

O melhor ciclo histórico aparece em ${bestYear.year}, quando a operação atingiu o maior volume anual registrado.

Depois desse pico, a leitura precisa separar faturamento, comandas e ticket médio.

Se o ticket médio se mantém forte, mas as comandas caem, o desafio principal não é apenas vender mais caro: é recuperar fluxo de clientes.

━━━━━━━━━━━━━━━━━━

📍 Fase atual

Em ${latestYear.year}, a Bebcom parece viver uma fase de ajuste e leitura estratégica.

O foco não deve ser apenas buscar recorde de faturamento, mas recuperar movimento, proteger margem, controlar compras e transformar vendas em caixa saudável.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Use a história da Bebcom como guia:

1. preservar a identidade da loja;
2. recuperar fluxo de clientes;
3. manter ticket médio forte;
4. controlar estoque e compras;
5. acompanhar caixa diariamente.

A Bebcom já provou que tem capacidade de crescimento. O desafio agora é crescer com controle.
`.trim();
};

const buildRootCauseAnswer = (
  currentCtx,
  previousCtx
) => {
  if (!previousCtx) {
    return `
🔍 DIAGNÓSTICO INTELIGENTE DE CAUSA

Ainda não existe período anterior suficiente para comparar a causa da mudança.
`.trim();
  }

  const revenueVariation = calculateVariation(
    currentCtx.totalIncome,
    previousCtx.totalIncome
  );

  const expenseVariation = calculateVariation(
    currentCtx.totalExpenses,
    previousCtx.totalExpenses
  );

  const currentTicket =
    Number(currentCtx.managementReport?.averageTicket || 0);

  const previousTicket =
    Number(previousCtx.managementReport?.averageTicket || 0);

  const ticketVariation = calculateVariation(
    currentTicket,
    previousTicket
  );

  const currentTickets =
    Number(currentCtx.managementReport?.totalTickets || 0);

  const previousTickets =
    Number(previousCtx.managementReport?.totalTickets || 0);

  const ticketsVariation = calculateVariation(
    currentTickets,
    previousTickets
  );

  const purchases =
    currentCtx.expenseCategories?.find(
      (item) => item.category === 'compras_mercadorias'
    );

  const purchaseShare =
    purchases && currentCtx.totalIncome > 0
      ? (purchases.amount / currentCtx.totalIncome) * 100
      : 0;

  const payablePressure =
    currentCtx.totalIncome > 0
      ? (currentCtx.pendingPayable / currentCtx.totalIncome) * 100
      : 0;

  const causes = [];

  if (ticketsVariation !== null && ticketsVariation < 0) {
    causes.push({
      score: 30,
      title: 'Queda no fluxo de clientes',
      detail: `As comandas caíram ${Math.abs(ticketsVariation).toFixed(1)}%.`,
    });
  }

  if (revenueVariation !== null && revenueVariation < 0) {
    causes.push({
      score: 25,
      title: 'Redução de faturamento',
      detail: `As entradas caíram ${Math.abs(revenueVariation).toFixed(1)}%.`,
    });
  }

  if (expenseVariation !== null && expenseVariation > 0) {
    causes.push({
      score: 20,
      title: 'Aumento das despesas',
      detail: `As despesas cresceram ${expenseVariation.toFixed(1)}%.`,
    });
  }

  if (purchaseShare > 70) {
    causes.push({
      score: 18,
      title: 'Compras pressionando o caixa',
      detail: `Compras de mercadorias representam ${purchaseShare.toFixed(1)}% das entradas.`,
    });
  }

  if (payablePressure > 80) {
    causes.push({
      score: 15,
      title: 'Contas pendentes elevadas',
      detail: `Contas a pagar representam ${payablePressure.toFixed(1)}% das entradas do período.`,
    });
  }

  if (ticketVariation !== null && ticketVariation > 0) {
    causes.push({
      score: 5,
      title: 'Ticket médio melhorou, mas não compensou',
      detail: `O ticket médio subiu ${ticketVariation.toFixed(1)}%, mas isso não foi suficiente para neutralizar a pressão principal.`,
    });
  }

  causes.sort((a, b) => b.score - a.score);

  const mainCause = causes[0];

  const secondaryCauses = causes
    .slice(1, 4)
    .map((item, index) => `${index + 1}. ${item.title} — ${item.detail}`)
    .join('\n');

  return `
🔍 DIAGNÓSTICO INTELIGENTE DE CAUSA — ${currentCtx.periodLabel}

━━━━━━━━━━━━━━━━━━

📊 Comparação usada
${currentCtx.periodLabel}
vs
${previousCtx.periodLabel}

━━━━━━━━━━━━━━━━━━

📈 Entradas
${revenueVariation !== null ? `${revenueVariation.toFixed(1)}%` : 'sem base anterior'}

💸 Despesas
${expenseVariation !== null ? `${expenseVariation.toFixed(1)}%` : 'sem base anterior'}

🧾 Comandas
${ticketsVariation !== null ? `${ticketsVariation.toFixed(1)}%` : 'sem base anterior'}

🎯 Ticket médio
${ticketVariation !== null ? `${ticketVariation.toFixed(1)}%` : 'sem base anterior'}

━━━━━━━━━━━━━━━━━━

🏆 Principal causa identificada

${mainCause ? mainCause.title : 'Não identifiquei uma causa dominante.'}

${mainCause ? mainCause.detail : 'Os indicadores não apontam um fator isolado com força suficiente.'}

━━━━━━━━━━━━━━━━━━

⚠️ Causas secundárias

${secondaryCauses || 'Nenhuma causa secundária relevante identificada.'}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

${
  ticketsVariation !== null &&
  ticketsVariation < 0 &&
  ticketVariation !== null &&
  ticketVariation > 0
    ? 'A Bebcom não está sofrendo principalmente por ticket médio. O cliente que compra está gastando bem, mas o volume de comandas caiu. O problema central parece estar no fluxo de clientes.'
    : 'A deterioração parece vir da combinação entre vendas, despesas, compras e pressão financeira. A análise deve focar no fator com maior impacto operacional.'
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Ataque primeiro a causa principal antes de tentar corrigir sintomas menores.

Se a causa for fluxo, foque em movimento, recorrência, divulgação e combos de entrada.

Se a causa for compras, preserve caixa, revise estoque e compre apenas itens de maior giro.
`.trim();
};

// Alteração 21.1 — Alinhamento ao corte temporal
const buildTrendForecastAnswer = (
    ctx,
    previousCtx,
    period
) => {
    const currentDay = new Date(period.end).getDate();

  const totalDaysInMonth =
    new Date(
      ctx.year,
      ctx.month,
      0
    ).getDate();

  const incomeDailyAverage =
    currentDay > 0
      ? ctx.totalIncome / currentDay
      : 0;

  const expenseDailyAverage =
    currentDay > 0
      ? ctx.totalExpenses / currentDay
      : 0;

  const projectedIncome =
    incomeDailyAverage * totalDaysInMonth;

  const projectedExpenses =
    expenseDailyAverage * totalDaysInMonth;

  const projectedBalance =
    projectedIncome - projectedExpenses;

  const incomeVariation =
    previousCtx && previousCtx.totalIncome > 0
      ? calculateVariation(
          projectedIncome,
          previousCtx.totalIncome
        )
      : null;

  const expenseVariation =
    previousCtx && previousCtx.totalExpenses > 0
      ? calculateVariation(
          projectedExpenses,
          previousCtx.totalExpenses
        )
      : null;

  let trend = 'estabilidade';

  if (projectedBalance < 0) {
    trend = 'pressão de caixa';
  }

  if (
    incomeVariation !== null &&
    incomeVariation < -10
  ) {
    trend = 'queda de faturamento';
  }

  if (
    projectedBalance < 0 &&
    projectedExpenses > projectedIncome
  ) {
    trend = 'deterioração operacional';
  }

  return `
📈 PREVISÃO DE TENDÊNCIA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📊 Ritmo atual

Faturamento acumulado:
${formatCurrency(ctx.totalIncome)}

Despesas acumuladas:
${formatCurrency(ctx.totalExpenses)}

Resultado atual:
${formatCurrency(ctx.balance)}

Dias decorridos:
${currentDay}

━━━━━━━━━━━━━━━━━━

📌 Médias diárias

Receita média por dia:
${formatCurrency(incomeDailyAverage)}

Despesa média por dia:
${formatCurrency(expenseDailyAverage)}

━━━━━━━━━━━━━━━━━━

🎯 Projeção de fechamento

Receita projetada:
${formatCurrency(projectedIncome)}

Despesas projetadas:
${formatCurrency(projectedExpenses)}

Resultado projetado:
${formatCurrency(projectedBalance)}

━━━━━━━━━━━━━━━━━━

📅 Comparação com ${previousCtx?.periodLabel || 'período anterior'}

Receita anterior:
${formatCurrency(previousCtx?.totalIncome || 0)}

Despesas anteriores:
${formatCurrency(previousCtx?.totalExpenses || 0)}

Variação projetada de receita:
${incomeVariation !== null ? `${incomeVariation.toFixed(1)}%` : 'sem base suficiente'}

Variação projetada de despesas:
${expenseVariation !== null ? `${expenseVariation.toFixed(1)}%` : 'sem base suficiente'}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

Mantido o ritmo atual, a tendência principal é de ${trend}.

${
  projectedBalance < 0
    ? 'A projeção indica que, se nada mudar, o mês pode fechar com resultado negativo. Isso exige atenção a compras, vencimentos e geração rápida de caixa.'
    : 'A projeção indica possibilidade de fechamento positivo, desde que o ritmo atual seja mantido e as despesas não acelerem.'
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Use essa projeção como alerta de gestão, não como número definitivo.

Acompanhe diariamente se a média de vendas está subindo e se as despesas estão ficando abaixo do ritmo projetado.
`.trim();
};


const buildOperationalRiskRadarAnswer = (ctx) => {
  const risks = [];
  const income = Number(ctx.totalIncome || 0);
  const expenses = Number(ctx.totalExpenses || 0);
  const balance = Number(ctx.balance || 0);
  const payable = Number(ctx.pendingPayable || 0);
  const ticket = Number(ctx.managementReport?.averageTicket || 0);

  const purchases = ctx.expenseCategories?.find(
    item => item.category === 'compras_mercadorias'
  );

  const purchaseAmount = Number(purchases?.amount || 0);
  const purchaseShare = income > 0
    ? purchaseAmount / income * 100
    : null;

  if (balance < 0) {
    risks.push(`🔴 RESULTADO NEGATIVO
Saídas superam entradas em ${formatCurrency(Math.abs(balance))}.
Prioridade: revisar desembolsos e compromissos imediatos.`);
  }

  if (income > 0 && payable / income > 0.3) {
    risks.push(`🟠 CONTAS A PAGAR
Total pendente: ${formatCurrency(payable)}
Equivale a ${(payable / income * 100).toFixed(1)}% das entradas do período.
Atenção: comparar vencimentos com caixa disponível e recebimentos previstos.`);
  }

  if (purchaseShare !== null && purchaseShare > 50) {
    risks.push(`🟠 COMPRAS DE MERCADORIAS
Total: ${formatCurrency(purchaseAmount)}
Representam ${purchaseShare.toFixed(1)}% das entradas.
Atenção: revisar giro, reposição, preços e prazos de fornecedores.
Esse percentual não representa margem de lucro nem custo das mercadorias vendidas.`);
  }

  if (ticket > 0) {
    risks.push(`📊 TICKET MÉDIO
Valor registrado: ${formatCurrency(ticket)}
Sem comparação histórica, não é possível classificar isoladamente esse valor como bom ou ruim.`);
  } else {
    risks.push(`⚪ TICKET MÉDIO
Não há indicador disponível para uma avaliação confiável.`);
  }

  if (balance >= 0) {
    risks.push(`🟢 RESULTADO DO PERÍODO
Entradas superam saídas em ${formatCurrency(balance)}.
Esse resultado não representa necessariamente o saldo bancário disponível.`);
  }

  return `🚨 RADAR DE RISCO OPERACIONAL — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

${risks.join('\n\n━━━━━━━━━━━━━━━━━━\n\n')}

━━━━━━━━━━━━━━━━━━

🎯 PRIORIDADES GERENCIAIS

1. Conferir os próximos vencimentos e o caixa disponível.
2. Revisar compras conforme giro real do estoque.
3. Monitorar despesas e evolução do ticket médio.

Os alertas são indicadores de atenção, não conclusões definitivas sobre a saúde financeira da empresa.`;
};

const calculateRiskScore = (ctx) => {
  let score = 0;

  const purchases =
    ctx.expenseCategories?.find(
      (item) => item.category === 'compras_mercadorias'
    );

  const purchaseShare =
    purchases && ctx.totalIncome > 0
      ? (purchases.amount / ctx.totalIncome) * 100
      : 0;

  const payableShare =
    ctx.totalIncome > 0
      ? (ctx.pendingPayable / ctx.totalIncome) * 100
      : 0;

  const ticket =
    Number(ctx.managementReport?.averageTicket || 0);

  if (ctx.balance < 0) {
    score += 40;
  }

  if (payableShare > 100) {
    score += 25;
  } else if (payableShare > 70) {
    score += 20;
  } else if (payableShare > 40) {
    score += 15;
  } else if (payableShare > 20) {
    score += 10;
  }

  if (purchaseShare > 80) {
    score += 20;
  } else if (purchaseShare > 70) {
    score += 15;
  } else if (purchaseShare > 60) {
    score += 10;
  }

  if (ticket >= 20 && score > 0) {
    score -= 5;
  }

  return Math.max(0, Math.min(score, 100));
};
const buildRiskScoreAnswer = (ctx) => {
  const score = calculateRiskScore(ctx);

  let level = '🟢 Baixo';

  if (score >= 30) {
    level = '🟡 Moderado';
  }

  if (score >= 60) {
    level = '🟠 Alto';
  }

  if (score >= 80) {
    level = '🔴 Crítico';
  }

  return `
📊 SCORE DE RISCO OPERACIONAL

━━━━━━━━━━━━━━━━━━

Pontuação:
${score}/100

Classificação:
${level}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

Quanto maior a pontuação, maior a probabilidade de a operação sofrer pressão financeira ou operacional.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Use essa pontuação como termômetro executivo diário.
`.trim();
};

const buildExecutiveTrafficLightAnswer = (ctx) => {
  const score = calculateRiskScore(ctx);

 let status = '🟢 Verde';
let classification = 'Operação saudável';

if (score >= 80) {
  status = '🔴 Vermelho';
  classification = 'Risco crítico';
} else if (score >= 60) {
  status = '🟠 Laranja';
  classification = 'Risco alto';
} else if (score >= 30) {
  status = '🟡 Amarelo';
  classification = 'Atenção';
}

  const risks = [];

  if (ctx.balance < 0) {
    risks.push('Caixa negativo');
  }

  if (
    ctx.pendingPayable >
    ctx.totalIncome * 0.5
  ) {
    risks.push('Contas pendentes elevadas');
  }

  const purchases =
    ctx.expenseCategories?.find(
      (item) =>
        item.category === 'compras_mercadorias'
    );

  const purchaseShare =
    purchases && ctx.totalIncome > 0
      ? (
          purchases.amount /
          ctx.totalIncome
        ) * 100
      : 0;

  if (purchaseShare > 70) {
    risks.push('Compras pressionando caixa');
  }

  return `
🚦 SEMÁFORO EXECUTIVO

━━━━━━━━━━━━━━━━━━

📊 Score de risco

${score}/100

━━━━━━━━━━━━━━━━━━

${status}

${classification}

━━━━━━━━━━━━━━━━━━

📌 Principais fatores

${
  risks.length
    ? risks.map(item => `• ${item}`).join('\n')
    : '• Nenhum risco relevante identificado'
}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

${
  score >= 80
    ? 'A operação exige atenção imediata.'
    : score >= 30
      ? 'A operação merece monitoramento próximo.'
      : 'A operação apresenta estabilidade.'
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

${
  score >= 80
    ? 'Priorize preservação de caixa e redução dos riscos identificados.'
    : score >= 30
      ? 'Monitore os indicadores diariamente.'
      : 'Mantenha a disciplina operacional atual.'
}
`.trim();
};

const buildInventoryAnswer = (ctx) => {
    if (!ctx.inventory) {
    return `
📦 ANÁLISE DO ESTOQUE FINANCEIRO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

⚠️ Dados de estoque não disponíveis para este período.

Não encontrei um relatório de estoque financeiro cadastrado para o mês consultado.

Isso não significa que o estoque da loja esteja zerado.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Confira o preenchimento do estoque inicial, das compras e do Saldo Estoque no controle mensal antes de avaliar a posição financeira das mercadorias.
`.trim();
  }
  const initialStock =
    getInventoryInitialStock(ctx);

  const inventoryBalance =
    getInventoryStockBalance(ctx);

  const inventoryPosition =
    getInventoryEstimatedPosition(ctx);

  const growthAmount =
    getInventoryGrowthAmount(ctx);

  const purchases =
    Number(ctx.inventory?.purchases || 0);

  const referenceDifference =
    inventoryBalance - INVENTORY_REFERENCE_VALUE;

  return `
📦 ANÁLISE DO ESTOQUE FINANCEIRO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Estoque inicial:
${formatCurrency(initialStock)}

Compras:
${formatCurrency(ctx.inventory?.purchases || 0)}

Saldo Estoque:
${formatCurrency(inventoryBalance)}

━━━━━━━━━━━━━━━━━━

📊 Indicadores do estoque

O Saldo Estoque apresentado corresponde ao valor calculado pelo módulo Estoque Financeiro.

Esse indicador não deve ser somado automaticamente ao estoque inicial nem interpretado isoladamente como crescimento físico ou financeiro do estoque.

━━━━━━━━━━━━━━━━━━

📌 Referência gerencial

Referência mensal:
${formatCurrency(INVENTORY_REFERENCE_VALUE)}

Diferença do Saldo Estoque:
${formatCurrency(referenceDifference)}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

O estoque inicial representa a posição registrada no início do período.

As compras mostram os recursos aplicados em mercadorias.

O Saldo Estoque é calculado pelo módulo financeiro, utilizando sua metodologia própria.

Esses indicadores devem ser analisados em conjunto, sem considerar automaticamente o Saldo Estoque como aumento do estoque inicial.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Acompanhe compras, receita, consumo interno e perdas, comparando os indicadores financeiros com as contagens físicas de mercadorias.
`.trim();
};

const buildInventoryIntentAnswer = (question, ctx) => {
  const lower = normalizeText(question);

  const initialStock =
    getInventoryInitialStock(ctx);

  const stockBalance =
    getInventoryStockBalance(ctx);

  const inventoryPosition =
    getInventoryEstimatedPosition(ctx);

  const growthAmount =
    getInventoryGrowthAmount(ctx);

  const purchases =
    Number(ctx.inventory?.purchases || 0);

  const netRevenue =
    Number(ctx.totalIncome || 0);

  const purchaseShare =
    netRevenue > 0
      ? (purchases / netRevenue) * 100
      : 0;

  const referenceDifference =
    inventoryPosition - INVENTORY_REFERENCE_VALUE;

  const stockGrowthPercent =
    initialStock > 0
      ? (growthAmount / initialStock) * 100
      : 0;

  const asksExcessStock =
    lower.includes('excesso de estoque') ||
    lower.includes('estoque em excesso') ||
    lower.includes('estoque alto') ||
    lower.includes('estoque elevado');

  const asksBuyingMoreThanSelling =
    lower.includes('comprando mais do que vendo') ||
    lower.includes('compro mais do que vendo') ||
    lower.includes('compras estao virando vendas') ||
    lower.includes('compras estão virando vendas') ||
    lower.includes('compras virando vendas');

  const asksStockCashPressure =
    lower.includes('estoque consumindo meu caixa') ||
    lower.includes('estoque esta consumindo meu caixa') ||
    lower.includes('estoque está consumindo meu caixa') ||
    lower.includes('estoque pressionando o caixa') ||
    lower.includes('estoque esta pressionando o caixa') ||
    lower.includes('estoque está pressionando o caixa');

  const asksStockGrowth =
    lower.includes('estoque crescendo') ||
    lower.includes('estoque esta crescendo') ||
    lower.includes('estoque está crescendo') ||
    lower.includes('estoque diminuindo') ||
    lower.includes('estoque esta diminuindo') ||
    lower.includes('estoque está diminuindo') ||
    lower.includes('estoque aumentou') ||
    lower.includes('estoque reduziu');

  if (
    !asksExcessStock &&
    !asksBuyingMoreThanSelling &&
    !asksStockCashPressure &&
    !asksStockGrowth
  ) {
    return null;
  }

  if (asksExcessStock) {
    const hasExcess =
      inventoryPosition > INVENTORY_REFERENCE_VALUE;

    return `
📦 EXCESSO DE ESTOQUE — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📊 Posição estimada do estoque
${formatCurrency(inventoryPosition)}

📌 Referência gerencial
${formatCurrency(INVENTORY_REFERENCE_VALUE)}

📈 Diferença
${formatCurrency(referenceDifference)}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

${
  hasExcess
    ? `Sim. A posição estimada do estoque está ${formatCurrency(
        Math.abs(referenceDifference)
      )} acima da referência gerencial da Bebcom.`
    : `Não identifico excesso pela referência gerencial. A posição estimada está ${formatCurrency(
        Math.abs(referenceDifference)
      )} abaixo da referência de ${formatCurrency(INVENTORY_REFERENCE_VALUE)}.`
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

${
  hasExcess
    ? 'Antes de ampliar compras, priorize giro dos produtos atuais, combos e ações para transformar estoque em caixa.'
    : 'Mantenha o acompanhamento. O ponto principal é garantir que não faltem produtos de alto giro, sem aumentar compras por impulso.'
}
`.trim();
  }

  if (asksBuyingMoreThanSelling) {
    return `
🛒 COMPRAS VS VENDAS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

💰 Receita realizada
${formatCurrency(netRevenue)}

🛒 Compras de mercadorias
${formatCurrency(purchases)}

📊 Compras sobre entradas
${purchaseShare.toFixed(1)}%

━━━━━━━━━━━━━━━━━━

📦 Efeito no estoque

Estoque inicial:
${formatCurrency(initialStock)}

Saldo Estoque:
${formatCurrency(stockBalance)}

Posição estimada:
${formatCurrency(inventoryPosition)}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

${
  purchaseShare > 70
    ? `As compras estão pesadas: representam ${purchaseShare.toFixed(
        1
      )}% das entradas.`
    : `As compras representam ${purchaseShare.toFixed(
        1
      )}% das entradas, um nível menos pressionado.`
}

${
  growthAmount > 0
    ? `Além disso, o estoque cresceu ${formatCurrency(
        growthAmount
      )}. Isso indica que parte das compras ainda não virou venda.`
    : `O estoque não cresceu no período. Isso indica que as compras estão mais próximas do ritmo de giro.`
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Se o objetivo é proteger caixa, compre apenas itens de alto giro até confirmar que as compras atuais estão se transformando em venda.
`.trim();
  }

  if (asksStockCashPressure) {
    return `
💸 ESTOQUE E PRESSÃO DE CAIXA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📈 Resultado do período
${formatCurrency(ctx.balance)}

🛒 Compras
${formatCurrency(purchases)}

📊 Compras sobre entradas
${purchaseShare.toFixed(1)}%

📦 Crescimento do estoque
${formatCurrency(growthAmount)}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

${
  ctx.balance < 0 && purchaseShare > 70
    ? 'Sim. O estoque e as compras estão pressionando o caixa neste momento.'
    : ctx.balance < 0
      ? 'O caixa está pressionado, mas não apenas pelo estoque. É preciso olhar também despesas e contas pendentes.'
      : purchaseShare > 70
        ? 'As compras estão altas em relação às entradas, mas o caixa ainda precisa ser analisado junto com o resultado do período.'
        : 'Não vejo sinal forte de que o estoque esteja consumindo o caixa de forma crítica neste momento.'
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Acompanhe diariamente compras, saldo de estoque e contas a pagar. Se o caixa estiver negativo, reduza compras não essenciais e foque em vender o estoque já comprado.
`.trim();
  }

  if (asksStockGrowth) {
    return `
📈 MOVIMENTO DO ESTOQUE — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📦 Estoque inicial
${formatCurrency(initialStock)}

📊 Saldo Estoque
${formatCurrency(stockBalance)}

📌 Posição estimada
${formatCurrency(inventoryPosition)}

━━━━━━━━━━━━━━━━━━

📈 Variação

${formatCurrency(growthAmount)}
${stockGrowthPercent.toFixed(1)}%

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

${
  growthAmount > 0
    ? `O estoque está crescendo. A posição estimada aumentou ${formatCurrency(
        growthAmount
      )} em relação ao início do mês.`
    : growthAmount < 0
      ? `O estoque está diminuindo. A posição estimada caiu ${formatCurrency(
          Math.abs(growthAmount)
        )} em relação ao início do mês.`
      : 'O estoque está estável em relação ao início do mês.'
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

${
  growthAmount > 0
    ? 'Confirme se esse crescimento está acompanhado de vendas. Se não estiver, reduza novas compras e acelere giro.'
    : 'Se o estoque está caindo, confira se os produtos de maior giro continuam disponíveis para evitar ruptura.'
}
`.trim();
  }

  return null;
};

const buildAnalyticalInsights = (currentCtx, previousCtx) => {
  const insights = [];

  const revenueVariation = calculateVariation(
    currentCtx.totalIncome,
    previousCtx.totalIncome
  );

  const expenseVariation = calculateVariation(
    currentCtx.totalExpenses,
    previousCtx.totalExpenses
  );

  const currentTicket = currentCtx.managementReport?.averageTicket || 0;
  const previousTicket = previousCtx.managementReport?.averageTicket || 0;

  const ticketVariation = calculateVariation(currentTicket, previousTicket);

  const currentTickets = currentCtx.managementReport?.totalTickets || 0;
  const previousTickets = previousCtx.managementReport?.totalTickets || 0;

  if (revenueVariation > 0 && currentCtx.balance < previousCtx.balance) {
    insights.push(
      'Apesar do crescimento da receita, o lucro caiu. Isso pode indicar aumento de despesas operacionais ou redução de margem.'
    );
  }

  if (expenseVariation > revenueVariation && expenseVariation > 0) {
    insights.push(
      'As despesas cresceram proporcionalmente mais que a receita. Isso merece atenção para evitar pressão no caixa.'
    );
  }

  if (ticketVariation > 0 && currentTickets < previousTickets) {
    insights.push(
      'O ticket médio aumentou, porém o volume de comandas caiu. Isso indica vendas mais qualificadas, mas para menos clientes.'
    );
  }

  if (currentCtx.balance < 0) {
    insights.push(
      'O saldo realizado do período está negativo. É importante preservar caixa e acompanhar vencimentos próximos.'
    );
  }

  if (currentTicket === 0) {
    insights.push(
      'O Relatório Gerencial deste período ainda não possui ticket médio lançado.'
    );
  }

  return insights;
};

const buildTemporalOperationalMemory = (
  currentCtx,
  previousCtx
) => {
  const memories = [];

  if (!previousCtx) {
    return memories;
  }

  // Caixa
  if (
    currentCtx.balance < 0 &&
    previousCtx.balance < 0
  ) {
    memories.push(
      'O caixa vem operando pressionado nos últimos períodos.'
    );
  }

  // Despesas
  if (
    currentCtx.totalExpenses >
      currentCtx.totalIncome &&
    previousCtx.totalExpenses >
      previousCtx.totalIncome
  ) {
    memories.push(
      'As despesas seguem acima das entradas nos períodos analisados.'
    );
  }

  // Compras
  const currentPurchases =
    currentCtx.expenseCategories.find(
      (item) =>
        item.category === 'compras_mercadorias'
    );

  const previousPurchases =
    previousCtx.expenseCategories.find(
      (item) =>
        item.category === 'compras_mercadorias'
    );

  if (
    currentPurchases &&
    previousPurchases &&
    currentCtx.totalIncome > 0 &&
    previousCtx.totalIncome > 0
  ) {
    const currentRatio =
      currentPurchases.amount /
      currentCtx.totalIncome;

    const previousRatio =
      previousPurchases.amount /
      previousCtx.totalIncome;

    if (
      currentRatio > 0.6 &&
      previousRatio > 0.6
    ) {
      memories.push(
        'As compras de mercadorias seguem acima da média saudável da operação.'
      );
    }
  }

  // Ticket médio
  const currentTicket =
    currentCtx.managementReport
      ?.averageTicket || 0;

  const previousTicket =
    previousCtx.managementReport
      ?.averageTicket || 0;

  if (
    currentTicket > 0 &&
    previousTicket > 0
  ) {
    if (
      currentTicket < previousTicket
    ) {
      memories.push(
        'O ticket médio demonstra tendência de queda operacional.'
      );
    }

    if (
      currentTicket >
      previousTicket
    ) {
      memories.push(
        'O ticket médio demonstra recuperação operacional.'
      );
    }
  }

  return memories;
};

const buildOperationalTrend = (currentCtx, previousCtx) => {
  const trends = [];

  if (!previousCtx) return trends;

  const incomeVariation = calculateVariation(
    currentCtx.totalIncome,
    previousCtx.totalIncome
  );

  const expenseVariation = calculateVariation(
    currentCtx.totalExpenses,
    previousCtx.totalExpenses
  );

  const balanceVariation = calculateVariation(
    currentCtx.balance,
    previousCtx.balance
  );

  const currentTicket = currentCtx.managementReport?.averageTicket || 0;
  const previousTicket = previousCtx.managementReport?.averageTicket || 0;

  const ticketVariation = calculateVariation(currentTicket, previousTicket);

  if (currentCtx.balance < 0 && previousCtx.balance < 0) {
    trends.push('O caixa vem pressionado nos períodos analisados.');
  }

  if (expenseVariation > incomeVariation && currentCtx.totalExpenses > 0) {
    trends.push('As despesas cresceram mais que as entradas, indicando pressão operacional.');
  }

  if (currentCtx.balance < previousCtx.balance) {
    trends.push('O resultado piorou em relação ao período anterior.');
  }

  if (currentCtx.balance > previousCtx.balance) {
    trends.push('O resultado melhorou em relação ao período anterior.');
  }

  if (previousTicket > 0 && currentTicket > 0 && ticketVariation > 0) {
  trends.push('O ticket médio apresenta tendência de melhora.');
  }

 if (previousTicket > 0 && currentTicket > 0 && ticketVariation < 0) {
  trends.push('O ticket médio apresenta queda em relação ao período anterior.');
  }

  const currentTopExpense = currentCtx.expenseCategories?.[0];
  const previousTopExpense = previousCtx.expenseCategories?.[0];

  if (
    currentTopExpense &&
    previousTopExpense &&
    currentTopExpense.category === previousTopExpense.category &&
    currentTopExpense.amount > previousTopExpense.amount
  ) {
    trends.push(
      `A categoria ${currentTopExpense.category} segue como principal saída e aumentou no período atual.`
    );
  }

  return trends;
};
const buildOperationalPriorities = (currentCtx, previousCtx) => {
  const priorities = [];

  const currentTicket =
    currentCtx.managementReport?.averageTicket || 0;

  const previousTicket =
    previousCtx.managementReport?.averageTicket || 0;

  const expenseVariation = calculateVariation(
    currentCtx.totalExpenses,
    previousCtx.totalExpenses
  );

  const revenueVariation = calculateVariation(
    currentCtx.totalIncome,
    previousCtx.totalIncome
  );

  // Caixa negativo
  if (currentCtx.balance < 0) {
    priorities.push({
      level: 1,
      message:
        'Atenção imediata ao caixa: o período está operando com saldo negativo.',
    });
  }

  // Despesas maiores que receita
  if (currentCtx.totalExpenses > currentCtx.totalIncome) {
    priorities.push({
      level: 2,
      message:
        'As despesas estão maiores que as entradas no período analisado.',
    });
  }

  // Crescimento descontrolado de despesas
  if (expenseVariation > revenueVariation && expenseVariation > 10) {
    priorities.push({
      level: 3,
      message:
        'As despesas cresceram proporcionalmente mais que a receita.',
    });
  }

  // Ticket médio caiu
 if (
  previousTicket > 0 &&
  currentTicket > 0 &&
  currentTicket < previousTicket
) {
    priorities.push({
      level: 4,
      message:
        'O ticket médio apresentou queda em relação ao período anterior.',
    });
  }

  // Contas elevadas
  if (currentCtx.pendingPayable > currentCtx.totalIncome * 0.5) {
    priorities.push({
      level: 5,
      message:
        'As contas pendentes representam pressão relevante sobre o caixa.',
    });
  }

  // Compras muito altas
  const topExpense = currentCtx.expenseCategories?.[0];

  if (
    topExpense &&
    topExpense.category === 'compras_mercadorias'
  ) {
    priorities.push({
      level: 6,
      message:
        'Compras de mercadorias seguem como principal pressão financeira da operação.',
    });
  }

  // Ordena prioridades
  priorities.sort((a, b) => a.level - b.level);

  return priorities;
};

const buildOperationalScore = (currentCtx, previousCtx) => {
  let score = 100;

  const strengths = [];
  const weaknesses = [];

  const currentTicket =
    currentCtx.managementReport?.averageTicket || 0;

  const previousTicket =
    previousCtx.managementReport?.averageTicket || 0;

  // Caixa negativo
  if (currentCtx.balance < 0) {
    score -= 20;

    weaknesses.push(
      'Caixa operando com saldo negativo.'
    );
  } else {
    strengths.push(
      'O caixa do período está positivo.'
    );
  }

  // Despesas maiores que receita
  if (currentCtx.totalExpenses > currentCtx.totalIncome) {
    score -= 15;

    weaknesses.push(
      'As despesas estão maiores que as entradas.'
    );
  } else {
    strengths.push(
      'As entradas superam as despesas.'
    );
  }

  // Ticket médio
  // Ticket médio
  if (
    previousTicket > 0 &&
    currentTicket > 0 &&
    currentTicket > previousTicket
  ) {
    strengths.push(
      'O ticket médio apresenta evolução positiva.'
    );
  }

  if (
    previousTicket > 0 &&
    currentTicket > 0 &&
    currentTicket < previousTicket
  ) {
    score -= 10;

    weaknesses.push(
      'O ticket médio caiu em relação ao período anterior.'
    );
  }

  // Contas pendentes
  if (
    currentCtx.pendingPayable >
    currentCtx.totalIncome * 0.5
  ) {
    score -= 10;

    weaknesses.push(
      'As contas pendentes estão elevadas.'
    );
  }

  // Compras muito altas
  const topExpense =
    currentCtx.expenseCategories?.[0];

  if (
    topExpense &&
    topExpense.category === 'compras_mercadorias'
  ) {
    weaknesses.push(
      'Compras seguem como principal pressão financeira.'
    );

    score -= 5;
  }

  // Receita relevante
  if (currentCtx.totalIncome > 50000) {
    strengths.push(
      'A operação apresenta volume financeiro relevante.'
    );
  }

  // Limites
  if (score < 0) score = 0;
  if (score > 100) score = 100;

  // Classificação
  let status = 'Saudável';

  if (score < 80) {
    status = 'Atenção';
  }

  if (score < 60) {
    status = 'Crítico';
  }

  return {
    score,
    status,
    strengths,
    weaknesses,
  };
};

const buildOperationalAlerts = (
  currentCtx,
  previousCtx
) => {
  const alerts = [];

  // Caixa negativo
  if (currentCtx.balance < 0) {
    alerts.push({
      level: 'critical',
      message:
        'Caixa operando com saldo negativo no período.',
    });
  }

  // Despesas maiores que entradas
  if (
    currentCtx.totalExpenses >
    currentCtx.totalIncome
  ) {
    alerts.push({
      level: 'critical',
      message:
        'As despesas ultrapassaram as entradas do período.',
    });
  }

  // Crescimento de despesas
  if (
    previousCtx?.totalExpenses > 0
  ) {
    const growth =
      (
        (currentCtx.totalExpenses -
          previousCtx.totalExpenses) /
        previousCtx.totalExpenses
      ) * 100;

    if (growth > 20) {
      alerts.push({
        level: 'warning',
        message: `Despesas cresceram ${growth.toFixed(
          1
        )}% em relação ao período anterior.`,
      });
    }
  }

  // Queda no ticket médio
  const currentTicket =
    currentCtx.managementReport
      ?.averageTicket || 0;

  const previousTicket =
    previousCtx.managementReport
      ?.averageTicket || 0;

  if (
  previousTicket > 0 &&
  currentTicket > 0 &&
  currentTicket < previousTicket
) {
    const drop =
      (
        (previousTicket -
          currentTicket) /
        previousTicket
      ) * 100;

    if (drop > 10) {
      alerts.push({
        level: 'warning',
        message: `Ticket médio caiu ${drop.toFixed(
          1
        )}% em relação ao período anterior.`,
      });
    }
  }

  // Compras muito altas
  const purchases =
    currentCtx.expenseCategories.find(
      (item) =>
        item.category ===
        'compras_mercadorias'
    );

  if (
    purchases &&
    currentCtx.totalIncome > 0
  ) {
    const percentage =
      (
        purchases.amount /
        currentCtx.totalIncome
      ) * 100;

    if (percentage > 60) {
      alerts.push({
        level: 'warning',
        message: `Compras de mercadorias representam ${percentage.toFixed(
          1
        )}% das entradas do período.`,
      });
    }
  }

  // Contas pendentes elevadas
  if (
    currentCtx.pendingPayable >
    currentCtx.totalIncome * 0.5
  ) {
    alerts.push({
      level: 'warning',
      message:
        'Contas pendentes representam parcela elevada do faturamento.',
    });
  }

  return alerts;
};

const buildAutomaticRecommendations = (ctx) => {
    const recommendations = [];

    const income = Number(ctx.cashTotalIncome || 0);
    const expenses = Number(ctx.cashTotalExpenses || 0);
    const balance = Math.round(Number(ctx.cashBalance || 0) * 100) / 100;

    const topExpense = ctx.cashExpenseCategories?.[0];


    if (balance < 0) {
        recommendations.push(
            'Priorizar a preservação de caixa: avaliar os próximos vencimentos e evitar novas despesas não essenciais.'
        );
    }

    if (topExpense) {

        const label = getCashExpenseCategoryLabel(topExpense.category);


        recommendations.push(
            `Revisar o maior grupo de saída realizada do período: ${label}, que somou ${formatCurrency(topExpense.amount)}.`
        );
    }

    if (ctx.pendingPayable > 0) {
        recommendations.push(
            `Acompanhar as contas a pagar pendentes na posição atual, que totalizam ${formatCurrency(ctx.pendingPayable)}, considerando seus vencimentos e o caixa disponível.`
        );
    }

    if (income === 0 && expenses > 0) {
        recommendations.push(
            'O período teve saídas realizadas sem entradas registradas. Verifique se todos os recebimentos do período foram lançados.'
        );
    }

    if (balance > 0) {
        recommendations.push(
            'Manter o controle financeiro e verificar se o caixa efetivamente disponível permite reservar recursos para os próximos vencimentos.'
        );
    }

    return recommendations;
};

const buildMainOperationalIndicator = (ctx) => {
  const purchases = ctx.expenseCategories.find(
    (item) => item.category === 'compras_mercadorias'
  );

  if (ctx.balance < 0) {
    return `O principal indicador do período é o saldo negativo de ${formatCurrency(Math.abs(ctx.balance))}. Isso mostra que as saídas superaram as entradas e exige preservação imediata de caixa.`;
  }

  if (purchases && ctx.totalIncome > 0) {
    const percentage = (purchases.amount / ctx.totalIncome) * 100;

    if (percentage > 60) {
      return `O principal indicador do período é o peso das compras de mercadorias, que representam ${percentage.toFixed(1)}% das entradas. Isso pode pressionar o caixa se não houver giro suficiente.`;
    }
  }

  if (ctx.pendingPayable > ctx.totalIncome * 0.5) {
    return `O principal indicador do período é o volume de contas pendentes, que representa pressão relevante sobre o caixa.`;
  }

  return 'O principal indicador do período é manter o equilíbrio entre entradas, saídas, compras e contas pendentes.';
};

const buildOperationalBehavior = (ctx) => {
  const behaviors = [];

  const entries = ctx.entries || [];

  if (entries.length === 0) {
    return behaviors;
  }

  const weekDays = [
    'domingo',
    'segunda-feira',
    'terça-feira',
    'quarta-feira',
    'quinta-feira',
    'sexta-feira',
    'sábado',
  ];

  const incomeByDay = {};
  const expenseByDay = {};

  entries.forEach((entry) => {
    const date = new Date(entry.date);
    const dayName = weekDays[date.getDay()];
    const amount = Math.abs(Number(entry.amount || 0));

    if (entry.type === 'income') {
      incomeByDay[dayName] = (incomeByDay[dayName] || 0) + amount;
    }

    if (entry.type === 'expense') {
      expenseByDay[dayName] = (expenseByDay[dayName] || 0) + amount;
    }
  });

  const topIncomeDay = Object.entries(incomeByDay)
    .map(([day, amount]) => ({ day, amount }))
    .sort((a, b) => b.amount - a.amount)[0];

  const weakIncomeDay = Object.entries(incomeByDay)
  .map(([day, amount]) => ({ day, amount }))
  .sort((a, b) => a.amount - b.amount)[0];

  if (topIncomeDay) {
    behaviors.push(
      `O dia com maior concentração de entradas foi ${topIncomeDay.day}, com ${formatCurrency(topIncomeDay.amount)}.`
    );
  }
  const topExpenseDay = Object.entries(expenseByDay)
    .map(([day, amount]) => ({ day, amount }))
    .sort((a, b) => b.amount - a.amount)[0];

  if (weakIncomeDay) {
  behaviors.push(
    `O dia com menor volume de entradas foi ${weakIncomeDay.day}, com ${formatCurrency(weakIncomeDay.amount)}.`
  );
}
  
  const totalIncomeDays = Object.values(incomeByDay).reduce(
  (acc, value) => acc + value,
  0
);

if (
  topIncomeDay &&
  totalIncomeDays > 0
) {
  const concentration =
    (topIncomeDay.amount / totalIncomeDays) * 100;

  if (concentration > 35) {
    behaviors.push(
      `As entradas estão muito concentradas em ${topIncomeDay.day}, representando ${concentration.toFixed(1)}% do faturamento do período.`
    );
  }
}

  if (topExpenseDay) {
    behaviors.push(
      `O dia com maior concentração de saídas foi ${topExpenseDay.day}, com ${formatCurrency(topExpenseDay.amount)}.`
    );
  }

  if (
    topIncomeDay &&
    topExpenseDay &&
    topIncomeDay.day === topExpenseDay.day
  ) {
    behaviors.push(
      'Entradas e saídas se concentram no mesmo dia da semana, exigindo atenção ao fluxo diário de caixa.'
    );
  }

  const firstHalfEntries = entries.filter((entry) => {
    const day = new Date(entry.date).getDate();
    return day <= 15;
  });

  const secondHalfEntries = entries.filter((entry) => {
    const day = new Date(entry.date).getDate();
    return day > 15;
  });

  const firstHalfIncome = firstHalfEntries
    .filter((entry) => entry.type === 'income')
    .reduce((acc, entry) => acc + Math.abs(Number(entry.amount || 0)), 0);

  const secondHalfIncome = secondHalfEntries
    .filter((entry) => entry.type === 'income')
    .reduce((acc, entry) => acc + Math.abs(Number(entry.amount || 0)), 0);

  const firstHalfExpenses = firstHalfEntries
    .filter((entry) => entry.type === 'expense')
    .reduce((acc, entry) => acc + Math.abs(Number(entry.amount || 0)), 0);

  const secondHalfExpenses = secondHalfEntries
    .filter((entry) => entry.type === 'expense')
    .reduce((acc, entry) => acc + Math.abs(Number(entry.amount || 0)), 0);

  const weekendIncome =
  (incomeByDay['sábado'] || 0) +
  (incomeByDay['domingo'] || 0);

if (
  totalIncomeDays > 0 &&
  weekendIncome / totalIncomeDays > 0.4
) {
  behaviors.push(
    'A operação demonstra forte dependência do movimento de fim de semana.'
  );
}

  if (secondHalfIncome > firstHalfIncome * 1.2) {
    behaviors.push(
      'As entradas aceleraram na segunda metade do período, indicando melhora recente no ritmo de vendas ou recebimentos.'
    );
  }

  if (firstHalfIncome > secondHalfIncome * 1.2) {
    behaviors.push(
      'As entradas foram mais fortes na primeira metade do período, indicando desaceleração recente no ritmo de vendas ou recebimentos.'
    );
  }

  if (secondHalfExpenses > firstHalfExpenses * 1.2) {
    behaviors.push(
      'As saídas aceleraram na segunda metade do período, indicando aumento recente de pressão financeira.'
    );
  }

  if (firstHalfExpenses > secondHalfExpenses * 1.2) {
    behaviors.push(
      'As saídas foram mais concentradas na primeira metade do período.'
    );
  }

  const purchaseEntries = entries.filter(
    (entry) =>
      entry.type === 'expense' &&
      entry.category === 'compras_mercadorias'
  );

  const purchaseTotal = purchaseEntries.reduce(
    (acc, entry) => acc + Math.abs(Number(entry.amount || 0)),
    0
  );

  if (purchaseTotal > 0 && ctx.totalExpenses > 0) {
    const purchaseShare = (purchaseTotal / ctx.totalExpenses) * 100;

    if (purchaseShare > 50) {
      behaviors.push(
        `As compras de mercadorias representam ${purchaseShare.toFixed(1)}% das saídas do período, mostrando forte peso operacional nas compras.`
      );
}
    if (purchaseShare > 70) {
  behaviors.push(
    'O nível de compras está muito elevado em relação ao porte operacional do período.'
  );
}
  }


  return behaviors;
};

const buildStrategicRecommendations = (ctx) => {
  const recommendations = [];

  const purchases = ctx.expenseCategories.find(
    (item) => item.category === 'compras_mercadorias'
  );

  // Caixa negativo
  if (ctx.balance < 0) {
    recommendations.push(
      'Minha prioridade imediata seria preservar caixa e evitar novas despesas não essenciais.'
    );
  }

  // Compras muito altas
  if (
    purchases &&
    ctx.totalIncome > 0
  ) {
    const percentage =
      (purchases.amount / ctx.totalIncome) * 100;

    if (percentage > 60) {
      recommendations.push(
        'Eu reduziria temporariamente o ritmo de compras até melhorar o equilíbrio do caixa.'
      );
    }

    if (percentage > 75) {
      recommendations.push(
        'O volume de compras está muito acima do ideal. O foco agora deve ser aumentar giro antes de novas reposições.'
      );
    }
  }

  // Contas pendentes
  if (
    ctx.pendingPayable >
    ctx.totalIncome * 0.4
  ) {
    recommendations.push(
      'Minha recomendação seria acompanhar vencimentos diariamente para evitar pressão acumulada no caixa.'
    );
  }

  // Ticket médio
  const ticket =
    ctx.managementReport?.averageTicket || 0;

  if (ticket > 0 && ticket < 25) {
    recommendations.push(
      'Eu trabalharia estratégias simples para elevar ticket médio, como combos e produtos complementares.'
    );
  }

  // Caixa positivo
  if (
    ctx.balance > 0 &&
    ctx.pendingPayable <
      ctx.totalIncome * 0.3
  ) {
    recommendations.push(
      'A operação apresenta espaço para crescimento controlado mantendo equilíbrio financeiro.'
    );
  }

  // Estoque
  const stock =
  getInventoryEstimatedPosition(ctx);

  if (
    stock > ctx.totalIncome
  ) {
    recommendations.push(
      'O estoque financeiro parece elevado em relação ao faturamento atual. Eu focaria em giro antes de ampliar compras.'
    );
  }

  return recommendations;
};

const buildOperationalPlan = (ctx) => {
  const plans = [];

  const purchases = ctx.expenseCategories.find(
    (item) => item.category === 'compras_mercadorias'
  );

  // Caixa negativo
  if (ctx.balance < 0) {
    plans.push(
      'Preservar caixa imediatamente até estabilizar o resultado operacional.'
    );
  }

  // Compras elevadas
  if (
    purchases &&
    ctx.totalIncome > 0
  ) {
    const percentage =
      (purchases.amount / ctx.totalIncome) * 100;

    if (percentage > 70) {
      plans.push(
        'Reduzir temporariamente compras e focar aumento de giro do estoque atual.'
      );
    }
  }

  // Ticket médio
  const ticket =
    ctx.managementReport?.averageTicket || 0;

  if (ticket > 0 && ticket < 25) {
    plans.push(
      'Criar ações para elevar ticket médio com combos, adicionais e produtos complementares.'
    );
  }

  // Fim de semana
  const saturdayIncome =
    ctx.weekdayIncome?.sábado || 0;

  const sundayIncome =
    ctx.weekdayIncome?.domingo || 0;

  const weekendIncome =
    saturdayIncome + sundayIncome;

  if (
    ctx.totalIncome > 0 &&
    weekendIncome / ctx.totalIncome > 0.35
  ) {
    plans.push(
      'Fortalecer campanhas e ações comerciais para o fim de semana, principal período operacional da loja.'
    );
  }

  // Contas pendentes
  if (
    ctx.pendingPayable >
    ctx.totalIncome * 0.35
  ) {
    plans.push(
      'Acompanhar contas pendentes diariamente para evitar pressão acumulada de vencimentos.'
    );
  }

  // Estoque
  const stock =
  getInventoryEstimatedPosition(ctx);

  if (
    stock > ctx.totalIncome
  ) {
    plans.push(
      'Priorizar giro de estoque antes de ampliar reposições.'
    );
  }

  // Crescimento saudável
  if (
    ctx.balance > 0 &&
    ctx.pendingPayable <
      ctx.totalIncome * 0.25
  ) {
    plans.push(
      'A operação permite crescimento controlado mantendo equilíbrio financeiro.'
    );
  }

  return plans;
};

const buildStrategicSimulation = (ctx) => {
  const simulations = [];

  const absBalance = Math.abs(ctx.balance || 0);

  // Caixa negativo
  if (ctx.balance < 0) {
    simulations.push({
      type: 'cash_recovery',
      message: `Para equilibrar o caixa atual, a operação precisaria gerar aproximadamente ${formatCurrency(absBalance)} adicionais sem aumentar despesas.`,
    });
  }

  // Compras
  const purchases = ctx.expenseCategories.find(
    (item) => item.category === 'compras_mercadorias'
  );

  if (
    purchases &&
    ctx.totalIncome > 0
  ) {
    const purchaseShare =
      (purchases.amount / ctx.totalIncome) * 100;

    simulations.push({
      type: 'purchase_share',
      message: `As compras atuais representam ${purchaseShare.toFixed(1)}% das entradas do período.`,
    });

    if (purchaseShare > 70) {
      const suggestedPurchases =
        ctx.totalIncome * 0.55;

      simulations.push({
        type: 'purchase_reduction',
        message: `Para uma operação mais equilibrada, as compras deveriam ficar próximas de ${formatCurrency(suggestedPurchases)} neste nível de faturamento.`,
      });
    }
  }

  // Ticket médio
  const ticket =
    ctx.managementReport?.averageTicket || 0;

  const commands =
    ctx.managementReport?.totalOrders || 0;

  if (ticket > 0 && commands > 0) {
    const simulatedTicket =
      ticket + 5;

    const projectedRevenue =
      simulatedTicket * commands;

    simulations.push({
      type: 'ticket_growth',
      message: `Se o ticket médio subisse para ${formatCurrency(simulatedTicket)}, o faturamento projetado seria aproximadamente ${formatCurrency(projectedRevenue)}.`,
    });
  }

  // Crescimento
  if (ctx.totalIncome > 0) {
    const targetGrowth =
      ctx.totalIncome * 1.15;

    simulations.push({
      type: 'growth_projection',
      message: `Uma meta saudável de crescimento seria atingir aproximadamente ${formatCurrency(targetGrowth)} em entradas mantendo controle operacional.`,
    });
  }

  return simulations;
};

const buildExecutiveDecision = (ctx) => {
  const decisions = [];

  const purchases = ctx.expenseCategories.find(
    (item) => item.category === 'compras_mercadorias'
  );

  // Caixa negativo
  if (ctx.balance < 0) {
    decisions.push(
      'Eu evitaria assumir novas despesas até estabilizar o caixa operacional.'
    );
  }

  // Compras elevadas
  if (
    purchases &&
    ctx.totalIncome > 0
  ) {
    const purchaseShare =
      (purchases.amount / ctx.totalIncome) * 100;

    if (purchaseShare > 75) {
      decisions.push(
        'Eu reduziria temporariamente o ritmo de compras antes de ampliar estoque.'
      );
    }
  }

  // Contas pendentes
  if (
    ctx.pendingPayable >
    ctx.totalIncome * 0.4
  ) {
    decisions.push(
      'A pressão de contas pendentes exige acompanhamento financeiro diário.'
    );
  }

  // Resultado saudável
  if (
    ctx.balance > 0 &&
    ctx.pendingPayable <
      ctx.totalIncome * 0.25
  ) {
    decisions.push(
      'A operação demonstra espaço para crescimento controlado com responsabilidade financeira.'
    );
  }

  // Estoque elevado
 const stock =
  getInventoryEstimatedPosition(ctx);

  if (
    stock > ctx.totalIncome
  ) {
    decisions.push(
      'Eu priorizaria giro do estoque antes de aumentar reposições.'
    );
  }

  // Situação crítica
  if (
    ctx.balance < 0 &&
    ctx.pendingPayable >
      ctx.totalIncome * 0.35
  ) {
    decisions.push(
      'Minha prioridade absoluta seria recuperar equilíbrio financeiro antes de expandir operação ou assumir novos compromissos.'
    );
  }

  return decisions;
};

const buildExecutiveMemory = (
  currentCtx,
  previousCtx
) => {
  const memories = [];

  if (!previousCtx) {
    return memories;
  }

  // Caixa
  if (
    currentCtx.balance < 0 &&
    previousCtx.balance < 0
  ) {
    memories.push(
      'O caixa permanece pressionado em relação ao período anterior.'
    );
  }

  if (
    currentCtx.balance > previousCtx.balance &&
    currentCtx.balance > 0
  ) {
    memories.push(
      'O resultado operacional demonstra melhora em relação ao período anterior.'
    );
  }

  if (
    currentCtx.balance < previousCtx.balance
  ) {
    memories.push(
      'O resultado operacional piorou em relação ao período anterior.'
    );
  }

  // Compras
  const currentPurchases =
    currentCtx.expenseCategories.find(
      (item) =>
        item.category === 'compras_mercadorias'
    );

  const previousPurchases =
    previousCtx.expenseCategories.find(
      (item) =>
        item.category === 'compras_mercadorias'
    );

  if (
    currentPurchases &&
    previousPurchases &&
    currentCtx.totalIncome > 0 &&
    previousCtx.totalIncome > 0
  ) {
    const currentShare =
      (currentPurchases.amount /
        currentCtx.totalIncome) *
      100;

    const previousShare =
      (previousPurchases.amount /
        previousCtx.totalIncome) *
      100;

    if (
      currentShare > previousShare
    ) {
      memories.push(
        'A pressão de compras aumentou em relação ao período anterior.'
      );
    }

    if (
      currentShare < previousShare
    ) {
      memories.push(
        'O peso das compras reduziu em relação ao período anterior.'
      );
    }
  }

  // Contas pendentes
  if (
    currentCtx.pendingPayable >
    previousCtx.pendingPayable
  ) {
    memories.push(
      'As contas pendentes cresceram em relação ao período anterior.'
    );
  }

  if (
    currentCtx.pendingPayable <
    previousCtx.pendingPayable
  ) {
    memories.push(
      'As contas pendentes reduziram em relação ao período anterior.'
    );
  }

  // Receita
  if (
    currentCtx.totalIncome >
    previousCtx.totalIncome
  ) {
    memories.push(
      'A receita operacional aumentou em relação ao período anterior.'
    );
  }

  if (
    currentCtx.totalIncome <
    previousCtx.totalIncome
  ) {
    memories.push(
      'A receita operacional caiu em relação ao período anterior.'
    );
  }

  return memories;
};

const buildExecutiveResponseStyle = (
  question
) => {
  const lower =
    question.toLowerCase();

  // Perguntas objetivas
  if (
    lower.includes('acha') ||
    lower.includes('preocupa') ||
    lower.includes('vale a pena') ||
    lower.includes('estamos evoluindo') ||
    lower.includes('recuperação') ||
    lower.includes('recuperacao') ||
    lower.includes('piorando') ||
    lower.includes('melhorou') ||
    lower.includes('focaria') ||
    lower.includes('contrataria') ||
    lower.includes('abriria') ||
    lower.includes('investir')
  ) {
    return 'executive_short';
  }

  // Perguntas profundas
  if (
    lower.includes('análise') ||
    lower.includes('analise') ||
    lower.includes('detalhada') ||
    lower.includes('completa') ||
    lower.includes('relatório') ||
    lower.includes('relatorio')
  ) {
    return 'executive_long';
  }

  return 'normal';
};

  const buildSmartGoal = (
  ctx,
  operationalScore,
  actionPlan,
  strategicSimulations,
  horizon = 'general'
  ) => {

     if (horizon === 'daily') {
  return {
    period: 'diário',
    mainGoal:
      'Preservar caixa e evitar novas pressões financeiras.',
    financialGoal:
      'Não ampliar o saldo negativo.',
    operationalGoal:
      'Priorizar vendas e evitar compras não urgentes.',
    successIndicator:
      'Fechar o dia sem deterioração do caixa.',
  };
}

    if (horizon === 'weekly') {
  return {
    period: 'semanal',
    mainGoal:
      `Recuperar ${formatCurrency(
        Math.abs(ctx.balance)
      )} do saldo negativo.`,
    financialGoal:
      'Aumentar geração de caixa.',
    operationalGoal:
      'Melhorar giro e reduzir compras.',
    successIndicator:
      'Encerrar a semana com melhora financeira.',
  };
}

    if (horizon === 'monthly') {
  return {
    period: 'mensal',
    mainGoal:
      'Voltar ao equilíbrio financeiro.',
    financialGoal:
      'Fechar o mês com saldo positivo.',
    operationalGoal:
      'Reduzir peso das compras e melhorar margem.',
    successIndicator:
      'Score operacional acima de 70.',
  };
}

  let mainGoal = 'Manter crescimento com equilíbrio operacional.';
  let financialGoal = 'Preservar caixa e manter despesas proporcionais às entradas.';
  let operationalGoal = 'Manter giro saudável, controle de compras e estabilidade operacional.';
  let successIndicator = 'Manter score operacional saudável.';
  let period = 'curto prazo';

  if (ctx.balance < 0) {
    mainGoal = `Eliminar o saldo negativo de ${formatCurrency(Math.abs(ctx.balance))}.`;
    financialGoal = `Gerar pelo menos ${formatCurrency(Math.abs(ctx.balance))} adicionais sem aumentar despesas.`;
    operationalGoal = 'Reduzir compras temporariamente e acelerar o giro do estoque atual.';
    successIndicator = 'Voltar o caixa para saldo positivo.';
    period = 'imediato';
  }

  const purchases = ctx.expenseCategories.find(
    (item) => item.category === 'compras_mercadorias'
  );

  if (purchases && ctx.totalIncome > 0) {
    const purchaseShare = (purchases.amount / ctx.totalIncome) * 100;

    if (purchaseShare > 70) {
      operationalGoal =
        'Reduzir o peso das compras para uma faixa mais saudável e priorizar venda do estoque atual.';

      successIndicator =
        'Compras abaixo de 60% das entradas e caixa em recuperação.';
    }
  }

  if (operationalScore?.score < 60) {
    period = 'urgente';
    mainGoal = 'Recuperar saúde operacional antes de expandir.';
    successIndicator = 'Elevar o score operacional para pelo menos 70/100.';
  }

  if (
    ctx.balance > 0 &&
    ctx.pendingPayable < ctx.totalIncome * 0.3
  ) {
    mainGoal = 'Crescer com controle e preservar margem.';
    financialGoal = 'Manter saldo positivo e evitar aumento desnecessário de despesas.';
    operationalGoal = 'Aumentar vendas sem elevar compras acima do ritmo de giro.';
    successIndicator = 'Manter caixa positivo, compras controladas e score saudável.';
    period = 'mensal';
  }
  return {
    period,
    mainGoal,
    financialGoal,
    operationalGoal,
    successIndicator,
  };
};

const buildManagerCopilot = ({
  type,
  currentCtx,
  operationalPriorities,
  operationalTrends,
  temporalMemories,
  operationalBehavior,
  strategicRecommendations,
  operationalScore,
  operationalAlerts,
}) => {
  const currentMonth = currentCtx.periodLabel || 'Período atual';

  const prioritiesText =
    operationalPriorities.length > 0
      ? operationalPriorities
          .map((item, index) => `${index + 1}. ${item.message}`)
          .join('\n')
      : 'Nenhuma prioridade crítica identificada.';

  const trendsText =
    operationalTrends.length > 0
      ? operationalTrends.map((item) => `• ${item}`).join('\n')
      : 'Ainda não identifiquei tendência operacional relevante.';

  const alertsText =
    operationalAlerts && operationalAlerts.length > 0
      ? operationalAlerts.map((alert) => `⚠️ ${alert.message}`).join('\n')
      : 'Nenhum alerta operacional relevante identificado.';

  const behaviorText =
  operationalBehavior && operationalBehavior.length > 0
    ? operationalBehavior.map((item) => `• ${item}`).join('\n')
    : 'Ainda não identifiquei padrão operacional suficiente neste período.';

  const recommendationsText =
  strategicRecommendations &&
  strategicRecommendations.length > 0
    ? strategicRecommendations
        .map((item) => `• ${item}`)
        .join('\n')
    : 'Nenhuma recomendação estratégica relevante identificada.';

  if (type === 'morning') {
    return `
Bom dia, Rodrigo.

Panorama do Bebcom hoje:

${trendsText}

Prioridades do dia:
${prioritiesText}

Alertas automáticos:
${alertsText}


Minha percepção:
Hoje o principal foco deve ser preservar caixa, controlar compras e acompanhar o ritmo operacional da loja.

Sugestão prática:
Defina uma prioridade operacional para acompanhar ao longo do dia.
    `.trim();
  }

  if (type === 'operation') {
    return `
Análise operacional do Bebcom em ${currentMonth}:

Prioridades identificadas:
${prioritiesText}

Tendências operacionais:
${trendsText}

Alertas automáticos:
${alertsText}

Leitura gerencial:
A operação apresenta pontos que exigem atenção principalmente em caixa, despesas e equilíbrio operacional.

Minha percepção:
O crescimento precisa acontecer com controle financeiro e operacional para preservar margem e saúde do caixa.
    `.trim();
  }

  if (type === 'panorama') {
    return `
Panorama executivo do Bebcom — ${currentMonth}

Tendências:
${trendsText}

Prioridades:
${prioritiesText}

Alertas automáticos:
${alertsText}

Visão gerencial:
O Bebcom já possui operação relevante e movimentação consistente, mas os números mostram necessidade de equilíbrio entre crescimento, despesas e geração de caixa.
    `.trim();
  }

  if (type === 'month') {
    return `
Resumo gerencial de ${currentMonth}:

Prioridades do período:
${prioritiesText}

Tendências identificadas:
${trendsText}

${
  temporalMemories.length > 0
    ? `
Memória operacional:
${temporalMemories
  .map((item) => `• ${item}`)
  .join('\n')}
`
    : ''
}

Comportamento operacional:
${behaviorText}

Recomendações estratégicas:
${recommendationsText}

Alertas automáticos:
${alertsText}

Minha percepção gerencial:
O período mostra comportamento operacional que exige atenção principalmente sobre caixa, despesas e desempenho financeiro.
    `.trim();
  }

  if (type === 'score') {
  return `
🏅 SCORE GERENCIAL — ${currentMonth}

━━━━━━━━━━━━━━━━━━

📊 Nota da operação

${operationalScore.score}/100

🏷️ Classificação

${operationalScore.status}

━━━━━━━━━━━━━━━━━━

🟢 Pontos fortes

${
  operationalScore.strengths.length > 0
    ? operationalScore.strengths.map((item) => `• ${item}`).join('\n')
    : 'Nenhum ponto forte relevante identificado.'
}

━━━━━━━━━━━━━━━━━━

⚠️ Pontos de atenção

${
  operationalScore.weaknesses.length > 0
    ? operationalScore.weaknesses.map((item) => `• ${item}`).join('\n')
    : 'Nenhum ponto crítico identificado.'
}

━━━━━━━━━━━━━━━━━━

💡 Minha leitura

${
  operationalScore.score >= 80
    ? 'A operação demonstra boa saúde financeira e operacional.'
    : operationalScore.score >= 60
      ? 'A operação merece acompanhamento, mas ainda apresenta estabilidade.'
      : 'A operação exige atenção gerencial. O foco deve estar em caixa, compras e controle de despesas.'
}

━━━━━━━━━━━━━━━━━━

👉 Próxima ação sugerida

Priorize os pontos críticos listados acima. Pequenas melhorias nas maiores pressões financeiras costumam gerar grande impacto no resultado.
    `.trim();
}

  return `
Resumo operacional do Bebcom:

${prioritiesText}

${trendsText}

Alertas automáticos:
${alertsText}
  `.trim();
};

const hasReliableComparisonData = (ctx) => {
  if (!ctx) return false;

  const hasEntries = ctx.entries && ctx.entries.length > 0;
  const hasIncome = ctx.totalIncome > 0;
  const hasExpenses = ctx.totalExpenses > 0;

  return hasEntries && hasIncome && hasExpenses;
};

const buildComparisonAnswer = (currentCtx, compareCtx) => {
  const currentReliable = hasReliableComparisonData(currentCtx);
  const compareReliable = hasReliableComparisonData(compareCtx);

  if (!currentReliable || !compareReliable) {
    return `
📊 COMPARATIVO FINANCEIRO

Período-base: ${compareCtx.periodLabel}
Período analisado: ${currentCtx.periodLabel}

Base de dados: lançamentos gerais registrados.
O resultado corresponde à diferença entre entradas e saídas registradas e não representa lucro ou prejuízo da DRE, fluxo de caixa realizado ou saldo bancário.

${!currentReliable && !compareReliable
            ? 'Não encontrei dados suficientes em ambos os períodos para fazer um comparativo financeiro confiável.'
            : `Não encontrei dados suficientes em ${!compareReliable ? compareCtx.periodLabel : currentCtx.periodLabel} para fazer um comparativo financeiro confiável.`}

Os valores apresentados correspondem aos lançamentos encontrados. Valores zerados em períodos com dados insuficientes não comprovam ausência de movimentação financeira.

Dados encontrados:
${compareCtx.periodLabel}:
• Entradas financeiras: ${formatCurrency(compareCtx.totalIncome)}
• Saídas financeiras: ${formatCurrency(compareCtx.totalExpenses)}
• Resultado dos lançamentos: ${formatCurrency(compareCtx.balance)}

${currentCtx.periodLabel}:
• Entradas financeiras: ${formatCurrency(currentCtx.totalIncome)}
• Saídas financeiras: ${formatCurrency(currentCtx.totalExpenses)}
• Resultado dos lançamentos: ${formatCurrency(currentCtx.balance)}

Minha leitura:
Não é possível concluir que o resultado dos lançamentos melhorou ou piorou sem registros financeiros suficientes nos dois períodos.

Próxima ação sugerida:
Verifique se os lançamentos de entradas e saídas financeiras dos dois períodos estão completos antes de tomar decisões com base no comparativo.
    `.trim();
  }

  const revenueVariation = calculateVariation(
    currentCtx.totalIncome,
    compareCtx.totalIncome
  );

  const expenseVariation = calculateVariation(
    currentCtx.totalExpenses,
    compareCtx.totalExpenses
  );

  const resultDifference =
    Number(currentCtx.balance || 0) -
    Number(compareCtx.balance || 0);

  const crossedFromLossToProfit =
    Number(compareCtx.balance || 0) < 0 &&
    Number(currentCtx.balance || 0) > 0;

  const crossedFromProfitToLoss =
    Number(compareCtx.balance || 0) > 0 &&
    Number(currentCtx.balance || 0) < 0;

  let resultStatus = '';

    if (crossedFromLossToProfit) {
        resultStatus = '✅ Passou de resultado negativo para positivo';
    } else if (crossedFromProfitToLoss) {
        resultStatus = '⚠️ Passou de resultado positivo para negativo';
  } else if (resultDifference > 0) {
    resultStatus = `✅ Melhorou ${formatCurrency(resultDifference)}`;
  } else if (resultDifference < 0) {
    resultStatus = `⚠️ Piorou ${formatCurrency(Math.abs(resultDifference))}`;
  } else {
    resultStatus = 'Estável';
  }

    let reading = 'O resultado dos lançamentos permaneceu estável entre os períodos.';

  if (
    currentCtx.totalIncome > compareCtx.totalIncome &&
    currentCtx.balance < compareCtx.balance
  ) {
    reading =
        'As entradas financeiras aumentaram, porém o resultado dos lançamentos piorou. É necessário avaliar a composição das saídas registradas. A existência de perda de margem deve ser verificada por meio da DRE.';
  } else if (resultDifference > 0) {
      reading =
          'O resultado dos lançamentos melhorou em relação ao período comparado.';
  } else if (resultDifference < 0) {
      reading =
          'O resultado dos lançamentos piorou em relação ao período comparado.';
  }

  return `
📊 COMPARATIVO FINANCEIRO

Período-base: ${compareCtx.periodLabel}
Período analisado: ${currentCtx.periodLabel}

Base de dados: lançamentos gerais registrados.
O resultado corresponde à diferença entre entradas e saídas registradas e não representa lucro ou prejuízo da DRE, fluxo de caixa realizado ou saldo bancário.

Entradas financeiras:
${compareCtx.periodLabel}: ${formatCurrency(compareCtx.totalIncome)}
${currentCtx.periodLabel}: ${formatCurrency(currentCtx.totalIncome)}
Variação: ${revenueVariation !== null ? `${revenueVariation.toFixed(1)}%` : 'sem base'}

Saídas financeiras:
${compareCtx.periodLabel}: ${formatCurrency(compareCtx.totalExpenses)}
${currentCtx.periodLabel}: ${formatCurrency(currentCtx.totalExpenses)}
Variação: ${expenseVariation !== null ? `${expenseVariation.toFixed(1)}%` : 'sem base'}

Resultado dos lançamentos:
${compareCtx.periodLabel}: ${formatCurrency(compareCtx.balance)}
${currentCtx.periodLabel}: ${formatCurrency(currentCtx.balance)}

Diferença:
${formatCurrency(resultDifference)}

Situação:
${resultStatus}

Minha leitura:
${reading}

Minha posição:
Eu analisaria esse comparativo junto com compras, contas pendentes e ticket médio para entender se houve crescimento saudável ou apenas maior movimentação financeira.
  `.trim();
};

const buildTicketComparisonAnswer = (currentCtx, compareCtx) => {
  const currentTicket = currentCtx.managementReport?.averageTicket || 0;
  const compareTicket = compareCtx.managementReport?.averageTicket || 0;

  const currentRevenue = currentCtx.managementReport?.netRevenue || 0;
  const compareRevenue = compareCtx.managementReport?.netRevenue || 0;

  const currentTickets = currentCtx.managementReport?.totalTickets || 0;
  const compareTickets = compareCtx.managementReport?.totalTickets || 0;

  if (
    currentTicket <= 0 ||
    compareTicket <= 0 ||
    currentTickets <= 0 ||
    compareTickets <= 0
  ) {
    return `
📊 COMPARATIVO DE TICKET MÉDIO

Período-base: ${compareCtx.periodLabel}
Período analisado: ${currentCtx.periodLabel}

Não há dados gerenciais suficientes para comparar ticket médio com segurança.

Dados encontrados:
${compareCtx.periodLabel}:
• Ticket médio: ${formatCurrency(compareTicket)}
• Total de comandas: ${compareTickets}
• Receita líquida gerencial: ${formatCurrency(compareRevenue)}

${currentCtx.periodLabel}:
• Ticket médio: ${formatCurrency(currentTicket)}
• Total de comandas: ${currentTickets}
• Receita líquida gerencial: ${formatCurrency(currentRevenue)}
Minha leitura:
Antes de concluir melhora ou queda no ticket médio, é necessário ter receita líquida e total de comandas lançados nos dois períodos.

Próxima ação sugerida:
Alimente o Relatório Gerencial dos dois períodos para permitir uma análise confiável de ticket médio.
    `.trim();
  }

  const ticketVariation = calculateVariation(currentTicket, compareTicket);
  const revenueVariation = calculateVariation(currentRevenue, compareRevenue);
  const volumeVariation = calculateVariation(currentTickets, compareTickets);

  let reading = 'O ticket médio ficou estável no comparativo.';

  if (currentTicket > compareTicket && currentTickets < compareTickets) {
    reading =
      'O ticket médio aumentou, enquanto o número de comandas diminuiu. Isso indica maior valor médio por comanda, mas menor volume de comandas registradas.';
  } else if (currentTicket > compareTicket) {
    reading =
      'O ticket médio melhorou em relação ao período comparado, indicando aumento no valor médio por venda.';
  } else if (currentTicket < compareTicket) {
    reading =
      'O ticket médio caiu em relação ao período comparado. Vale revisar mix de produtos, combos e estratégias de venda.';
  }

  return `
📊 COMPARATIVO DE TICKET MÉDIO

Período-base: ${compareCtx.periodLabel}
Período analisado: ${currentCtx.periodLabel}

Ticket médio:
${compareCtx.periodLabel}: ${formatCurrency(compareTicket)}
${currentCtx.periodLabel}: ${formatCurrency(currentTicket)}
Variação: ${ticketVariation.toFixed(1)}%

Receita líquida gerencial:
${compareCtx.periodLabel}: ${formatCurrency(compareRevenue)}
${currentCtx.periodLabel}: ${formatCurrency(currentRevenue)}
Variação: ${revenueVariation.toFixed(1)}%

Total de comandas:
${compareCtx.periodLabel}: ${compareTickets}
${currentCtx.periodLabel}: ${currentTickets}
Variação: ${volumeVariation.toFixed(1)}%

Minha leitura:
${reading}

Minha sugestão:
Use esse comparativo para entender se a evolução da receita líquida gerencial está associada à variação do número de comandas, do valor médio por comanda ou de ambos.
  `.trim();
};
const getEducationalAnswer = (question) => {
  const lower = question.toLowerCase();

  // COMO FUNCIONA
  if (
    lower.includes('como funciona o site') ||
    lower.includes('como funciona')
  ) {
    return `
O Bebcom Financeiro funciona como uma central de gestão financeira, operacional e estratégica.

Você pode:
• lançar entradas e saídas
• controlar contas a pagar e receber
• acompanhar fluxo de caixa
• analisar DRE mensal
• visualizar dashboards
• acompanhar indicadores
• utilizar a IA Bebcom para análises e decisões gerenciais

O objetivo do sistema é ajudar na tomada de decisão e no controle inteligente da operação.
    `.trim();
  }

  // LANÇAMENTOS
  if (
    lower.includes('como faço os lançamentos') ||
    lower.includes('como lançar')
  ) {
    return `
Os lançamentos representam entradas e saídas financeiras da operação.

Exemplos:
• vendas
• compras
• despesas
• pagamentos
• recebimentos

Cada lançamento ajuda a compor:
• fluxo de caixa
• DRE
• dashboards
• análises da IA Bebcom

O ideal é manter os lançamentos sempre organizados por:
• categoria
• centro de custo
• canal de venda
• data correta da competência.
    `.trim();
  }

  // CENTRO DE CUSTO
  if (lower.includes('centro de custo')) {
    return `
Centro de custo é a área responsável por determinada despesa ou operação.

Exemplos:
• Operação Loja
• Administrativo
• Financeiro
• Estrutura

Isso ajuda a identificar onde o dinheiro está sendo gasto e quais áreas consomem mais recursos.
    `.trim();
  }

  // CANAL DE VENDA
  if (lower.includes('canal de venda')) {
    return `
Canal de venda é a origem da venda realizada.

Exemplos:
• Loja Física
• Delivery
• iFood
• WhatsApp
• Bebcom Delivery

Isso ajuda a entender quais canais vendem mais e geram melhor resultado.
    `.trim();
  }

  // LUCRO LIQUIDO
  if (lower.includes('lucro líquido')) {
    return `
Lucro líquido é o valor que sobra após descontar todas as despesas da empresa.

Exemplo:

Receita: R$ 10.000
Despesas: R$ 8.000

Lucro líquido:
R$ 2.000

Esse indicador mostra se a operação realmente está gerando resultado positivo.
    `.trim();
  }

  // MARGEM LIQUIDA
  if (lower.includes('margem líquida')) {
    return `
Margem líquida mostra quanto da receita realmente virou lucro.

Exemplo:

Receita: R$ 10.000
Lucro líquido: R$ 2.000

Margem líquida:
20%

Quanto maior a margem líquida, maior a eficiência financeira da operação.
    `.trim();
  }

  // MARGEM BRUTA
  if (lower.includes('margem bruta')) {
    return `
Margem bruta mede o lucro da operação antes das despesas administrativas, financeiras e operacionais.

Ela ajuda a entender se os produtos vendidos possuem boa rentabilidade.
    `.trim();
  }

  // MARGEM OPERACIONAL
  if (lower.includes('margem operacional')) {
    return `
Margem operacional mede a eficiência da operação principal da empresa.

Ela mostra quanto sobra após os custos operacionais da atividade.
    `.trim();
  }

  return null;
};

const getKnowledgeBaseAnswer = (question, ctx) => {
  const lower = question.toLowerCase();

  let bestMatch = null;
  let highestScore = 0;

  iaKnowledgeBase.forEach((item) => {
    let score = 0;

    item.keywords.forEach((keyword) => {
      if (lower.includes(keyword.toLowerCase())) {
        score += 1;
      }
    });

    if (score > highestScore) {
      highestScore = score;
      bestMatch = item;
    }
  });

  if (!bestMatch || highestScore === 0) {
    return null;
  }

  const topExpense = ctx.expenseCategories?.[0];
  const secondExpense = ctx.expenseCategories?.[1];
  const hasNegativeBalance = ctx.balance < 0;
  const hasHighExpenses = ctx.totalExpenses > ctx.totalIncome && ctx.totalIncome > 0;
  const hasNoIncome = ctx.totalIncome === 0 && ctx.totalExpenses > 0;

  let appliedContext = '';

  if (bestMatch.aplicacaoComDados) {
    const contextualAlerts = [];

    if (hasNegativeBalance) {
      contextualAlerts.push(
        `o saldo analisado está negativo em ${formatCurrency(ctx.balance)}`
      );
    }

    if (hasHighExpenses) {
      contextualAlerts.push(
        'as despesas estão maiores que as entradas no período analisado'
      );
    }

    if (hasNoIncome) {
      contextualAlerts.push(
        'existem saídas registradas sem entradas no período analisado'
      );
    }

    if (topExpense) {
      contextualAlerts.push(
        `o maior grupo de saída é ${topExpense.category}, com ${formatCurrency(topExpense.amount)}`
      );
    }

    if (secondExpense) {
      contextualAlerts.push(
        `o segundo maior grupo de saída é ${secondExpense.category}, com ${formatCurrency(secondExpense.amount)}`
      );
    }

let strategicReading = '';
let nextAction = '';

if (bestMatch.id.includes('fluxo')) {
  strategicReading = `
Minha leitura aplicada:
O fluxo de caixa do Bebcom mostra que o principal ponto de atenção está no equilíbrio entre compras, vencimentos e entradas da operação.

Quando compras acontecem antes da entrada do caixa, mesmo uma operação que vende bem pode ficar pressionada financeiramente.

O ideal é acompanhar diariamente:
• saldo disponível;
• contas próximas do vencimento;
• ritmo das compras;
• velocidade de entrada do caixa.
  `;

  nextAction = `
Próxima ação sugerida:
Revise os vencimentos dos próximos 7 dias e avalie se as compras atuais estão proporcionais ao ritmo de entrada do caixa.
  `;
}

else if (bestMatch.id.includes('ticket')) {
  strategicReading = `
Minha leitura aplicada:
O ticket médio melhora quando cada cliente compra mais na mesma visita ou pedido.

No Bebcom, isso pode ser trabalhado com:
• combos;
• kits;
• produtos complementares;
• upgrades;
• sugestões rápidas no delivery.

Pequenos aumentos no ticket médio geram impacto forte no faturamento total.
  `;

  nextAction = `
Próxima ação sugerida:
Escolha 3 produtos complementares e monte ofertas simples para estimular aumento do valor por pedido.
  `;
}

else if (bestMatch.id.includes('lucro')) {
  strategicReading = `
Minha leitura aplicada:
O lucro do Bebcom depende mais de margem, controle operacional e desperdício do que apenas de aumento de faturamento.

Hoje, o maior ponto de pressão está concentrado nas despesas operacionais e nas compras.

Melhorar resultado significa:
• comprar melhor;
• reduzir perdas;
• evitar desperdícios;
• fortalecer produtos mais rentáveis.
  `;

  nextAction = `
Próxima ação sugerida:
Analise os produtos com maior saída e identifique quais possuem melhor margem para aumentar foco comercial.
  `;
}

else if (bestMatch.id.includes('estoque')) {
  strategicReading = `
Minha leitura aplicada:
Estoque parado deve ser tratado como dinheiro parado.

Quando a empresa compra acima do giro real, o caixa perde força e a operação fica mais pressionada.

O ideal é:
• reduzir recompra de baixo giro;
• acelerar saída dos produtos parados;
• trabalhar promoções;
• revisar compras semanalmente.
  `;

  nextAction = `
Próxima ação sugerida:
Liste os produtos com menor saída e crie ações simples para transformar estoque parado em caixa.
  `;
}

else if (bestMatch.id.includes('delivery')) {
  strategicReading = `
Minha leitura aplicada:
No delivery, velocidade, praticidade e conveniência possuem grande impacto na recompra.

A operação do Bebcom pode crescer fortalecendo:
• combos;
• divulgação;
• rapidez;
• presença digital;
• facilidade de pedido.

Delivery forte é construído com recorrência e experiência.
  `;

  nextAction = `
Próxima ação sugerida:
Escolha um combo estratégico e trabalhe divulgação forte nos horários de maior movimento.
  `;
}

else if (bestMatch.id.includes('marketing')) {
  strategicReading = `
Minha leitura aplicada:
O marketing do Bebcom deve gerar desejo imediato e lembrança constante da marca.

O mais importante para o segmento é:
• presença nas redes sociais;
• ofertas frequentes;
• divulgação visual forte;
• campanhas simples;
• constância.

Marketing eficiente transforma conveniência em hábito de compra.
  `;

  nextAction = `
Próxima ação sugerida:
Defina uma campanha simples da semana com foco em giro, ticket médio ou delivery.
  `;
}

else if (bestMatch.id.includes('concorrencia')) {
  strategicReading = `
Minha leitura aplicada:
A melhor forma de enfrentar concorrência não é apenas baixar preço.

O Bebcom deve fortalecer:
• atendimento;
• rapidez;
• confiança;
• variedade;
• presença digital;
• conveniência.

Preço chama atenção. Experiência faz o cliente voltar.
  `;

  nextAction = `
Próxima ação sugerida:
Observe quais diferenciais o cliente mais percebe hoje e fortaleça isso na divulgação e operação.
  `;
}

else if (bestMatch.id.includes('compras')) {
  strategicReading = `
Minha leitura aplicada:
Compras organizadas ajudam diretamente o caixa, o estoque e a margem.

O principal erro operacional normalmente é comprar baseado em impulso e não em giro real.

Comprar melhor significa:
• acompanhar saída;
• evitar excesso;
• reforçar produtos fortes;
• preservar capital de giro.
  `;

  nextAction = `
Próxima ação sugerida:
Revise os produtos comprados recentemente e compare com o ritmo real de saída.
  `;
}

else if (bestMatch.id.includes('fornecedores')) {
  strategicReading = `
Minha leitura aplicada:
Negociação com fornecedores impacta diretamente fluxo de caixa e capacidade operacional.

Preço é importante, mas prazo e equilíbrio de compra também possuem grande peso financeiro.

A operação saudável compra com estratégia e não apenas por oportunidade.
  `;

  nextAction = `
Próxima ação sugerida:
Revise fornecedores com maior volume financeiro e avalie possibilidade de melhoria de prazo ou condição.
  `;
}

else if (bestMatch.id.includes('crescimento')) {
  strategicReading = `
Minha leitura aplicada:
Crescimento sustentável exige equilíbrio entre vendas, operação, margem e caixa.

Crescer sem controle pode aumentar faturamento e piorar resultado.

O ideal é:
• crescer mantendo margem;
• fortalecer recorrência;
• organizar operação;
• preservar caixa.
  `;

  nextAction = `
Próxima ação sugerida:
Escolha um único indicador principal para melhorar nos próximos 30 dias e acompanhe diariamente.
  `;
}

else {
  strategicReading = `
Minha leitura aplicada:
A decisão deve considerar caixa, comportamento das despesas, operação e momento financeiro da empresa.
  `;

  nextAction = `
Próxima ação sugerida:
Escolha uma melhoria prática e acompanhe o impacto nos números da operação.
  `;
}

    appliedContext = `

Aplicação prática no Bebcom:

No período analisado:
• Entradas: ${formatCurrency(ctx.totalIncome)}
• Saídas: ${formatCurrency(ctx.totalExpenses)}
• Saldo: ${formatCurrency(ctx.balance)}
• Contas a pagar pendentes/vencidas: ${formatCurrency(ctx.pendingPayable)}

Pontos que merecem atenção:
${
  contextualAlerts.length > 0
    ? contextualAlerts.map((item) => `• ${item}`).join('\n')
    : '• Não identifiquei alerta crítico nos dados atuais, mas vale acompanhar caixa, compras e vencimentos.'
}

${strategicReading.trim()}

${nextAction.trim()}
    `;
  }

  return `
${bestMatch.titulo}

${bestMatch.respostaBase}

${appliedContext}
  `.trim();
};

const buildTopExpensesAnswer = (ctx) => {
  const topExpenses = ctx.expenseCategories
    .slice(0, 5)
    .map(
      (item, index) =>
        `${index + 1}. ${item.category}: ${formatCurrency(item.amount)}`
    )
    .join('\n');

  return `
Maiores despesas de ${ctx.periodLabel}:

${topExpenses || 'Não encontrei despesas classificadas neste período.'}

Total de saídas: ${formatCurrency(ctx.totalExpenses)}

Minha leitura:
O maior ponto de atenção deve ser o grupo que mais consome caixa no período.
  `.trim();
};

const buildSupplierImpactAnswer = (ctx) => {
  const grouped = {};

  ctx.entries
    .filter(
      (entry) =>
        entry.type === 'expense' &&
        entry.category === 'compras_mercadorias'
    )
    .forEach((entry) => {
      const supplier = (entry.description || 'sem_fornecedor')
        .trim()
        .toLowerCase();

      if (!grouped[supplier]) {
        grouped[supplier] = 0;
      }

      grouped[supplier] += Math.abs(Number(entry.amount || 0));
    });

  const totals = Object.entries(grouped)
    .map(([supplier, amount]) => ({ supplier, amount }))
    .sort((a, b) => b.amount - a.amount);

  return `
Fornecedores com maior impacto em compras de mercadorias em ${ctx.periodLabel}:

${
  totals.length > 0
    ? totals
        .slice(0, 10)
        .map(
          (item, index) =>
            `${index + 1}. ${item.supplier}: ${formatCurrency(item.amount)}`
        )
        .join('\n')
    : 'Não encontrei compras de mercadorias com fornecedor na descrição neste período.'
}

Minha leitura:
Esse ranking mostra quais fornecedores mais impactaram o caixa dentro das compras de mercadorias.
  `.trim();
};

const buildCategoryTotalAnswer = (ctx, category) => {
  const entries = ctx.entries.filter(
    (entry) =>
      entry.type === 'expense' &&
      entry.category === category
  );

  const total = entries.reduce(
    (acc, entry) => acc + Math.abs(Number(entry.amount || 0)),
    0
  );

  return `
Total de despesas com ${category.replace('_', ' ')} em ${ctx.periodLabel}:

${formatCurrency(total)}

Quantidade de lançamentos:
${entries.length}

Minha leitura:
Esse valor representa o impacto financeiro da categoria ${category.replace('_', ' ')} dentro da operação.
  `.trim();
};

const buildSupplierTotalAnswer = (
  ctx,
  supplier
) => {
  const entries = ctx.entries.filter(
  (entry) =>
    entry.type === 'expense' &&
    (entry.description || '')
      .toLowerCase()
      .includes(supplier)
);

  const total = entries.reduce(
    (acc, entry) =>
      acc + Math.abs(Number(entry.amount || 0)),
    0
  );

  return `
Total gasto com ${supplier} em ${ctx.periodLabel}:

${formatCurrency(total)}

Quantidade de lançamentos:
${entries.length}

Minha leitura:

${entries.length === 0
          ? 'Não foram encontrados lançamentos de despesas correspondentes ao nome informado no período consultado. Verifique o nome utilizado nos registros financeiros.'
          : total === 0
              ? 'Foram encontrados lançamentos correspondentes ao nome informado, mas o valor total registrado é zero.'
              : 'Esse valor representa o total das despesas identificadas pela descrição informada no período consultado.'}

  `.trim();
};

const getAnalyticalPeriod = (question) => {
  const lower = question.toLowerCase();
  const now = new Date();

  if (
    lower.includes('esse ano') ||
    lower.includes('este ano') ||
    lower.includes('ano atual')
  ) {
    const year = now.getFullYear();

    return {
      label: `${year}`,
      month: null,
      year,
      start: new Date(year, 0, 1),
      end: new Date(year, 11, 31, 23, 59, 59, 999),
    };
  }

  const detectedMonths = [];

  monthNames.forEach((item) => {
    item.names.forEach((name) => {
      const regex = new RegExp(`\\b${name}\\b`, 'i');

      if (regex.test(lower)) {
        detectedMonths.push(item.number);
      }
    });
  });

  if (
    detectedMonths.length >= 2 &&
    (lower.includes(' a ') || lower.includes(' até ') || lower.includes(' ate '))
  ) {
    const yearMatch = lower.match(/\b(20\d{2})\b/);
    const year = yearMatch ? Number(yearMatch[1]) : now.getFullYear();

    const startMonth = Math.min(...detectedMonths);
    const endMonth = Math.max(...detectedMonths);

    return {
      label: `${getMonthLabel(startMonth, year)} a ${getMonthLabel(endMonth, year)}`,
      month: null,
      year,
      start: new Date(year, startMonth - 1, 1),
      end: new Date(year, endMonth, 0, 23, 59, 59, 999),
    };
  }

  return null;
};

const detectAdvancedIntent = (question) => {
  const lower = question.toLowerCase();

  if (
    lower.includes('resumo executivo') ||
    lower.includes('panorama executivo')
  ) return 'executive_summary';

  if (
    lower.includes('insight') ||
    lower.includes('percepção') ||
    lower.includes('percepcao') ||
    lower.includes('o que você acha') ||
    lower.includes('o que acha')
  ) return 'insights';

  if (
  lower.includes('oportunidade') ||
  lower.includes('maior oportunidade') ||
  lower.includes('onde devo focar') ||
  lower.includes('gargalo') ||
  lower.includes('o que pode melhorar') ||
  lower.includes('ação gera maior impacto') ||
  lower.includes('acao gera maior impacto') ||
  lower.includes('qual oportunidade') ||
  lower.includes('onde está a oportunidade') ||
  lower.includes('onde esta a oportunidade')
) return 'opportunity';

  if (
  lower.includes('sazonalidade') ||
  lower.includes('sazonal') ||
  lower.includes('meses mais fortes') ||
  lower.includes('meses mais fracos') ||
  lower.includes('qual mês vende mais') ||
  lower.includes('qual mes vende mais') ||
  lower.includes('qual mês vende menos') ||
  lower.includes('qual mes vende menos') ||
  lower.includes('quando devo comprar mais estoque') ||
  lower.includes('quando devo comprar mais') ||
  lower.includes('quando devo ser mais conservador') ||
  lower.includes('período tende a vender mais') ||
  lower.includes('quais meses são mais fortes') ||
  lower.includes('quais meses sao mais fortes') ||
  lower.includes('quais meses são mais fracos') ||
  lower.includes('quais meses sao mais fracos') ||
  lower.includes('meses são mais fortes') ||
  lower.includes('meses sao mais fortes') ||
  lower.includes('meses são mais fracos') ||
  lower.includes('meses sao mais fracos') ||
  lower.includes('periodo tende a vender mais')
 ) return 'seasonality';

  if (
  lower.includes('histórico') ||
  lower.includes('historico') ||
  lower.includes('últimos meses') ||
  lower.includes('ultimos meses') ||
  lower.includes('vem acontecendo') ||
  lower.includes('isso é recorrente') ||
  lower.includes('isso e recorrente') ||
  lower.includes('problema é recorrente') ||
  lower.includes('problema e recorrente') ||
  lower.includes('recorrente') ||
  lower.includes('isso se repete') ||
  lower.includes('vem se repetindo') ||
  lower.includes('padrão histórico') ||
  lower.includes('padrao historico') ||
  lower.includes('padrões operacionais') ||
  lower.includes('padroes operacionais') ||
  lower.includes('quais padrões') ||
  lower.includes('quais padroes') ||
  lower.includes('o que vem se repetindo') ||
  lower.includes('pressão recorrente') ||
  lower.includes('pressao recorrente') ||
  lower.includes('ao longo dos meses')
) return 'historical_memory';

  if (
  lower.includes('score histórico') ||
  lower.includes('score historico') ||
  lower.includes('evolução do score') ||
  lower.includes('evolucao do score') ||
  lower.includes('nossa nota melhorou') ||
  lower.includes('o score melhorou') ||
  lower.includes('estamos mais saudáveis') ||
  lower.includes('estamos mais saudaveis') ||
  lower.includes('como evoluiu o score')
) return 'score_evolution';

  if (
  lower.includes('estamos evoluindo') ||
  lower.includes('estamos melhorando') ||
  lower.includes('estamos piorando') ||
  lower.includes('empresa está mais saudável') ||
  lower.includes('empresa esta mais saudavel') ||
  lower.includes('situação melhorou') ||
  lower.includes('situacao melhorou') ||
  lower.includes('situação piorou') ||
  lower.includes('situacao piorou') ||
  lower.includes('ao longo dos meses') ||
  lower.includes('situação melhorou') ||
  lower.includes('situacao melhorou') ||
  lower.includes('situação piorou') ||
  lower.includes('situacao piorou') ||
  lower.includes('ao longo dos meses')
) return 'historical_evolution';

 if (
  lower.includes('tendência') ||
  lower.includes('tendencia') ||
  lower.includes('o que mudou') ||
  lower.includes('melhorou ou piorou') ||
  lower.includes('resultado piorou') ||
  lower.includes('resultado melhorou') ||
  lower.includes('evoluiu') ||
  lower.includes('evolução') ||
  lower.includes('evolucao') ||
  lower.includes('pressão financeira') ||
  lower.includes('pressao financeira') ||
  lower.includes('contas pendentes cresceram') ||
  lower.includes('demonstra recuperação') ||
  lower.includes('demonstra recuperacao') ||
  lower.includes('estamos evoluindo') ||
  lower.includes('crescendo de forma saudável') ||
  lower.includes('crescendo de forma saudavel') ||
  lower.includes('amadurecendo') ||
  lower.includes('pressionando') ||
  lower.includes('vem piorando') ||
  lower.includes('situação vem piorando') ||
  lower.includes('situacao vem piorando')
) return 'trends';

if (
  lower.includes('empresa fosse sua') ||
  lower.includes('no meu lugar') ||
  lower.includes('caminho certo') ||
  lower.includes('maior preocupação') ||
  lower.includes('maior preocupacao') ||
  lower.includes('o que te preocupa') ||
  lower.includes('o que te incomoda') ||
  lower.includes('acredita no futuro') ||
  lower.includes('futuro da empresa') ||
  lower.includes('crescendo de forma saudável') ||
  lower.includes('crescendo de forma saudavel') ||
  lower.includes('expandiria') ||
  lower.includes('abriria outra unidade') ||
  lower.includes('segunda unidade') ||
  lower.includes('qual oportunidade') ||
  lower.includes('que oportunidade') ||
  lower.includes('qual conselho') ||
  lower.includes('que conselho')
) return 'president_decision';

    // CP-018.5 — Não tratar simulações de queda nas entradas como risco genérico
    if (
        !(
            /\b(entradas|recebimentos|receitas|faturamento)\b/.test(normalizeText(question)) &&
            /\b(abaixo|queda|reducao|reduzir|diminuicao|menor)\b/.test(normalizeText(question)) &&
            /\b\d+(?:[.,]\d+)?\s*%/.test(normalizeText(question))
        ) &&
        (
            lower.includes('risco') ||
            lower.includes('principal problema') ||
            lower.includes('alerta') ||
            lower.includes('preocupa')
        )
    ) return 'risk';

  if (
    lower.includes('prioridade') ||
    lower.includes('onde focar') ||
    lower.includes('focaria') ||
    lower.includes('o que fazer primeiro')
  ) return 'priority';

  if (
    lower.includes('educacional') ||
    lower.includes('me explique') ||
    lower.includes('o que significa') ||
    lower.includes('como funciona')
  ) return 'educational';

 if (
  lower.includes('dias mais fortes') ||
  lower.includes('dias mais fracos') ||
  lower.includes('parecem mais fortes') ||
  lower.includes('parecem mais fracos') ||
  lower.includes('dia forte') ||
  lower.includes('dia fraco') ||
  lower.includes('comportamento operacional') ||
  lower.includes('acelerou') ||
  lower.includes('desacelerou') ||
  lower.includes('ritmo operacional')
) return 'operational_behavior';

  if (
  lower.includes('quanto preciso vender') ||
  lower.includes('quanto preciso crescer') ||
  lower.includes('quanto posso comprar') ||
  lower.includes('e se eu reduzir compras') ||
  lower.includes('e se aumentar ticket') ||
  lower.includes('simulação') ||
  lower.includes('projeção') ||
  lower.includes('projecao')
) return 'strategic_simulation';

  if (
  lower.includes('empresa fosse sua') ||
  lower.includes('no meu lugar') ||
  lower.includes('caminho certo') ||
  lower.includes('maior preocupação') ||
  lower.includes('maior preocupacao') ||
  lower.includes('o que te preocupa') ||
  lower.includes('o que te incomoda') ||
  lower.includes('acredita no futuro') ||
  lower.includes('futuro da empresa') ||
  lower.includes('crescendo de forma saudável') ||
  lower.includes('crescendo de forma saudavel') ||
  lower.includes('expandiria') ||
  lower.includes('abriria outra unidade') ||
  lower.includes('segunda unidade') ||
  lower.includes('qual oportunidade') ||
  lower.includes('que oportunidade') ||
  lower.includes('qual conselho') ||
  lower.includes('que conselho')
) return 'president_decision';

  if (
  lower.includes('vale a pena') ||
  lower.includes('você abriria') ||
  lower.includes('voce abriria') ||
  lower.includes('você contrataria') ||
  lower.includes('voce contrataria') ||
  lower.includes('o que faria no meu lugar') ||
  lower.includes('a situação é preocupante') ||
  lower.includes('a situacao é preocupante') ||
  lower.includes('a situacao e preocupante') ||
  lower.includes('devo investir')
) return 'executive_decision';

if (
  lower.includes('plano de ação') ||
  lower.includes('plano de acao') ||
  lower.includes('o que devo fazer agora') ||
  lower.includes('qual sua recomendação') ||
  lower.includes('qual sua recomendacao') ||
  lower.includes('próximos passos') ||
  lower.includes('proximos passos') ||
  lower.includes('proximo passo')
) return 'action_plan';

if (
  lower.includes('meta inteligente') ||
  lower.includes('minha meta principal') ||
  lower.includes('qual meta devo perseguir') ||
  lower.includes('qual meta devo buscar') ||
  lower.includes('qual objetivo da semana') ||
  lower.includes('qual objetivo do mês') ||
  lower.includes('qual objetivo do mes') ||
  lower.includes('qual objetivo hoje') ||
  lower.includes('objetivo hoje') ||
  lower.includes('meta diária') ||
  lower.includes('meta diaria') ||
  lower.includes('meta semanal') ||
  lower.includes('meta mensal') ||
  lower.includes('que meta você definiria') ||
  lower.includes('que meta voce definiria')
) return 'smart_goal';

if (
  lower.includes('plano') ||
  lower.includes('o que devo fazer') ||
  lower.includes('como recuperar') ||
  lower.includes('como melhorar') ||
  lower.includes('qual meta') ||
  lower.includes('qual estratégia') ||
  lower.includes('qual estrategia') ||
  lower.includes('planejamento')
) return 'operational_plan';

  return 'general';
};

const buildAdvancedIntentAnswer = ({
  intent,
  question,
  ctx,
  previousCtx,
  analyticalInsights,
  operationalTrends,
  temporalMemories,
  operationalBehavior,
  strategicRecommendations,
  operationalPlan,
  strategicSimulations,
  executiveDecisions,
  executiveMemory,
  historicalMemory,
  seasonalityAnalysis,
  opportunityAnalysis,
  executiveResponseStyle,
  actionPlan,
  smartGoal,
  presidentDecision,
  operationalPriorities,
  operationalAlerts,
  operationalScore,
}) => {
  const mainIndicator = buildMainOperationalIndicator(ctx);

  if (intent === 'executive_summary') {
    return `
Resumo executivo do Bebcom — ${ctx.periodLabel}

Indicador principal:
${mainIndicator}

Números principais:
• Entradas: ${formatCurrency(ctx.totalIncome)}
• Saídas: ${formatCurrency(ctx.totalExpenses)}
• Saldo: ${formatCurrency(ctx.balance)}
• Contas pendentes: ${formatCurrency(ctx.pendingPayable)}

Prioridades:
${
  operationalPriorities.length > 0
    ? operationalPriorities.map((item, index) => `${index + 1}. ${item.message}`).join('\n')
    : 'Nenhuma prioridade crítica identificada.'
}

Recomendações estratégicas:
${
  strategicRecommendations.length > 0
    ? strategicRecommendations
        .map((item) => `• ${item}`)
        .join('\n')
    : 'Nenhuma recomendação estratégica relevante identificada.'
}

Memória executiva:
${
  executiveMemory &&
  executiveMemory.length > 0
    ? executiveMemory
        .map((item) => `• ${item}`)
        .join('\n')
    : 'Ainda não há histórico suficiente para leitura executiva contínua.'
}

Minha percepção estratégica:
O Bebcom possui movimentação relevante, mas o foco agora deve ser equilibrar compras, caixa e despesas para proteger a margem operacional.
    `.trim();
  }

  if (intent === 'insights') {
    return `
Minha percepção gerencial sobre ${ctx.periodLabel}:

${mainIndicator}

Insights identificados:
${
  analyticalInsights.length > 0
    ? analyticalInsights.map((item) => `• ${item}`).join('\n')
    : '• Não identifiquei insight crítico além dos indicadores atuais.'
}

Minha leitura:
A operação não parece fraca em volume, mas exige atenção no equilíbrio entre faturamento, compras e geração real de caixa.

Ação sugerida:
Acompanhar diariamente compras de mercadorias, saldo disponível e contas pendentes.
    `.trim();
  }

if (intent === 'score_evolution') {
  const evolution = historicalMemory?.scoreEvolution;

  return `
Score histórico evolutivo — ${ctx.periodLabel}

Tendência:
${evolution?.trend || 'Indefinida'}

Histórico de score:
${
  evolution?.scores?.length > 0
    ? evolution.scores
        .map(
          (item) =>
            `• ${item.period}: ${item.score}/100`
        )
        .join('\n')
    : 'Ainda não há histórico suficiente.'
}

Minha leitura:
${evolution?.summary || 'Ainda não há histórico suficiente para avaliar evolução do score.'}

Confiança:
${historicalMemory?.confidence || 'Baixa'}

Conclusão:
O score histórico ajuda a medir se a saúde operacional está evoluindo, piorando ou permanecendo estável ao longo dos períodos.
  `.trim();
}

if (intent === 'historical_evolution') {
  const evolution = historicalMemory?.executiveEvolution;

  return `
Evolução executiva multiperíodo — ${ctx.periodLabel}

Períodos analisados:
${historicalMemory?.periodsAnalyzed || 0}

Confiança da leitura:
${historicalMemory?.confidence || 'Baixa'}

Status:
${evolution?.status || 'Indefinido'}

Sinais identificados:
${
  evolution?.signals && evolution.signals.length > 0
    ? evolution.signals.map((item) => `• ${item}`).join('\n')
    : 'Ainda não há sinais históricos suficientes para avaliar evolução.'
}

Minha leitura executiva:
${evolution?.summary || 'Ainda não há histórico suficiente para avaliar evolução executiva com segurança.'}

Força do padrão:
${historicalMemory?.patternStrength || 'Insuficiente'}

Conclusão:
Com mais períodos alimentados, a IA Bebcom poderá avaliar com mais precisão se a empresa está melhorando, piorando ou passando por ajuste temporário.
  `.trim();
}

if (intent === 'opportunity') {
  return `
Oportunidades identificadas — ${ctx.periodLabel}

Maior oportunidade:
${opportunityAnalysis?.mainOpportunity?.title || 'Não identificada'}

Descrição:
${opportunityAnalysis?.mainOpportunity?.description || ''}

Outras oportunidades:
${
  opportunityAnalysis?.opportunities?.length > 0
    ? opportunityAnalysis.opportunities
        .slice(1)
        .map(
          (item) =>
            `• ${item.title}: ${item.description}`
        )
        .join('\n')
    : 'Nenhuma oportunidade adicional identificada.'
}

Minha leitura:
A melhor oportunidade é aquela que gera impacto relevante sem aumentar risco financeiro ou operacional.

Conclusão:
A IA Bebcom considera essa a ação com maior potencial de melhorar resultado, caixa ou eficiência neste momento.
  `.trim();
}

if (intent === 'seasonality') {
  return `
Sazonalidade operacional — ${ctx.periodLabel}

Confiança da leitura:
${seasonalityAnalysis?.confidence || 'Baixa'}

Períodos analisados:
${seasonalityAnalysis?.totalPeriods || 0}

Meses mais fortes:
${
  seasonalityAnalysis?.strongestMonths?.length > 0
    ? seasonalityAnalysis.strongestMonths
        .map(
          (item, index) =>
            `${index + 1}. ${item.period}: ${formatCurrency(item.income)}`
        )
        .join('\n')
    : 'Ainda não há meses suficientes para identificar os mais fortes.'
}

Meses mais fracos:
${
  seasonalityAnalysis?.weakestMonths?.length > 0
    ? seasonalityAnalysis.weakestMonths
        .map(
          (item, index) =>
            `${index + 1}. ${item.period}: ${formatCurrency(item.income)}`
        )
        .join('\n')
    : 'Ainda não há meses suficientes para identificar os mais fracos.'
}

Minha leitura:
${seasonalityAnalysis?.reading || 'Ainda não há sazonalidade suficiente para análise confiável.'}

Recomendação:
${seasonalityAnalysis?.recommendation || 'Alimente mais meses para melhorar a leitura sazonal.'}
  `.trim();
}

 if (intent === 'historical_memory') {
  return `
Memória histórica multiperíodo — ${ctx.periodLabel}

Períodos analisados:
${historicalMemory?.periodsAnalyzed || 0}

Confiança da leitura:
${historicalMemory?.confidence || 'Baixa'}

Força do padrão:
${historicalMemory?.patternStrength || 'Insuficiente'}

Direção histórica:
${historicalMemory?.direction || 'Histórico insuficiente'}

Leitura histórica:
${
  historicalMemory?.memories && historicalMemory.memories.length > 0
    ? historicalMemory.memories.map((item) => `• ${item}`).join('\n')
    : 'Ainda não há histórico suficiente para identificar padrões consistentes.'
}

Minha interpretação:
A memória histórica ajuda a entender se o cenário atual é um fato isolado ou parte de um comportamento recorrente da operação.

Conclusão:
${historicalMemory?.conclusion || 'Quanto mais meses forem alimentados no sistema, mais confiável será a leitura histórica.'}
  `.trim();
}
  if (intent === 'trends') {
    if (
  executiveResponseStyle ===
  'executive_short'
) {
  return `
Minha percepção:

${
  executiveMemory &&
  executiveMemory.length > 0
    ? executiveMemory
        .map((item) => `• ${item}`)
        .join('\n')
    : 'Ainda não há histórico suficiente para uma leitura executiva contínua.'
}

Os principais pontos que mais chamam atenção hoje são:
• pressão operacional
• compras elevadas
• necessidade de preservar caixa

Minha posição:
Eu focaria primeiro em recuperar equilíbrio financeiro antes de acelerar crescimento.
  `.trim();
}
    
    return `
Tendências operacionais de ${ctx.periodLabel}:

${
  operationalTrends.length > 0
    ? operationalTrends.map((item) => `• ${item}`).join('\n')
    : 'Ainda não identifiquei tendência operacional relevante no comparativo atual.'
}

${
  temporalMemories.length > 0
    ? `
Memória operacional:
${temporalMemories
  .map((item) => `• ${item}`)
  .join('\n')}
`
    : ''
}

Comportamento operacional:
${
  operationalBehavior && operationalBehavior.length > 0
    ? operationalBehavior.map((item) => `• ${item}`).join('\n')
    : 'Ainda não identifiquei padrão operacional suficiente neste período.'
}

Memória executiva:
${
  executiveMemory &&
  executiveMemory.length > 0
    ? executiveMemory
        .map((item) => `• ${item}`)
        .join('\n')
    : 'Ainda não há histórico suficiente para leitura executiva contínua.'
}

Minha interpretação:
${mainIndicator}

Conclusão:
O ponto mais importante é observar se a operação está crescendo com equilíbrio ou apenas movimentando mais dinheiro com pressão no caixa.
    `.trim();
  }

  if (intent === 'operational_behavior') {
return `
Comportamento operacional de ${ctx.periodLabel}:

${
  operationalBehavior && operationalBehavior.length > 0
    ? operationalBehavior
        .map((item) => `• ${item}`)
        .join('\n')
    : 'Ainda não identifiquei padrão operacional suficiente neste período.'
}

Minha leitura:
O comportamento operacional ajuda a entender ritmo de vendas, concentração financeira e pressão de caixa ao longo do período.

Conclusão:
Esses padrões ajudam a identificar dias fortes, aceleração da operação e momentos de maior pressão financeira.
  `.trim();
}

 if (intent === 'president_decision') {
  return `
Diretor Presidente IA — ${ctx.periodLabel}

${presidentDecision.headline}

Tom da análise:
${presidentDecision.tone}

Minha resposta direta:
${presidentDecision.directAnswer}

Minha maior preocupação:
${
  presidentDecision.concerns.length > 0
    ? presidentDecision.concerns
        .map((item) => `• ${item}`)
        .join('\n')
    : 'Nenhuma preocupação crítica identificada.'
}

Oportunidades identificadas:
${
  presidentDecision.opportunities.length > 0
    ? presidentDecision.opportunities
        .map((item) => `• ${item}`)
        .join('\n')
    : 'Nenhuma oportunidade relevante identificada.'
}

Nível de confiança:
${presidentDecision.confidence}

Minha posição final:
${presidentDecision.conclusion}

Próxima decisão que eu tomaria:
${smartGoal?.mainGoal || 'Preservar caixa e fortalecer a operação.'}
  `.trim();
}

  if (intent === 'strategic_simulation') {
  return `
Simulação estratégica do Bebcom — ${ctx.periodLabel}

Projeções identificadas:
${
  strategicSimulations &&
  strategicSimulations.length > 0
    ? strategicSimulations
        .map((item) => `• ${item.message}`)
        .join('\n')
    : 'Nenhuma simulação estratégica relevante identificada.'
}

Minha visão:
A simulação estratégica ajuda a visualizar metas possíveis, equilíbrio financeiro e impacto operacional antes da tomada de decisão.

Conclusão:
O foco principal deve ser crescer preservando caixa, margem e equilíbrio entre compras e faturamento.
  `.trim();
}

  if (intent === 'action_plan') {
  return `
Plano de ação automático — ${ctx.periodLabel}

Foco principal:
${actionPlan?.focus || 'Manter equilíbrio operacional'}

Urgência:
${actionPlan?.urgency || 'Baixa'}

Ações recomendadas:
${
  actionPlan?.actions && actionPlan.actions.length > 0
    ? actionPlan.actions
        .map((item, index) => `${index + 1}. ${item}`)
        .join('\n')
    : 'Nenhuma ação crítica identificada para este período.'
}

Meta sugerida:
${actionPlan?.target || 'Manter crescimento com equilíbrio'}

Minha visão:
Eu executaria essas ações antes de pensar em expansão, novas compras ou investimentos.

Conclusão:
O objetivo do plano é transformar a análise da IA em ações práticas para proteger caixa, melhorar giro e fortalecer a operação.
  `.trim();
}

  if (intent === 'smart_goal') {
  return `
Meta inteligente — ${ctx.periodLabel}

Horizonte:
${smartGoal?.period || 'curto prazo'}

Meta principal:
${smartGoal?.mainGoal || 'Manter crescimento com equilíbrio operacional.'}

Meta financeira:
${smartGoal?.financialGoal || 'Preservar caixa e manter despesas proporcionais às entradas.'}

Meta operacional:
${smartGoal?.operationalGoal || 'Manter giro saudável, controle de compras e estabilidade operacional.'}

Indicador de sucesso:
${smartGoal?.successIndicator || 'Manter score operacional saudável.'}

Minha visão:
A meta mais importante agora deve atacar o principal gargalo da operação, sem criar nova pressão financeira.

Conclusão:
A IA Bebcom deve usar essa meta como referência para orientar compras, despesas, ações comerciais e decisões dos próximos dias.
  `.trim();
}

  if (intent === 'operational_plan') {
  return `
Planejamento operacional do Bebcom — ${ctx.periodLabel}

Plano recomendado:
${
  operationalPlan && operationalPlan.length > 0
    ? operationalPlan
        .map((item, index) => `${index + 1}. ${item}`)
        .join('\n')
    : 'Nenhum plano operacional relevante identificado.'
}

Minha visão estratégica:
O objetivo principal agora deve ser preservar caixa, melhorar eficiência operacional e aumentar resultado sem elevar pressão financeira.

Meta operacional sugerida:
Buscar crescimento com equilíbrio entre vendas, compras e geração de caixa.

Minha posição:
Eu priorizaria decisões que aumentem giro, reduzam pressão financeira e fortaleçam os dias mais fortes da operação.
  `.trim();
}

  if (intent === 'risk') {
    return `
Principais riscos operacionais em ${ctx.periodLabel}:

${
  operationalAlerts.length > 0
    ? operationalAlerts.map((alert) => `⚠️ ${alert.message}`).join('\n')
    : 'Nenhum alerta operacional crítico identificado.'
}

Risco principal:
${mainIndicator}

Minha posição:
Eu trataria esse ponto como prioridade gerencial antes de assumir novas compras, investimentos ou despesas não essenciais.
    `.trim();
  }

if (intent === 'priority') {
  return `
Prioridades gerenciais do Bebcom em ${ctx.periodLabel}:

${
  operationalPriorities.length > 0
    ? operationalPriorities
        .map((item, index) => `${index + 1}. ${item.message}`)
        .join('\n')
    : 'Nenhuma prioridade crítica identificada.'
}

Recomendações estratégicas:
${
  strategicRecommendations.length > 0
    ? strategicRecommendations
        .map((item) => `• ${item}`)
        .join('\n')
    : 'Nenhuma recomendação estratégica relevante identificada.'
}

Onde eu focaria primeiro:
${mainIndicator}

Próxima ação prática:
Definir uma meta simples para os próximos dias: reduzir pressão de compras, preservar caixa e acompanhar vencimentos próximos.
  `.trim();
}

  return null;
};

const buildConversationalContext = ({
  question,
  intent,
  ctx,
  mainIndicator,
  executiveDecisions,
  strategicRecommendations,
}) => {
  const lower = question.toLowerCase();

  const isFollowUp =
  lower.startsWith('e ') ||
  lower.startsWith('e se') ||
  lower.startsWith('nesse caso') ||
  lower.startsWith('neste caso') ||
  lower.includes('e contratar') ||
  lower.includes('e contratação') ||
  lower.includes('e contratacao') ||
  lower.includes('e compra') ||
  lower.includes('e comprar') ||
  lower.includes('e compras') ||
  lower.includes('e mercadorias') ||
  lower.includes('comprar mais mercadorias') ||
  lower.includes('e investimento') ||
  lower.includes('nesse caso') ||
  lower.includes('neste caso') ||
  lower.includes('então') ||
  lower.includes('entao') ||
  lower.includes('por esse motivo') ||
  lower.includes('seguindo essa linha') ||
  lower.includes('o que você faria') ||
  lower.includes('o que voce faria');
  if (!isFollowUp || !lastIAContext) {
    return null;
  }

  if (
    lastIAContext.intent === 'executive_decision' ||
    lastIAContext.intent === 'operational_plan' ||
    lastIAContext.intent === 'strategic_simulation'
  ) {
    return `
Complementando a análise anterior:

Pelo mesmo cenário identificado em ${ctx.periodLabel}, eu manteria cautela.

Motivo principal:
${mainIndicator}

Minha posição:
${
  executiveDecisions && executiveDecisions.length > 0
    ? executiveDecisions.slice(0, 2).map((item) => `• ${item}`).join('\n')
    : strategicRecommendations && strategicRecommendations.length > 0
      ? strategicRecommendations.slice(0, 2).map((item) => `• ${item}`).join('\n')
      : 'Eu priorizaria preservar caixa antes de assumir novas decisões operacionais.'
}

Conclusão:
A decisão deve continuar alinhada com recuperação de caixa, controle de compras e redução de pressão operacional.
    `.trim();
  }

  return null;
};

const buildActionPlan = (
  ctx,
  operationalScore,
  operationalPriorities,
  strategicRecommendations
) => {

  const actions = [];

  let focus =
    'Manter crescimento sustentável';

  let urgency = 'Baixa';

  // Score crítico
  if (operationalScore.score < 60) {
    urgency = 'Alta';
  }

  if (ctx.balance < 0) {
    focus = 'Recuperação de caixa';

    actions.push(
      'Suspender despesas não essenciais.'
    );

    actions.push(
      'Priorizar geração imediata de caixa.'
    );
  }

  const purchases =
    ctx.expenseCategories.find(
      item =>
        item.category ===
        'compras_mercadorias'
    );

  if (
    purchases &&
    ctx.totalIncome > 0
  ) {
    const share =
      (purchases.amount /
        ctx.totalIncome) *
      100;

    if (share > 70) {
      actions.push(
        'Reduzir temporariamente compras.'
      );

      actions.push(
        'Aumentar giro do estoque atual.'
      );
    }
  }

  if (
    ctx.pendingPayable >
    ctx.totalIncome * 0.4
  ) {
    actions.push(
      'Monitorar vencimentos diariamente.'
    );
  }

  return {
    focus,
    urgency,
    actions,
    target:
      ctx.balance < 0
        ? `Eliminar saldo negativo de ${formatCurrency(
            Math.abs(ctx.balance)
          )}`
        : 'Manter crescimento com equilíbrio',
  };
};

const detectPresidentStyle = (question) => {
  const lower = question.toLowerCase();

  if (
    lower.includes('futuro') ||
    lower.includes('caminho certo') ||
    lower.includes('onde podemos chegar') ||
    lower.includes('potencial')
  ) return 'visionary';

  if (
    lower.includes('segunda unidade') ||
    lower.includes('expandiria') ||
    lower.includes('abriria') ||
    lower.includes('contrataria') ||
    lower.includes('investiria') ||
    lower.includes('vale investir')
  ) return 'conservative';

  if (
    lower.includes('preocupação') ||
    lower.includes('preocupacao') ||
    lower.includes('preocupa') ||
    lower.includes('incomoda') ||
    lower.includes('maior receio') ||
    lower.includes('pior número') ||
    lower.includes('pior numero')
  ) return 'critical';

  if (
    lower.includes('oportunidade') ||
    lower.includes('ponto positivo') ||
    lower.includes('lado bom')
  ) return 'opportunity';

  if (
    lower.includes('conselho') ||
    lower.includes('meu lugar') ||
    lower.includes('empresa fosse sua') ||
    lower.includes('o que faria')
  ) return 'mentor';

  return 'default';
};

const buildPresidentDecision = (
  ctx,
  operationalScore,
  operationalAlerts,
  strategicRecommendations,
  smartGoal,
  presidentStyle = 'default'
) => {
  const concerns = [];
  const opportunities = [];

  if (ctx.balance < 0) {
    concerns.push(
      `O caixa apresenta saldo negativo de ${formatCurrency(Math.abs(ctx.balance))}.`
    );
  }

  if (ctx.pendingPayable > ctx.totalIncome * 0.3) {
    concerns.push(
      'As contas pendentes representam pressão financeira relevante.'
    );
  }

  if (operationalScore.score < 70) {
    concerns.push(
      'A saúde operacional ainda não atingiu um nível confortável.'
    );
  }

  const purchases = ctx.expenseCategories.find(
    (item) => item.category === 'compras_mercadorias'
  );

  if (purchases && ctx.totalIncome > 0) {
    const purchaseShare = (purchases.amount / ctx.totalIncome) * 100;

    if (purchaseShare > 70) {
      concerns.push(
        `As compras representam ${purchaseShare.toFixed(1)}% das entradas, pressionando a geração de caixa.`
      );
    }
  }

  if (ctx.totalIncome > 50000) {
    opportunities.push(
      'A operação possui volume financeiro suficiente para crescer após estabilização.'
    );
  }

  if (getInventoryEstimatedPosition(ctx) > 0) {
  opportunities.push(
    'Existe posição estimada de estoque para gerar caixa sem necessidade imediata de novas compras.'
  );
}

  let headline = 'Minha leitura presidencial';
  let tone = 'equilibrado';
  let conclusion =
    ctx.balance < 0
      ? 'Minha prioridade absoluta seria recuperar caixa antes de acelerar crescimento.'
      : 'Eu focaria em crescimento sustentável preservando margem e geração de caixa.';

  let directAnswer =
    'Eu tomaria decisões focadas em preservar caixa, fortalecer margem e preparar a empresa para crescimento sustentável.';

  if (presidentStyle === 'visionary') {
    headline = 'Minha visão sobre o futuro da empresa';
    tone = 'estratégico e otimista com cautela';

    directAnswer =
      'Sim, eu vejo potencial real na operação. O Bebcom já demonstra capacidade de movimentação financeira relevante. O ponto principal agora é transformar esse volume em caixa saudável e previsível.';

    conclusion =
      'Eu acredito no futuro da empresa, mas só aceleraria crescimento depois de recuperar previsibilidade financeira.';
  }

  if (presidentStyle === 'conservative') {
    headline = 'Minha posição sobre expansão ou novos compromissos';
    tone = 'conservador e prudente';

    directAnswer =
      'Hoje eu não expandiria. Antes de abrir nova unidade, contratar ou assumir novos compromissos, eu provaria que a operação atual consegue gerar caixa positivo com compras controladas.';

    conclusion =
      'Expandir uma operação pressionada pode ampliar os problemas existentes. Primeiro eu estabilizaria caixa, margem e compras.';
  }

  if (presidentStyle === 'critical') {
    headline = 'O que mais me preocupa nos números';
    tone = 'crítico e direto';

    directAnswer =
      'O que mais me incomoda não é o faturamento. É o fato de a operação movimentar dinheiro, mas ainda terminar com caixa negativo e forte pressão de compras.';

    conclusion =
      'Eu investigaria primeiro compras, margem e giro, porque esses três pontos parecem estar segurando a geração real de caixa.';
  }

  if (presidentStyle === 'opportunity') {
    headline = 'Onde eu vejo oportunidade agora';
    tone = 'orientado a oportunidade';

    directAnswer =
      'A maior oportunidade está em transformar o estoque atual em caixa, vender melhor os produtos já comprados e aumentar giro sem criar novas despesas.';

    conclusion =
      'Eu buscaria crescimento usando melhor o que a empresa já possui, antes de colocar mais dinheiro em compras ou expansão.';
  }

  if (presidentStyle === 'mentor') {
    headline = 'O que eu faria no seu lugar';
    tone = 'mentor executivo';

    directAnswer =
      'Se eu estivesse no seu lugar, passaria os próximos dias focado em três pontos: recuperar caixa, reduzir compras temporariamente e acelerar o giro do estoque atual.';

    conclusion =
      'Crescimento pode esperar alguns dias. Caixa não. Eu primeiro recuperaria controle financeiro para depois voltar a acelerar.';
  }

  return {
    style: presidentStyle,
    headline,
    tone,
    directAnswer,
    concerns,
    opportunities,
    conclusion,
    confidence: 'Moderada',
  };
};

const buildHistoricalContexts = async (basePeriod, monthsBack = 6) => {
  const contexts = [];

  if (!basePeriod?.month || !basePeriod?.year) {
    return contexts;
  }

  for (let i = 1; i <= monthsBack; i++) {
    const date = new Date(basePeriod.year, basePeriod.month - 1 - i, 1);

    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    const period = {
      month,
      year,
      start: new Date(year, month - 1, 1),
      end: new Date(year, month, 0, 23, 59, 59, 999),
    };

    const ctx = await buildContext(period);

    contexts.push(ctx);
  }

  return contexts;
};

const buildHistoricalMemory = (currentCtx, historicalContexts = []) => {
  const validPeriods = historicalContexts.filter(
    (ctx) =>
      ctx &&
      ctx.entries &&
      ctx.entries.length > 0 &&
      ctx.totalIncome > 0
  );

  const allPeriods = [currentCtx, ...validPeriods].filter(
    (ctx) => ctx && ctx.totalIncome > 0
  );

  const scoreHistory = allPeriods.map((ctx) => ({
  period: ctx.periodLabel,
  score: buildOperationalScore(ctx, ctx).score,
}));

  const memories = [];

  if (allPeriods.length < 2) {
    return {
      available: false,
      periodsAnalyzed: allPeriods.length,
      confidence: 'Baixa',
      direction: 'Histórico insuficiente',
      patternStrength: 'Insuficiente',
      executiveEvolution: {
  status: 'Indefinido',
  summary:
    'Ainda não há histórico suficiente para avaliar evolução executiva com segurança.',
  signals: [],
},
      scoreEvolution: {
  trend: 'Indefinida',
  summary:
    'Ainda não há histórico suficiente para avaliar evolução do score.',
  scores: [],
},
      memories: [
        'Ainda não há períodos históricos suficientes para identificar padrões multiperíodo.',
      ],
      conclusion:
        'Com mais meses lançados, a IA conseguirá diferenciar problema isolado de padrão operacional recorrente.',
    };
  }

  const negativeCashPeriods = allPeriods.filter(
    (ctx) => ctx.balance < 0
  ).length;

  const expensePressurePeriods = allPeriods.filter(
    (ctx) => ctx.totalExpenses > ctx.totalIncome
  ).length;

  const purchasePressurePeriods = allPeriods.filter((ctx) => {
    const purchases = ctx.expenseCategories.find(
      (item) => item.category === 'compras_mercadorias'
    );

    if (!purchases || ctx.totalIncome <= 0) return false;

    return purchases.amount / ctx.totalIncome > 0.6;
  }).length;

  const highPendingPeriods = allPeriods.filter((ctx) => {
  if (!ctx.totalIncome || ctx.totalIncome <= 0) return false;

  return ctx.pendingPayable > ctx.totalIncome * 0.3;
}).length;

const highStockPeriods = allPeriods.filter((ctx) => {
  const stock =
    getInventoryEstimatedPosition(ctx);

  if (!ctx.totalIncome || ctx.totalIncome <= 0) return false;

  return stock > ctx.totalIncome * 0.7;
}).length;

const lowScorePeriods = allPeriods.filter((ctx) => {
  const score = buildOperationalScore(ctx, ctx).score;

  return score < 70;
}).length;

  if (negativeCashPeriods >= 2) {
    memories.push(
      `O caixa ficou negativo em ${negativeCashPeriods} dos ${allPeriods.length} períodos analisados.`
    );
  }

  if (expensePressurePeriods >= 2) {
    memories.push(
      `As despesas superaram as entradas em ${expensePressurePeriods} dos ${allPeriods.length} períodos analisados.`
    );
  }

  if (purchasePressurePeriods >= 2) {
    memories.push(
      `As compras de mercadorias ficaram acima de 60% das entradas em ${purchasePressurePeriods} dos ${allPeriods.length} períodos analisados.`
    );
  }

 if (highPendingPeriods >= 2) {
  memories.push(
    `As contas pendentes representaram pressão relevante em ${highPendingPeriods} dos ${allPeriods.length} períodos analisados.`
  );
}

if (highStockPeriods >= 2) {
  memories.push(
    `O estoque financeiro ficou elevado em ${highStockPeriods} dos ${allPeriods.length} períodos analisados.`
  );
}

if (lowScorePeriods >= 2) {
  memories.push(
    `O score operacional ficou abaixo do ideal em ${lowScorePeriods} dos ${allPeriods.length} períodos analisados.`
  );
} 

  const ordered = [...allPeriods].reverse();

  const first = ordered[0];
  const last = ordered[ordered.length - 1];

  let direction = 'Sem direção histórica forte identificada.';

  if (first && last && first.totalIncome > 0) {
    const incomeVariation =
      ((last.totalIncome - first.totalIncome) / first.totalIncome) * 100;

    if (incomeVariation > 10) {
      direction = 'Receita em crescimento nos períodos analisados.';

      memories.push(
        `A receita apresenta crescimento acumulado de ${incomeVariation.toFixed(1)}% nos períodos analisados.`
      );
    }

    if (incomeVariation < -10) {
      direction = 'Receita em queda nos períodos analisados.';

      memories.push(
        `A receita apresenta queda acumulada de ${Math.abs(incomeVariation).toFixed(1)}% nos períodos analisados.`
      );
    }
  }

  let confidence = 'Baixa';

  if (allPeriods.length >= 3) {
    confidence = 'Média';
  }

  if (allPeriods.length >= 6) {
    confidence = 'Alta';
  }

   let patternStrength = 'Fraco';

const recurringSignals = [
  negativeCashPeriods,
  expensePressurePeriods,
  purchasePressurePeriods,
  highPendingPeriods,
  highStockPeriods,
  lowScorePeriods,
].filter((count) => count >= 2).length;

if (recurringSignals >= 2) {
  patternStrength = 'Moderado';
}

if (recurringSignals >= 4) {
  patternStrength = 'Forte';
}

 let conclusion =
  'O histórico ainda é curto para afirmar recorrência forte, mas já ajuda a observar sinais iniciais de tendência.';

if (patternStrength === 'Moderado') {
  conclusion =
    'Há sinais moderados de padrão operacional recorrente. A IA deve acompanhar se caixa, compras e contas continuam pressionando nos próximos períodos.';
}

if (patternStrength === 'Forte') {
  conclusion =
    'Há sinais fortes de padrão operacional recorrente. O cenário atual parece fazer parte de um comportamento que vem se repetindo nos períodos analisados.';
}

let scoreEvolution = {
  trend: 'Indefinida',
  summary:
    'Ainda não há histórico suficiente para avaliar evolução do score.',
  scores: scoreHistory,
};

if (scoreHistory.length >= 2) {
  const firstScore = scoreHistory[scoreHistory.length - 1].score;
  const lastScore = scoreHistory[0].score;

  const variation = lastScore - firstScore;

  if (variation >= 5) {
    scoreEvolution.trend = 'Melhora';

    scoreEvolution.summary =
      `O score operacional evoluiu ${variation} pontos nos períodos analisados.`;
  }

  if (variation <= -5) {
    scoreEvolution.trend = 'Piora';

    scoreEvolution.summary =
      `O score operacional caiu ${Math.abs(
        variation
      )} pontos nos períodos analisados.`;
  }

  if (variation > -5 && variation < 5) {
    scoreEvolution.trend = 'Estável';

    scoreEvolution.summary =
      'O score operacional permanece relativamente estável nos períodos analisados.';
  }
}

let executiveEvolution = {
  status: 'Indefinido',
  summary:
    'Ainda não há histórico suficiente para avaliar evolução executiva com segurança.',
  signals: [],
};

if (allPeriods.length >= 2) {
  const orderedEvolution = [...allPeriods].reverse();

  const firstPeriod = orderedEvolution[0];
  const lastPeriod = orderedEvolution[orderedEvolution.length - 1];

  const incomeChange =
    firstPeriod.totalIncome > 0
      ? ((lastPeriod.totalIncome - firstPeriod.totalIncome) /
          firstPeriod.totalIncome) *
        100
      : 0;

  const expenseChange =
    firstPeriod.totalExpenses > 0
      ? ((lastPeriod.totalExpenses - firstPeriod.totalExpenses) /
          firstPeriod.totalExpenses) *
        100
      : 0;

  const balanceImproved =
    lastPeriod.balance > firstPeriod.balance;

  if (incomeChange > 10) {
    executiveEvolution.signals.push(
      `A receita cresceu ${incomeChange.toFixed(1)}% nos períodos analisados.`
    );
  }

  if (incomeChange < -10) {
    executiveEvolution.signals.push(
      `A receita caiu ${Math.abs(incomeChange).toFixed(1)}% nos períodos analisados.`
    );
  }

  if (expenseChange > 10) {
    executiveEvolution.signals.push(
      `As despesas cresceram ${expenseChange.toFixed(1)}% nos períodos analisados.`
    );
  }

  if (expenseChange < -10) {
    executiveEvolution.signals.push(
      `As despesas caíram ${Math.abs(expenseChange).toFixed(1)}% nos períodos analisados.`
    );
  }

  if (balanceImproved) {
    executiveEvolution.signals.push(
      'O saldo operacional melhorou em relação ao primeiro período analisado.'
    );
  } else {
    executiveEvolution.signals.push(
      'O saldo operacional piorou em relação ao primeiro período analisado.'
    );
  }

  const positiveSignals = [];
  const negativeSignals = [];

  if (incomeChange > 10) positiveSignals.push('receita');
  if (expenseChange < -10) positiveSignals.push('despesas');
  if (balanceImproved) positiveSignals.push('saldo');

  if (incomeChange < -10) negativeSignals.push('receita');
  if (expenseChange > 10) negativeSignals.push('despesas');
  if (!balanceImproved) negativeSignals.push('saldo');

  if (positiveSignals.length > negativeSignals.length) {
    executiveEvolution.status = 'Evolução positiva';
    executiveEvolution.summary =
      'Os sinais históricos indicam melhora operacional nos períodos analisados.';
  } else if (negativeSignals.length > positiveSignals.length) {
    executiveEvolution.status = 'Evolução negativa';
    executiveEvolution.summary =
      'Os sinais históricos indicam piora operacional nos períodos analisados.';
  } else {
    executiveEvolution.status = 'Evolução mista';
    executiveEvolution.summary =
      'Os sinais históricos estão mistos, sem conclusão forte de melhora ou piora.';
  }
}
  
  return {
    available: true,
    periodsAnalyzed: allPeriods.length,
    confidence,
    direction,
    patternStrength,
    executiveEvolution,
    scoreEvolution,
    memories:
      memories.length > 0
        ? memories
        : ['Ainda não há padrão histórico forte identificado nos períodos disponíveis.'],
    conclusion,
  };
};

const buildSeasonalityAnalysis = (currentCtx, historicalContexts = []) => {
  const allPeriods = [currentCtx, ...historicalContexts].filter(
    (ctx) =>
      ctx &&
     ctx.totalIncome > 0
  );

if (allPeriods.length < 3) {
  return {
    available: false,
    confidence: 'Baixa',
    currentRank: null,
    totalPeriods: allPeriods.length,
    strongestMonths: allPeriods
      .sort((a, b) => b.totalIncome - a.totalIncome)
      .map((ctx) => ({
        period: ctx.periodLabel,
        income: ctx.totalIncome,
      })),
    weakestMonths: allPeriods
      .sort((a, b) => a.totalIncome - b.totalIncome)
      .map((ctx) => ({
        period: ctx.periodLabel || `${ctx.month}/${ctx.year}`,
        income: ctx.totalIncome,
      })),
    reading:
      'Ainda não há meses suficientes para identificar sazonalidade com segurança, mas já é possível visualizar os períodos disponíveis.',
    recommendation:
      'Quando houver pelo menos 3 meses completos, a IA poderá apontar meses fortes, meses fracos e períodos de maior cautela.',
  };
} 

  const orderedByIncome = [...allPeriods].sort(
    (a, b) => b.totalIncome - a.totalIncome
  );

  const strongestMonths = orderedByIncome.slice(0, 3).map((ctx) => ({
    period: ctx.periodLabel || `${ctx.month}/${ctx.year}`,
    income: ctx.totalIncome,
  }));

  const weakestMonths = [...orderedByIncome]
    .reverse()
    .slice(0, 3)
    .map((ctx) => ({
      period: ctx.periodLabel || `${ctx.month}/${ctx.year}`,
      income: ctx.totalIncome,
    }));

  const currentLabel =
  currentCtx.periodLabel || `${currentCtx.month}/${currentCtx.year}`;

const currentRank =
  orderedByIncome.findIndex((ctx) => {
    const label = ctx.periodLabel || `${ctx.month}/${ctx.year}`;
    return label === currentLabel;
  }) + 1;

  let reading =
    'Ainda não há padrão sazonal forte, mas já é possível comparar força relativa entre os meses disponíveis.';

  if (currentRank === 1) {
    reading =
      'O período atual está entre os mais fortes do histórico analisado.';
  }

  if (currentRank === orderedByIncome.length) {
    reading =
      'O período atual está entre os mais fracos do histórico analisado.';
  }

  let confidence = 'Baixa';

  if (allPeriods.length >= 6) {
    confidence = 'Média';
  }

  if (allPeriods.length >= 12) {
    confidence = 'Alta';
  }

  let recommendation =
    'Use essa leitura como apoio inicial. A sazonalidade ficará mais confiável quando houver 6 a 12 meses completos.';

  if (currentRank === 1) {
    recommendation =
      'Como o período atual está forte, vale priorizar giro, margem e reposições cuidadosas sem perder controle de caixa.';
  }

  if (currentRank === orderedByIncome.length) {
    recommendation =
      'Como o período atual está fraco, eu seria mais conservador em compras, despesas e novos compromissos.';
  }

  return {
    available: true,
    confidence,
    currentRank,
    totalPeriods: allPeriods.length,
    strongestMonths,
    weakestMonths,
    reading,
    recommendation,
  };
};

const buildOpportunityAnalysis = (
  ctx,
  operationalScore,
  historicalMemory
) => {
  const opportunities = [];

  if (ctx.balance < 0) {
    opportunities.push({
      priority: 10,
      title: 'Recuperação de caixa',
      description:
        `Eliminar o saldo negativo de ${formatCurrency(
          Math.abs(ctx.balance)
        )} pode gerar impacto imediato na saúde financeira.`,
    });
  }

  const purchases = ctx.expenseCategories.find(
    (item) => item.category === 'compras_mercadorias'
  );

  if (purchases && ctx.totalIncome > 0) {
    const share =
      (purchases.amount / ctx.totalIncome) * 100;

    if (share > 70) {
      opportunities.push({
        priority: 9,
        title: 'Aumentar giro do estoque',
        description:
          `As compras representam ${share.toFixed(
            1
          )}% das entradas. Vender melhor o estoque atual pode gerar caixa sem novas compras.`,
      });
    }
  }

 const inventoryPosition =
  getInventoryEstimatedPosition(ctx);

if (
  ctx.inventory &&
  inventoryPosition > ctx.totalIncome * 0.5
) {
  opportunities.push({
    priority: 8,
    title: 'Transformar estoque em caixa',
    description:
      `A posição estimada de estoque de ${formatCurrency(
        inventoryPosition
      )} representa uma oportunidade de geração de caixa.`,
  });
}

  if (
    historicalMemory?.executiveEvolution?.status ===
    'Evolução negativa'
  ) {
    opportunities.push({
      priority: 7,
      title: 'Interromper deterioração operacional',
      description:
        'Os indicadores históricos mostram piora operacional. Corrigir tendências negativas pode gerar melhora estrutural.',
    });
  }

  opportunities.sort(
    (a, b) => b.priority - a.priority
  );

  const mainOpportunity =
    opportunities[0] ||
    {
      title: 'Crescimento sustentável',
      description:
        'A operação não apresenta gargalos críticos relevantes neste momento.',
    };

  return {
    opportunities,
    mainOpportunity,
  };
};

const getWeekdayName = (date) =>
  new Date(date).toLocaleDateString('pt-BR', {
    weekday: 'long',
  });

const getWeekendKey = (date) => {
  const d = new Date(date);
  const day = d.getDay();

  // Sexta, sábado e domingo
  if (![5, 6, 0].includes(day)) {
    return null;
  }

  const friday = new Date(d);

  if (day === 6) friday.setDate(d.getDate() - 1);
  if (day === 0) friday.setDate(d.getDate() - 2);

  const sunday = new Date(friday);
  sunday.setDate(friday.getDate() + 2);

  return {
    key: friday.toISOString().slice(0, 10),
    label: `${friday.toLocaleDateString('pt-BR')} a ${sunday.toLocaleDateString('pt-BR')}`,
  };
};

const buildWeekendRanking = (entries, type = 'income') => {
  const grouped = {};

  entries
    .filter((entry) => entry.type === type)
    .forEach((entry) => {
      const weekend = getWeekendKey(entry.date);

      if (!weekend) return;

      if (!grouped[weekend.key]) {
        grouped[weekend.key] = {
          label: weekend.label,
          amount: 0,
          count: 0,
        };
      }

      grouped[weekend.key].amount += Math.abs(Number(entry.amount || 0));
      grouped[weekend.key].count += 1;
    });

  return Object.values(grouped).sort(
    (a, b) => b.amount - a.amount
  );
};

const buildWeekRanking = (
  entries,
  type = 'income',
  periodStart = null,
  periodEnd = null
) => {
  const grouped = {};

  entries
    .filter((entry) => entry.type === type)
    .forEach((entry) => {
        const week = getCommercialWeek(entry.date);

        if (!week) return;

        const weekStart = week.start;
        const weekEnd = week.end;

        const completedAt = new Date(weekEnd);
        completedAt.setHours(23, 59, 59, 999);

        if (completedAt >= new Date()) {
            return;
        }

      if (
  periodStart &&
  periodEnd &&
  (
    weekStart < periodStart ||
    weekEnd > periodEnd
  )
) {
  return;
}

      const key = weekStart.toISOString().slice(0, 10);
      const label = `${weekStart.toLocaleDateString('pt-BR')} a ${weekEnd.toLocaleDateString('pt-BR')}`;

      if (!grouped[key]) {
        grouped[key] = {
          label,
          amount: 0,
          count: 0,
        };
      }

      grouped[key].amount += Math.abs(Number(entry.amount || 0));
      grouped[key].count += 1;
    });

  return Object.values(grouped).sort(
    (a, b) => b.amount - a.amount
  );
};

const isAdvancedTemporalQuestion = (question) => {
  const lower = normalizeText(question);

  const hasTemporalTerm =
  lower.includes('final de semana') ||
  lower.includes('fim de semana') ||
  lower.includes('semana') ||
  lower.includes('dia') ||
  lower.includes('trimestre') ||
  lower.includes('semestre') ||
  lower.includes('ano foi') ||
  lower.includes('melhor ano') ||
  lower.includes('pior ano') ||
  lower.includes('recuperacao') ||
  lower.includes('piora');

  const hasRankingTerm =
    lower.includes('melhor') ||
    lower.includes('maior') ||
    lower.includes('pior') ||
    lower.includes('piro') ||
    lower.includes('menor') ||
    lower.includes('menos') ||
    lower.includes('mais critico') ||
    lower.includes('recuperacao') ||
    lower.includes('piora') ||
    lower.includes('critico');

  const hasHistoricalRange =
    lower.includes('do ano') ||
    lower.includes('no ano') ||
    /\b(?:de|em|do|no)\s+20\d{2}\b/.test(lower) ||
    lower.includes('desde janeiro') ||
    lower.includes('janeiro a') ||
    lower.includes('fevereiro a') ||
    lower.includes('marco a') ||
    lower.includes('março a') ||
    lower.includes('abril a') ||
    lower.includes('maio a') ||
    lower.includes('junho a') ||
    lower.includes('julho a') ||
    lower.includes('agosto a') ||
    lower.includes('setembro a') ||
    lower.includes('outubro a') ||
    lower.includes('novembro a');

  return hasTemporalTerm && hasRankingTerm && hasHistoricalRange;
};

const getAdvancedHistoricalPeriod = (question) => {
  const lower = normalizeText(question);
  const now = new Date();

  const yearMatch = lower.match(/\b(20\d{2})\b/);
  const year = yearMatch
    ? Number(yearMatch[1])
    : now.getFullYear();

  const monthsFound = [];

  monthNames.forEach((item) => {
    item.names.forEach((name) => {
      const normalizedName = normalizeText(name);
      const regex = new RegExp(`\\b${normalizedName}\\b`, 'i');

      if (regex.test(lower)) {
        const already = monthsFound.find(
          (month) => month.number === item.number
        );

        if (!already) {
          monthsFound.push({
            number: item.number,
            label: getMonthLabel(item.number, year).split('/')[0],
          });
        }
      }
    });
  });

  monthsFound.sort((a, b) => a.number - b.number);

  // Exemplo: "janeiro a junho"
  if (
    monthsFound.length >= 2 &&
    lower.includes(' a ')
  ) {
    const firstMonth = monthsFound[0];
    const lastMonth = monthsFound[monthsFound.length - 1];

    return {
      month: null,
      year,
      start: new Date(year, firstMonth.number - 1, 1),
      end: new Date(year, lastMonth.number, 0, 23, 59, 59, 999),
      customLabel: `${firstMonth.label} a ${lastMonth.label}/${year}`,
    };
  }

  // Exemplo: "desde janeiro"
  if (
    lower.includes('desde janeiro')
  ) {
    return {
      month: null,
      year,
      start: new Date(year, 0, 1),
      end:
        year === now.getFullYear()
          ? now
          : new Date(year, 11, 31, 23, 59, 59, 999),
      customLabel: `Desde Janeiro/${year}`,
    };
  }

  
  // Período anual somente quando nenhum mês específico
  // foi identificado na pergunta.
  // Exemplo: "melhor semana de 2026"
  if (
    monthsFound.length === 0 &&
    (
      lower.includes('do ano') ||
      lower.includes('no ano') ||
      lower.includes(`de ${year}`) ||
      lower.includes(`em ${year}`)
    )
  ) {

    return {
      month: null,
      year,
      start: new Date(year, 0, 1),
      end:
        year === now.getFullYear()
          ? now
          : new Date(year, 11, 31, 23, 59, 59, 999),
      customLabel: `Ano de ${year}`,
    };
  }

  return null;
};

const buildResultImprovementAnswer = (ctx, previousCtx) => {
  if (!previousCtx) {
    return 'Não encontrei período anterior suficiente para comparar o resultado.';
  }

  const current = Number(ctx.balance || 0);
  const previous = Number(previousCtx.balance || 0);
  const difference = current - previous;

  const improved = difference > 0;

  return `
📈 EVOLUÇÃO DO RESULTADO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Período anterior
${formatCurrency(previous)}

Período atual
${formatCurrency(current)}

Diferença
${formatCurrency(difference)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${
  improved
    ? previous < 0 && current > 0
      ? 'Sim. O resultado melhorou de forma importante, saindo de negativo para positivo.'
      : 'Sim. O resultado melhorou em relação ao período anterior.'
    : 'Não. O resultado piorou em relação ao período anterior.'
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Verifique se essa mudança veio principalmente de aumento das entradas, redução das compras ou controle das despesas.
`.trim();
};

const buildHistoricalPeriodRanking = (entries, mode = 'quarter') => {
  const grouped = {};

  (entries || [])
    .filter((entry) => entry.type === 'income')
    .forEach((entry) => {
      const date = new Date(entry.date);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      let key = '';
      let label = '';

      if (mode === 'quarter') {
        const quarter = Math.ceil(month / 3);
        key = `${year}-T${quarter}`;
        label = `${quarter}º trimestre/${year}`;
      }

      if (mode === 'semester') {
        const semester = month <= 6 ? 1 : 2;
        key = `${year}-S${semester}`;
        label = `${semester}º semestre/${year}`;
      }

      if (mode === 'year') {
        key = `${year}`;
        label = `${year}`;
      }

      if (!grouped[key]) {
        grouped[key] = {
          label,
          amount: 0,
          count: 0,
        };
      }

      grouped[key].amount += Math.abs(Number(entry.amount || 0));
      grouped[key].count += 1;
    });

  return Object.values(grouped).sort(
    (a, b) => b.amount - a.amount
  );
};

const buildMonthlyHistoricalRanking = (entries) => {
  const grouped = {};

  (entries || [])
    .filter((entry) => entry.type === 'income')
    .forEach((entry) => {
      const date = new Date(entry.date);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      const key = `${year}-${String(month).padStart(2, '0')}`;

      if (!grouped[key]) {
        grouped[key] = {
          key,
          year,
          month,
          label: getMonthLabel(month, year),
          income: 0,
          expenses: 0,
          balance: 0,
          count: 0,
        };
      }

      grouped[key].income += Math.abs(Number(entry.amount || 0));
      grouped[key].count += 1;
    });

  (entries || [])
    .filter((entry) => entry.type === 'expense')
    .forEach((entry) => {
      const date = new Date(entry.date);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      const key = `${year}-${String(month).padStart(2, '0')}`;

      if (!grouped[key]) {
        grouped[key] = {
          key,
          year,
          month,
          label: getMonthLabel(month, year),
          income: 0,
          expenses: 0,
          balance: 0,
          count: 0,
        };
      }

      grouped[key].expenses += Math.abs(Number(entry.amount || 0));
    });

  return Object.values(grouped)
.map((item) => ({
  ...item,
  balance: item.income - item.expenses,
}))
    .sort((a, b) => a.key.localeCompare(b.key));
};

const buildManagementReportPeriodRanking = async (mode = 'quarter') => {
  const reports = await ManagementReport.find({})
    .sort({ year: 1, month: 1 });

  const grouped = {};

  (reports || [])
    .filter((report) => report.year && report.month)
    .forEach((report) => {
      const year = Number(report.year);
      const month = Number(report.month);

      const amount = Number(
        report.netRevenue ||
        report.grossRevenue ||
        report.totalIncome ||
        report.revenue ||
        0
      );

      if (amount <= 0) return;

      let key = '';
      let label = '';

      if (mode === 'quarter') {
        const quarter = Math.ceil(month / 3);
        key = `${year}-T${quarter}`;
        label = `${quarter}º trimestre/${year}`;
      }

      if (mode === 'semester') {
        const semester = month <= 6 ? 1 : 2;
        key = `${year}-S${semester}`;
        label = `${semester}º semestre/${year}`;
      }

      if (mode === 'year') {
        key = `${year}`;
        label = `${year}`;
      }

      if (!grouped[key]) {
        grouped[key] = {
          label,
          amount: 0,
          count: 0,
        };
      }

      grouped[key].amount += amount;
      grouped[key].count += 1;
    });

  return Object.values(grouped).sort(
    (a, b) => b.amount - a.amount
  );
};

  const buildHistoricalAggregatorAnswer = async (question, ctx) => {
  const lower = normalizeText(question);

  const wantsBest =
    lower.includes('melhor') ||
    lower.includes('maior');

  const wantsWorst =
    lower.includes('pior') ||
    lower.includes('menor');

  let mode = null;
  let titleLabel = '';

  if (lower.includes('trimestre')) {
    mode = 'quarter';
    titleLabel = 'TRIMESTRE';
  }

  if (lower.includes('semestre')) {
    mode = 'semester';
    titleLabel = 'SEMESTRE';
  }

  if (
    lower.includes('ano foi melhor') ||
    lower.includes('ano foi pior') ||
    lower.includes('melhor ano') ||
    lower.includes('pior ano')
  ) {
    mode = 'year';
    titleLabel = 'ANO';
  }

  if (!mode || (!wantsBest && !wantsWorst)) {
    return null;
  }

const ranking = await buildManagementReportPeriodRanking(mode);

  if (!ranking.length) {
    return `
Não encontrei dados suficientes para comparar ${titleLabel.toLowerCase()}s.
`.trim();
  }

  const selected = wantsWorst
    ? [...ranking].sort((a, b) => a.amount - b.amount)[0]
    : ranking[0];

  return `
${wantsWorst ? '📉 PIOR' : '🏆 MELHOR'} ${titleLabel} — Histórico gerencial

━━━━━━━━━━━━━━━━━━

📅 Período
${selected.label}

💰 Faturamento
${formatCurrency(selected.amount)}

📋 Lançamentos
${selected.count}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Essa análise agrupa as entradas por ${titleLabel.toLowerCase()} e identifica o ${wantsWorst ? 'menor' : 'maior'} faturamento do período analisado.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Use essa leitura para entender sazonalidade, períodos fortes e períodos que exigem reforço de caixa, compras e marketing.
`.trim();
};

const getManagementReportMonthlyHistory = async () => {
  const reports = await ManagementReport.find({})
    .sort({ year: 1, month: 1 });

  return (reports || [])
    .filter((report) => report.year && report.month)
    .map((report) => {
      const income =
        Number(
          report.netRevenue ||
          report.grossRevenue ||
          report.totalIncome ||
          report.revenue ||
          0
        );

      const expenses =
        Number(
          report.totalExpenses ||
          report.expenses ||
          0
        );

      const balance =
        Number(
          report.balance ||
          report.result ||
          income - expenses
        );

      return {
        year: report.year,
        month: report.month,
        label: getMonthLabel(report.month, report.year),
        income,
        expenses,
        balance,
        averageTicket: Number(report.averageTicket || 0),
        totalTickets: Number(report.totalTickets || 0),
      };
    })
    .filter((item) => item.income > 0);
};

const buildHistoricalTrendPointAnswer = async (question, ctx) => {
  const lower = normalizeText(question);

  const wantsRecovery =
    lower.includes('recuperacao') ||
    lower.includes('recuperou') ||
    lower.includes('melhora');

  const wantsDecline =
    lower.includes('piora') ||
    lower.includes('piorou') ||
    lower.includes('queda');

  if (!wantsRecovery && !wantsDecline) {
    return null;
  }

  const months = await getManagementReportMonthlyHistory();

  if (months.length < 3) {
    return `
Não encontrei meses suficientes para identificar tendência histórica.

Para analisar recuperação ou piora, preciso de pelo menos três meses no Relatório Gerencial.
`.trim();
  }

  const candidates = [];

  for (let i = 1; i < months.length; i += 1) {
    const previous = months[i - 1];
    const current = months[i];

    const incomeVariation =
      calculateVariation(current.income, previous.income);

    const balanceVariation =
      calculateVariation(current.balance, previous.balance);

    if (incomeVariation === null) continue;

    if (
      wantsRecovery &&
      current.income > previous.income &&
      current.balance >= previous.balance
    ) {
      candidates.push({
        month: current,
        previous,
        incomeVariation,
        balanceVariation,
      });
    }

    if (
      wantsDecline &&
      current.income < previous.income &&
      current.balance <= previous.balance
    ) {
      candidates.push({
        month: current,
        previous,
        incomeVariation,
        balanceVariation,
      });
    }
  }

  const selected = candidates[0];

  if (!selected) {
    return `
📊 TENDÊNCIA HISTÓRICA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Não identifiquei uma sequência clara de ${wantsRecovery ? 'recuperação' : 'piora'} no período analisado.

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Os dados mostram oscilações, mas não um ponto suficientemente claro para afirmar o início de uma tendência consistente.
`.trim();
  }

  return `
${wantsRecovery ? '📈 INÍCIO DE RECUPERAÇÃO' : '📉 INÍCIO DE PIORA'} — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📅 Ponto identificado
${selected.month.label}

📊 Comparado com
${selected.previous.label}

━━━━━━━━━━━━━━━━━━

💰 Faturamento anterior
${formatCurrency(selected.previous.income)}

💰 Faturamento no ponto identificado
${formatCurrency(selected.month.income)}

📊 Variação de faturamento
${selected.incomeVariation.toFixed(1)}%

━━━━━━━━━━━━━━━━━━

📈 Resultado anterior
${formatCurrency(selected.previous.balance)}

📈 Resultado no ponto identificado
${formatCurrency(selected.month.balance)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${wantsRecovery
  ? 'Esse foi o primeiro ponto em que a operação mostrou melhora simultânea em faturamento e resultado.'
  : 'Esse foi o primeiro ponto em que a operação mostrou deterioração simultânea em faturamento e resultado.'}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Use esse ponto como referência para entender o que mudou em vendas, compras, despesas, estoque e operação naquele momento.
`.trim();
};

const buildDailyRevenueRankingAnswer = async (question, ctx) => {
  const lower = normalizeText(question);

  const asksDay =
    lower.includes('pior dia') ||
    lower.includes('melhor dia') ||
    lower.includes('menor dia') ||
    lower.includes('maior dia') ||
    lower.includes('dia de menor') ||
    lower.includes('dia de maior');

  const asksRevenue =
    lower.includes('faturamento') ||
    lower.includes('vendas') ||
    lower.includes('venda') ||
    asksDay;

  if (!asksDay || !asksRevenue) {
    return null;
  }

  const wantsBest =
    lower.includes('melhor') ||
    lower.includes('maior');

  const now = new Date();

  let start = ctx.start;
  let end = ctx.end;
  let label = ctx.periodLabel;

  const dateRange = lower.match(
    /(\d{1,2})\/(\d{1,2})\s*a\s*(\d{1,2})\/(\d{1,2})/
  );

  if (dateRange) {
    const year = ctx.year || now.getFullYear();

    start = new Date(
      year,
      Number(dateRange[2]) - 1,
      Number(dateRange[1]),
      0,
      0,
      0,
      0
    );

    end = new Date(
      year,
      Number(dateRange[4]) - 1,
      Number(dateRange[3]),
      23,
      59,
      59,
      999
    );

    label = `${start.toLocaleDateString('pt-BR')} a ${end.toLocaleDateString('pt-BR')}`;
  } else if (
    lower.includes('historia') ||
    lower.includes('historico')
  ) {
    start = new Date(2021, 0, 1);
    end = now;
    label = 'História da Bebcom';
  } else if (lower.includes('2026')) {
    start = new Date(2026, 0, 1);
    end = new Date(2026, 11, 31, 23, 59, 59, 999);
    label = 'Ano de 2026';
  } else {
    const foundMonth = monthNames.find((item) =>
      item.names.some((name) =>
        lower.includes(normalizeText(name))
      )
    );

    if (foundMonth) {
      const year = ctx.year || now.getFullYear();

      start = new Date(year, foundMonth.number - 1, 1);
      end = new Date(year, foundMonth.number, 0, 23, 59, 59, 999);
      label = getMonthLabel(foundMonth.number, year);
    }
  }

  const entries = await Entry.find({
    deleted: { $ne: true },
    type: 'income',
    date: {
      $gte: start,
      $lte: end,
    },
  });

  const grouped = {};

  entries.forEach((entry) => {
    const date = new Date(entry.date).toLocaleDateString('pt-BR');

    if (!grouped[date]) {
      grouped[date] = {
        date,
        amount: 0,
        count: 0,
      };
    }

    grouped[date].amount += Math.abs(Number(entry.amount || 0));
    grouped[date].count += 1;
  });

  const days = Object.values(grouped).filter(
    (item) => item.amount > 0
  );

  if (!days.length) {
    return `
Não encontrei entradas suficientes para identificar o ${
      wantsBest ? 'melhor' : 'pior'
    } dia em ${label}.
`.trim();
  }

  days.sort((a, b) =>
    wantsBest
      ? b.amount - a.amount
      : a.amount - b.amount
  );

  const selected = days[0];

  return `
${wantsBest ? '🏆 MELHOR DIA DE VENDAS' : '🚨 PIOR DIA DE VENDAS'} — ${label}

━━━━━━━━━━━━━━━━━━

📅 Dia
${selected.date}

💰 Faturamento
${formatCurrency(selected.amount)}

📋 Lançamentos
${selected.count}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse foi o dia com ${
    wantsBest ? 'maior' : 'menor'
  } volume financeiro de entradas registradas no período analisado.

━━━━━━━━━━━━━━━━━━

🔎 Observação

Essa leitura considera apenas dias com entradas registradas. Dias sem lançamento não entram no ranking para evitar falso pior dia.
`.trim();
};

const buildTemporalAnalyticsAnswer = async (question, ctx) => {
  const lower = normalizeText(question);

  const wantsBest =
    lower.includes('melhor') ||
    lower.includes('maior') ||
    lower.includes('mais vendeu') ||
    lower.includes('maior faturamento');

  const wantsWorst =
  lower.includes('pior') ||
  lower.includes('menor') ||
  lower.includes('menos') ||
  lower.includes('mais critico') ||
  lower.includes('critico');

// FINAL DE SEMANA
if (
  lower.includes('final de semana') ||
  lower.includes('fim de semana')
) {
const weekends = buildWeekRanking(
  ctx.entries,
  'income',
  ctx.start,
  ctx.end
);

  if (!weekends.length) {
    return `
Não encontrei vendas registradas em finais de semana em ${ctx.periodLabel}.
`.trim();
  }

  if (weekends.length < 2 && wantsWorst) {
    return `
📅 ANÁLISE DE FINAL DE SEMANA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Existe apenas um final de semana com vendas registradas no período.

Com apenas um final de semana disponível, não é possível afirmar qual vendeu menos.

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Para identificar o pior final de semana, preciso comparar pelo menos dois finais de semana dentro do mesmo período.
`.trim();
  }

  const selected = wantsWorst
    ? [...weekends].sort((a, b) => a.amount - b.amount)[0]
    : weekends[0];

  return `
🏆 ${wantsWorst ? 'PIOR' : 'MELHOR'} FINAL DE SEMANA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📅 Período
${selected.label}

💰 Faturamento
${formatCurrency(selected.amount)}

📋 Lançamentos
${selected.count}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Para esta análise, considerei final de semana como sexta, sábado e domingo.
`.trim();
}

  // SEMANA
if (
  lower.includes('melhor semana') ||
  lower.includes('pior semana') ||
  lower.includes('pior de semana') ||
  lower.includes('piro de semana') ||
  lower.includes('pior semana do ano') ||
  lower.includes('semana do ano') ||
  lower.includes('semana vendeu mais') ||
  lower.includes('semana vendeu menos') ||
  lower.includes('semana teve menor faturamento') ||
  lower.includes('semana teve maior faturamento')
) {


    // ETAPA 4 — RANKING SEMANAL COMERCIAL BEBCOM

    const weeks = ctx.month
        ? await(async () => {
            const entries = await getCommercialWeekEntries(
                ctx.month,
                ctx.year
            );

            const grouped = {};

            // ETAPA 8 — INCLUIR TODAS AS SEMANAS COMERCIAIS
            const { start, end } = getCommercialMonthRange(
                ctx.month,
                ctx.year
            );

            const formatWeekDate = (date) =>
                date.toLocaleDateString('pt-BR');

            for (
                const date = new Date(start);
                date <= end;
                date.setDate(date.getDate() + 7)
            ) {

                const week = getCommercialWeek(date);

                if (!week) continue;

                
                const key = formatWeekDate(week.start);


                grouped[key] = {
                    label: `${formatWeekDate(week.start)} a ${formatWeekDate(week.end)}`,
                    endDate: week.end,
                    amount: 0,
                    count: 0,
                    days: new Set(),
                };

            }


            entries.forEach((entry) => {
                const week = getCommercialWeek(entry.date);

                if (!week) return;


                if (
                    week.month !== ctx.month ||
                    week.year !== ctx.year
                ) {
                    return;
                }

                const formatDate = (date) =>
                    date.toLocaleDateString('pt-BR');

                const key = formatDate(week.start);


                if (!grouped[key]) {
                    grouped[key] = {
                        label: `${formatDate(week.start)} a ${formatDate(week.end)}`,
                        endDate: week.end,
                        amount: 0,
                        count: 0,
                        days: new Set(),
                    };
                }


                grouped[key].amount += Math.abs(
                    Number(entry.amount || 0)
                );

                grouped[key].count += 1;

                grouped[key].days.add(
                    new Date(entry.date).toLocaleDateString('pt-BR')
                );
            });

            const now = new Date();

            return Object.values(grouped)
                .filter((item) => {
                    if (!item.endDate) return false;

                    const completedAt = new Date(item.endDate);
                    completedAt.setHours(23, 59, 59, 999);


                    const isCompleted = completedAt < now;
                    const hasRecords = item.count > 0;
                    const hasFullCoverage = item.days.size === 7;

                    return isCompleted && hasRecords && hasFullCoverage;
                })
                .sort((a, b) => b.amount - a.amount);
        })()
        : await (async () => {
            const firstWeek = getCommercialWeek(ctx.start);
            const lastWeek = getCommercialWeek(ctx.end);

            const entries = await Entry.find({
                deleted: { $ne: true },
                type: 'income',
                date: {
                    $gte: firstWeek.start,
                    $lte: new Date(
                        lastWeek.end.getFullYear(),
                        lastWeek.end.getMonth(),
                        lastWeek.end.getDate(),
                        23, 59, 59, 999
                    ),
                },
            });

            const grouped = {};
            const now = new Date();


            entries.forEach((entry) => {
                const week = getCommercialWeek(entry.date);
                if (!week) return;


                const thursday = new Date(week.start);
                thursday.setDate(thursday.getDate() + 3);


                if (thursday < ctx.start || thursday > ctx.end) {
                    return;
                }

                const completedAt = new Date(week.end);
                completedAt.setHours(23, 59, 59, 999);

                if (completedAt >= now) return;

                const key = week.start.toLocaleDateString('pt-BR');


                if (!grouped[key]) {
                    grouped[key] = {
                        label: `${key} a ${week.end.toLocaleDateString('pt-BR')}`,
                        amount: 0,
                        count: 0,
                        days: new Set(),
                    };
                }


                grouped[key].amount += Math.abs(
                    Number(entry.amount || 0)
                );

                grouped[key].count += 1;

                grouped[key].days.add(
                    new Date(entry.date).toLocaleDateString('pt-BR')
                );
            });

            return Object.values(grouped)

                .filter((item) => item.count > 0 && item.days.size === 7)
                .sort((a, b) => b.amount - a.amount);

        })();

    if (!weeks.length) {
        return `
📅 ANÁLISE SEMANAL — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━


Não existem semanas comerciais elegíveis
para estabelecer uma classificação neste período.


São consideradas exclusivamente semanas comerciais encerradas
com registros de faturamento nos sete dias da semana.


━━━━━━━━━━━━━━━━━━

🧠 Minha análise

A ausência de semanas elegíveis não significa
ausência de faturamento no período.

Significa que não há semanas que atendam
a todos os critérios necessários para esta classificação.

`.trim();
    }

    const selected = wantsWorst
      ? [...weeks].sort((a, b) => a.amount - b.amount)[0]
      : weeks[0];

    return `
📅 ${wantsWorst ? 'PIOR' : 'MELHOR'} SEMANA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Período
${selected.label}

💰 Faturamento
${formatCurrency(selected.amount)}

📋 Lançamentos
${selected.count}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Essa análise agrupa as entradas por semanas comerciais completas,
de segunda-feira a domingo, e identifica o maior ou menor faturamento semanal.

Cada semana pertence ao mês e ao ano que contêm sua quinta-feira.



Foram consideradas exclusivamente semanas comerciais encerradas
com registros de faturamento nos sete dias da semana.


Semanas em andamento ou com dias sem registros foram excluídas
para evitar comparações entre períodos com cobertura diferente.

`.trim();
  }

  // PIOR DIA / DIA MAIS CRÍTICO
 if (
  (
    lower.includes('pior dia') ||
    lower.includes('menor dia') ||
    lower.includes('dia mais critico') ||
    lower.includes('dia foi o mais critico') ||
    (
      lower.includes('dia') &&
      lower.includes('mais critico')
    )
  )
) {
    const days = [...(ctx.incomeByDay || [])].sort(
      (a, b) => a.amount - b.amount
    );

    const selected = days[0];

    if (!selected) {
      return `
Não encontrei entradas suficientes para identificar o pior dia em ${ctx.periodLabel}.
`.trim();
    }

    return `
🚨 DIA MAIS CRÍTICO DE VENDAS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

📅 Dia
${selected.name}

💰 Faturamento
${formatCurrency(selected.amount)}

📋 Lançamentos
${selected.count}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse foi o dia com menor volume financeiro de entradas registradas no período.
`.trim();
  }

  return null;
};

const buildBebcomHistoryAnswer = (question) => {
  const lower = normalizeText(question);

  if (
  lower.includes('final de semana') ||
  lower.includes('fim de semana') ||
  lower.includes('semana') ||
  lower.includes('dia')
) {
  return null;
}

  if (
    lower.includes('pior mes da historia') ||
    lower.includes('periodo mais critico') ||
    lower.includes('periodo mais dificil') 
  ) {
    const milestone =
      bebcomBrain.milestones.hardestFinancialMonth;

    return `
🧠 PERÍODO MAIS CRÍTICO DA HISTÓRIA DA BEBCOM

━━━━━━━━━━━━━━━━━━

📅 Período
${milestone.period}

💰 Faturamento registrado
${formatCurrency(milestone.amount)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${milestone.note}

O ponto mais importante é que o pior momento financeiro não foi definido apenas pelo faturamento.

A leitura correta considera custo operacional, pressão de caixa, funcionários, compras e capacidade de sustentar a operação.

━━━━━━━━━━━━━━━━━━

🎯 Aprendizado institucional

A Bebcom aprendeu que faturamento sozinho não representa saúde financeira.

O que define a segurança da empresa é a relação entre vendas, margem, despesas, estoque e contas pendentes.
`.trim();
  }

  if (
    lower.includes('melhor mes da historia') ||
    lower.includes('maior faturamento') ||
    lower.includes('recorde de faturamento')
  ) {
    const milestone =
      bebcomBrain.milestones.bestRevenueMonth;

    return `
🏆 MAIOR FATURAMENTO DA HISTÓRIA DA BEBCOM

━━━━━━━━━━━━━━━━━━

📅 Período
${milestone.period}

💰 Faturamento
${formatCurrency(milestone.amount)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${milestone.note}

Esse marco mostra a capacidade da Bebcom quando estoque, demanda, atendimento, variedade e operação trabalham alinhados.

━━━━━━━━━━━━━━━━━━

🎯 Aprendizado institucional

O objetivo não é apenas repetir o faturamento recorde.

O objetivo é repetir o alinhamento operacional que permitiu esse resultado.
`.trim();
  }

  if (
    lower.includes('maior virada') ||
    lower.includes('virada da empresa') ||
    lower.includes('decisao mudou') 
  ) {
    return `
🔁 MAIORES VIRADAS ESTRATÉGICAS DA BEBCOM

━━━━━━━━━━━━━━━━━━

• Implantação de energia solar em 2023.
• Redução do quadro de funcionários.
• Reavaliação de preços diante de nova concorrência.
• Expansão do mix de mercearia.
• Reorganização da vitrine da loja.
• Busca por novos fornecedores.

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

As maiores viradas da Bebcom não vieram de uma única ação isolada.

Elas vieram de decisões que melhoraram estrutura, margem, compras, exposição de produtos e controle operacional.

━━━━━━━━━━━━━━━━━━

🎯 Aprendizado institucional

A Bebcom evolui melhor quando transforma pressão em ajuste de gestão.
`.trim();
  }

  return null;
};

const buildExpenseGrowthAnswer = (ctx, previousCtx) => {

    if (
        !ctx.entries?.length ||
        !previousCtx?.entries?.length
    ) {
        return 'Não encontrei registros financeiros suficientes nos períodos analisados para comparar a evolução das despesas.';
    }


  const previousMap = new Map(
    (previousCtx.expenseCategories || []).map((item) => [
      item.category,
      Number(item.amount || 0),
    ])
  );

  const items = (ctx.expenseCategories || [])
    .map((item) => {
      const previous = previousMap.get(item.category) || 0;
      const current = Number(item.amount || 0);
      const difference = current - previous;

      return {
        category: item.category,
        current,
        previous,
        difference,
        variation:
          previous > 0
            ? (difference / previous) * 100
            : null,
      };
    })
    .filter((item) => item.difference > 0)
        .sort((a, b) => b.difference - a.difference);


    if (!items.length) {
        return `Não identifiquei crescimento das despesas registradas entre ${previousCtx.periodLabel} e ${ctx.periodLabel}.`;
    }


  const list = items
    .slice(0, 5)
    .map((item, index) => {
      const variationText =
        item.variation === null
              ? 'Sem base anterior positiva'
          : `${item.variation.toFixed(1)}%`;

        return `${index + 1}. ${getCashExpenseCategoryLabel(item.category)}
Anterior: ${formatCurrency(item.previous)}
Atual: ${formatCurrency(item.current)}
Aumento: ${formatCurrency(item.difference)}
Variação: ${variationText}`;
    })
    .join('\n\n');

  return `
💸 DESPESAS QUE MAIS CRESCERAM — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

${list}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esta análise identifica as categorias de despesas registradas que apresentaram os maiores aumentos em valor absoluto entre os períodos comparados.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Priorize a investigação das despesas com maiores aumentos em valor absoluto, verificando sua natureza, recorrência e impacto efetivo no fluxo de caixa.
`.trim();
};

const buildGrowthDeclineAnswer = (ctx, previousCtx, mode = 'growth') => {
  if (!previousCtx) {
    return `
Não encontrei período anterior suficiente para comparar crescimento ou queda.

Minha leitura:
Para identificar o que mais cresceu ou caiu, preciso comparar o período atual com um período anterior.
`.trim();
  }

    // P056 — Considera as categorias dos dois períodos
    const makeCategoryItems = (currentList = [], previousList = [], prefix = '') => {
        const categories = [...new Set([
            ...currentList.map((item) => item.category),
            ...previousList.map((item) => item.category),
        ])];

        return categories.map((category) => {
            const currentItem = currentList.find(
                (item) => item.category === category
            );

            const previousItem = previousList.find(
                (item) => item.category === category
            );

            return {
                name: `${prefix}${category}`,
                current: Number(currentItem?.amount || 0),
                previous: Number(previousItem?.amount || 0),
            };
        });
    };

const currentItems = [
  {
    name: 'Entradas',
    current: Number(ctx.totalIncome || 0),
    previous: Number(previousCtx.totalIncome || 0),
  },
  {
    name: 'Saídas',
    current: Number(ctx.totalExpenses || 0),
    previous: Number(previousCtx.totalExpenses || 0),
  },
  {
    name: 'Resultado',
    current: Number(ctx.balance || 0),
    previous: Number(previousCtx.balance || 0),
  },
  {
    name: 'Contas a pagar',
    current: Number(ctx.pendingPayable || 0),
    previous: Number(previousCtx.pendingPayable || 0),
  },
  {
    name: 'Ticket médio',
    current: Number(ctx.managementReport?.averageTicket || 0),
    previous: Number(previousCtx.managementReport?.averageTicket || 0),
  },
  ...makeCategoryItems(
    ctx.expenseCategories,
    previousCtx.expenseCategories,
    'Despesa — '
  ),
  ...makeCategoryItems(
    ctx.incomeCategories,
    previousCtx.incomeCategories,
    'Receita — '
  ),
];

 const variations = currentItems
  .filter((item) => item.previous > 0 || item.current > 0)
  .map((item) => ({
    ...item,
    variation:
      item.previous > 0
        ? (
            (item.current - item.previous) /
            Math.abs(item.previous)
          ) * 100
        : null,
    difference:
      item.current - item.previous,
  }));

  const isExpensePressureItem = (name = '') => {
  const normalized = normalizeText(name);

  return (
    normalized.startsWith('despesa') ||
    normalized.includes('saidas') ||
    normalized.includes('contas a pagar') ||
    normalized.includes('compras')
  );
};

const isHealthyGrowthItem = (item) => {
  const normalized = normalizeText(item.name);

  return (
    normalized.includes('entradas') ||
    normalized.includes('receita') ||
    normalized.includes('ticket') ||
    normalized.includes('resultado')
  );
};

const candidateItems =
  mode === 'growth'
    ? variations.filter((item) => {
        const lowerQuestion = normalizeText(item.name);

        return (
          item.difference > 0 &&
          isHealthyGrowthItem(item) &&
          !isExpensePressureItem(lowerQuestion)
        );
      })
    : variations.filter((item) => item.difference < 0);

const selected = candidateItems
  .sort((a, b) => {
    if (mode === 'growth') {
      return b.difference - a.difference;
    }

    return a.difference - b.difference;
  })[0];

 if (!selected) {
  return `
📊 COMPARATIVO EVOLUTIVO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Não identifiquei crescimento saudável relevante em relação ao período anterior.

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

Os aumentos encontrados parecem estar mais ligados a despesas, compras ou pressão financeira do que a crescimento de receita, ticket médio ou resultado.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Para analisar pressão de custo, pergunte: "Quais despesas mais cresceram?"
`.trim();
}

 const selectedName =
  normalizeText(selected.name);

const isHealthyDecrease =
  mode === 'decline' &&
  (
    selectedName.includes('saidas') ||
    selectedName.includes('despesa') ||
    selectedName.includes('compras') ||
    selectedName.includes('contas a pagar')
  );

const analysis =
  mode === 'growth'
    ? `O indicador que mais cresceu foi ${selected.name}. Como estou filtrando crescimento saudável, essa leitura considera principalmente receita, resultado, ticket médio ou entradas.`
    : isHealthyDecrease
      ? `O indicador que mais caiu foi ${selected.name}. Neste caso, a queda é positiva, porque representa redução de pressão financeira sobre o caixa.`
      : `O indicador que mais caiu foi ${selected.name}. Isso pode indicar perda de força, redução de receita ou piora operacional importante.`; 

  return `
📊 COMPARATIVO EVOLUTIVO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

${mode === 'growth' ? '📈 O que mais cresceu' : '📉 O que mais caiu'}

${selected.name}

━━━━━━━━━━━━━━━━━━

Período anterior:
${formatCurrency(selected.previous)}

Período atual:
${formatCurrency(selected.current)}

Variação:
${
  selected.variation === null
    ? 'Novo indicador no período'
    : `${selected.variation.toFixed(1)}%`
}

Diferença:
${formatCurrency(selected.difference)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${analysis}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Analise esse indicador junto com caixa, compras, contas pendentes e ticket médio antes de tomar decisão.
`.trim();
};

const buildBiggestProblemAnswer = (ctx) => {

  const problems = [];

  if (ctx.pendingPayable > ctx.balance) {
    problems.push({
      score: ctx.pendingPayable,
      title: 'Contas pendentes elevadas',
      reason:
        'O valor em aberto representa forte pressão sobre o caixa.'
    });
  }

  const purchases =
    ctx.expenseCategories?.find(
      item => item.category === 'compras_mercadorias'
    );

  if (purchases) {
    const share =
      ctx.totalIncome > 0
        ? (purchases.amount / ctx.totalIncome) * 100
        : 0;

    if (share > 60) {
      problems.push({
        score: purchases.amount,
        title: 'Compras de mercadorias',
        reason:
          `As compras representam ${share.toFixed(1)}% das entradas.`
      });
    }
  }

  if (
    ctx.managementReport?.averageTicket > 0 &&
    ctx.managementReport.averageTicket < 20
  ) {
    problems.push({
      score: 1000,
      title: 'Ticket médio baixo',
      reason:
        'A operação depende de volume para gerar resultado.'
    });
  }

  const biggest =
    problems.sort((a,b) => b.score - a.score)[0];

  if (!biggest) {
    return `
Nenhum problema estrutural relevante foi identificado.
`.trim();
  }

  return `
🚨 MAIOR PROBLEMA ATUAL

━━━━━━━━━━━━━━━━━━

${biggest.title}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${biggest.reason}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Este é o primeiro ponto que eu atacaria antes de qualquer outra iniciativa.
`.trim();
};

const buildCashStrengthAnswer = (ctx, previousCtx) => {
  if (!previousCtx) {
    return 'Não encontrei período anterior suficiente para comparar a força do caixa.';
  }

  const currentBalance = Number(ctx.balance || 0);
  const previousBalance = Number(previousCtx.balance || 0);
  const balanceDifference = currentBalance - previousBalance;

  const payableShare =
    ctx.totalIncome > 0
      ? (ctx.pendingPayable / ctx.totalIncome) * 100
      : 0;

  return `
💪 FORÇA DO CAIXA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Resultado anterior
${formatCurrency(previousBalance)}

Resultado atual
${formatCurrency(currentBalance)}

Evolução
${formatCurrency(balanceDifference)}

Contas pendentes
${formatCurrency(ctx.pendingPayable)}

Peso das contas pendentes
${payableShare.toFixed(1)}% das entradas

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${
  balanceDifference > 0
    ? 'O caixa está mais forte que no período comparável anterior.'
    : 'O caixa não está mais forte que no período anterior.'
}

${
  payableShare > 50
    ? 'Apesar da melhora, as contas pendentes ainda pressionam o caixa futuro.'
    : 'As contas pendentes estão em nível mais controlado em relação às entradas.'
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Use a melhora do caixa para organizar vencimentos, evitar compras impulsivas e preservar capital de giro.
`.trim();
};

const buildExpenseAttentionAnswer = (ctx) => {
  const topExpense = ctx.expenseCategories?.[0];

    if (!topExpense) {
        return `
📊 CATEGORIA DE SAÍDA COM MAIOR PESO NAS ENTRADAS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Não encontrei categorias de despesas registradas no período consultado.

Os dados disponíveis são insuficientes para identificar a categoria de maior peso nas entradas.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Verifique se os lançamentos financeiros do período estão disponíveis antes de realizar essa análise.
`.trim();
    }

  const share =
    ctx.totalIncome > 0
      ? (topExpense.amount / ctx.totalIncome) * 100
      : 0;

  return `
📊 CATEGORIA DE SAÍDA COM MAIOR PESO NAS ENTRADAS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

${getCashExpenseCategoryLabel(topExpense.category)}

Valor
${formatCurrency(topExpense.amount)}

Representação
${share.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
})}% das entradas

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Essa é a categoria de maior valor entre as saídas registradas no período. Sua participação nas entradas ajuda a dimensionar sua relevância financeira, mas não comprova, isoladamente, desperdício, excesso de gastos ou pressão sobre o caixa.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Avalie a composição dessa categoria, sua necessidade operacional e sua evolução histórica. Identifique oportunidades de melhoria antes de decidir por reduções de gastos, considerando os possíveis efeitos sobre as vendas, o estoque e a operação.
`.trim();
};

const buildTicketEvolutionAnswer = (
  ctx,
  previousCtx
) => {

  const current =
    Number(ctx.managementReport?.averageTicket || 0);

  const previous =
    Number(previousCtx.managementReport?.averageTicket || 0);

  if (!current || !previous) {
    return 'Não encontrei dados suficientes para comparar o ticket médio.';
  }

  const diff = current - previous;

  const variation =
    previous > 0
      ? (diff / previous) * 100
      : 0;

  const improved = diff > 0;

  return `
🎯 EVOLUÇÃO DO TICKET MÉDIO

━━━━━━━━━━━━━━━━━━

Anterior
${formatCurrency(previous)}

Atual
${formatCurrency(current)}

Diferença
${formatCurrency(diff)}

Variação
${variation.toFixed(1)}%

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

O ticket médio ${improved ? 'aumentou' : 'caiu'} ${Math.abs(variation).toFixed(1)}%.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

${improved
  ? 'Mantenha as ações que aumentaram o valor médio por cliente.'
  : 'Trabalhe combos, vendas complementares e produtos de maior margem.'}
`.trim();
};

const buildBestIndicatorAnswer = (
  ctx,
  previousCtx
) => {

  const indicators = [
    {
      name: 'Entradas',
      current: ctx.totalIncome,
      previous: previousCtx.totalIncome,
    },
    {
      name: 'Resultado',
      current: ctx.balance,
      previous: previousCtx.balance,
    },
    {
      name: 'Ticket Médio',
      current: ctx.managementReport?.averageTicket || 0,
      previous:
        previousCtx.managementReport?.averageTicket || 0,
    },
  ];

  const ranked = indicators
    .map(item => ({
      ...item,
      variation:
        item.previous !== 0
          ? (
              ((item.current - item.previous) /
                item.previous) *
              100
            )
          : 0,
    }))
    .sort(
      (a, b) =>
        b.variation - a.variation
    );

  const winner = ranked[0];

  return `
🏆 INDICADOR COM MAIOR EVOLUÇÃO

━━━━━━━━━━━━━━━━━━

${winner.name}

Anterior
${formatCurrency(winner.previous)}

Atual
${formatCurrency(winner.current)}

Variação
${winner.variation.toFixed(1)}%

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Foi o indicador com maior crescimento no período comparado.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Verifique se esse crescimento está sendo convertido em caixa e resultado.
`.trim();
};

const buildWhereSpendingAnswer = (ctx) => {

  const top =
    ctx.expenseCategories?.[0];

    if (!top) {
        return `
📊 CATEGORIA COM MAIOR PARTICIPAÇÃO NAS DESPESAS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Não encontrei categorias de despesas registradas no período consultado.

Os dados disponíveis são insuficientes para identificar a categoria com maior participação nas despesas.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Verifique se os lançamentos financeiros do período estão disponíveis antes de realizar essa análise.
`.trim();
    }

  const share =
    ctx.totalExpenses > 0
      ? (top.amount / ctx.totalExpenses) * 100
      : 0;

  return `
📊 CATEGORIA COM MAIOR PARTICIPAÇÃO NAS DESPESAS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

${getCashExpenseCategoryLabel(top.category)}

Valor
${formatCurrency(top.amount)}

Participação
${share.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
})}% das despesas

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Essa é a categoria com maior participação nas despesas registradas no período analisado. Essa concentração indica relevância financeira, mas não significa, necessariamente, desperdício ou excesso de gastos.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Avalie a composição dessa categoria e compare sua participação com períodos anteriores. Investigue se essa concentração é compatível com as necessidades da operação antes de definir prioridades de revisão ou redução de gastos.
`.trim();
};

const buildCashConsumerAnswer = (ctx) => {

  const suppliers =
    ctx.expensesByPerson || [];

  if (!suppliers.length) {
    return 'Não encontrei fornecedores suficientes.';
  }

  const leader = suppliers[0];

  return `
🏦 MAIOR CONSUMIDOR DE CAIXA

━━━━━━━━━━━━━━━━━━

${leader.name}

Valor
${formatCurrency(leader.amount)}

Lançamentos
${leader.count}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Este fornecedor foi quem mais consumiu caixa no período analisado.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Avalie volume comprado, prazo negociado e giro dos produtos adquiridos.
`.trim();
};


const formatPercent = (value) =>
  `${Number(value || 0).toFixed(1)}%`;

const getPurchaseAmount = (ctx) => {
  const purchases = ctx.expenseCategories?.find(
    (item) => item.category === 'compras_mercadorias'
  );

  return Number(purchases?.amount || 0);
};

const getPurchaseSuppliers = (ctx) => {
  const grouped = {};

  (ctx.entries || [])
    .filter(
      (entry) =>
        entry.type === 'expense' &&
        entry.category === 'compras_mercadorias'
    )
    .forEach((entry) => {
        const rawName =
            [entry.person, entry.description].find((value) => {
                const normalized = normalizeText(value);

                return (
                    normalized &&
                    normalized !== 'nao informado' &&
                    normalized !== 'sem fornecedor'
                );
            }) || '';

      const name = String(rawName).trim();

      if (
        !name ||
        normalizeText(name) === 'nao informado' ||
        normalizeText(name) === 'sem fornecedor'
      ) {
        return;
      }

        const supplierKey = normalizeText(name);

        if (!grouped[supplierKey]) {
            grouped[supplierKey] = {
                name,
                amount: 0,
                count: 0,
            };
        }

        grouped[supplierKey].amount += Math.abs(Number(entry.amount || 0));
        grouped[supplierKey].count += 1;
    });

  return Object.values(grouped).sort(
    (a, b) => b.amount - a.amount
  );
};


const buildPurchasesVsIncomeGrowthAnswer = (ctx, previousCtx) => {
  if (!previousCtx) {
    return 'Não encontrei dados do período anterior para realizar a comparação.';
  }

  const getPurchases = (periodCtx) =>
    (periodCtx.expenseCategories || [])
      .filter(item => item.category === 'compras_mercadorias')
      .reduce((total, item) => total + Number(item.amount || 0), 0);

  const previousPurchases = getPurchases(previousCtx);
  const currentPurchases = getPurchases(ctx);

  const previousIncome = Number(previousCtx.totalIncome || 0);
  const currentIncome = Number(ctx.totalIncome || 0);

  const purchaseDifference = currentPurchases - previousPurchases;
  const incomeDifference = currentIncome - previousIncome;

  const purchaseGrowth = previousPurchases > 0
    ? (purchaseDifference / previousPurchases) * 100
    : null;

  const incomeGrowth = previousIncome > 0
    ? (incomeDifference / previousIncome) * 100
    : null;

  const formatPercent = value =>
    value === null ? 'Sem base anterior para calcular' : `${value.toFixed(1)}%`;

  const conclusion =
    purchaseGrowth === null || incomeGrowth === null
      ? 'Não há base suficiente para comparar as taxas de crescimento.'
      : purchaseGrowth > incomeGrowth
        ? 'Sim. As compras cresceram proporcionalmente mais que as entradas financeiras.'
        : purchaseGrowth < incomeGrowth
          ? 'Não. As compras cresceram menos, ou recuaram mais, que as entradas financeiras.'
          : 'As compras e as entradas apresentaram a mesma variação percentual.';

  return `
📦 COMPRAS VERSUS ENTRADAS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

🛒 COMPRAS DE MERCADORIAS

Período anterior: ${formatCurrency(previousPurchases)}
Período atual: ${formatCurrency(currentPurchases)}
Diferença: ${formatCurrency(purchaseDifference)}
Variação: ${formatPercent(purchaseGrowth)}

━━━━━━━━━━━━━━━━━━

💰 ENTRADAS FINANCEIRAS

Período anterior: ${formatCurrency(previousIncome)}
Período atual: ${formatCurrency(currentIncome)}
Diferença: ${formatCurrency(incomeDifference)}
Variação: ${formatPercent(incomeGrowth)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${conclusion}

Esta comparação mede a evolução das compras em relação às entradas. Não representa CMV nem margem de lucro.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Acompanhe o giro do estoque, os prazos de pagamento e a necessidade de reposição antes de ampliar as compras.
  `.trim();
};


const buildSupplierPurchaseEvolutionAnswer = (
  ctx,
  previousCtx,
  mode = 'growth'
) => {

    if (
        !ctx.entries?.length ||
        !previousCtx?.entries?.length
    ) {
        return 'Não encontrei registros financeiros suficientes nos períodos analisados para comparar a evolução das compras por fornecedor.';
    }

  const currentSuppliers = getPurchaseSuppliers(ctx);
  const previousSuppliers = getPurchaseSuppliers(previousCtx);

  const allNames = [
    ...new Set([
      ...currentSuppliers.map((item) => item.name),
      ...previousSuppliers.map((item) => item.name),
    ]),
  ];

  const comparisons = allNames
    .map((name) => {
      const current =
        currentSuppliers.find(
          (item) => normalizeText(item.name) === normalizeText(name)
        )?.amount || 0;

      const previous =
        previousSuppliers.find(
          (item) => normalizeText(item.name) === normalizeText(name)
        )?.amount || 0;

      const difference = current - previous;

      const variation =
        previous > 0
          ? (difference / previous) * 100
          : null;

      return {
        name,
        current,
        previous,
        difference,
        variation,
      };
    })
    .filter((item) =>
      mode === 'growth'
        ? item.difference > 0
        : item.difference < 0
    );

  const selected = comparisons.sort((a, b) =>
    mode === 'growth'
      ? b.difference - a.difference
      : a.difference - b.difference
  )[0];

  if (!selected) {
    return `
📊 COMPARATIVO DE FORNECEDORES — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Não identifiquei ${
      mode === 'growth'
        ? 'aumento nas compras registradas por fornecedor'
        : 'redução nas compras registradas por fornecedor'
    } no período comparado.
`.trim();
  }

  return `
${
  mode === 'growth'
      ? '📈 FORNECEDOR COM MAIOR AUMENTO DE COMPRAS'
      : '📉 FORNECEDOR COM MAIOR REDUÇÃO DE COMPRAS'
} — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

${selected.name}

Período anterior
${formatCurrency(selected.previous)}

Período atual
${formatCurrency(selected.current)}

Diferença
${formatCurrency(selected.difference)}

Variação
${
  selected.variation === null
      ? 'Sem base anterior positiva'
    : formatPercent(selected.variation)
}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${
  mode === 'growth'
      ? `Esse foi o fornecedor com maior aumento em valor absoluto nas compras de mercadorias registradas entre os períodos comparados.`
      : `Esse foi o fornecedor com maior redução em valor absoluto nas compras de mercadorias registradas entre os períodos comparados.`
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Compare essa mudança com giro de estoque, margem e necessidade real de reposição.
`.trim();
};

const buildMarginImprovementAnswer = (ctx, previousCtx) => {
  if (!previousCtx) {
    return 'Não encontrei período anterior suficiente para comparar margem.';
  }

  const currentMargin =
    ctx.totalIncome > 0
      ? (ctx.balance / ctx.totalIncome) * 100
      : 0;

  const previousMargin =
    previousCtx.totalIncome > 0
      ? (previousCtx.balance / previousCtx.totalIncome) * 100
      : 0;

  const diff = currentMargin - previousMargin;

  return `
📈 EVOLUÇÃO DA MARGEM — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Margem anterior
${formatPercent(previousMargin)}

Margem atual
${formatPercent(currentMargin)}

Diferença
${formatPercent(diff)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${
  diff > 0
    ? 'Sim. A margem está melhorando em relação ao período comparável anterior.'
    : 'Não. A margem piorou em relação ao período comparável anterior.'
}

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Investigue se a variação veio de preço, compras, despesas ou mix de produtos.
`.trim();
};

const buildBreakEvenSalesAnswer = (ctx) => {
  const balance = Number(ctx.balance || 0);

  if (balance >= 0) {
    return `
✅ PONTO DE EQUILÍBRIO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Resultado atual
${formatCurrency(balance)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

A operação já está acima do zero neste período.

🎯 Minha recomendação

Agora o foco deve ser preservar margem, controlar compras e proteger o caixa.
`.trim();
  }

  const purchases = getPurchaseAmount(ctx);

  const contributionMargin =
    ctx.totalIncome > 0
      ? Math.max(
          0.1,
          Math.min(
            0.4,
            (ctx.totalIncome - purchases) / ctx.totalIncome
          )
        )
      : 0.2;

  const neededResult = Math.abs(balance);
  const estimatedSalesNeeded =
    neededResult / contributionMargin;

  return `
🎯 QUANTO PRECISO VENDER PARA ZERAR O MÊS — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Resultado atual
${formatCurrency(balance)}

Resultado necessário para zerar
${formatCurrency(neededResult)}

Margem estimada usada
${formatPercent(contributionMargin * 100)}

━━━━━━━━━━━━━━━━━━

📌 Venda estimada necessária
${formatCurrency(estimatedSalesNeeded)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esse valor é uma estimativa baseada na relação atual entre entradas e compras de mercadorias.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Além de vender mais, revise compras e despesas, porque reduzir saída também aproxima a operação do zero.
`.trim();
};


const buildMarginChangeSimulationAnswer = (
  ctx,
  initialMargin,
  finalMargin
) => {
  const income = Number(ctx.totalIncome || 0);

  const initialValue = income * initialMargin / 100;
  const finalValue = income * finalMargin / 100;
  const difference = finalValue - initialValue;
  const percentagePoints = finalMargin - initialMargin;

  return `
📊 SIMULAÇÃO DE MARGEM — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

💰 Base de cálculo
${formatCurrency(income)}

📌 Margem inicial: ${initialMargin}%
Valor estimado: ${formatCurrency(initialValue)}

📌 Margem projetada: ${finalMargin}%
Valor estimado: ${formatCurrency(finalValue)}

━━━━━━━━━━━━━━━━━━

📈 IMPACTO FINANCEIRO SIMULADO

Diferença: ${formatCurrency(difference)}
Variação da margem: ${percentagePoints.toFixed(1)} pontos percentuais

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esta é uma simulação matemática, considerando a mesma base de entradas e a aplicação das duas margens informadas.

Não representa lucro efetivamente apurado nem confirma que a margem projetada será alcançada.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Avalie preços, custos, mix de produtos e giro antes de estabelecer uma nova meta de margem.
  `.trim();
};


const buildDoubleReductionSimulationAnswer = (ctx, incomePercent, purchasePercent) => {
  const income = Number(ctx.totalIncome || 0);
  const expenses = Number(ctx.totalExpenses || 0);
  const purchases = getPurchaseAmount(ctx);

  const incomeReduction = income * incomePercent / 100;
  const purchaseReduction = purchases * purchasePercent / 100;

  const projectedIncome = income - incomeReduction;
  const projectedPurchases = purchases - purchaseReduction;
  const projectedExpenses = expenses - purchaseReduction;

  const currentBalance = income - expenses;
  const projectedBalance = projectedIncome - projectedExpenses;
  const balanceChange = projectedBalance - currentBalance;

  const pct = value => value.toLocaleString('pt-BR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3
}); 

  return `
🧮 SIMULAÇÃO FINANCEIRA — REDUÇÃO DE ENTRADAS E COMPRAS

━━━━━━━━━━━━━━━━━━

📅 Período
${ctx.periodLabel}

📉 REDUÇÃO DAS ENTRADAS

Entradas atuais
${formatCurrency(income)}

Redução de ${pct(incomePercent)}%
${formatCurrency(incomeReduction)}

Entradas projetadas
${formatCurrency(projectedIncome)}

━━━━━━━━━━━━━━━━━━

📦 REDUÇÃO DAS COMPRAS

Compras atuais
${formatCurrency(purchases)}

Redução de ${pct(purchasePercent)}%
${formatCurrency(purchaseReduction)}

Compras projetadas
${formatCurrency(projectedPurchases)}

━━━━━━━━━━━━━━━━━━

💰 IMPACTO FINANCEIRO

Saídas projetadas
${formatCurrency(projectedExpenses)}

Saldo original
${formatCurrency(currentBalance)}

Saldo projetado
${formatCurrency(projectedBalance)}

${Math.abs(balanceChange) < 0.005
  ? 'Variação financeira simulada'
  : balanceChange > 0
    ? 'Melhoria financeira simulada'
    : 'Deterioração financeira simulada'}
${formatCurrency(Math.abs(balanceChange))}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${incomePercent === 100 && purchasePercent === 100
  ? `Mesmo eliminando integralmente as entradas e as compras de mercadorias, permanecem ${formatCurrency(projectedExpenses)} em outras saídas previstas. O saldo financeiro continua negativo, e a interrupção das compras também pode comprometer o abastecimento e as vendas futuras.`
  : incomePercent === 100
    ? 'A eliminação total das entradas, mantendo os desembolsos previstos, produz um cenário de insuficiência financeira extrema. Sem recebimentos, a operação dependeria de reservas ou outras fontes de recursos para cumprir seus compromissos.'
  : purchasePercent === 100
    ? 'A eliminação total das compras melhora matematicamente o saldo financeiro, mas representa um cenário extremo. Sem reposição de mercadorias, a operação pode enfrentar ruptura de estoque e perda de vendas futuras.'
       : incomePercent === 0 && purchasePercent === 0
      ? 'As entradas e as compras permanecem inalteradas. Consequentemente, o saldo financeiro projetado é igual ao saldo original.'
      : Math.abs(balanceChange) < 0.005
        ? 'As reduções das entradas e das compras praticamente se compensam. A variação financeira arredondada é de R$ 0,00, mantendo o saldo projetado estável.'
      : balanceChange > 0
        ? incomePercent === 0
          ? 'As entradas permanecem inalteradas, enquanto a redução das compras melhora o saldo financeiro.'
          : 'A economia nas compras supera a queda das entradas, produzindo melhoria no saldo financeiro.'
        : balanceChange < 0
          ? 'A queda das entradas supera a economia nas compras, provocando deterioração do saldo financeiro.'
          : 'A economia nas compras compensa exatamente a redução das entradas, mantendo o saldo financeiro.'}

${projectedBalance < 0
  ? '🚨 O saldo projetado é negativo e exige atenção ao capital de giro.'
  : 'O saldo financeiro projetado permanece positivo ou zerado.'}

Esta é uma simulação matemática de entradas e saídas, não uma apuração de lucro contábil.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

${incomePercent === 100 && purchasePercent === 100
  ? 'Mesmo sem novas compras, outras despesas continuam previstas. Avalie a liquidez e as reservas disponíveis, priorize compromissos essenciais e negocie vencimentos quando necessário. A suspensão integral da reposição não deve ser adotada como solução permanente, pois pode provocar falta de produtos e comprometer a continuidade da operação.'
  : incomePercent === 100
    ? 'Este cenário exige atenção máxima à liquidez. Verifique o caixa e as reservas disponíveis, identifique os compromissos essenciais e seus vencimentos, avalie negociações com fornecedores e prepare medidas para preservar a continuidade operacional.'
  : purchasePercent === 100
    ? 'Não recomendo interromper integralmente a reposição de mercadorias. Utilize este resultado apenas como simulação matemática. Avalie estoque disponível, giro, produtos essenciais e demanda prevista antes de reduzir compras.'
    : incomePercent === 0 && purchasePercent === 0
      ? 'Mantenha o acompanhamento das entradas, compras e demais despesas. Como não houve alterações simuladas, não há melhoria ou deterioração financeira projetada.'
      : 'Revise o planejamento de compras sem comprometer produtos essenciais. Acompanhe o giro das mercadorias, a disponibilidade de estoque e o comportamento das entradas antes de consolidar reduções de desembolsos.'}
`.trim();
};

const buildAdverseSimulationAnswer = (ctx, incomePercent, purchasePercent) => {
  const income = Number(ctx.totalIncome || 0);
  const expenses = Number(ctx.totalExpenses || 0);
  const purchases = getPurchaseAmount(ctx);

  const incomeReduction = income * incomePercent / 100;
  const purchaseIncrease = purchases * purchasePercent / 100;

  const projectedIncome = income - incomeReduction;
  const projectedPurchases = purchases + purchaseIncrease;
  const projectedExpenses = expenses + purchaseIncrease;

  const currentBalance = income - expenses;
  const projectedBalance = projectedIncome - projectedExpenses;
  const deterioration = incomeReduction + purchaseIncrease;

  const pct = value => value.toLocaleString('pt-BR', {
    maximumFractionDigits: 2
  });

  return `
🚨 SIMULAÇÃO FINANCEIRA — CENÁRIO DESFAVORÁVEL

━━━━━━━━━━━━━━━━━━

📅 Período
${ctx.periodLabel}

📉 QUEDA DAS ENTRADAS

Entradas atuais
${formatCurrency(income)}

Redução de ${pct(incomePercent)}%
${formatCurrency(incomeReduction)}

Entradas projetadas
${formatCurrency(projectedIncome)}

━━━━━━━━━━━━━━━━━━

📈 AUMENTO DAS COMPRAS

Compras atuais
${formatCurrency(purchases)}

Aumento de ${pct(purchasePercent)}%
${formatCurrency(purchaseIncrease)}

Compras projetadas
${formatCurrency(projectedPurchases)}

━━━━━━━━━━━━━━━━━━

💰 IMPACTO FINANCEIRO

Saídas projetadas
${formatCurrency(projectedExpenses)}

Saldo original
${formatCurrency(currentBalance)}

Saldo projetado
${formatCurrency(projectedBalance)}

Deterioração financeira simulada
${formatCurrency(deterioration)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

A combinação de redução nas entradas e aumento das compras pressiona diretamente o saldo financeiro.

${projectedBalance < 0
  ? '🚨 ALERTA: O cenário projetado apresenta saldo financeiro negativo e exige atenção ao capital de giro.'
  : 'O saldo permanece positivo, mas apresenta deterioração em relação ao período original.'}

Esta é uma simulação matemática de entradas e saídas, não uma apuração de lucro ou prejuízo contábil.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Revise o planejamento de compras, priorize produtos de maior giro e acompanhe os compromissos financeiros antes de ampliar desembolsos.
`.trim();
};


const buildMixedGrowthSimulationAnswer = (ctx, incomePercent, purchasePercent) => {
  const income = Number(ctx.totalIncome || 0);
  const expenses = Number(ctx.totalExpenses || 0);
  const purchases = getPurchaseAmount(ctx);

  const incomeIncrease = income * incomePercent / 100;
  const purchaseIncrease = purchases * purchasePercent / 100;

  const projectedIncome = income + incomeIncrease;
  const projectedPurchases = purchases + purchaseIncrease;
  const projectedExpenses = expenses + purchaseIncrease;

  const currentBalance = income - expenses;
  const projectedBalance = projectedIncome - projectedExpenses;
  const balanceChange = projectedBalance - currentBalance;

  const pct = value => value.toLocaleString('pt-BR', {
    maximumFractionDigits: 2
  });

  return `
🧮 SIMULAÇÃO FINANCEIRA — CRESCIMENTO COM AUMENTO DE COMPRAS

━━━━━━━━━━━━━━━━━━

📅 Período
${ctx.periodLabel}

📈 CRESCIMENTO DAS ENTRADAS

Entradas atuais
${formatCurrency(income)}

Aumento de ${pct(incomePercent)}%
${formatCurrency(incomeIncrease)}

Entradas projetadas
${formatCurrency(projectedIncome)}

━━━━━━━━━━━━━━━━━━

📦 AUMENTO DAS COMPRAS

Compras atuais
${formatCurrency(purchases)}

Aumento de ${pct(purchasePercent)}%
${formatCurrency(purchaseIncrease)}

Compras projetadas
${formatCurrency(projectedPurchases)}

━━━━━━━━━━━━━━━━━━

💰 IMPACTO FINANCEIRO

Saídas projetadas
${formatCurrency(projectedExpenses)}

Saldo original
${formatCurrency(currentBalance)}

Saldo projetado
${formatCurrency(projectedBalance)}


${Math.abs(balanceChange) < 0.005
  ? 'Variação financeira simulada'
  : balanceChange > 0
    ? 'Melhoria financeira simulada'
    : 'Deterioração financeira simulada'}

${formatCurrency(Math.abs(balanceChange))}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise



${incomePercent === 0 && purchasePercent === 0
  ? 'As entradas financeiras e as compras de mercadorias permanecem inalteradas. Portanto, não há melhoria nem deterioração do saldo financeiro neste cenário.'
  : incomePercent === 0 && purchasePercent > 0
    ? 'As entradas financeiras permanecem inalteradas, enquanto as compras de mercadorias aumentam. Esse desequilíbrio deteriora o saldo financeiro e pode comprometer o capital de giro, especialmente se o estoque adicional não apresentar giro suficiente.'
    : Math.abs(balanceChange) < 0.005
      ? 'Os aumentos das entradas e das compras se compensam financeiramente. O saldo projetado permanece igual ao saldo original.'
      : balanceChange > 0
        ? 'O crescimento das entradas supera o aumento das compras, produzindo melhoria no saldo financeiro.'
        : 'O aumento das compras supera o ganho com as entradas, provocando deterioração do saldo financeiro.'}


${projectedBalance < 0
  ? '🚨 O saldo projetado é negativo e exige atenção ao capital de giro.'
  : 'O saldo financeiro projetado permanece positivo.'}

Esta é uma simulação matemática de entradas e saídas, não uma apuração de lucro contábil.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação


${incomePercent === 0 && purchasePercent === 0
  ? 'Como não houve alteração nos valores simulados, mantenha o acompanhamento das entradas, saídas, giro de estoque e capital de giro. Utilize o saldo original como referência para avaliar futuros cenários.'
  : incomePercent === 0
    ? 'Como as entradas permanecem inalteradas, evite ampliar compras sem comprovação de demanda. Avalie o estoque disponível, o giro das mercadorias e o impacto sobre o capital de giro antes de assumir novos desembolsos.'
    : 'Acompanhe o giro das mercadorias e avalie se o aumento das compras é necessário para sustentar o crescimento das entradas. Evite comprometer o capital de giro com reposições acima da demanda.'}
`.trim();
};


const buildCombinedSimulationAnswer = (ctx, incomePercent, purchasePercent) => {
  const income = Number(ctx.totalIncome || 0);
  const expenses = Number(ctx.totalExpenses || 0);
  const purchases = getPurchaseAmount(ctx);

  const incomeIncrease = income * incomePercent / 100;
  const purchaseReduction = purchases * purchasePercent / 100;

  const projectedIncome = income + incomeIncrease;
  const projectedExpenses = expenses - purchaseReduction;
  const currentBalance = income - expenses;
  const projectedBalance = projectedIncome - projectedExpenses;

  const pct = value => value.toLocaleString('pt-BR', {
    maximumFractionDigits: 2
  });

  return `
🧮 SIMULAÇÃO FINANCEIRA COMBINADA

━━━━━━━━━━━━━━━━━━

📅 Período
${ctx.periodLabel}

📈 CRESCIMENTO DAS ENTRADAS

Entradas atuais
${formatCurrency(income)}

Aumento de ${pct(incomePercent)}%
${formatCurrency(incomeIncrease)}

Entradas projetadas
${formatCurrency(projectedIncome)}

━━━━━━━━━━━━━━━━━━

📉 REDUÇÃO DAS COMPRAS

Compras atuais
${formatCurrency(purchases)}

Redução de ${pct(purchasePercent)}%
${formatCurrency(purchaseReduction)}

Compras projetadas
${formatCurrency(purchases - purchaseReduction)}

━━━━━━━━━━━━━━━━━━

💰 IMPACTO FINANCEIRO

Saídas projetadas
${formatCurrency(projectedExpenses)}

Saldo original
${formatCurrency(currentBalance)}

Saldo projetado
${formatCurrency(projectedBalance)}

Melhoria total simulada
${formatCurrency(incomeIncrease + purchaseReduction)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise


${purchasePercent === 100
  ? `O crescimento de ${pct(incomePercent)}% nas entradas, combinado com a eliminação integral das compras de mercadorias, produz uma melhoria matemática expressiva no saldo financeiro. Entretanto, manter ou ampliar as entradas sem reposição pode ser inviável, dependendo do estoque disponível e da demanda. O saldo projetado não representa uma melhoria operacional garantida.`
  : 'O cenário combina aumento de entradas e menor desembolso com compras. Os demais valores permanecem constantes.'}


Esta é uma simulação de saldo financeiro, não uma previsão de lucro.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação


${purchasePercent === 100
  ? 'Não recomendo suspender integralmente as compras como estratégia permanente. Antes de considerar esse cenário, verifique o estoque disponível, o giro dos produtos essenciais e a capacidade de atender à demanda projetada. Planeje reposições seletivas para evitar rupturas de estoque e perda de vendas futuras.'
  : 'Avalie se o crescimento das entradas é viável sem exigir reposições adicionais de estoque. Reduzir compras não deve comprometer produtos essenciais ou vendas futuras.'}
`.trim();
};


const buildIncomeGrowthSimulationAnswer = (ctx, percent) => {
  const currentIncome = Number(ctx.totalIncome || 0);
  const currentExpenses = Number(ctx.totalExpenses || 0);
  const currentBalance = currentIncome - currentExpenses;

  const additionalIncome = currentIncome * percent / 100;
  const projectedIncome = currentIncome + additionalIncome;
  const projectedBalance = projectedIncome - currentExpenses;

  const formattedPercent = percent.toLocaleString('pt-BR', {
    maximumFractionDigits: 2
  });

  return `
📈 SIMULAÇÃO — CRESCIMENTO DAS ENTRADAS

━━━━━━━━━━━━━━━━━━

📅 Período
${ctx.periodLabel}

💰 Entradas atuais
${formatCurrency(currentIncome)}

📈 Crescimento simulado
${formattedPercent}%

💵 Aumento projetado
${formatCurrency(additionalIncome)}

💰 Entradas projetadas
${formatCurrency(projectedIncome)}

📉 Saídas mantidas
${formatCurrency(currentExpenses)}

━━━━━━━━━━━━━━━━━━

📊 IMPACTO NO SALDO FINANCEIRO

Saldo atual
${formatCurrency(currentBalance)}

Saldo projetado
${formatCurrency(projectedBalance)}

Melhoria simulada
${formatCurrency(additionalIncome)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise


${percent >= 100
  ? `Mantidas as saídas constantes, o crescimento de ${formattedPercent}% nas entradas elevaria matematicamente o saldo financeiro em ${formatCurrency(additionalIncome)}. Entretanto, um crescimento dessa magnitude pode exigir maior disponibilidade de estoque, capacidade de atendimento e capital de giro. Sem verificar essas condições, não é possível considerar o resultado operacionalmente garantido.`
  : `Mantidas as saídas constantes, o crescimento de ${formattedPercent}% nas entradas elevaria o saldo financeiro em ${formatCurrency(additionalIncome)}.`}


Esta é uma simulação matemática. Entradas financeiras não equivalem necessariamente a faturamento, e a melhoria do saldo não representa automaticamente aumento do lucro.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação


${percent >= 100
  ? 'Antes de estabelecer uma meta de crescimento dessa magnitude, avalie a origem das entradas adicionais e, caso dependam de vendas, verifique a disponibilidade de estoque, a capacidade operacional e a necessidade de capital de giro. Planeje o crescimento sem comprometer o abastecimento ou assumir que as despesas permanecerão constantes.'
  : 'Avalie quais ações podem aumentar as entradas sem provocar crescimento desproporcional das compras, despesas e demais desembolsos.'}
`.trim();
};


const buildPurchaseCutSimulationAnswer = (ctx, percent = 10) => {
  const purchases = getPurchaseAmount(ctx);
  const saving = purchases * (percent / 100);
  const projectedResult = Number(ctx.balance || 0) + saving;

  return `
🧮 SIMULAÇÃO — CORTE DE ${percent}% NAS COMPRAS

━━━━━━━━━━━━━━━━━━

Compras atuais
${formatCurrency(purchases)}

Redução simulada
${formatCurrency(saving)}

Resultado atual
${formatCurrency(ctx.balance)}

Resultado projetado
${formatCurrency(projectedResult)}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Mantidas as demais condições, reduzir ${percent}% das compras melhoraria diretamente o resultado em ${formatCurrency(saving)}.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Antes de cortar compras, confirme se há excesso de estoque, produtos de baixo giro ou compras que podem ser postergadas.
`.trim();
};

// @desc    Ask IA Bebcom
// @route   POST /api/ia/ask

const buildObjectiveSalesRankingAnswer = async (question) => {
    const q = normalizeText(question);
    if (/\b(categorias?|despesas?|gastos?|fornecedores?)\b/.test(q)) {
        return null;
    }
  const best = /\b(melhor|maior|melhores|maiores)\b/.test(q);
  const worst = /\b(pior|menor|piores|menores)\b/.test(q);

  if (!best && !worst) return null;

  const weekend = /\b(fim|final) de semana\b/.test(q);
  const monthRank = /\b(melhor|maior|pior|menor) mes\b/.test(q);
  const dayRank = /\b(dia|dias)\b/.test(q) && !weekend;

  if (!weekend && !monthRank && !dayRank) return null;
  if (!/faturamento|venda|vendas|mes|dia|semana/.test(q)) return null;

  const now = new Date();
  const yearMatch = q.match(/\b(20\d{2})\b/);
  const year = yearMatch ? Number(yearMatch[1]) : now.getFullYear();
  const historical = /\b(historia|historico|historica|historicos)\b/.test(q);

  const month = monthNames.find(item =>
    item.names.some(name =>
      new RegExp(`\\b${normalizeText(name)}\\b`).test(q)
    )
  );

  const yearScope = !historical &&
    (Boolean(yearMatch) || /\b(ano|este ano|ate agora)\b/.test(q));

  const start = historical
    ? new Date(2021, 0, 1)
    : month
      ? new Date(year, month.number - 1, 1)
      : yearScope
        ? new Date(year, 0, 1)
        : null;

  const end = historical
    ? now
    : month
      ? new Date(year, month.number, 0, 23, 59, 59, 999)
      : yearScope
        ? new Date(year, 11, 31, 23, 59, 59, 999)
        : null;

  if (!start) return null;

  const boundedEnd = end > now ? now : end;
  const label = historical
    ? 'historia da Bebcom'
    : month
      ? getMonthLabel(month.number, year)
      : `ano de ${year}`;

  if (monthRank) {
    let reports = await ManagementReport.find({
      year: historical ? { $gte: 2021 } : year
    });

    reports = reports.filter(r =>
      historical || (month ? Number(r.month) === month.number : true)
    );

    const ranked = reports
      .map(r => ({
        year: Number(r.year),
        month: Number(r.month),
        amount: getManagementReportValue(r),
        tickets: Number(r.totalTickets || 0),
        ticket: Number(r.averageTicket || 0)
      }))
      .filter(r =>
        r.amount > 0 &&
        new Date(r.year, r.month - 1, 1) <= now
      )
      .sort((a, b) =>
        best ? b.amount - a.amount : a.amount - b.amount
      );

    if (!ranked.length) {
      return `Nao encontrei faturamento no Relatorio Gerencial para ${label}.`;
    }

    const r = ranked[0];

    return `🏆 ${best ? 'MELHOR' : 'PIOR'} MES — ${label}

📅 ${getMonthLabel(r.month, r.year)}
💰 Faturamento comercial: ${formatCurrency(r.amount)}
🧾 Comandas: ${r.tickets}
🎯 Ticket medio: ${formatCurrency(r.ticket)}

Fonte: Relatorio Gerencial.`;
  }

 
  // Ranking de fins de semana:
  // inclui até dois dias anteriores ao início do mês.
  const entrySearchStart = new Date(start);

  if (weekend && month) {
    entrySearchStart.setDate(
      entrySearchStart.getDate() - 2
    );
  }

  const entries = await Entry.find({
    deleted: { $ne: true },
    type: 'income',
    date: { $gte: entrySearchStart, $lte: boundedEnd }
  });


  const daily = new Map();

  for (const e of entries) {
    const d = new Date(e.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const item = daily.get(key) || {
      date: new Date(d.getFullYear(), d.getMonth(), d.getDate()),
      amount: 0,
      count: 0
    };

    item.amount += Math.abs(Number(e.amount || 0));
    item.count++;
    daily.set(key, item);
  }

  if (weekend) {
    const grouped = new Map();

    for (const item of daily.values()) {
      const weekday = item.date.getDay();
      if (![5, 6, 0].includes(weekday)) continue;

      const friday = new Date(item.date);
      friday.setDate(
        friday.getDate() -
        (weekday === 0 ? 2 : weekday === 6 ? 1 : 0)
      );

      const sunday = new Date(friday);
      sunday.setDate(friday.getDate() + 2);

      
      // O fim de semana pertence ao mês do domingo.
      if (sunday < start || sunday > boundedEnd) continue;


      const key = friday.toLocaleDateString('pt-BR');

      const w = grouped.get(key) || {
        friday,
        sunday,
        amount: 0,
        count: 0,
        days: new Set()
      };

      w.amount += item.amount;
      w.count += item.count;
      w.days.add(weekday);

      grouped.set(key, w);
    }

    const ranked = [...grouped.values()]
      .filter(w => w.days.size === 3)
      .sort((a, b) =>
        best ? b.amount - a.amount : a.amount - b.amount
      );

    if (!ranked.length) {
      return `Nao encontrei fins de semana completos (sexta a domingo, com entradas nos tres dias) em ${label}.`;
    }

    if (worst && ranked.length < 2) {
      return `Ha apenas um fim de semana completo com entradas em ${label}; nao e possivel determinar o pior.`;
    }

    const w = ranked[0];

    return `🏆 ${best ? 'MELHOR' : 'PIOR'} FIM DE SEMANA — ${label}

📅 ${w.friday.toLocaleDateString('pt-BR')} a ${w.sunday.toLocaleDateString('pt-BR')}
💰 Entradas registradas: ${formatCurrency(w.amount)}
📋 Lancamentos: ${w.count}

Criterio: sexta-feira, sabado e domingo completos.
Fonte: lancamentos de entradas.`;
  }

  const countMatch = q.match(/\b(cinco|5) melhores dias\b/);
  const limit = countMatch ? 5 : 1;

  const ranked = [...daily.values()]
    .filter(d => d.amount > 0)
    .sort((a, b) =>
      best ? b.amount - a.amount : a.amount - b.amount
    )
    .slice(0, limit);

  if (!ranked.length) {
    return `Nao encontrei entradas registradas em ${label}.`;
  }

  const lines = ranked.map(
    (d, i) =>
      `${i + 1}. ${d.date.toLocaleDateString('pt-BR')} — ${formatCurrency(d.amount)} — ${d.count} lancamento(s)`
  );

  return `🏆 ${limit === 1
    ? (best ? 'MELHOR' : 'PIOR') + ' DIA'
    : 'CINCO MELHORES DIAS'} — ${label}

${lines.join('\n')}

Fonte: lancamentos de entradas.
Dias sem entradas nao entram no ranking.`;
};

const askIABebcom = async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({
        error: 'Pergunta é obrigatória.',
      });
    }

      // CORREÇÃO 5.1 — DRE do último mês calendário encerrado
    const dreQuestion = normalizeText(question);

    const wantsLastClosedMonthDRE =
      /\bdre\b/.test(dreQuestion) &&
      (
        dreQuestion.includes('ultimo mes fechado') ||
        dreQuestion.includes('ultimo mes encerrado') ||
        dreQuestion.includes('mes passado') ||
        dreQuestion.includes('mes anterior')
      ) &&
      !(
        dreQuestion.includes('comparar') ||
        dreQuestion.includes('comparacao') ||
        dreQuestion.includes('comparado')
      );

    if (wantsLastClosedMonthDRE) {
      const today = new Date();

      const lastMonthDate = new Date(
        today.getFullYear(),
        today.getMonth() - 1,
        1
      );

      const month = lastMonthDate.getMonth() + 1;
      const year = lastMonthDate.getFullYear();
      const periodLabel = getMonthLabel(month, year);

      const dre = await dreService.calculateDRE(month, year);

      if (!dre.hasEntries) {
        return res.json({
          answer: `📊 DRE — ${periodLabel}

━━━━━━━━━━━━━━━━━━

Não encontrei lançamentos para calcular a DRE desse período.

Não é possível apresentar um resultado financeiro confiável sem os registros necessários.

🎯 Minha recomendação

Confira os lançamentos e suas classificações na DRE antes de avaliar a rentabilidade do período.`
        });
      }

      const money = (value) =>
        formatCurrency(Number(value || 0));

      const margin = Number(dre.percentuais?.margemLiquida || 0)
        .toLocaleString('pt-BR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });

      const result = Number(dre.lucroLiquido || 0);

      const interpretation =
        result > 0
          ? `A DRE calculada apresenta resultado líquido positivo de ${money(result)}. Isso indica que as receitas classificadas superaram os custos e despesas reconhecidos no demonstrativo.`
          : result < 0
            ? `A DRE calculada apresenta resultado líquido negativo de ${money(result)}. É necessário investigar custos, despesas e a composição das receitas antes de definir medidas corretivas.`
            : 'A DRE calculada apresenta resultado líquido igual a zero. É importante verificar a composição das receitas, custos e despesas.';

      const answer = `
📊 ANÁLISE DA DRE — ${periodLabel}

━━━━━━━━━━━━━━━━━━

💰 RECEITAS

Receita bruta: ${money(dre.receitaBruta)}
Deduções: ${money(dre.deducoes)}
Receita líquida: ${money(dre.receitaLiquida)}

━━━━━━━━━━━━━━━━━━

📦 CUSTO DAS MERCADORIAS VENDIDAS

CMV: ${money(dre.cmv)}

Lucro bruto: ${money(dre.lucroBruto)}

━━━━━━━━━━━━━━━━━━

🏪 RESULTADO OPERACIONAL

Despesas operacionais: ${money(dre.despesasOperacionais)}

Resultado operacional: ${money(dre.resultadoOperacional)}

━━━━━━━━━━━━━━━━━━

🏦 RESULTADO FINANCEIRO E OUTROS ITENS

Despesas financeiras: ${money(dre.despesasFinanceiras)}
Outras receitas: ${money(dre.outrasReceitas)}
Outras despesas: ${money(dre.outrasDespesas)}

━━━━━━━━━━━━━━━━━━

🎯 RESULTADO LÍQUIDO

${money(dre.lucroLiquido)}

Margem líquida calculada: ${
  Number(dre.receitaLiquida || 0) > 0
    ? `${margin}%`
    : 'Não calculável sem receita líquida positiva'
}

━━━━━━━━━━━━━━━━━━

🧠 MINHA ANÁLISE

${interpretation}

Os resultados dependem da classificação correta dos lançamentos nos grupos da DRE. Um valor ausente ou incorretamente classificado pode alterar o resultado apresentado.

A DRE não deve ser confundida com o fluxo de caixa: entradas e saídas financeiras não representam necessariamente receitas, custos e despesas do mesmo período.

━━━━━━━━━━━━━━━━━━

✅ MINHA RECOMENDAÇÃO

1. Conferir a classificação das receitas e deduções.
2. Validar o CMV e sua correspondência com as mercadorias efetivamente vendidas.
3. Revisar as despesas operacionais e financeiras.
4. Acompanhar a margem líquida em períodos equivalentes.

Esta é uma DRE calculada a partir dos lançamentos disponíveis. A consulta não confirma que o mês foi oficialmente fechado no sistema.
`.trim();

      return res.json({ answer });
    }

   const specificDatePeriod = getSpecificDatePeriod(question);
   const relativePeriod = getRelativePeriod(question);
   const comparisonPeriods = getComparisonPeriods(question);
   const analyticalPeriod = getAnalyticalPeriod(question);

    // Consultas objetivas: ano isolado deve abranger janeiro a dezembro.
    const simpleAnnualQuery = normalizeText(question).match(/\b(?:em|de|do|no|durante)\s+(20\d{2})\s*\??$/);
    const simpleAnnualIntent = /(?:quanto|total|gastei|gasto|despesas? com|despesas? da|despesas? de)/i.test(question);
    const annualSimplePeriod = simpleAnnualQuery && simpleAnnualIntent && !/\b(?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/.test(normalizeText(question))
      ? Number(simpleAnnualQuery[1]) : null;

    let period;
    let ctx;
    let previousCtx;
    let historicalContexts = [];
    let historicalMemory = {
       available: false,
       periodsAnalyzed: 0,
       memories: [
         'Ainda não há períodos históricos suficientes para identificar padrões multiperíodo.',
      ],
    };

    let seasonalityAnalysis = {
  available: false,
  confidence: 'Baixa',
  currentRank: null,
  totalPeriods: 0,
  strongestMonths: [],
  weakestMonths: [],
  reading:
    'Ainda não há meses suficientes para identificar sazonalidade com segurança.',
  recommendation:
    'Alimente mais meses completos para melhorar a leitura sazonal.',
};

   let opportunityAnalysis = {
      opportunities: [],
      mainOpportunity: null,
};

  if (annualSimplePeriod) {
  period = {
    month: null,
    year: annualSimplePeriod,
    start: new Date(annualSimplePeriod, 0, 1),
    end: new Date(annualSimplePeriod, 11, 31, 23, 59, 59, 999),
    customLabel: `Ano de ${annualSimplePeriod}`,
  };
  ctx = await buildContext(period);
  previousCtx = { ...ctx };
} else if (specificDatePeriod) {
  period = {
    month: null,
    year: null,
    start: specificDatePeriod.start,
    end: specificDatePeriod.end,
  };

  ctx = await buildContext(period);
  ctx.periodLabel = specificDatePeriod.label;
  previousCtx = { ...ctx };

} else if (comparisonPeriods) {
  const limitDay = getPartialComparisonLimitDay(
    question,
    comparisonPeriods.current
  );

  let currentPeriod = comparisonPeriods.current;
  let comparePeriod = comparisonPeriods.compare;

  if (limitDay) {
    const currentEndDay = Math.min(
      limitDay,
      new Date(currentPeriod.year, currentPeriod.month, 0).getDate()
    );

    const compareEndDay = Math.min(
      limitDay,
      new Date(comparePeriod.year, comparePeriod.month, 0).getDate()
    );

    currentPeriod = {
      ...currentPeriod,
      end: new Date(
        currentPeriod.year,
        currentPeriod.month - 1,
        currentEndDay,
        23,
        59,
        59,
        999
      ),
      customLabel: `${getMonthLabel(currentPeriod.month, currentPeriod.year)} até dia ${currentEndDay}`,
    };

    comparePeriod = {
      ...comparePeriod,
      end: new Date(
        comparePeriod.year,
        comparePeriod.month - 1,
        compareEndDay,
        23,
        59,
        59,
        999
      ),
      customLabel: `${getMonthLabel(comparePeriod.month, comparePeriod.year)} até dia ${compareEndDay}`,
    };
  }

   period = currentPeriod;
  ctx = await buildContext(currentPeriod);
  previousCtx = await buildContext(comparePeriod);

  ctx.dre = await dreService.calculateDRE(
    currentPeriod.month,
    currentPeriod.year
  );

  previousCtx.dre = await dreService.calculateDRE(
    comparePeriod.month,
    comparePeriod.year
  );

} else if (relativePeriod) {
  period = {
    month: null,
    year: null,
    start: relativePeriod.start,
    end: relativePeriod.end,
  };

  ctx = await buildContext(period);
  ctx.periodLabel = relativePeriod.label;
  previousCtx = { ...ctx };

} else if (analyticalPeriod) { 
  period = {
    month: null,
    year: analyticalPeriod.year,
    start: analyticalPeriod.start,
    end: analyticalPeriod.end,
  };

  ctx = await buildContext(period);
  ctx.periodLabel = analyticalPeriod.label;
  previousCtx = { ...ctx };
} else {
     period = getPeriodFromQuestion(question);

const previousMonth =
  period.month === 1 ? 12 : period.month - 1;

const previousYear =
  period.month === 1 ? period.year - 1 : period.year;

let currentPeriod = period;

let previousPeriod = {
  month: previousMonth,
  year: previousYear,
  start: new Date(previousYear, previousMonth - 1, 1),
  end: new Date(previousYear, previousMonth, 0, 23, 59, 59, 999),
};


const isWeeklyRankingQuestion =
  /melhor semana|pior semana|pior de semana|piro de semana|semana do ano|semana vendeu mais|semana vendeu menos|semana teve menor faturamento|semana teve maior faturamento/.test(
    normalizeText(question)
          );

      // ETAPA 17 — IDENTIFICAÇÃO DE RANKING SEMANAL ANUAL
      const normalizedWeeklyQuestion = normalizeText(question);

      const hasExplicitMonth = monthNames.some((item) =>
          item.names.some((name) =>
              new RegExp(`\\b${name}\\b`).test(normalizedWeeklyQuestion)
          )
      );

      const isAnnualWeeklyRanking =
          isWeeklyRankingQuestion &&
          !hasExplicitMonth &&
          (
              /\b(?:do|no|de|em|este|esse|neste|nesse)\s+ano\b/.test(normalizedWeeklyQuestion) ||
              /\b(?:em|de|do|no)\s+20\d{2}\b/.test(normalizedWeeklyQuestion)
          );

      // ETAPA 18 — PERÍODO ANUAL DO RANKING SEMANAL
      if (isAnnualWeeklyRanking) {
          const yearMatch = normalizedWeeklyQuestion.match(/\b20\d{2}\b/);

          const rankingYear = yearMatch
              ? Number(yearMatch[0])
              : new Date().getFullYear();

          currentPeriod = {
              month: null,
              year: rankingYear,
              start: new Date(rankingYear, 0, 1),
              end: new Date(rankingYear, 11, 31, 23, 59, 59, 999),
              customLabel: `Ano de ${rankingYear}`,
          };
      }

const limitDay = isWeeklyRankingQuestion
  ? null
  : getPartialComparisonLimitDay(question, period);


if (limitDay) {
  const currentEndDay = Math.min(
    limitDay,
    new Date(period.year, period.month, 0).getDate()
  );

  const previousEndDay = Math.min(
    limitDay,
    new Date(previousYear, previousMonth, 0).getDate()
  );

  currentPeriod = {
    ...period,
    end: new Date(
      period.year,
      period.month - 1,
      currentEndDay,
      23,
      59,
      59,
      999
    ),
    customLabel: `${getMonthLabel(period.month, period.year)} até dia ${currentEndDay}`,
  };

  previousPeriod = {
    ...previousPeriod,
    end: new Date(
      previousYear,
      previousMonth - 1,
      previousEndDay,
      23,
      59,
      59,
      999
    ),
    customLabel: `${getMonthLabel(previousMonth, previousYear)} até dia ${previousEndDay}`,
  };
}

period = currentPeriod;
ctx = await buildContext(currentPeriod);
previousCtx = await buildContext(previousPeriod);
    }

    
    // ETAPA 9 — Prioridade para comparações oficiais da DRE
    const dreComparisonQuestion = normalizeText(question);

    
    // ETAPA 9 — Correção 12.4
    // Prioridade para comparações explícitas da DRE
    const wantsDREComparison =
      comparisonPeriods &&
      ctx.dre &&
      previousCtx?.dre &&
      (
        dreComparisonQuestion.includes('dre') ||
        dreComparisonQuestion.includes('receita liquida') ||
        dreComparisonQuestion.includes('lucro bruto') ||
        dreComparisonQuestion.includes('lucro liquido') ||
        dreComparisonQuestion.includes('desempenho financeiro')
      );


    if (wantsDREComparison) {
      return res.json({
        answer: buildDREComparisonAnswer(ctx, previousCtx),
      });
    }

    // Prioridade para consultas objetivas, antes das rotinas consultivas.
      const objectiveQuestion = normalizeText(question);
      // P047 e P049 — Consulta de vencimentos por intervalo explícito
      const payableIntervalMatch = objectiveQuestion.match(
          /^(?:quais (?:sao )?(?:as |os )?)?(?:contas a pagar|vencimentos)\s+(?:de|entre)\s+(\d{1,2})\/(\d{1,2})\/(20\d{2})\s+(?:a|e|ate)\s+(\d{1,2})\/(\d{1,2})\/(20\d{2})\??$/
      );

      if (payableIntervalMatch) {
          const [, d1, m1, y1, d2, m2, y2] =
              payableIntervalMatch.map(Number);

          const start = new Date(y1, m1 - 1, d1);
          const end = new Date(y2, m2 - 1, d2, 23, 59, 59, 999);

          if (
              start.getDate() !== d1 ||
              start.getMonth() !== m1 - 1 ||
              end.getDate() !== d2 ||
              end.getMonth() !== m2 - 1 ||
              end < start
          ) {
              return res.json({
                  answer: 'O intervalo de vencimentos informado é inválido.'
              });
          }

          return res.json({
              answer: buildPayablesDueDateAnswer(ctx, {
                  label: `${start.toLocaleDateString('pt-BR')} a ${end.toLocaleDateString('pt-BR')}`,
                  start,
                  end
              })
          });
      }
    const objectiveTotal = /(?:quanto|total|gastei|gasto|despesas?)/.test(objectiveQuestion);
    const objectiveExpense = /(?:gastei|gasto|despesas?|saidas|paguei)/.test(objectiveQuestion);
      const objectiveCategoryMap = [
      { key: 'taxas_cartao', rx: /\btaxas? de cartao\b/ },
      { key: 'taxas_mercado_pago', rx: /\btaxas? (?:do )?mercado pago\b/ },
      { key: 'funcionarios', rx: /\b(?:funcionarios?|salarios?|folha de pagamento)\b/ },
      { key: 'energia', rx: /\b(?:energia|energia eletrica|luz)\b/ },
      { key: 'compras_mercadorias', rx: /\b(?:compras? de mercadorias?|mercadorias)\b/ },
    ];
    const objectiveCategory = objectiveCategoryMap.find(x => x.rx.test(objectiveQuestion));
    const isSpecificDescription = /\b(?:descricao|descrição)\s+(.+?)\s+(?:em|de|no)\s+20\d{2}/i.test(question);
    const descriptionMatch = question.match(/\bdescri[cç][aã]o\s+(.+?)\s+(?:em|de|no)\s+20\d{2}/i);


      const objectivePayableMatch =
          objectiveQuestion.match(
              /^(?:(?:quais (?:sao )?|listar |liste |mostrar |mostre )(?:as )?|quanto tenho em |qual (?:e o )?total de )?contas a pagar (?:para|pra|do|da|de|ao|a|com) (.+?)(?:\s+(em\s+(?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+de\s+20\d{2})?|neste mes|nesse mes|no mes passado|nos proximos \d+ dias))?\??$/
          ) ||
          objectiveQuestion.match(
              /^quanto (?:tenho )?(?:a pagar|devo) (?:para|pra|ao|a) (.+?)(?:\s+(em\s+(?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+de\s+20\d{2})?|neste mes|nesse mes|no mes passado|nos proximos \d+ dias))?\??$/
          );

      // Consulta individual de compras por fornecedor
      const objectivePurchaseSupplierMatch =
          objectiveQuestion.match(
              /^(?:quanto (?:comprei|compramos)|(?:qual (?:foi|e) o )?total de compras|compras) (?:da|do|de|na|no|com)\s+(.+?)\s+(?:em\s+(?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+de\s+20\d{2})?|no mes passado|neste mes|nesse mes)\??$/
          );

      if (objectivePurchaseSupplierMatch) {
          const supplier =
              objectivePurchaseSupplierMatch[1].trim();

          const matches = getPurchaseSuppliers(ctx)
              .filter(item =>
                  normalizeText(item.name) === supplier
              );

          const total = matches.reduce(
              (sum, item) => sum + Number(item.amount || 0),
              0
          );

          const count = matches.reduce(
              (sum, item) => sum + Number(item.count || 0),
              0
          );

          return res.json({
              answer: `
📦 COMPRAS POR FORNECEDOR — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Fornecedor
${matches[0]?.name || supplier}

💰 Total de compras
${formatCurrency(total)}

📋 Quantidade de lançamentos
${count}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${matches.length
                      ? 'Esse valor representa as compras de mercadorias registradas para o fornecedor no período, independentemente da forma de pagamento.'
                      : 'Não foram identificadas compras para esse fornecedor no período.'}

Os valores não representam necessariamente desembolsos realizados no caixa.
`.trim()
          });
      }



      // ETAPA 8.1.2.1 — Reconhecimento da intenção temporal
      const objectivePaymentDateQuestion =
          /^(?:quando|em quais datas|em que datas|em que dias) (?:paguei|pagamos)\b/
              .test(objectiveQuestion);


      // ETAPA 8.1.2.5.1 — Reconhecimento do último pagamento
      const objectiveLastPaymentMatch =
          objectiveQuestion.match(
              /^(?:quando foi o ultimo pagamento|qual foi o ultimo pagamento|quando (?:paguei|pagamos) pela ultima vez) (?:para|pra|ao|a|com)\s+(?:(?:a|o)\s+)?([^?]+?)\??$/
          );

      const objectivePaymentSupplierMatch =
          objectiveQuestion.match(
              /^(?:(?:quanto|quando|em quais datas|em que datas|em que dias) (?:paguei|pagamos)|(?:qual (?:foi|e) o )?total de pagamentos|pagamentos) (?:para|pra|ao|a|com)\s+(?:(?:a|o)\s+)?(.+?)\s+(?:em\s+(?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+de\s+20\d{2})?|(?:no|o) mes passado|neste mes|nesse mes)\??$/
          );



      // ETAPA 8.1.2.5.2 — Consulta do histórico financeiro
      if (objectivePaymentSupplierMatch || objectiveLastPaymentMatch) {
          const supplier =
              (objectiveLastPaymentMatch || objectivePaymentSupplierMatch)[1].trim();

          const paymentDateFilter = objectiveLastPaymentMatch
              ? {
                  $lte: getSupplierPayablePeriod('nos proximos 1 dias').end,
              }
              : {
                  $gte: ctx.start,
                  $lte: ctx.end,
              };

          const supplierCashEntries = objectiveLastPaymentMatch
              ? await Entry.find({
                  deleted: { $ne: true },
                  type: 'expense',
                  affectsCashFlow: { $ne: false },
                  date: paymentDateFilter,
              }).lean()
              : (ctx.cashEntries || []);

          const matches = supplierCashEntries
              .filter(entry => {
                  if (entry.type !== 'expense') {
                      return false;
                  }

                  const rawName =
                      [entry.person, entry.description]
                          .find(value => {
                              const normalized =
                                  normalizeText(value);

                              return (
                                  normalized &&
                                  normalized !== 'nao informado' &&
                                  normalized !== 'sem fornecedor'
                              );
                          }) || '';

                  return normalizeText(rawName) === supplier;
              });


          // Recupera as faturas de cartão liquidadas no período
          const paidCreditCardInvoices = await Account.find({
              deleted: false,
              type: 'payable',
              status: 'paid',
              category: 'pagamento_fatura_cartao',
              creditCard: { $ne: null },
              entryGenerated: true,
              generatedEntry: { $ne: null },
              paymentDate: paymentDateFilter,
              'invoiceItems.0': { $exists: true },
          }).lean();

          // Identifica os lançamentos efetivos de pagamento das faturas
          const invoiceCashEntries = new Map(
              supplierCashEntries
                  .filter(entry =>
                      entry.type === 'expense' &&
                      entry.category === 'pagamento_fatura_cartao'
                  )
                  .map(entry => [
                      String(entry._id),
                      entry,
                  ])
          );

          // Mantém somente faturas com liquidação financeira correspondente
          const settledCreditCardInvoices =
              paidCreditCardInvoices.filter(invoice => {
                  const cashEntry = invoiceCashEntries.get(
                      String(invoice.generatedEntry)
                  );

                  return Boolean(
                      cashEntry &&
                      String(cashEntry.creditCard) ===
                      String(invoice.creditCard) &&
                      new Date(cashEntry.date).getTime() ===
                      new Date(invoice.paymentDate).getTime() &&
                      Math.round(Number(cashEntry.amount) * 100) ===
                      Math.round(Number(invoice.amount) * 100)
                  );
              });


          // Identifica as compras originais vinculadas às faturas liquidadas
          const sourceEntryIds = [
              ...new Set(
                  settledCreditCardInvoices
                      .flatMap(invoice => invoice.invoiceItems || [])
                      .filter(item => item.sourceEntry)
                      .map(item => String(item.sourceEntry))
              ),
          ];

          // Recupera as compras independentemente da data de competência
          const invoiceSourceEntries = sourceEntryIds.length
              ? await Entry.find({
                  _id: { $in: sourceEntryIds },
                  deleted: { $ne: true },
                  type: 'expense',
                  paymentMethod: 'credito',
                  affectsCashFlow: false,
              }).lean()
              : [];

          // Organiza as compras originais por identificador
          const invoiceSourceEntryMap = new Map(
              invoiceSourceEntries.map(entry => [
                  String(entry._id),
                  entry,
              ])
          );



          // Consolida os pagamentos indiretos por fornecedor
          const indirectPayments = [];

          for (const invoice of settledCreditCardInvoices) {
              for (const item of invoice.invoiceItems || []) {
                  const sourceEntry = invoiceSourceEntryMap.get(
                      String(item.sourceEntry)
                  );

                  if (!sourceEntry) {
                      continue;
                  }

                  if (
                      String(sourceEntry.creditCard) !==
                      String(invoice.creditCard)
                  ) {
                      continue;
                  }

                  const rawName =
                      [sourceEntry.person, sourceEntry.description]
                          .find(value => {
                              const normalized = normalizeText(value);

                              return (
                                  normalized &&
                                  normalized !== 'nao informado' &&
                                  normalized !== 'sem fornecedor'
                              );
                          }) || '';

                  if (normalizeText(rawName) !== supplier) {
                      continue;
                  }

                  indirectPayments.push({
                      name: rawName,
                      sourceEntry: String(sourceEntry._id),
                      invoiceId: String(invoice._id),
                      paymentDate: invoice.paymentDate,
                      installmentNumber: item.installmentNumber,
                      totalInstallments: item.totalInstallments,
                      amount: Number(item.amount || 0),
                  });
              }
          }

          // Total dos pagamentos diretos
          const directTotal = matches.reduce(
              (sum, entry) =>
                  sum + Math.abs(Number(entry.amount || 0)),
              0
          );

          // Total dos pagamentos realizados via faturas
          const indirectTotal = indirectPayments.reduce(
              (sum, item) => sum + item.amount,
              0
          );

          // Total financeiro atribuído ao fornecedor
          const total = directTotal + indirectTotal;


          // ETAPA 8.1.2.2 — Consolidação das datas de liquidação
          const paymentTimeline = [
              ...matches.map(entry => ({
                  date: new Date(entry.date),
                  amount: Math.abs(Number(entry.amount || 0)),
                  type: 'direto',
              })),

              ...indirectPayments.map(item => ({
                  date: new Date(item.paymentDate),
                  amount: item.amount,
                  type: 'fatura_cartao',
              })),
          ]
              .filter(item =>
                  Number.isFinite(item.date.getTime())
              )
              .sort((a, b) => a.date - b.date);


          // ETAPA 8.1.2.3 — Agrupamento cronológico dos pagamentos
          const paymentsByDate = new Map();

          for (const payment of paymentTimeline) {
              const dateKey =
                  payment.date.toISOString().slice(0, 10);

              if (!paymentsByDate.has(dateKey)) {
                  paymentsByDate.set(dateKey, {
                      date: payment.date,
                      directTotal: 0,
                      indirectTotal: 0,
                      directCount: 0,
                      indirectCount: 0,
                      total: 0,
                  });
              }

              const dailyPayment = paymentsByDate.get(dateKey);

              if (payment.type === 'direto') {
                  dailyPayment.directTotal += payment.amount;
                  dailyPayment.directCount += 1;
              } else {
                  dailyPayment.indirectTotal += payment.amount;
                  dailyPayment.indirectCount += 1;
              }

              dailyPayment.total += payment.amount;
          }

          const dailyPayments = Array.from(
              paymentsByDate.values()
          );

          // ETAPA 8.1.2.5.4 — Resposta do último pagamento
          if (objectiveLastPaymentMatch) {
              const supplierName =
                  matches[0]?.person ||
                  matches[0]?.description ||
                  indirectPayments[0]?.name ||
                  supplier;

              const lastPayment =
                  dailyPayments[dailyPayments.length - 1];

              if (!lastPayment) {
                  return res.json({
                      answer: `
📅 ÚLTIMO PAGAMENTO — ${supplierName.toUpperCase()}

━━━━━━━━━━━━━━━━━━

Não foram identificados pagamentos para este fornecedor no histórico financeiro disponível.

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Não há registros de liquidações financeiras identificados para este fornecedor até a data atual.
`.trim()
                  });
              }

              const lastPaymentDate =
                  lastPayment.date.toLocaleDateString(
                      'pt-BR',
                      { timeZone: 'UTC' }
                  );

              return res.json({
                  answer: `
📅 ÚLTIMO PAGAMENTO — ${supplierName.toUpperCase()}

━━━━━━━━━━━━━━━━━━

📅 Data do último pagamento
${lastPaymentDate}

💰 Total pago nessa data
${formatCurrency(lastPayment.total)}

━━━━━━━━━━━━━━━━━━

💵 Pagamentos diretos
${formatCurrency(lastPayment.directTotal)}
${lastPayment.directCount} lançamento(s)

💳 Pagamentos via faturas de cartão
${formatCurrency(lastPayment.indirectTotal)}
${lastPayment.indirectCount} parcela(s) liquidada(s)

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Esta é a data mais recente de liquidação financeira identificada para o fornecedor no histórico disponível.

O valor apresentado consolida os pagamentos atribuídos ao fornecedor nessa data, independentemente da competência das compras originais.
`.trim()
              });
          }

          // ETAPA 8.1.2.4 — Resposta temporal dos pagamentos
          if (objectivePaymentDateQuestion) {
              const supplierName =
                  matches[0]?.person ||
                  matches[0]?.description ||
                  indirectPayments[0]?.name ||
                  supplier;

              const paymentDetails = dailyPayments
                  .map((day, index) => {
                      const date = day.date.toLocaleDateString(
                          'pt-BR',
                          { timeZone: 'UTC' }
                      );

                      return `${index + 1}. ${date} — ${formatCurrency(day.total)}
   💵 Diretos: ${formatCurrency(day.directTotal)} — ${day.directCount} lançamento(s)
   💳 Via faturas: ${formatCurrency(day.indirectTotal)} — ${day.indirectCount} parcela(s)`;
                  })
                  .join('\n\n');

              return res.json({
                  answer: `
📅 HISTÓRICO DE PAGAMENTOS — ${supplierName.toUpperCase()}

📋 Período
${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

💰 Total pago
${formatCurrency(total)}

📅 Quantidade de datas com pagamentos
${dailyPayments.length}

💵 Pagamentos diretos
${formatCurrency(directTotal)}

💳 Pagamentos via faturas de cartão
${formatCurrency(indirectTotal)}

━━━━━━━━━━━━━━━━━━

📝 Histórico cronológico

${paymentDetails || 'Não foram identificados pagamentos no período consultado.'}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${dailyPayments.length
                          ? 'O histórico apresenta os pagamentos atribuídos ao fornecedor, agrupados pelas respectivas datas de liquidação financeira.'
                          : 'Não foram identificadas liquidações financeiras para este fornecedor no período solicitado.'}

As datas apresentadas correspondem aos pagamentos efetivamente registrados, e não necessariamente às datas das compras.
`.trim()
              });
          }

          return res.json({
              answer: `
💸 PAGAMENTOS POR FORNECEDOR — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

Fornecedor
${matches[0]?.person || matches[0]?.description || indirectPayments[0]?.name || supplier}

💰 Total de pagamentos
${formatCurrency(total)}

━━━━━━━━━━━━━━━━━━

💵 Pagamentos diretos
${formatCurrency(directTotal)}
${matches.length} lançamento(s)

💳 Pagamentos via faturas de cartão
${formatCurrency(indirectTotal)}
${indirectPayments.length} parcela(s) liquidada(s)

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${matches.length || indirectPayments.length
                      ? 'Esse valor representa os pagamentos diretos e os pagamentos indiretos atribuídos ao fornecedor por meio de faturas de cartão liquidadas no período.'
                      : 'Não foram identificados pagamentos diretos ou indiretos para esse fornecedor no período.'}

Os valores consideram a data da liquidação financeira e não representam necessariamente o total de compras de mercadorias realizadas no período.
`.trim()
          });

      }

    const objectiveSupplierMatch = objectiveQuestion.match(/^(?:quanto (?:gastei|gasto|paguei)|qual (?:foi )?o total de despesas) com (?:a |o )?(.+?) (?:em (?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro) de 20\d{2}|em 20\d{2})\??$/);

      // ETAPA 8.2.2 — Reconhecimento de consultas ambíguas por fornecedor
      const objectiveAmbiguousSupplierMatch =
          objectiveQuestion.match(
              /^(?:qual (?:foi|e) o total|qual o total|total)\s+(?:(?:da|do|de)\s+)?(.+?)\s+(em\s+(?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+de\s+20\d{2})?|(?:no|o) mes passado|neste mes|nesse mes)\??$/
          );

      // ETAPA 8.2.3.1 — Extração do fornecedor e período
      const ambiguousSupplierName =
          objectiveAmbiguousSupplierMatch
              ? normalizeText(objectiveAmbiguousSupplierMatch[1])
              : null;

      const ambiguousSupplierPeriod =
          objectiveAmbiguousSupplierMatch
              ? getSupplierPayablePeriod(
                  objectiveAmbiguousSupplierMatch[2]
                      .replace(/^o mes passado$/, 'no mes passado')
              )
              : null;


      // ETAPA 8.2.3.2 — Confirmação da identidade do fornecedor
      let ambiguousSupplierIdentity =
          ambiguousSupplierName && ambiguousSupplierPeriod
              ? (
                  getPurchaseSuppliers(ctx).find(
                      item =>
                          normalizeText(item.name) ===
                          ambiguousSupplierName
                  )?.name ||
                  (ctx.accounts || [])
                      .filter(account => account.type === 'payable')
                      .flatMap(account => [
                          account.person,
                          account.description,
                      ])
                      .find(
                          name =>
                              normalizeText(name) ===
                              ambiguousSupplierName
                      ) ||
                  null
              )
              : null;


      // ETAPA 8.2.6.2.1 — Reconhecimento histórico do fornecedor
      if (
          ambiguousSupplierName &&
          ambiguousSupplierPeriod &&
          !ambiguousSupplierIdentity &&
          ambiguousSupplierName !== 'nao informado' &&
          ambiguousSupplierName !== 'sem fornecedor'
      ) {
          const historicalSupplierNames = await Entry.distinct(
              'description',
              {
                  deleted: { $ne: true },
                  type: 'expense',
                  category: 'compras_mercadorias',
              }
          );

          ambiguousSupplierIdentity =
              historicalSupplierNames.find(
                  name =>
                      normalizeText(name) ===
                      ambiguousSupplierName
              ) || null;
      }


      // ETAPA 8.2.4 — Resposta contextual de esclarecimento
      if (ambiguousSupplierIdentity && ambiguousSupplierPeriod) {
          const supplierName = ambiguousSupplierIdentity;
          const periodLabel = ambiguousSupplierPeriod.label;

          // ETAPA 8.2.8.1.1 — Geração dinâmica das perguntas sugeridas
          const suggestedPeriod = periodLabel
              .replace('/', ' de ')
              .toLowerCase();

          const suggestedPurchaseQuestion =
              `Quanto comprei de ${supplierName} em ${suggestedPeriod}?`;

          const suggestedPaymentQuestion =
              `Quanto paguei para ${supplierName} em ${suggestedPeriod}?`;

          const suggestedPayableQuestion =
              `Quais são as contas a pagar para ${supplierName} em ${suggestedPeriod}?`;


          return res.json({
              answer: `
🔎 CONSULTA POR FORNECEDOR — ${supplierName.toUpperCase()}

📋 Período
${periodLabel}

━━━━━━━━━━━━━━━━━━

Identifiquei o fornecedor e o período solicitado.


Para apresentar o valor correto, escolha uma das consultas abaixo:

1. 💰 Compras realizadas

${suggestedPurchaseQuestion}

2. 💸 Pagamentos efetuados

${suggestedPaymentQuestion}

3. 📅 Contas a pagar em aberto

${suggestedPayableQuestion}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Compras, pagamentos e compromissos em aberto representam informações financeiras diferentes.

Copie e envie a pergunta correspondente à informação que deseja consultar.

`.trim()
          });
      }


      if (objectivePayableMatch) {
          const supplierName =
              objectivePayableMatch[1].trim();

          const payablePeriod =
              getSupplierPayablePeriod(objectivePayableMatch[2]);


          // Validação do período de vencimento solicitado
          if (
              objectivePayableMatch[2] &&
              (
                  !payablePeriod ||
                  !Number.isFinite(payablePeriod.start.getTime()) ||
                  !Number.isFinite(payablePeriod.end.getTime()) ||
                  payablePeriod.end < payablePeriod.start
              )
          ) {
              return res.json({
                  answer: 'O período de vencimento informado é inválido. Informe um mês válido ou uma quantidade positiva de dias.'
              });
          }

          return res.json({
              answer: buildSupplierPayableAnswer(
                  ctx,
                  supplierName,
                  payablePeriod
              ),
          });
      }

    if (objectiveTotal && objectiveExpense && descriptionMatch) {
      const term = normalizeText(descriptionMatch[1]);
      const matches = ctx.entries.filter(e => e.type === 'expense' && normalizeText(e.description).includes(term));
      const total = matches.reduce((sum,e) => sum + Math.abs(Number(e.amount || 0)), 0);
      return res.json({ answer: `DESPESAS POR DESCRIÇÃO — ${ctx.periodLabel}\n\nDescrição: ${descriptionMatch[1].trim()}\nTotal: ${formatCurrency(total)}\nLançamentos: ${matches.length}` });
    }
    if (objectiveTotal && objectiveExpense && objectiveCategory) {
      return res.json({ answer: buildCategoryTotalAnswer(ctx, objectiveCategory.key) });
    }
    if (objectiveSupplierMatch && !objectiveCategory) {
      const supplier = objectiveSupplierMatch[1].trim();
      const matches = ctx.entries.filter(e => e.type === 'expense' && (normalizeText(e.person).includes(supplier) || normalizeText(e.description).includes(supplier)));
      const total = matches.reduce((sum,e) => sum + Math.abs(Number(e.amount || 0)), 0);
      return res.json({ answer: `DESPESAS COM FORNECEDOR — ${ctx.periodLabel}\n\nFornecedor: ${supplier}\nTotal: ${formatCurrency(total)}\nLançamentos: ${matches.length}\n\nConsulta nos campos Pessoa/Empresa e Descrição.` });
    }

     if (period?.month && period?.year) {
  historicalContexts = await buildHistoricalContexts(period, 6);

  historicalMemory = buildHistoricalMemory(ctx, historicalContexts);
  seasonalityAnalysis = buildSeasonalityAnalysis(ctx, historicalContexts);
      } 
      // CP-018.6 — Prioridade para simulações de contingência financeira
      const cp018Question = normalizeText(question);

      const cp018IsContingencySimulation =
          /\b(entradas|recebimentos|receitas|faturamento)\b/.test(cp018Question) &&
          /\b(abaixo|queda|reducao|reduzir|diminuicao|menor)\b/.test(cp018Question) &&
          /\b\d+(?:[.,]\d+)?\s*%/.test(cp018Question) &&
          /\b(vencimentos|pagamentos|contas|compromissos)\b/.test(cp018Question);

      // CP-018.7 — Encaminhar percentual da simulação
      if (cp018IsContingencySimulation) {
          const reductionMatch = cp018Question.match(
              /\b(\d+(?:[.,]\d+)?)\s*%/
          );

          const reductionPercent = reductionMatch
              ? Number(reductionMatch[1].replace(',', '.'))
              : 0;

          return res.json({
              answer: buildCashForecastAnswer(ctx, reductionPercent)
          });
      }


      // CP-018.7 — Etapa 21.3.2.5: prioridade para capacidade de pagamento
      if (/\bcapacidade de pagamento\b/.test(cp018Question)) {
          return res.json({
              answer: buildCashForecastAnswer(ctx)
          });
      }

    const analyticalInsights = buildAnalyticalInsights(ctx, previousCtx);
    const operationalTrends = buildOperationalTrend(ctx, previousCtx);
    const temporalMemories = buildTemporalOperationalMemory(ctx, previousCtx);
    const operationalBehavior = buildOperationalBehavior(ctx);
    const strategicRecommendations = buildStrategicRecommendations(ctx);
    const operationalPlan = buildOperationalPlan(ctx);
    const strategicSimulations = buildStrategicSimulation(ctx);
    const executiveDecisions = buildExecutiveDecision(ctx);
    const executiveMemory = buildExecutiveMemory(ctx, previousCtx);
    const executiveResponseStyle = buildExecutiveResponseStyle(question);
    const operationalScore = buildOperationalScore(ctx, previousCtx);
    opportunityAnalysis = buildOpportunityAnalysis(ctx, operationalScore, historicalMemory);
    const operationalPriorities = buildOperationalPriorities(ctx, previousCtx);
    const operationalAlerts = buildOperationalAlerts(ctx, previousCtx);
    const actionPlan = buildActionPlan(ctx, operationalScore, operationalPriorities, strategicRecommendations);
    const lowerQuestion = question.toLowerCase();
    const institutionalAnswer =
  buildInstitutionalMemoryAnswer(
    question,
    ctx
  );

if (institutionalAnswer) {

  updateExecutiveContext({
    intent: 'institutional_memory',
    topic: 'institutional_memory',
    periodLabel: ctx.periodLabel,
    summary:
      'Resposta baseada na memória institucional da Bebcom.',
    recommendedNextStep:
      'Relacionar experiência histórica com situação atual.',
    lastAnswerType:
      'institutional_memory',
  });

  return res.json({
    answer: institutionalAnswer,
  });
}
    const followUpAnswer =
  isFollowUpQuestion(question)
    ? buildFollowUpAnswer(question, ctx)
    : null;

if (followUpAnswer) {
  return res.json({
    answer: followUpAnswer,
  });
}

let equivalentPreviousCtx = previousCtx;

if (
  ctx.month &&
  ctx.year &&
  ctx.month === new Date().getMonth() + 1 &&
  ctx.year === new Date().getFullYear()
) {

  const currentDay = period.end.getDate();

  const previousMonth = ctx.month === 1 ? 12 : ctx.month - 1;
  const previousYear = ctx.month === 1 ? ctx.year - 1 : ctx.year;

  const equivalentPreviousPeriod = {
    month: previousMonth,
    year: previousYear,
    start: new Date(previousYear, previousMonth - 1, 1),
    end: new Date(previousYear, previousMonth - 1, currentDay, 23, 59, 59, 999),
  };

  equivalentPreviousCtx = await buildContext(equivalentPreviousPeriod);
  equivalentPreviousCtx.periodLabel = `${getMonthLabel(previousMonth, previousYear)} até dia ${currentDay}`;
}

const normalizedQuestion = normalizeText(question);

const isExpenseAttentionQuestion =
  normalizedQuestion.includes('qual despesa merece atencao') ||
  normalizedQuestion.includes('despesa merece atencao') ||
  normalizedQuestion.includes('despesa que merece atencao') ||
  normalizedQuestion.includes('qual despesa preocupa') ||
  normalizedQuestion.includes('despesa mais preocupante') ||
  normalizedQuestion.includes('qual gasto merece atencao') ||
  normalizedQuestion.includes('gasto merece atencao');

  if (isExpenseAttentionQuestion) {
  return res.json({
    answer: buildExpenseAttentionAnswer(ctx),
  });
}


const objectiveSalesRankingAnswer = await buildObjectiveSalesRankingAnswer(question);

if (objectiveSalesRankingAnswer) {
  return res.json({ answer: objectiveSalesRankingAnswer });
}

const deepDiveAnswer =
  buildDeepDiveAnswer(
    question,
    ctx,
    equivalentPreviousCtx
  );

if (deepDiveAnswer) {
  return res.json({
    answer: deepDiveAnswer,
  });
}

const dataReliabilityAnswer =
  await buildDataReliabilityAnswer(
    question,
    ctx
  );

if (dataReliabilityAnswer) {
  return res.json({
    answer: dataReliabilityAnswer,
  });
}

const managementReportRankingAnswer =
  await buildManagementReportRankingAnswer(
    question,
    ctx
  );

if (managementReportRankingAnswer) {
  return res.json({
    answer: managementReportRankingAnswer,
  });
}

const dailyRevenueRankingAnswer =
  await buildDailyRevenueRankingAnswer(
    question,
    ctx
  );

if (dailyRevenueRankingAnswer) {
  return res.json({
    answer: dailyRevenueRankingAnswer,
  });
}

const asksPurchasesRevenueRelation =
  normalizedQuestion.includes('faturamento') &&
  (
    normalizedQuestion.includes('compras de mercadorias') ||
    normalizedQuestion.includes('compra de mercadorias')
  ) &&
  (
    normalizedQuestion.includes('relacao') ||
    normalizedQuestion.includes('proporcao') ||
    normalizedQuestion.includes('percentual') ||
    normalizedQuestion.includes('representam')
  );

if (asksPurchasesRevenueRelation) {
  const purchases = ctx.expenseCategories?.find(
    item => item.category === 'compras_mercadorias'
  )?.amount || 0;

  const revenue = Number(ctx.totalIncome || 0);

  const percentage = revenue > 0
    ? (purchases / revenue) * 100
    : null;

  return res.json({
    answer: `
📊 COMPRAS X FATURAMENTO — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

💰 Faturamento
${formatCurrency(revenue)}

📦 Compras de mercadorias
${formatCurrency(purchases)}

📈 Compras sobre faturamento
${percentage === null ? 'Não calculável sem faturamento' : `${percentage.toFixed(1)}%`}

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

${percentage === null
  ? 'Não há faturamento registrado suficiente para calcular essa relação.'
  : `As compras representam ${percentage.toFixed(1)}% do faturamento registrado no período. Esse percentual indica o peso das aquisições de mercadorias em relação às entradas comerciais.`}

Essa relação não representa o CMV nem a margem de lucro, pois compras e mercadorias efetivamente vendidas são conceitos diferentes.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Acompanhe essa proporção juntamente com o saldo de caixa, as contas a pagar e o giro do estoque, evitando comprometer recursos em compras acima da necessidade operacional.
`.trim()
  });
      }
      // ETAPA 8 — Comparação entre crescimento de vendas e resultado financeiro
      const mixedSalesResultQuestion =
          /\b(vendendo mais|vendendo menos|vendas aumentaram|faturamento aumentou)\b/.test(normalizeText(question)) &&
          /\b(ganhando menos|ganhando mais|lucrando menos|lucrando mais)\b/.test(normalizeText(question));

      if (mixedSalesResultQuestion) {
          return res.json({
              answer: buildComparisonAnswer(
                  ctx,
                  equivalentPreviousCtx
              ),
          });
      }

      // ETAPA 8 — Correção 4
      // Análise consultiva da sustentabilidade financeira

      const sustainabilityQuestion =
          (
              normalizedQuestion.includes('sustentavel') ||
              normalizedQuestion.includes('sustentabilidade') ||
              normalizedQuestion.includes('mais saudavel financeiramente') ||
              normalizedQuestion.includes('saude financeira')
          ) &&
          (
              normalizedQuestion.includes('crescimento') ||
              normalizedQuestion.includes('melhora') ||
              normalizedQuestion.includes('resultado') ||
              normalizedQuestion.includes('financeir')
          );

      if (sustainabilityQuestion) {
          const anterior = equivalentPreviousCtx;

          if (!hasReliableComparisonData(ctx) ||
              !hasReliableComparisonData(anterior)) {
              return res.json({
                  answer:
                      'Não há dados comparativos suficientes para avaliar ' +
                      'a sustentabilidade financeira com segurança.'
              });
          }

          const diferencaResultado =
              Number(ctx.balance || 0) -
              Number(anterior.balance || 0);

          const receitaCresceu =
              Number(ctx.totalIncome || 0) >
              Number(anterior.totalIncome || 0);

          const compras =
              Number(
                  ctx.expenseCategories?.find(
                      item => item.category === 'compras_mercadorias'
                  )?.amount || 0
              );

          const pendentes = Number(ctx.pendingPayable || 0);

          const pesoCompras =
              ctx.totalIncome > 0
                  ? (compras / ctx.totalIncome) * 100
                  : null;

          const evolucao =
              diferencaResultado > 0
                  ? `melhorou ${formatCurrency(diferencaResultado)}`
                  : diferencaResultado < 0
                      ? `piorou ${formatCurrency(Math.abs(diferencaResultado))}`
                      : 'permaneceu estável';

          const diagnostico =
              diferencaResultado > 0
                  ? 'A Bebcom apresenta melhora no resultado financeiro, ' +
                  'mas isso ainda não comprova sustentabilidade.'
                  : diferencaResultado < 0
                      ? 'O resultado financeiro piorou, o que exige atenção ' +
                      'antes de considerar o crescimento sustentável.'
                      : 'O resultado permaneceu estável, sem evidência ' +
                      'suficiente de fortalecimento financeiro.';

          return res.json({
              answer: `
📊 SUSTENTABILIDADE FINANCEIRA — ${ctx.periodLabel}

━━━━━━━━━━━━━━━━━━

🧠 DIAGNÓSTICO

${diagnostico}

━━━━━━━━━━━━━━━━━━

📈 EVOLUÇÃO FINANCEIRA

Período anterior: ${anterior.periodLabel}
• Entradas: ${formatCurrency(anterior.totalIncome)}
• Saídas: ${formatCurrency(anterior.totalExpenses)}
• Resultado: ${formatCurrency(anterior.balance)}

Período atual: ${ctx.periodLabel}
• Entradas: ${formatCurrency(ctx.totalIncome)}
• Saídas: ${formatCurrency(ctx.totalExpenses)}
• Resultado: ${formatCurrency(ctx.balance)}

O resultado ${evolucao}.

${(() => {
                      const entradasAtuais = Number(ctx.totalIncome || 0);
                      const entradasAnteriores = Number(anterior.totalIncome || 0);

                      const saidasAtuais = Number(ctx.totalExpenses || 0);
                      const saidasAnteriores = Number(anterior.totalExpenses || 0);

                      const variacaoEntradas = entradasAnteriores > 0
                          ? ((entradasAtuais - entradasAnteriores) / entradasAnteriores) * 100
                          : null;

                      const variacaoSaidas = saidasAnteriores > 0
                          ? ((saidasAtuais - saidasAnteriores) / saidasAnteriores) * 100
                          : null;

                      if (variacaoEntradas === null || variacaoSaidas === null) {
                          return 'Não há base percentual suficiente para avaliar a evolução proporcional das entradas e saídas.';
                      }

                  const percentual = (valor) =>
                      `${valor >= 0 ? '+' : ''}${valor.toLocaleString('pt-BR', {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1
                      })}%`;

                  // Alteração 19.1 — Interpretação das variações financeiras
                  let interpretacao;

                  if (variacaoEntradas > variacaoSaidas && diferencaResultado > 0) {
                      if (variacaoEntradas < 0) {
                          interpretacao =
                              'As saídas diminuíram proporcionalmente mais que as entradas, ';
                      } else if (variacaoSaidas < 0) {
                          interpretacao =
                              'As entradas não diminuíram e as saídas foram reduzidas, ';
                      } else {
                          interpretacao =
                              'As entradas cresceram proporcionalmente mais que as saídas, ';
                      }

                      interpretacao +=
                          'favorecendo o resultado financeiro. Isso indica uma evolução ' +
                          'positiva na relação entre entradas e desembolsos, mas ainda ' +
                          'não comprova maior lucratividade nem sustentabilidade futura.';

                  } else if (variacaoEntradas < variacaoSaidas) {
                      if (variacaoSaidas <= 0) {
                          interpretacao =
                              'As entradas diminuíram proporcionalmente mais que as saídas, ';
                      } else if (variacaoEntradas < 0) {
                          interpretacao =
                              'As entradas diminuíram enquanto as saídas aumentaram, ';
                      } else {
                          interpretacao =
                              'As saídas cresceram proporcionalmente mais que as entradas, ';
                      }

                      interpretacao +=
                          'indicando pressão sobre a relação financeira da operação.';

                  } else {
                      interpretacao =
                          'A evolução das entradas e saídas deve ser acompanhada ' +
                          'em conjunto com o resultado financeiro e os compromissos futuros.';
                  }

                      return (
                          '📊 ANÁLISE DO CRESCIMENTO\n\n' +
                          `• Variação das entradas: ${percentual(variacaoEntradas)}\n` +
                          `• Variação das saídas: ${percentual(variacaoSaidas)}\n\n` +
                          interpretacao
                      );
                  })()}

━━━━━━━━━━━━━━━━━━

⚠️ COMPROMISSOS E PRESSÕES

• Contas a pagar pendentes: ${formatCurrency(pendentes)}
• Compras de mercadorias: ${formatCurrency(compras)}
• Compras sobre entradas: ${pesoCompras === null
                      ? 'não calculável'
                  : `${pesoCompras.toLocaleString('pt-BR', {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1
                  })}%`
                  }

O peso das compras não representa o CMV nem a
margem de lucro da operação.

━━━━━━━━━━━━━━━━━━

🎯 MINHA CONCLUSÃO

${diferencaResultado > 0
                      ? 'A evolução financeira é positiva, porém a saúde financeira ' +
                      'depende também da capacidade de cumprir os próximos vencimentos.'
                      : 'Ainda não existem evidências suficientes para afirmar ' +
                      'que a situação financeira esteja se fortalecendo.'}

Resultado operacional positivo não significa,
necessariamente, dinheiro disponível em caixa.

Minha recomendação é confrontar os vencimentos
futuros com o caixa disponível e os recebimentos
previstos, além de acompanhar o giro do estoque.
`.trim()
          });
      }

      const managementReportComparisonAnswer =
  await buildManagementReportComparisonAnswer(
    question,
    ctx
  );

if (managementReportComparisonAnswer) {
  return res.json({
    answer: managementReportComparisonAnswer,
  });
}

const dynamicExecutiveMemoryAnswer =
 await buildDynamicExecutiveMemoryAnswer(
  question,
  ctx,
  equivalentPreviousCtx
);

if (dynamicExecutiveMemoryAnswer) {
  return res.json({
    answer: dynamicExecutiveMemoryAnswer,
  });
}
    
      // CP-017.5 — Evitar que planejamento de reservas
      // seja interpretado como consulta histórica de entradas
      const cp017OperationalQuestion = normalizeText(question);

      const cp017IsReservePlanning =
          /\b(reservar|reserva|reservas|acumular)\b/.test(cp017OperationalQuestion) &&
          /\b(recursos|dinheiro|caixa)\b/.test(cp017OperationalQuestion) &&
          /\b(vencimentos|pagamentos|contas|compromissos)\b/.test(cp017OperationalQuestion);

      const operationalAnalyticsAnswer =
          cp017IsReservePlanning
              ? null
              : await buildOperationalAnalyticsAnswer(
                  question,
                  ctx,
                  equivalentPreviousCtx
              );

if (operationalAnalyticsAnswer) {
  return res.json({
    answer: operationalAnalyticsAnswer,
  });
}
    
     const goalHorizon = (() => {
  if (
    lowerQuestion.includes('hoje') ||
    lowerQuestion.includes('diária') ||
    lowerQuestion.includes('diaria')
  ) return 'daily';

  if (
    lowerQuestion.includes('semana') ||
    lowerQuestion.includes('semanal')
  ) return 'weekly';

  if (
    lowerQuestion.includes('mês') ||
    lowerQuestion.includes('mes') ||
    lowerQuestion.includes('mensal')
  ) return 'monthly';

  return 'general';
})();
    const smartGoal = buildSmartGoal(ctx, operationalScore, actionPlan, strategicSimulations, goalHorizon);

   const presidentStyle = detectPresidentStyle(question);

   const presidentDecision = buildPresidentDecision(ctx, operationalScore, operationalAlerts, strategicRecommendations, smartGoal, presidentStyle);
    
    const financialIntent = extractFinancialIntent(question);

    const advancedIntent = detectAdvancedIntent(question);

    const isMorningQuestion = lowerQuestion.includes('bom dia');

    const isOperationQuestion =
      lowerQuestion.includes('como está a operação');

    const isProfitStatusQuestion =
  lowerQuestion.includes('ganhando dinheiro') ||
  lowerQuestion.includes('perdendo dinheiro') ||
  lowerQuestion.includes('estou ganhando') ||
  lowerQuestion.includes('estou perdendo') ||
  lowerQuestion.includes('estou lucrando') ||
  lowerQuestion.includes('tendo lucro') ||
  lowerQuestion.includes('tendo prejuizo') ||
  lowerQuestion.includes('tendo prejuízo');

      // CP-018.4 — Não classificar simulações financeiras como alertas genéricos
      const isAlertQuestion =
          !(
              /\b(entradas|recebimentos|receitas|faturamento)\b/.test(normalizeText(question)) &&
              /\b(abaixo|queda|reducao|reduzir|diminuicao|menor)\b/.test(normalizeText(question)) &&
              /\b\d+(?:[.,]\d+)?\s*%/.test(normalizeText(question))
          ) &&
          (
  lowerQuestion.includes('alerta') ||
  lowerQuestion.includes('alertas') ||
  lowerQuestion.includes('risco') ||
  lowerQuestion.includes('riscos') ||
  lowerQuestion.includes('preocupa') ||
  lowerQuestion.includes('preocupando') ||
  lowerQuestion.includes('me preocupar') ||
  lowerQuestion.includes('o que devo me preocupar') ||
  lowerQuestion.includes('existe algo') ||
  lowerQuestion.includes('situação crítica') ||
  lowerQuestion.includes('situacao critica')
          );

const isExecutiveAdviceQuestion =
  lowerQuestion.includes('o que você faria') ||
  lowerQuestion.includes('o que faria') ||
  lowerQuestion.includes('sua opinião') ||
  lowerQuestion.includes('sua opiniao') ||
  lowerQuestion.includes('qual sua opinião') ||
  lowerQuestion.includes('qual sua opiniao') ||
  lowerQuestion.includes('o que devo fazer') ||
  lowerQuestion.includes('o que você recomenda') ||
  lowerQuestion.includes('o que recomenda') ||
  lowerQuestion.includes('o que eu não deveria fazer') ||
  lowerQuestion.includes('o que eu nao deveria fazer') ||
  lowerQuestion.includes('o que não devo fazer') ||
  lowerQuestion.includes('o que nao devo fazer') || 
  lowerQuestion.includes('o que devo fazer primeiro') ||
  lowerQuestion.includes('o que faço primeiro') ||
  lowerQuestion.includes('o que faco primeiro') ||
  lowerQuestion.includes('por onde começo') ||
  lowerQuestion.includes('por onde comeco');

    const isRecoveryPlanQuestion =
  lowerQuestion.includes('como saio dessa situação') ||
  lowerQuestion.includes('como sair dessa situação') ||
  lowerQuestion.includes('como recuperar o caixa') ||
  lowerQuestion.includes('plano de recuperação') ||
  lowerQuestion.includes('plano de recuperacao') ||
  lowerQuestion.includes('qual plano você faria') ||
  lowerQuestion.includes('qual plano voce faria') ||
  lowerQuestion.includes('monte um plano') ||
  lowerQuestion.includes('o que devo fazer agora');

  const isAutomaticActionPlanQuestion =
  lowerQuestion.includes('plano de ação automático') ||
  lowerQuestion.includes('plano de acao automatico') ||
  lowerQuestion.includes('monte um plano de ação') ||
  lowerQuestion.includes('monte um plano de acao') ||
  lowerQuestion.includes('quais 3 ações') ||
  lowerQuestion.includes('quais 3 acoes') ||
  lowerQuestion.includes('3 ações práticas') ||
  lowerQuestion.includes('3 acoes praticas') ||
  lowerQuestion.includes('o que faço agora com base na memória') ||
  lowerQuestion.includes('o que faco agora com base na memoria') ||
  lowerQuestion.includes('com base na memória intuitiva') ||
  lowerQuestion.includes('com base na memoria intuitiva') ||
  lowerQuestion.includes('baseado na memória intuitiva') ||
  lowerQuestion.includes('baseado na memoria intuitiva') ||
  lowerQuestion.includes('o que faço agora') ||
  lowerQuestion.includes('o que faco agora');

    const isExecutivePriorityQuestion =
  lowerQuestion.includes('prioridade executiva') ||
  lowerQuestion.includes('qual minha prioridade') ||
  lowerQuestion.includes('qual a prioridade') ||
  lowerQuestion.includes('o que devo priorizar') ||
  lowerQuestion.includes('o que fazer primeiro') ||
  lowerQuestion.includes('o que eu faria primeiro') ||
  lowerQuestion.includes('por onde começo') ||
  lowerQuestion.includes('por onde comeco');

    const isStrategicMemoryQuestion =
  lowerQuestion.includes('memória estratégica') ||
  lowerQuestion.includes('memoria estrategica') ||
  lowerQuestion.includes('o que a ia percebe') ||
  lowerQuestion.includes('o que você percebe') ||
  lowerQuestion.includes('o que voce percebe') ||
  lowerQuestion.includes('padrões se repetem') ||
  lowerQuestion.includes('padroes se repetem') ||
  lowerQuestion.includes('padrão da empresa') ||
  lowerQuestion.includes('padrao da empresa') ||
  lowerQuestion.includes('o que acontece com frequência') ||
  lowerQuestion.includes('o que acontece com frequencia');

    const isHistoricalTrendQuestion =
  lowerQuestion.includes('tendência histórica') ||
  lowerQuestion.includes('tendencias historicas') ||
  lowerQuestion.includes('tendências históricas') ||
  lowerQuestion.includes('como a empresa evoluiu') ||
  lowerQuestion.includes('como minha empresa evoluiu') ||
  lowerQuestion.includes('como a bebcom evoluiu') ||
  lowerQuestion.includes('conte a história da bebcom') ||
  lowerQuestion.includes('conte a historia da bebcom') ||
  lowerQuestion.includes('qual fase estou vivendo') ||
  lowerQuestion.includes('em que fase estou') ||
  lowerQuestion.includes('estou melhorando') ||
  lowerQuestion.includes('estamos melhorando') ||
  lowerQuestion.includes('evolução da empresa') ||
  lowerQuestion.includes('evolucao da empresa');

    const isCEOQuestion =
  lowerQuestion.includes('modo ceo') ||
  lowerQuestion.includes('análise completa') ||
  lowerQuestion.includes('analise completa') ||
  lowerQuestion.includes('analise a empresa') ||
  lowerQuestion.includes('analise minha empresa') ||
  lowerQuestion.includes('como está a bebcom') ||
  lowerQuestion.includes('como esta a bebcom') ||
  lowerQuestion.includes('reunião gerencial') ||
  lowerQuestion.includes('reuniao gerencial') ||
  lowerQuestion.includes('visão geral da empresa') ||
  lowerQuestion.includes('visao geral da empresa');

    const isRootCauseQuestion =
  lowerQuestion.includes('por que meu resultado piorou') ||
  lowerQuestion.includes('porque meu resultado piorou') ||
  lowerQuestion.includes('qual a causa principal') ||
  lowerQuestion.includes('o que está causando') ||
  lowerQuestion.includes('o que esta causando') ||
  lowerQuestion.includes('por que estou ganhando menos') ||
  lowerQuestion.includes('por que meu lucro caiu') ||
  lowerQuestion.includes('o que está pressionando') ||
  lowerQuestion.includes('o que esta pressionando');

    const isTrendForecastQuestion =
  lowerQuestion.includes('tendencia') ||
  lowerQuestion.includes('tendência') ||
  lowerQuestion.includes('como vou fechar') ||
  lowerQuestion.includes('como devo terminar') ||
  lowerQuestion.includes('como vou terminar') ||
  lowerQuestion.includes('previsao') ||
  lowerQuestion.includes('previsão') ||
  lowerQuestion.includes('estou melhorando') ||
  lowerQuestion.includes('estou piorando') ||
  lowerQuestion.includes('continuar assim') ||
  lowerQuestion.includes('fecha positivo') ||
  lowerQuestion.includes('fecha negativo') ||
  lowerQuestion.includes('fechar positivo') ||
  lowerQuestion.includes('fechar negativo') ||
  lowerQuestion.includes('projeção de resultado') ||
  lowerQuestion.includes('projecao de resultado') ||
  lowerQuestion.includes('projeção de fechamento') ||
  lowerQuestion.includes('projecao de fechamento');

      // CP-018.2 — Excluir simulações financeiras do radar genérico
      const isRiskRadarQuestion =
          !(
              /\b(entradas|recebimentos|receitas|faturamento)\b/.test(normalizeText(question)) &&
              /\b(abaixo|queda|reducao|reduzir|diminuicao|menor)\b/.test(normalizeText(question)) &&
              /\b\d+(?:[.,]\d+)?\s*%/.test(normalizeText(question))
          ) &&
          (
              lowerQuestion.includes('risco') ||
              lowerQuestion.includes('alerta') ||
    lowerQuestion.includes('perigo') ||
    lowerQuestion.includes('atenção') ||
    lowerQuestion.includes('atencao') ||
    lowerQuestion.includes('radar') ||
    lowerQuestion.includes('segura') ||
              lowerQuestion.includes('saudável') ||
              lowerQuestion.includes('saudavel')
          );

    const isRiskScoreQuestion =
  lowerQuestion.includes('score de risco') ||
  lowerQuestion.includes('nota de risco') ||
  lowerQuestion.includes('qual meu score') ||
  lowerQuestion.includes('nível de risco') ||
  lowerQuestion.includes('nivel de risco');

    const isTrafficLightQuestion =
  lowerQuestion.includes('semaforo') ||
  lowerQuestion.includes('semáforo') ||
  lowerQuestion.includes('status operacional') ||
  lowerQuestion.includes('saude financeira') ||
  lowerQuestion.includes('saúde financeira') ||
  lowerQuestion.includes('zona de risco') ||
  lowerQuestion.includes('operacao saudavel') ||
  lowerQuestion.includes('operação saudável');

  const isResultImprovementQuestion =
  lowerQuestion.includes('resultado melhorou') ||
  lowerQuestion.includes('resultado piorou') ||
  lowerQuestion.includes('lucro melhorou') ||
  lowerQuestion.includes('lucro piorou');

const isCashStrengthQuestion =
  lowerQuestion.includes('caixa está mais forte') ||
  lowerQuestion.includes('caixa esta mais forte') ||
  lowerQuestion.includes('caixa melhorou') ||
  lowerQuestion.includes('caixa piorou') ||
  lowerQuestion.includes('caixa está forte') ||
  lowerQuestion.includes('caixa esta forte');
   
    const isAttentionQuestion =
      lowerQuestion.includes('o que merece atenção');

    const isPanoramaQuestion =
      lowerQuestion.includes('panorama');

    const isMonthQuestion =
      lowerQuestion.includes('como está o mês') ||
      lowerQuestion.includes('resumo do mês');

    const isScoreQuestion =
  lowerQuestion.includes('score') ||
  lowerQuestion.includes('nota') ||
  lowerQuestion.includes('qual nota') ||
  lowerQuestion.includes('saúde da empresa') ||
  lowerQuestion.includes('saude da empresa') ||
  lowerQuestion.includes('saúde da operação') ||
  lowerQuestion.includes('saude operacional') ||
  lowerQuestion.includes('saúde operacional') ||
  lowerQuestion.includes('como está a saúde') ||
  lowerQuestion.includes('como você avalia') ||
  lowerQuestion.includes('como voce avalia') ||
  lowerQuestion.includes('avaliaria a operação') ||
  lowerQuestion.includes('avalia a operação') ||
  lowerQuestion.includes('avalia a operacao');

    const isCopilotQuestion =
      isMorningQuestion ||
      isOperationQuestion ||
      isAttentionQuestion ||
      isPanoramaQuestion ||
      isMonthQuestion ||
      isScoreQuestion ||
      lowerQuestion.includes('como estamos');

    let copilotType = 'default';

    if (isMorningQuestion) {
      copilotType = 'morning';
    } else if (isOperationQuestion) {
      copilotType = 'operation';
    } else if (isAttentionQuestion) {
      copilotType = 'attention';
    } else if (isPanoramaQuestion) {
      copilotType = 'panorama';
    } else if (isMonthQuestion) {
      copilotType = 'month';
    } else if (isScoreQuestion) {
      copilotType = 'score';
    }

 const conversationalContextAnswer = buildConversationalContext({
  question,
  intent: advancedIntent,
  ctx,
  mainIndicator: buildMainOperationalIndicator(ctx),
  executiveDecisions,
  strategicRecommendations,
});

if (conversationalContextAnswer) {
  const preservedIntent =
    lastIAContext?.intent &&
    lastIAContext.intent !== 'general'
      ? lastIAContext.intent
      : advancedIntent;

  lastIAContext = {
    intent: preservedIntent,
    periodLabel: ctx.periodLabel,
    question,
  };

  return res.json({
    answer: conversationalContextAnswer,
  });
}
   
 const managerCopilot = buildManagerCopilot({
  type: copilotType,
  currentCtx: ctx,
  operationalPriorities,
  operationalTrends,
  temporalMemories,
  operationalBehavior,
  strategicRecommendations,
  operationalScore,
  operationalAlerts,
});

    const isComparisonQuestion =
      lowerQuestion.includes('compare') ||
      lowerQuestion.includes('compar') ||
      lowerQuestion.includes('versus') ||
      lowerQuestion.includes('vs') ||
      lowerQuestion.includes('em relação a') ||
      lowerQuestion.includes('em relacao a') ||
      lowerQuestion.includes('ficou em relação') ||
      lowerQuestion.includes('ficou em relacao');

    const isDailyBriefing =
      lowerQuestion.includes('resumo do dia') ||
      lowerQuestion.includes('o que posso saber') ||
      lowerQuestion.includes('como estamos hoje');

    const isRelativeQuestion =
      !!relativePeriod || !!specificDatePeriod;

    const isSupplierImpactQuestion =
      lowerQuestion.includes('fornecedor') ||
      lowerQuestion.includes('fornecedores') ||
      lowerQuestion.includes('descrição') ||
      lowerQuestion.includes('descricao') ||
      lowerQuestion.includes('nome do fornecedor');

    const isTopExpensesQuestion =
      lowerQuestion.includes('maiores despesas') ||
      lowerQuestion.includes('maior despesa') ||
      lowerQuestion.includes('principais despesas') ||
      lowerQuestion.includes('maiores gastos') ||
      lowerQuestion.includes('principais gastos');

    const isAccountsPayableQuestion =
      lowerQuestion.includes('contas a pagar') ||
      lowerQuestion.includes('total de contas') ||
      lowerQuestion.includes('pagar da semana') ||
      lowerQuestion.includes('quanto tenho para pagar');

      // CP-018.3 — Preservar simulações financeiras
      const isBiggestRiskQuestion =
          !(
              /\b(entradas|recebimentos|receitas|faturamento)\b/.test(normalizeText(question)) &&
              /\b(abaixo|queda|reducao|reduzir|diminuicao|menor)\b/.test(normalizeText(question)) &&
              /\b\d+(?:[.,]\d+)?\s*%/.test(normalizeText(question))
          ) &&
          (
  lowerQuestion.includes('maior risco') ||
  lowerQuestion.includes('o que mais me preocupa') ||
  lowerQuestion.includes('maior preocupação') ||
  lowerQuestion.includes('maior preocupacao') ||
  lowerQuestion.includes('o que preocupa') ||
  lowerQuestion.includes('qual o risco') ||
  lowerQuestion.includes('qual meu risco')
          );

  const isBiggestProblemQuestion =
  lowerQuestion.includes('maior problema') ||
  lowerQuestion.includes('onde esta meu problema') ||
  lowerQuestion.includes('onde está meu problema') ||
  lowerQuestion.includes('principal problema') ||
  lowerQuestion.includes('maior gargalo');

  
  // ETAPA 6.5 — Comparação evolutiva de fornecedores
  // Diferencia aumento e redução de compras do ranking por volume.

  const isSupplierGrowthQuestion =
    /\bfornecedor(?:es)?\b/.test(normalizedQuestion) &&
    /\b(aumentou|aumentaram|aumento|cresceu|cresceram|crescimento|mais aumentou|mais cresceu)\b/.test(normalizedQuestion) &&
    !/\b(reduziu|reduziram|reducao|diminuiu|diminuiram|queda|caiu|cairam)\b/.test(normalizedQuestion);

  const isSupplierReductionQuestion =
    /\bfornecedor(?:es)?\b/.test(normalizedQuestion) &&
    /\b(reduziu|reduziram|reducao|diminuiu|diminuiram|diminuicao|queda|caiu|cairam)\b/.test(normalizedQuestion);

    

const doubleReductionIncomeMatch = normalizedQuestion.match(
  /\b(?:entradas?|recebimentos?)\b(?:(?!\bcompras?\b)[\s\S])*?\b(?:diminuissem|diminuisse|diminuir|diminuiriam|reduzissem|reduzisse|reduzir|reduziriam|caissem|caisse|cair|queda|reducao)\b(?:\s+(?:em|de))?\s+(?:(?:aproximadamente|cerca\s+de|por\s+volta\s+de)\s+)?(-?\d+(?:[.,]\d+)?)\s*%/
);



const doubleReductionPurchaseMatch = normalizedQuestion.match(
  /\bcompras(?:\s+de\s+mercadorias)?\b(?:(?!\b(?:entradas?|recebimentos?)\b)[\s\S])*?\b(?:diminuissem|diminuisse|diminuir|diminuiriam|reduzissem|reduzisse|reduzir|reduziriam|caissem|caisse|cair|queda|reducao)\b(?:\s+(?:em|de))?\s+(?:(?:aproximadamente|cerca\s+de|por\s+volta\s+de)\s+)?(-?\d+(?:[.,]\d+)?)\s*%/
);



const isDoubleReductionSimulationQuestion =
  Boolean(doubleReductionIncomeMatch && doubleReductionPurchaseMatch) &&
  /\b(?:se|simulacao|simular|projecao|projetar|hipotese)\b/.test(normalizedQuestion);

const doubleReductionIncomePercent = doubleReductionIncomeMatch
  ? Number(doubleReductionIncomeMatch[1].replace(',', '.'))
  : null;

const doubleReductionPurchasePercent = doubleReductionPurchaseMatch
  ? Number(doubleReductionPurchaseMatch[1].replace(',', '.'))
  : null;

const hasInvalidDoubleReductionPercent =
  isDoubleReductionSimulationQuestion &&
  [doubleReductionIncomePercent, doubleReductionPurchasePercent].some(
    value => !Number.isFinite(value) || value < 0 || value > 100
  );


    
const adverseIncomeMatch = normalizedQuestion.match(
  /\b(?:entradas?|recebimentos?)\b(?:(?!\bcompras?\b)[\s\S])*?\b(?:diminuissem|diminuisse|diminuir|diminuiriam|reduzissem|reduzisse|reduzir|reduziriam|caissem|caisse|cair|queda|reducao)\b(?:\s+(?:em|de))?\s+(\d+(?:[.,]\d+)?)\s*%/
);

const adversePurchaseMatch = normalizedQuestion.match(
  /\bcompras(?:\s+de\s+mercadorias)?\b.*?\b(?:aumentassem|aumentasse|aumentar|aumentarem|aumentando|crescessem|crescesse|crescer|aumento)\b(?:\s+(?:em|de))?\s+(\d+(?:[.,]\d+)?)\s*%/
);

const isAdverseSimulationQuestion =
  Boolean(adverseIncomeMatch && adversePurchaseMatch) &&
  /\b(?:se|simulacao|simular|projecao|projetar|hipotese)\b/.test(normalizedQuestion) &&
  [adverseIncomeMatch[1], adversePurchaseMatch[1]].every(value => {
    const number = Number(value.replace(',', '.'));
    return number > 0 && number <= 100;
  });

    

const mixedIncomeMatch = normalizedQuestion.match(
  /\b(?:entradas?|recebimentos?)\b(?:(?!\bcompras?\b)[\s\S])*?\b(?:aumentassem|aumentasse|aumentar|aumentarem|aumentando|crescessem|crescesse|crescer|crescimento|aumento)\b(?:\s+(?:em|de))?\s+(?:(?:aproximadamente|cerca\s+de|por\s+volta\s+de)\s+)?(\d+(?:[.,]\d+)?)\s*%/
);


const mixedPurchaseMatch = normalizedQuestion.match(
  /\bcompras(?:\s+de\s+mercadorias)?\b(?:(?!\b(?:entradas?|recebimentos?)\b)[\s\S])*?\b(?:aumentassem|aumentasse|aumentar|aumentarem|aumentando|crescessem|crescesse|crescer|crescimento|aumento)\b(?:\s+(?:em|de))?\s+(?:(?:aproximadamente|cerca\s+de|por\s+volta\s+de)\s+)?(\d+(?:[.,]\d+)?)\s*%/
);


const isMixedGrowthSimulationQuestion =
  Boolean(mixedIncomeMatch && mixedPurchaseMatch) &&
  /\b(?:se|simulacao|simular|projecao|projetar|hipotese)\b/.test(normalizedQuestion) &&
  [mixedIncomeMatch[1], mixedPurchaseMatch[1]].every(value => {
    const number = Number(value.replace(',', '.'));
    return number >= 0 && number <= 100;
  });

const combinedIncomeMatch = normalizedQuestion.match(
  /\b(?:entradas?|recebimentos?)\b.*?\b(?:aumentassem|aumentasse|aumentar|aumentarem|aumentando|crescessem|crescesse|crescer|crescimento|aumento)\b(?:\s+(?:em|de))?\s+(\d+(?:[.,]\d+)?)\s*%/
);

const combinedPurchaseMatch = normalizedQuestion.match(
  /\bcompras(?:\s+de\s+mercadorias)?\b.*?\b(?:diminuissem|diminuisse|diminuir|reduzissem|reduzisse|reduzir|caissem|caisse)\b(?:\s+(?:em|de))?\s+(\d+(?:[.,]\d+)?)\s*%/
);

const isCombinedSimulationQuestion =
  Boolean(combinedIncomeMatch && combinedPurchaseMatch) &&
  /\bse\b/.test(normalizedQuestion) &&
  [combinedIncomeMatch[1], combinedPurchaseMatch[1]].every(value => {
    const number = Number(value.replace(',', '.'));
    return number > 0 && number <= 100;
  });

    

const incomeGrowthMatch = normalizedQuestion.match(
  /\b(?:entradas?|recebimentos?)\b(?:(?!\bcompras?\b)[\s\S])*?\b(?:aumentassem|aumentasse|aumentar|aumentarem|aumentando|crescessem|crescesse|crescer|crescimento|aumento)\b(?:\s+(?:em|de))?\s+(\d+(?:[.,]\d+)?)\s*%/
);


const isIncomeGrowthSimulationQuestion =
  Boolean(incomeGrowthMatch) &&
  /\b(?:se|simulacao|simular|projecao|projetar|hipotese)\b/.test(normalizedQuestion) &&
  Number(incomeGrowthMatch[1].replace(',', '.')) > 0 &&
  Number(incomeGrowthMatch[1].replace(',', '.')) <= 100;
  
const marginChangeMatch = normalizedQuestion.match(
  /\bmargem(?: de lucro)?\b.*?\b(?:de|dos)\s+(\d+(?:[.,]\d+)?)\s*%\s+(?:para|a|ate)\s+(\d+(?:[.,]\d+)?)\s*%/
);

const isMarginChangeSimulationQuestion =
  Boolean(marginChangeMatch);


const isMarginImprovementQuestion =
  normalizedQuestion.includes('margem esta melhorando') ||
  normalizedQuestion.includes('margem está melhorando') ||
  normalizedQuestion.includes('minha margem esta melhorando') ||
  normalizedQuestion.includes('minha margem melhorou') ||
  normalizedQuestion.includes('margem melhorou');

const isBreakEvenSalesQuestion =
  normalizedQuestion.includes('quanto preciso vender para zerar') ||
  normalizedQuestion.includes('quanto preciso vender pra zerar') ||
  normalizedQuestion.includes('quanto falta vender para zerar') ||
  normalizedQuestion.includes('quanto falta para zerar o mes') ||
  normalizedQuestion.includes('quanto falta para zerar');


const purchaseCutMatch = normalizedQuestion.match(
  /\b(?:reduzir|cortar|diminuir|reduzisse|cortasse)\b\s+(?:em\s+)?(\d+(?:[.,]\d+)?)\s*%?\s+(?:as|nas|das|minhas)?\s*compras\b/
);

const isPurchaseCutSimulationQuestion =
  Boolean(purchaseCutMatch) &&
  Number(purchaseCutMatch[1].replace(',', '.')) > 0 &&
  Number(purchaseCutMatch[1].replace(',', '.')) <= 100;

   
    const invalidSupplierTerms = [
  'proximos 3 dias',
  'próximos 3 dias',
  'proximos 5 dias',
  'próximos 5 dias',
  'proximos 7 dias',
  'próximos 7 dias',
  '3 dias',
  '5 dias',
  '7 dias',
];

let supplierPayableName =
  extractSupplierPayableName(question);

if (
  supplierPayableName &&
  invalidSupplierTerms.includes(
    supplierPayableName.toLowerCase()
  )
) {
  supplierPayableName = null;
}

const wantsNext3Days =
  lowerQuestion.includes('próximos 3 dias') ||
  lowerQuestion.includes('proximos 3 dias');

const wantsNext5Days =
  lowerQuestion.includes('próximos 5 dias') ||
  lowerQuestion.includes('proximos 5 dias');

const wantsNext7Days =
  lowerQuestion.includes('próximos 7 dias') ||
  lowerQuestion.includes('proximos 7 dias');

if (wantsNext3Days) {
  return res.json({
    answer: buildUpcomingDueAnswer(ctx, 3),
  });
}

if (wantsNext5Days) {
  return res.json({
    answer: buildUpcomingDueAnswer(ctx, 5),
  });
}


const isSevenDayPaymentForecast =
  /\b(conseguirei pagar|conseguiremos pagar|consigo pagar|conseguimos pagar|vou conseguir pagar|vamos conseguir pagar|capacidade de pagamento)\b/.test(
    normalizeText(question)
  ) ||
  (
    /\b(pagar|pagamento|pagamentos|contas a pagar)\b/.test(
      normalizeText(question)
    ) &&
    /\b(previsao|previsto|prevista|projecao|cobertura)\b/.test(
      normalizeText(question)
    )
  );



      if (
          wantsNext7Days &&
          !(
              /\b(reservar|reserva|reservas|acumular)\b/.test(normalizeText(question)) &&
              /\b(recursos|dinheiro|caixa)\b/.test(normalizeText(question)) &&
              /\b(vencimentos|pagamentos|contas|compromissos)\b/.test(normalizeText(question))
          ) &&
          (
              !isSevenDayPaymentForecast ||
              /\bprevisao de pagamentos\b/.test(normalizeText(question))
          )
      ) {
          const normalizedQuestion = normalizeText(question);


          // CP-013 — Ranking dos maiores fornecedores nos próximos 7 dias
          const wantsSupplierRanking =
              /\b(ranking|top\s*\d+|\d+\s+(?:maiores|fornecedores)|cinco maiores)\b/.test(normalizedQuestion) &&
              /\bfornecedores?\b/.test(normalizedQuestion) &&
              /\b(contas a pagar|pagamentos?|valores?|vencimentos?)\b/.test(normalizedQuestion);

          if (wantsSupplierRanking) {
              const today = new Date();
              const start = new Date(
                  today.getFullYear(),
                  today.getMonth(),
                  today.getDate()
              );

              const end = new Date(start);
              end.setDate(end.getDate() + 6);
              end.setHours(23, 59, 59, 999);

              const grouped = new Map();

              (ctx.accounts || [])
                  .filter((account) => {
                      const dueDate = new Date(account.dueDate);

                      return (
                          account.type === 'payable' &&
                          ['pending', 'overdue'].includes(account.status) &&
                          account.dueDate &&
                          !Number.isNaN(dueDate.getTime()) &&
                          dueDate >= start &&
                          dueDate <= end
                      );
                  })
                  .forEach((account) => {
                      const name = String(
                          account.person ||
                          account.description ||
                          'Não informado'
                      ).trim();

                      const key = normalizeText(name);

                      const item = grouped.get(key) || {
                          name,
                          count: 0,
                          total: 0
                      };

                      item.count += 1;
                      item.total += Math.abs(Number(account.amount || 0));

                      grouped.set(key, item);
                  });

              const suppliers = [...grouped.values()]
                  .sort((a, b) => b.total - a.total);

              if (!suppliers.length) {
                  return res.json({
                      answer: 'Não há contas a pagar previstas para os próximos 7 dias.'
                  });
              }

              const totalPeriod = suppliers.reduce(
                  (sum, item) => sum + item.total,
                  0
              );

              const ranking = suppliers.slice(0, 5)
                  .map((item, index) => {
                      const share = totalPeriod > 0
                          ? (item.total / totalPeriod) * 100
                          : 0;

                      return `${index + 1}. ${item.name}
💰 ${formatCurrency(item.total)}
📋 ${item.count} conta(s)
📊 ${share.toFixed(2).replace('.', ',')}%`;
                  })
                  .join('\n\n');

              const topFiveTotal = suppliers
                  .slice(0, 5)
                  .reduce((sum, item) => sum + item.total, 0);

              const concentration = totalPeriod > 0
                  ? (topFiveTotal / totalPeriod) * 100
                  : 0;

              return res.json({
                  answer: `
🏆 RANKING DOS 5 MAIORES FORNECEDORES — PRÓXIMOS 7 DIAS

━━━━━━━━━━━━━━━━━━

${ranking}

━━━━━━━━━━━━━━━━━━

💰 Total dos 5 maiores
${formatCurrency(topFiveTotal)}

📊 Participação no total previsto
${concentration.toFixed(2).replace('.', ',')}%

💰 Total geral previsto
${formatCurrency(totalPeriod)}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

Os cinco maiores fornecedores concentram ${concentration.toFixed(2).replace('.', ',')}% dos pagamentos previstos para o período.

🎯 Minha recomendação

Acompanhe os vencimentos desses fornecedores e avalie antecipadamente a necessidade de caixa para evitar concentração de pagamentos.
                  `.trim()
              });
          }


          // CP-012 — Maior fornecedor nos próximos 7 dias
          const wantsTopSupplierInPeriod =
              /\b(qual fornecedor|que fornecedor|fornecedor com maior|fornecedor tem o maior)\b/.test(normalizedQuestion) &&
              /\b(maior valor|mais valor|mais a receber|maior pagamento)\b/.test(normalizedQuestion);

          if (wantsTopSupplierInPeriod) {
              const today = new Date();
              const start = new Date(
                  today.getFullYear(),
                  today.getMonth(),
                  today.getDate()
              );

              const end = new Date(start);
              end.setDate(end.getDate() + 6);
              end.setHours(23, 59, 59, 999);

              const grouped = new Map();

              (ctx.accounts || [])
                  .filter((account) => {
                      const dueDate = new Date(account.dueDate);

                      return (
                          account.type === 'payable' &&
                          ['pending', 'overdue'].includes(account.status) &&
                          account.dueDate &&
                          !Number.isNaN(dueDate.getTime()) &&
                          dueDate >= start &&
                          dueDate <= end
                      );
                  })
                  .forEach((account) => {
                      const name = String(
                          account.person ||
                          account.description ||
                          'Não informado'
                      ).trim();

                      const key = normalizeText(name);

                      const item = grouped.get(key) || {
                          name,
                          count: 0,
                          total: 0
                      };

                      item.count += 1;
                      item.total += Math.abs(Number(account.amount || 0));

                      grouped.set(key, item);
                  });

              const suppliers = [...grouped.values()]
                  .sort((a, b) => b.total - a.total);

              if (!suppliers.length) {
                  return res.json({
                      answer: 'Não há contas a pagar previstas para os próximos 7 dias.'
                  });
              }

              const top = suppliers[0];

              const totalPeriod = suppliers.reduce(
                  (sum, item) => sum + item.total,
                  0
              );

              const share = totalPeriod > 0
                  ? (top.total / totalPeriod) * 100
                  : 0;

              return res.json({
                  answer: `
🏦 MAIOR FORNECEDOR — PRÓXIMOS 7 DIAS

━━━━━━━━━━━━━━━━━━

🏢 Fornecedor
${top.name}

💰 Valor a receber da Bebcom
${formatCurrency(top.total)}

📋 Quantidade de contas
${top.count}

📊 Participação nos pagamentos previstos
${share.toFixed(2).replace('.', ',')}%

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

Este é o fornecedor com maior valor financeiro em contas a pagar no período analisado.

🎯 Minha recomendação

Acompanhe os vencimentos desse fornecedor e avalie antecipadamente a disponibilidade de caixa.
                  `.trim()
              });
          }



          const wantsPeakPaymentDay =
              /\b(qual dia|em qual dia|que dia|dia de maior|dia com maior)\b/.test(normalizedQuestion) &&
              /\b(mais contas|mais boletos|maior valor|maior volume|mais pagamentos|maior concentracao)\b/.test(normalizedQuestion);

          if (wantsPeakPaymentDay) {
              const today = new Date();
              const start = new Date(
                  today.getFullYear(),
                  today.getMonth(),
                  today.getDate()
              );
              const end = new Date(start);
              end.setDate(end.getDate() + 6);
              end.setHours(23, 59, 59, 999);

              const grouped = new Map();

              (ctx.accounts || [])
                  .filter((account) => {
                      const dueDate = new Date(account.dueDate);

                      return (
                          account.type === 'payable' &&
                          ['pending', 'overdue'].includes(account.status) &&
                          account.dueDate &&
                          !Number.isNaN(dueDate.getTime()) &&
                          dueDate >= start &&
                          dueDate <= end
                      );
                  })
                  .forEach((account) => {
                      const dueDate = new Date(account.dueDate);
                      const key = [
                          dueDate.getFullYear(),
                          String(dueDate.getMonth() + 1).padStart(2, '0'),
                          String(dueDate.getDate()).padStart(2, '0')
                      ].join('-');

                      const item = grouped.get(key) || {
                          date: dueDate.toLocaleDateString('pt-BR'),
                          count: 0,
                          total: 0
                      };

                      item.count += 1;
                      item.total += Math.abs(Number(account.amount || 0));
                      grouped.set(key, item);
                  });

              const days = [...grouped.values()];

              if (!days.length) {
                  return res.json({
                      answer: 'Não há contas a pagar previstas para os próximos 7 dias.'
                  });
              }

              const byValue = [...days].sort(
                  (a, b) => b.total - a.total
              )[0];

              const byCount = [...days].sort(
                  (a, b) => b.count - a.count || b.total - a.total
              )[0];

              return res.json({
                  answer: `
📊 CONCENTRAÇÃO DE PAGAMENTOS — PRÓXIMOS 7 DIAS

━━━━━━━━━━━━━━━━━━

💰 Maior valor financeiro
${byValue.date}
${formatCurrency(byValue.total)}
${byValue.count} conta(s)

━━━━━━━━━━━━━━━━━━

📋 Maior quantidade de contas
${byCount.date}
${byCount.count} conta(s)
${formatCurrency(byCount.total)}

━━━━━━━━━━━━━━━━━━

🧠 Minha leitura

O dia com maior valor de pagamentos não é necessariamente o dia com mais boletos.

🎯 Minha recomendação

Priorize o planejamento do dia com maior valor financeiro e confira também a quantidade de compromissos por data.
      `.trim()
              });
          }

          return res.json({
              answer: buildUpcomingDueAnswer(ctx, 7),
          });
      }

      // CP-017.2 — Prioridade para planejamento preventivo de reservas
      const cp017Question = normalizeText(question);

      const cp017WantsReservePlanning =
          /\b(reservar|reserva|reservas|acumular)\b/.test(cp017Question) &&
          /\b(recursos|dinheiro|caixa)\b/.test(cp017Question) &&
          /\b(vencimentos|pagamentos|contas|compromissos)\b/.test(cp017Question);

      if (cp017WantsReservePlanning) {
          return res.json({
              answer: buildCashForecastAnswer(ctx)
          });
      }

      // CP-015.1 — Prioridade para comparação financeira em data específica
      const cp015Question = normalizeText(question);
      const cp015Date = getSpecificDatePeriod(question);

      const cp015WantsDailyComparison =
          !!cp015Date &&
          /\b(entradas?|recebimentos?)\b/.test(cp015Question) &&
          /\b(contas a pagar|contas que vencem|vencimentos?|pagamentos?|compromissos?)\b/.test(cp015Question) &&
          /\b(suficientes?|pagar|compare|comparar|diferenca|deficit|cobertura)\b/.test(cp015Question);

      if (cp015WantsDailyComparison) {
          const cp015MonthlyCtx = await buildContext({
              month: cp015Date.start.getMonth() + 1,
              year: cp015Date.start.getFullYear(),
              start: new Date(
                  cp015Date.start.getFullYear(),
                  cp015Date.start.getMonth(),
                  1
              ),
              end: new Date(
                  cp015Date.start.getFullYear(),
                  cp015Date.start.getMonth() + 1,
                  0,
                  23, 59, 59, 999
              )
          });

          return res.json({
              answer: buildCashForecastAnswer(cp015MonthlyCtx)
          });
      }
    
const isSupplierPayableQuestion =
  !!supplierPayableName &&
  (
    lowerQuestion.includes('pagar') ||
    lowerQuestion.includes('devo') ||
    lowerQuestion.includes('contas a pagar') ||
    lowerQuestion.includes('boleto') ||
    lowerQuestion.includes('boletos') ||
    lowerQuestion.includes('vencimento') ||
    lowerQuestion.includes('vencimentos')
  );

    const payableDuePeriod = getPayableDuePeriodFromQuestion(question);

const isPayablesDueDateQuestion =
  !!payableDuePeriod &&
  !extractSupplierPayableName(question) &&
  (
    lowerQuestion.includes('vence') ||
    lowerQuestion.includes('vencem') ||
    lowerQuestion.includes('vencimento') ||
    lowerQuestion.includes('vencimentos') ||
    lowerQuestion.includes('contas a pagar') ||
    lowerQuestion.includes('quanto pagar') ||
    lowerQuestion.includes('quanto tenho para pagar')
  );
    const isOpenSupplierRankingQuestion =
  (
    lowerQuestion.includes('ranking') ||
    lowerQuestion.includes('maiores fornecedores') ||
    lowerQuestion.includes('fornecedores concentram os maiores valores') ||
    lowerQuestion.includes('fornecedores em aberto') ||
    lowerQuestion.includes('fornecedor mais pesa') ||
    lowerQuestion.includes('quem mais pesa') ||
    lowerQuestion.includes('top fornecedores') ||
    lowerQuestion.includes('maior fornecedor') ||
    lowerQuestion.includes('qual fornecedor concentra') ||
    lowerQuestion.includes('fornecedor concentra o maior') ||
    lowerQuestion.includes('maior valor em contas a pagar')
  ) &&
  (
    lowerQuestion.includes('pagar') ||
    lowerQuestion.includes('contas') ||
    lowerQuestion.includes('aberto') ||
    lowerQuestion.includes('pendente') ||
    lowerQuestion.includes('pendentes')
  );

    const isPaymentPriorityQuestion =
  lowerQuestion.includes('quem devo pagar') ||
  lowerQuestion.includes('pagar primeiro') ||
  lowerQuestion.includes('quem pagar primeiro') ||
  lowerQuestion.includes('quais contas são mais urgentes') ||
  lowerQuestion.includes('quais contas sao mais urgentes') ||
  lowerQuestion.includes('mais urgentes') ||
  lowerQuestion.includes('atenção hoje') ||
  lowerQuestion.includes('atencao hoje') ||
  lowerQuestion.includes('vencimentos próximos') ||
  lowerQuestion.includes('vencimentos proximos') ||
  lowerQuestion.includes('prioridade de pagamento');

  
  const isCashForecastQuestion =
  lowerQuestion.includes('conseguirei pagar') ||
  lowerQuestion.includes('conseguiremos pagar') ||
  lowerQuestion.includes('vou conseguir pagar') ||
  lowerQuestion.includes('vamos conseguir pagar') ||
  lowerQuestion.includes('consigo pagar') ||
  lowerQuestion.includes('caixa cobre') ||
  lowerQuestion.includes('vou faltar dinheiro') ||
  lowerQuestion.includes('previsão de caixa') ||
  lowerQuestion.includes('previsao de caixa') ||
  lowerQuestion.includes('saldo projetado') ||
  lowerQuestion.includes('condições financeiras de pagar') ||
  lowerQuestion.includes('condicoes financeiras de pagar') ||
  lowerQuestion.includes('capacidade de pagamento') ||
  lowerQuestion.includes('consegue pagar todas as contas') ||
  lowerQuestion.includes('conseguimos pagar todas as contas') ||
      lowerQuestion.includes('tem dinheiro para pagar todas as contas') ||
      lowerQuestion.includes('temos dinheiro para pagar todas as contas') ||
      (
          /\b(reservar|reserva|reservas|acumular)\b/.test(normalizeText(question)) &&
          /\b(recursos|dinheiro|caixa)\b/.test(normalizeText(question)) &&
          /\b(vencimentos|pagamentos|contas|compromissos)\b/.test(normalizeText(question))
      );


    const isDecisionSimulationQuestion =
  lowerQuestion.includes('quanto sobra') ||
  lowerQuestion.includes('se eu pagar tudo') ||
  lowerQuestion.includes('após os vencimentos') ||
  lowerQuestion.includes('apos os vencimentos') ||
  lowerQuestion.includes('depois dos pagamentos') ||
  lowerQuestion.includes('saldo após pagamentos') ||
  lowerQuestion.includes('saldo apos pagamentos');
  
    const isSuggestionQuestion =
      lowerQuestion.includes('pode sugerir') ||
      lowerQuestion.includes('sugere algum') ||
      lowerQuestion.includes('me sugira') ||
      lowerQuestion.includes('alguma sugestão') ||
      lowerQuestion.includes('alguma sugestao');

    const isExecutivePlanQuestion =
  lowerQuestion.includes('monte um plano') ||
  lowerQuestion.includes('plano executivo') ||
  lowerQuestion.includes('plano geral') ||
  lowerQuestion.includes('plano completo') ||
  lowerQuestion.includes('organize um plano') ||
  lowerQuestion.includes('faça um plano') ||
  lowerQuestion.includes('faca um plano');

    const bebcomHistoryAnswer =
  buildBebcomHistoryAnswer(question);

if (bebcomHistoryAnswer) {
  return res.json({
    answer: bebcomHistoryAnswer,
  });
}

let temporalCtx = ctx;

if (isAdvancedTemporalQuestion(question)) {
  const advancedPeriod =
    getAdvancedHistoricalPeriod(question);

  if (advancedPeriod) {
    temporalCtx =
      await buildContext(advancedPeriod);
  }
}

const ticketImprovementAnswer =
  buildTicketImprovementAnswer(question, ctx);

if (ticketImprovementAnswer) {
  return res.json({
    answer: ticketImprovementAnswer,
  });
}

const historicalAggregatorAnswer =
  await buildHistoricalAggregatorAnswer(
    question,
    temporalCtx
  );

if (historicalAggregatorAnswer) {
  return res.json({
    answer: historicalAggregatorAnswer,
  });
}

// ✅ V11.5.5.1 — Diagnóstico de causa antes da tendência histórica
if (isRootCauseQuestion) {
  const rootCauseAnswer = buildRootCauseAnswer(
    ctx,
    previousCtx
  );

  updateExecutiveContext({
    intent: 'root_cause',
    topic: 'diagnostico_causa',
    periodLabel: ctx.periodLabel,
    summary: rootCauseAnswer.slice(0, 500),
    recommendedNextStep:
      'Transformar o diagnóstico de causa em plano de ação.',
    lastAnswerType: 'root_cause',
  });

  return res.json({
    answer: rootCauseAnswer,
  });
}

      if (isTrendForecastQuestion) {

          // Alteração 21.2 — Comparação com o mês anterior completo
          const forecastPreviousDate = new Date(
              ctx.year,
              ctx.month - 2,
              1
          );

          const forecastPreviousYear =
              forecastPreviousDate.getFullYear();

          const forecastPreviousMonth =
              forecastPreviousDate.getMonth() + 1;

          const forecastPreviousCtx = await buildContext({
              month: forecastPreviousMonth,
              year: forecastPreviousYear,
              start: forecastPreviousDate,
              end: new Date(
                  forecastPreviousYear,
                  forecastPreviousMonth,
                  0,
                  23,
                  59,
                  59,
                  999
              ),
          });

          const trendAnswer =
              buildTrendForecastAnswer(
                  ctx,
                  forecastPreviousCtx,
                  period
              );

  updateExecutiveContext({
    intent: 'trend_forecast',
    topic: 'previsao_tendencia',
    periodLabel: ctx.periodLabel,
    summary: trendAnswer.slice(0, 500),
    recommendedNextStep:
      'Avaliar riscos da tendência projetada.',
    lastAnswerType: 'trend_forecast',
  });

  return res.json({
    answer: trendAnswer,
  });
}

if (isTrafficLightQuestion) {
  const answer =
    buildExecutiveTrafficLightAnswer(ctx);

  updateExecutiveContext({
    intent: 'traffic_light',
    topic: 'semaforo_executivo',
    periodLabel: ctx.periodLabel,
    summary: answer.slice(0, 500),
    recommendedNextStep:
      'Analisar riscos identificados.',
    lastAnswerType: 'traffic_light',
  });

  return res.json({
    answer,
  });
}

if (isRiskScoreQuestion) {
  return res.json({
    answer: buildRiskScoreAnswer(ctx),
  });
}

if (isRiskRadarQuestion) {
  return res.json({
    answer: buildOperationalRiskRadarAnswer(ctx),
  });
}

      // Alteração 20.1 — Preserva a intenção de plano de recuperação
      const historicalTrendAnswer =
          comparisonPeriods || isRecoveryPlanQuestion
              ? null
              : await buildHistoricalTrendPointAnswer(
                  question,
                  temporalCtx
              );

if (historicalTrendAnswer) {
  return res.json({
    answer: historicalTrendAnswer,
  });
}
    
const temporalAnalyticsAnswer =
          await buildTemporalAnalyticsAnswer(
              question,
              temporalCtx
          );

if (temporalAnalyticsAnswer) {
  return res.json({
    answer: temporalAnalyticsAnswer,
  });
}

    const educationalAnswer = getEducationalAnswer(question);
    
    const knowledgeBaseAnswer = getKnowledgeBaseAnswer(question, ctx);

 if (isHistoricalTrendQuestion) {
  const historicalNarrativeAnswer =
    await buildHistoricalTrendAnswer();

  updateExecutiveContext({
    intent: 'historical_trend',
    topic: 'tendencias_historicas',
    periodLabel: ctx.periodLabel,
    summary: historicalNarrativeAnswer.slice(0, 500),
    recommendedNextStep:
      'Relacionar a fase atual com a evolução histórica da Bebcom.',
    lastAnswerType: 'historical_trend',
  });

  return res.json({
    answer: historicalNarrativeAnswer,
  });
}

  const advancedIntentAnswer = buildAdvancedIntentAnswer({
  intent: advancedIntent,
  question,
  ctx,
  previousCtx,
  analyticalInsights,
  operationalTrends,
  temporalMemories,
  operationalBehavior,
  strategicRecommendations,
  operationalPlan,
  strategicSimulations,
  executiveDecisions,
  executiveMemory,
  historicalMemory,
  seasonalityAnalysis,
  opportunityAnalysis,
  executiveResponseStyle,
  actionPlan,
  smartGoal,
  presidentDecision,
  operationalPriorities,
  operationalAlerts,
  operationalScore,
});

  const intuitiveMemoryAnswer =
  await buildIntuitiveMemoryAnswer(
    question,
    ctx
  );

  const isTicketComparisonQuestion =
  normalizedQuestion.includes('ticket medio melhorou') ||
  normalizedQuestion.includes('ticket medio piorou') ||
  normalizedQuestion.includes('ticket medio caiu') ||
  normalizedQuestion.includes('evolucao do ticket') ||
  normalizedQuestion.includes('comparacao do ticket');


  const isBestIndicatorQuestion =
  normalizedQuestion.includes('indicador mais evoluiu') ||
  normalizedQuestion.includes('qual indicador evoluiu') ||
  normalizedQuestion.includes('indicador teve maior crescimento');


  const isWhereSpendingQuestion =
  normalizedQuestion.includes('onde estou gastando mais') ||
  normalizedQuestion.includes('onde gasto mais') ||
  normalizedQuestion.includes('onde estou gastando');

  const isCashConsumerQuestion =
  normalizedQuestion.includes('quem mais consome meu caixa') ||
  normalizedQuestion.includes('quem consome meu caixa') ||
  normalizedQuestion.includes('quem drena meu caixa');

  
const isPurchasesVsIncomeGrowthQuestion =
  /\b(compra|compras|comprando|mercadoria|mercadorias)\b/.test(normalizedQuestion) &&
  /\b(entrada|entradas|recebimento|recebimentos)\b/.test(normalizedQuestion) &&
  /\b(crescimento|cresceu|cresceram|aumento|aumentou|aumentaram|variacao|proporcao)\b/.test(normalizedQuestion);


  // ETAPA 6.4 — Priorizar crescimento de categorias de despesas.
  // Evita que perguntas sobre despesas sejam tratadas como crescimento de entradas.
  const wantsExpenseGrowth =
    normalizedQuestion.includes('despesa cresceu') ||
    normalizedQuestion.includes('despesas cresceram') ||
    normalizedQuestion.includes('aumentou de despesa') ||
    normalizedQuestion.includes('aumentaram de despesa') ||
    normalizedQuestion.includes('o que aumentou de despesa') ||
    normalizedQuestion.includes('quais despesas cresceram') ||
    (
      /\b(despesa|despesas|categoria de despesa|categorias de despesas)\b/.test(normalizedQuestion) &&
      /\b(cresceu|cresceram|crescimento|aumentou|aumentaram|aumento|mais cresceu|mais aumentou)\b/.test(normalizedQuestion)
    );

const wantsGrowth =
  !wantsExpenseGrowth &&
  (
    lowerQuestion.includes('mais cresceu') ||
    lowerQuestion.includes('cresceu') ||
    lowerQuestion.includes('aumentando') ||
    lowerQuestion.includes('esta aumentando') ||
    lowerQuestion.includes('está aumentando')
  );

const wantsDecline =
  lowerQuestion.includes('mais caiu') ||
  lowerQuestion.includes('caiu') ||
  lowerQuestion.includes('diminuindo') ||
  lowerQuestion.includes('esta diminuindo') ||
  lowerQuestion.includes('está diminuindo');

const wantsGrowthDeclineQuestion =
  wantsGrowth || wantsDecline;

    let answer = '';

const earlySupplierPayableName =
  extractSupplierPayableName(question);

if (earlySupplierPayableName) {
  const earlySupplierPayableAnswer =
    buildSupplierPayableAnswer(
      ctx,
      earlySupplierPayableName
    );

  return res.json({
    answer: earlySupplierPayableAnswer,
  });
}

// CORREÇÃO 6.1 — Reconhecimento de compromissos financeiros
const normalizedPayablesQuestion = normalizeText(question);

const isFinancialCommitmentsQuestion =
  normalizedPayablesQuestion.includes('compromissos financeiros') &&
  (
    normalizedPayablesQuestion.includes('pendentes') ||
    normalizedPayablesQuestion.includes('em aberto') ||
    normalizedPayablesQuestion.includes('a pagar')
  );

if (isFinancialCommitmentsQuestion) {
  return res.json({
    answer: buildGenericPayablesAnswer(
      ctx,
      'Quais são as contas a pagar pendentes?'
    ),
  });
}

const genericPayablesAnswer =
  buildGenericPayablesAnswer(ctx, question);



if (
  comparisonPeriods &&
  ctx.dre &&
  previousCtx?.dre &&
  
  (
    normalizeText(question).includes('dre') ||
    normalizeText(question).includes('receita liquida') ||
    normalizeText(question).includes('lucro bruto') ||
    normalizeText(question).includes('lucro liquido') ||
    normalizeText(question).includes('desempenho financeiro')
  )

) {
  answer = buildDREComparisonAnswer(ctx, previousCtx);

} else if (isDoubleReductionSimulationQuestion) {
  if (hasInvalidDoubleReductionPercent) {
    answer = `
⚠️ SIMULAÇÃO FINANCEIRA — PERCENTUAL INVÁLIDO

━━━━━━━━━━━━━━━━━━

📅 Período
${ctx.periodLabel}

Não é possível realizar esta simulação com os percentuais informados.

Uma redução financeira deve estar entre 0% e 100%.

Redução das entradas:
${doubleReductionIncomePercent}%

Redução das compras:
${doubleReductionPurchasePercent}%

━━━━━━━━━━━━━━━━━━

🧠 Minha análise

Percentuais negativos representam uma variação contrária à redução solicitada. Já reduções superiores a 100% produziriam valores projetados negativos. Por isso, esta simulação exige percentuais entre 0% e 100%.

━━━━━━━━━━━━━━━━━━

🎯 Minha recomendação

Informe percentuais entre 0% e 100% para realizar uma simulação financeira válida.
`.trim();
  } else {
    answer = buildDoubleReductionSimulationAnswer(
      ctx,
      doubleReductionIncomePercent,
      doubleReductionPurchasePercent
    );
  }


} else if (isAdverseSimulationQuestion) {
  answer = buildAdverseSimulationAnswer(
    ctx,
    Number(adverseIncomeMatch[1].replace(',', '.')),
    Number(adversePurchaseMatch[1].replace(',', '.'))
  );


} else if (isMixedGrowthSimulationQuestion) {
  answer = buildMixedGrowthSimulationAnswer(
    ctx,
    Number(mixedIncomeMatch[1].replace(',', '.')),
    Number(mixedPurchaseMatch[1].replace(',', '.'))
  );

} else if (isCombinedSimulationQuestion) {
  answer = buildCombinedSimulationAnswer(
    ctx,
    Number(combinedIncomeMatch[1].replace(',', '.')),
    Number(combinedPurchaseMatch[1].replace(',', '.'))
  );

} else if (isIncomeGrowthSimulationQuestion) {

  answer = buildIncomeGrowthSimulationAnswer(
    ctx,
    Number(incomeGrowthMatch[1].replace(',', '.'))
  );

} else if (isMarginChangeSimulationQuestion) {
  answer = buildMarginChangeSimulationAnswer(
    ctx,
    Number(marginChangeMatch[1].replace(',', '.')),
    Number(marginChangeMatch[2].replace(',', '.'))
  );

} else if (isPurchasesVsIncomeGrowthQuestion) {
  answer = buildPurchasesVsIncomeGrowthAnswer(
    ctx,
    equivalentPreviousCtx
  );

} else if (managementReportRankingAnswer) {
  answer = managementReportRankingAnswer;
} else if (wantsExpenseGrowth) {

  answer = buildExpenseGrowthAnswer(
    ctx,
    previousCtx
  );
} else if (isTicketComparisonQuestion) {
 answer = buildTicketEvolutionAnswer(
  ctx,
  equivalentPreviousCtx
);

} else if (isBestIndicatorQuestion) {
  answer = buildBestIndicatorAnswer(
    ctx,
    equivalentPreviousCtx
  );

} else if (isWhereSpendingQuestion) {
  answer = buildWhereSpendingAnswer(ctx);

} else if (isCashConsumerQuestion) {
  answer = buildCashConsumerAnswer(ctx);
} else if (isSupplierGrowthQuestion) {
  answer = buildSupplierPurchaseEvolutionAnswer(
    ctx,
    equivalentPreviousCtx,
    'growth'
  );

} else if (isSupplierReductionQuestion) {
  answer = buildSupplierPurchaseEvolutionAnswer(
    ctx,
    equivalentPreviousCtx,
    'decline'
  );

} else if (isMarginImprovementQuestion) {
  answer = buildMarginImprovementAnswer(
    ctx,
    equivalentPreviousCtx
  );

} else if (isBreakEvenSalesQuestion) {
  answer = buildBreakEvenSalesAnswer(ctx);


} else if (isPurchaseCutSimulationQuestion) {
  answer = buildPurchaseCutSimulationAnswer(
    ctx,
    Number(purchaseCutMatch[1].replace(',', '.'))
  );


} else if (wantsGrowthDeclineQuestion) {
  answer = buildGrowthDeclineAnswer(
    ctx,
    previousCtx,
    wantsGrowth ? 'growth' : 'decline'
  );
} else if (isBiggestRiskQuestion) {
  answer = buildBiggestRiskAnswer(ctx);
} else if (isBiggestProblemQuestion) {
  answer = buildBiggestProblemAnswer(ctx);
} else if (isResultImprovementQuestion) {
  answer = buildResultImprovementAnswer(ctx, previousCtx);

} else if (isCashStrengthQuestion) {
  answer = buildCashStrengthAnswer(ctx, previousCtx);

} else if (isDecisionSimulationQuestion) {
  const simulationPeriod = getPeriodFromQuestion(question);

const limitDay =
  getPartialComparisonLimitDay(question, simulationPeriod);

let simulationCtx = ctx;

if (limitDay) {
  const currentEndDay = Math.min(
    limitDay,
    new Date(
      simulationPeriod.year,
      simulationPeriod.month,
      0
    ).getDate()
  );

  simulationCtx = await buildContext({
    ...simulationPeriod,
    end: new Date(
      simulationPeriod.year,
      simulationPeriod.month - 1,
      currentEndDay,
      23,
      59,
      59,
      999
    ),
    customLabel: `${getMonthLabel(
      simulationPeriod.month,
      simulationPeriod.year
    )} até dia ${currentEndDay}`,
  });
}

answer = buildDecisionSimulationAnswer(simulationCtx);


} else if (
  genericPayablesAnswer &&
  !isOpenSupplierRankingQuestion &&
  !isCashForecastQuestion
) {
  answer = genericPayablesAnswer;
} else if (intuitiveMemoryAnswer) {
  answer = intuitiveMemoryAnswer;
} else if (isStrategicMemoryQuestion) {
  answer = buildStrategicMemoryAnswer(historicalContexts);
} else if (isCEOQuestion) {
  answer = buildCEOAnswer(
    ctx,
    previousCtx,
    operationalScore,
    operationalAlerts,
    operationalPriorities
  );
} else if (isAutomaticActionPlanQuestion) {
  answer = await buildAutomaticActionPlanAnswer(ctx);

} else if (isExecutivePlanQuestion) {
  answer = buildExecutivePlanAnswer(
    ctx,
    operationalScore,
    operationalPriorities
  );

} else if (isRecoveryPlanQuestion) {
  answer = buildRecoveryPlanAnswer(
    ctx,
    operationalScore,
    operationalPriorities,
    strategicRecommendations
  );
  } else if (isExecutivePriorityQuestion) {
  answer = buildExecutivePriorityAnswer(ctx);
} else if (isExecutiveAdviceQuestion) {
  answer = buildExecutiveAdviceAnswer(
    ctx,
    previousCtx
  );
} else if (isAlertQuestion) {
  answer = buildAlertsAnswer(ctx, previousCtx);
} else if (isProfitStatusQuestion) {
  answer = await buildProfitStatusAnswer(ctx, question);
} else if (
  advancedIntentAnswer &&
  advancedIntent !== 'educational'
) {
  answer = advancedIntentAnswer;
} else if (isCopilotQuestion) {
      answer = managerCopilot;
    } else if (
      financialIntent.wantsTotal &&
      financialIntent.category
    ) {
      answer = buildCategoryTotalAnswer(
        ctx,
        financialIntent.category
      );
} else if (isCashForecastQuestion) {
  answer = buildCashForecastAnswer(ctx);

} else if (isPaymentPriorityQuestion) {
  answer = buildPaymentPriorityAnswer(ctx);

} else if (isOpenSupplierRankingQuestion) {
  answer = buildOpenSupplierRankingAnswer(ctx);

} else if (isSupplierPayableQuestion) {
  answer = buildSupplierPayableAnswer(
    ctx,
    supplierPayableName
  );

} else if (isPayablesDueDateQuestion) {
  answer = buildPayablesDueDateAnswer(
    ctx,
    payableDuePeriod
  ); 
    } else if (
      financialIntent.wantsTotal &&
      financialIntent.supplier
    ) {
      answer = buildSupplierTotalAnswer(
        ctx,
        financialIntent.supplier
      );
    } else if (
      isComparisonQuestion &&
      (
        lowerQuestion.includes('ticket') ||
        lowerQuestion.includes('médio') ||
        lowerQuestion.includes('medio') ||
        lowerQuestion.includes('comanda')
      )
    ) {
      answer = buildTicketComparisonAnswer(ctx, previousCtx);
    } else if (isComparisonQuestion) {
      answer = buildComparisonAnswer(ctx, previousCtx);
    } else if (isRelativeQuestion) {
      answer = buildRelativePeriodAnswer(ctx);
    } else if (isSupplierImpactQuestion) {
      answer = buildSupplierImpactAnswer(ctx);
    } else if (isTopExpensesQuestion) {
      answer = buildTopExpensesAnswer(ctx);
    } else if (
      lowerQuestion.includes('ticket') ||
      lowerQuestion.includes('médio') ||
      lowerQuestion.includes('medio') ||
      lowerQuestion.includes('comanda')
    ) {
      answer = buildTicketAnswer(ctx);
    } else if (isAccountsPayableQuestion) {
      answer = `
Contas a pagar pendentes/vencidas em ${ctx.periodLabel}:

Total: ${formatCurrency(ctx.pendingPayable)}

Minha leitura:
Esse valor representa compromissos financeiros em aberto no sistema. Ele deve ser acompanhado junto com o saldo de caixa, entradas previstas e prioridades de pagamento.
      `.trim();
    } else if (isSuggestionQuestion) {
      answer = `
Sugestões práticas para aumentar o ticket médio:

1. Combo bebida + energético + gelo.
2. Kit fim de semana com cerveja + gelo + carvão.
3. Copão + energético adicional.
4. Oferta “complete seu pedido” no delivery.
5. Combo de conveniência: bebida + gelo + petisco.

Minha sugestão inicial:
Comece com combos simples, fáceis de entender e com produtos de boa saída.
      `.trim();
   } else if (isDailyBriefing) {
  answer = buildDailyBriefingAnswer(ctx);

} else {
  const inventoryIntentAnswer =
    buildInventoryIntentAnswer(question, ctx);

  if (inventoryIntentAnswer) {
    answer = inventoryIntentAnswer;

  } else if (
    lowerQuestion.includes('fluxo') ||
    lowerQuestion.includes('caixa')
  ) {
    answer = buildFlowAnswer(ctx);

  } else if ( 
      lowerQuestion.includes('despesa') ||
      lowerQuestion.includes('reduzir') ||
      lowerQuestion.includes('custo') ||
      lowerQuestion.includes('gasto')
    ) {
      answer = buildExpenseAnswer(ctx);
    } else if (
  lowerQuestion.includes('estoque') ||
  lowerQuestion.includes('mercadoria') ||
  lowerQuestion.includes('compra')
) {
  const inventoryIntentAnswer =
    buildInventoryIntentAnswer(question, ctx);

  answer =
    inventoryIntentAnswer ||
    buildInventoryAnswer(ctx);
    } else if (
      lowerQuestion.includes('operação') ||
      lowerQuestion.includes('operacao') ||
      lowerQuestion.includes('atenção') ||
      lowerQuestion.includes('atencao') ||
      lowerQuestion.includes('ponto')
    ) {
      answer = buildOperationAnswer(ctx);
    } else if (educationalAnswer) {
      answer = educationalAnswer;
    } else if (knowledgeBaseAnswer) {
      answer = knowledgeBaseAnswer;
    } else {
      answer = `
Entendi sua pergunta: "${question}".

Analisei o período ${ctx.periodLabel} em modo leitura segura.

Resumo rápido:
Entradas: ${formatCurrency(ctx.totalIncome)}
Saídas: ${formatCurrency(ctx.totalExpenses)}
Saldo realizado: ${formatCurrency(ctx.balance)}
Contas a pagar pendentes/vencidas: ${formatCurrency(ctx.pendingPayable)}
Ticket médio: ${formatCurrency(ctx.managementReport?.averageTicket || 0)}
Estoque estimado: ${formatCurrency(getInventoryEstimatedPosition(ctx))}

Insights automáticos identificados:
${
  analyticalInsights.length > 0
    ? analyticalInsights.map((i) => `• ${i}`).join('\n')
    : 'Nenhum insight crítico identificado no comparativo atual.'
}

Tendências operacionais:
${
  operationalTrends.length > 0
    ? operationalTrends.map((i) => `• ${i}`).join('\n')
    : 'Ainda não identifiquei tendência operacional relevante no comparativo atual.'
}

Prioridades operacionais:
${
  operationalPriorities.length > 0
    ? operationalPriorities
        .map((item, index) => `${index + 1}. ${item.message}`)
        .join('\n')
    : 'Nenhuma prioridade crítica identificada no período atual.'
}

Alertas automáticos:
${
  operationalAlerts.length > 0
    ? operationalAlerts
        .map(
          (alert) =>
            `⚠️ ${alert.message}`
        )
        .join('\n')
    : 'Nenhum alerta operacional relevante identificado.'
}

Você pode perguntar de forma mais específica, por exemplo:
“Como estava meu fluxo em abril de 2026?”
“Quais despesas pesaram em maio?”
“Como melhorar o ticket médio?”
“Como foi a semana passada?”
      `.trim();
    }
}
   updateExecutiveContext({
  intent: advancedIntent,
  topic:
    isStrategicMemoryQuestion
      ? 'memoria_estrategica'
      : isHistoricalTrendQuestion
        ? 'tendencias_historicas'
        : isCEOQuestion
          ? 'modo_ceo'
          : isRecoveryPlanQuestion
            ? 'plano_recuperacao'
            : isExecutiveAdviceQuestion
              ? 'decisao_executiva'
              : isAlertQuestion
                ? 'alertas'
                : lowerQuestion.includes('fluxo') || lowerQuestion.includes('caixa')
                  ? 'fluxo_caixa'
                  : 'geral',
  periodLabel: ctx.periodLabel,
  summary: answer.slice(0, 500),
  recommendedNextStep:
    'Continue a análise pelo ponto mais crítico identificado na resposta anterior.',
  lastAnswerType:
    isStrategicMemoryQuestion
      ? 'strategic_memory'
      : isHistoricalTrendQuestion
        ? 'historical_trend'
        : isCEOQuestion
          ? 'ceo'
          : isRecoveryPlanQuestion
            ? 'recovery_plan'
            : 'general',
});

    return res.json({
  answer,
  context: {
    month: ctx.month,
    year: ctx.year,
    totalIncome: ctx.totalIncome,
    totalExpenses: ctx.totalExpenses,
    balance: ctx.balance,
    pendingPayable: ctx.pendingPayable,
    pendingReceivable: ctx.pendingReceivable,
    averageTicket:
      ctx.managementReport?.averageTicket || 0,

    inventoryPosition:
      getInventoryEstimatedPosition(ctx),

    inventoryStockBalance:
      getInventoryStockBalance(ctx),
  },
});
  } catch (error) {
    console.error('Erro IA Bebcom:', error);

    return res.status(500).json({
      error: 'Erro ao consultar IA Bebcom.',
    });
  }
};

module.exports = {
  askIABebcom,
};
