const Entry = require('../models/Entry');
const Account = require('../models/Account');
const MonthlyClosing = require('../models/MonthlyClosing');
const crypto = require('crypto');

const calculatePercentage = (value, base) => {
  if (!base || base === 0) return '0.00';
  return ((value / base) * 100).toFixed(2);
};

const hasEntriesInMonth = async (month, year) => {
    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = new Date(Date.UTC(year, month, 1));

  const count = await Entry.countDocuments({
      date: { $gte: startDate, $lt: endDate },
    deleted: false,
  });

  return count > 0;
};

const getMonthlyCreditCardInvoices = async (month, year) => {
    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = new Date(Date.UTC(year, month, 1));

    return Account.find({
        type: 'payable',
        category: 'pagamento_fatura_cartao',
        dueDate: { $gte: startDate, $lt: endDate },
        status: { $in: ['pending', 'overdue', 'paid'] },
        deleted: false,
    })
        .select('_id creditCard dueDate status amount invoiceItems')
        .lean();
};

const getMonthlyCreditCardSourceEntries = async (invoices) => {
    const sourceEntryIds = [
        ...new Set(
            invoices.flatMap((invoice) =>
                (invoice.invoiceItems || [])
                    .map((item) => item.sourceEntry)
                    .filter(Boolean)
                    .map((id) => String(id))
            )
        ),
    ];

    if (sourceEntryIds.length === 0) {
        return new Map();
    }

    const sourceEntries = await Entry.find({
        _id: { $in: sourceEntryIds },
        type: 'expense',
        paymentMethod: 'credito',
        affectsCashFlow: false,
        deleted: false,
    })
        .select(
            '_id description category dreGroup costCenter amount date creditCard'
        )
        .lean();

    return new Map(
        sourceEntries.map((entry) => [
            String(entry._id),
            entry,
        ])
    );
};

const getMonthlyCreditCardInstallments = async (month, year) => {
    const invoices = await getMonthlyCreditCardInvoices(month, year);

    const sourceEntries =
        await getMonthlyCreditCardSourceEntries(invoices);

    const installments = [];
    const processedInstallments = new Set();

    for (const invoice of invoices) {
        if (
            !Array.isArray(invoice.invoiceItems) ||
            invoice.invoiceItems.length === 0
        ) {
            throw new Error(
                `Fatura sem parcelas: ${invoice._id}`
            );
        }

        let invoiceTotalCents = 0;

        for (const item of invoice.invoiceItems) {
            const sourceEntryId = String(item.sourceEntry);
            const sourceEntry = sourceEntries.get(sourceEntryId);

            if (
                !sourceEntry ||
                !invoice.creditCard ||
                !sourceEntry.creditCard ||
                String(sourceEntry.creditCard) !==
                String(invoice.creditCard)
            ) {
                throw new Error(
                    `Vínculo inválido na fatura ${invoice._id}`
                );
            }

            const installmentNumber = item.installmentNumber;
            const totalInstallments = item.totalInstallments;
            const amount = item.amount;

            if (
                !Number.isInteger(installmentNumber) ||
                !Number.isInteger(totalInstallments) ||
                installmentNumber < 1 ||
                totalInstallments < 1 ||
                totalInstallments > 120 ||
                installmentNumber > totalInstallments ||
                !Number.isFinite(amount) ||
                amount <= 0 ||
                amount !== Math.round(amount * 100) / 100
            ) {
                throw new Error(
                    `Parcela inválida na fatura ${invoice._id}`
                );
            }

            const installmentKey =
                `${sourceEntryId}:${installmentNumber}`;

            if (processedInstallments.has(installmentKey)) {
                throw new Error(
                    `Parcela duplicada: ${installmentKey}`
                );
            }

            processedInstallments.add(installmentKey);

            invoiceTotalCents += Math.round(amount * 100);

            installments.push({
                _id: installmentKey,
                sourceEntry: sourceEntryId,
                invoiceId: invoice._id,
                creditCard: invoice.creditCard,
                type: 'expense',
                description: sourceEntry.description,
                category: sourceEntry.category,
                dreGroup: sourceEntry.dreGroup,
                costCenter: sourceEntry.costCenter,
                amount,
                date: invoice.dueDate,
                purchaseDate: sourceEntry.date,
                purchaseAmount: sourceEntry.amount,
                installmentNumber,
                totalInstallments,
                invoiceStatus: invoice.status,
                paymentMethod: 'credito',
                affectsCashFlow: false,
                origemDados: 'parcela_cartao',
            });
        }

        if (
            !Number.isFinite(invoice.amount) ||
            invoiceTotalCents !== Math.round(invoice.amount * 100)
        ) {
            throw new Error(
                `Divergência no total da fatura ${invoice._id}`
            );
        }
    }

    return installments;
};

const getMonthlyManagerialEntries = async (month, year) => {
    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = new Date(Date.UTC(year, month, 1));

    const entries = await Entry.find({
        date: { $gte: startDate, $lt: endDate },
        deleted: false,
    }).lean();

    const installments =
        await getMonthlyCreditCardInstallments(month, year);

    const managerialEntries = entries.filter((entry) => {
        const isCreditCardPurchase =
            entry.type === 'expense' &&
            entry.paymentMethod === 'credito' &&
            entry.affectsCashFlow === false &&
            Boolean(entry.creditCard);

        if (
            isCreditCardPurchase &&
            entry.creditCardInvoicesGenerated !== true
        ) {
            throw new Error(
                `Compra no cartão sem geração confirmada de parcelas: ${entry._id}`
            );
        }

        return !isCreditCardPurchase;
    });

    return [
        ...managerialEntries,
        ...installments,
    ];
};

const calculateDRE = async (month, year) => {
    const closing = await MonthlyClosing.findOne({
        month,
        year,
        closed: true,
    });

    const snapshotDRE = closing?.snapshotDRE;

    const possuiSnapshotDREValido =
        snapshotDRE &&
        typeof snapshotDRE === 'object' &&
        !Array.isArray(snapshotDRE) &&
        Object.keys(snapshotDRE).length > 0 &&
        Number.isFinite(snapshotDRE.receitaBruta) &&
        Number.isFinite(snapshotDRE.receitaLiquida) &&
        Number.isFinite(snapshotDRE.lucroLiquido);

    if (possuiSnapshotDREValido) {
        return {
            ...snapshotDRE,
            closed: true,
            origemDados: 'snapshot_fechamento',
        };
    }

    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = new Date(Date.UTC(year, month, 1));

  const entries = await Entry.find({
      date: { $gte: startDate, $lt: endDate },
    deleted: false,
  });

    return buildDREFromEntries(month, year, entries, closing);
};

const buildDREFromEntries = (month, year, entries, closing = null) => {
    const dre = {
    month,
    year,
    receitaBruta: 0,
    deducoes: 0,
    receitaLiquida: 0,
    cmv: 0,
    lucroBruto: 0,
    despesasOperacionais: 0,
    resultadoOperacional: 0,
    despesasFinanceiras: 0,
    outrasReceitas: 0,
    outrasDespesas: 0,
      totalDespesas: 0,
      lucroLiquido: 0,
      movimentacoesFinanceiras: {
          entradas: 0,
          saidas: 0,
          saldo: 0,
      },
      closed: Boolean(closing),
      origemDados: closing
          ? 'recalculado_sem_snapshot'
          : 'calculo_atual',
      hasEntries: entries.length > 0,
      details: {
      receitaBrutaItems: [],
      deducoesItems: [],
      cmvItems: [],
      despesasOperacionaisItems: [],
      despesasFinanceirasItems: [],
      outrasReceitasItems: [],
      outrasDespesasItems: [],
      movimentacoesFinanceirasItems: [],
      },
  };

  entries.forEach((entry) => {
    const value = Math.abs(Number(entry.amount || 0));

    switch (entry.dreGroup) {
      case 'receita_bruta':
        dre.receitaBruta += value;
        dre.details.receitaBrutaItems.push(entry);
        break;

      case 'deducoes':
        dre.deducoes += value;
        dre.details.deducoesItems.push(entry);
        break;

      case 'cmv':
        dre.cmv += value;
        dre.details.cmvItems.push(entry);
        break;

      case 'despesas_operacionais':
        dre.despesasOperacionais += value;
        dre.details.despesasOperacionaisItems.push(entry);
        break;

      case 'despesas_financeiras':
        dre.despesasFinanceiras += value;
        dre.details.despesasFinanceirasItems.push(entry);
        break;

      case 'outras_receitas':
        dre.outrasReceitas += value;
        dre.details.outrasReceitasItems.push(entry);
        break;

        case 'outras_despesas':
            dre.outrasDespesas += value;
            dre.details.outrasDespesasItems.push(entry);
            break;

        case 'movimentacoes_financeiras':
            if (entry.type === 'income') {
                dre.movimentacoesFinanceiras.entradas += value;
                dre.details.movimentacoesFinanceirasItems.push(entry);
            } else if (entry.type === 'expense') {
                dre.movimentacoesFinanceiras.saidas += value;
                dre.details.movimentacoesFinanceirasItems.push(entry);
            }
            break;

        default:
            break;    }
  });

    dre.movimentacoesFinanceiras.saldo =
        dre.movimentacoesFinanceiras.entradas -
        dre.movimentacoesFinanceiras.saidas;

    dre.receitaLiquida = Number(dre.receitaBruta || 0) - Number(dre.deducoes || 0);

  dre.totalDespesas =
    Number(dre.deducoes || 0) +
    Number(dre.cmv || 0) +
    Number(dre.despesasOperacionais || 0) +
    Number(dre.despesasFinanceiras || 0) +
    Number(dre.outrasDespesas || 0);

  dre.lucroBruto =
    Number(dre.receitaLiquida || 0) -
    Number(dre.cmv || 0);

  dre.resultadoOperacional =
    Number(dre.lucroBruto || 0) -
    Number(dre.despesasOperacionais || 0);

  dre.lucroLiquido =
    Number(dre.resultadoOperacional || 0) -
    Number(dre.despesasFinanceiras || 0) +
    Number(dre.outrasReceitas || 0) -
    Number(dre.outrasDespesas || 0);

  dre.percentuais = {
  margemBruta: calculatePercentage(dre.lucroBruto, dre.receitaLiquida),

  margemOperacional: calculatePercentage(
    dre.resultadoOperacional,
    dre.receitaLiquida
  ),

  margemLiquida: calculatePercentage(
    dre.lucroLiquido,
    dre.receitaLiquida
  ),

  cmvPercent: calculatePercentage(
    dre.cmv,
    dre.receitaLiquida
  ),

  despesasOperacionaisPercent: calculatePercentage(
    dre.despesasOperacionais,
    dre.receitaLiquida
  ),

  despesasPercent: calculatePercentage(
    dre.totalDespesas,
    dre.receitaLiquida
  ),
};

  return dre;
};

const calculateManagerialDRE = async (month, year) => {
    const entries = await getMonthlyManagerialEntries(month, year);

    const calculationEntries = entries.filter((entry) => {
        if (entry.dreGroup === 'movimentacoes_financeiras') {
            return entry.affectsCashFlow !== false;
        }

        return true;
    });

    const dre = buildDREFromEntries(
        month,
        year,
        calculationEntries
    );

    return {
        ...dre,
        origemDados: 'calculo_gerencial_atual',
        metodologia: 'parcelas_por_vencimento',
    };
};

const saveMonthlyClosing = async (month, year, dre, userId, auditInfo = {}) => {
  const existing = await MonthlyClosing.findOne({ month, year });

  if (existing && existing.closed) {
    throw new Error('Este mês já está fechado');
  }


  const topExpenses = await getTopExpenseCategories(month, year, false, 10);
  const categoriesSnapshot = buildCategoriesSnapshot(dre);
  const closedAt = new Date();

  const auditPayload = {
    month,
    year,
    closedAt: closedAt.toISOString(),
    closedBy: userId.toString(),
    receitaBruta: dre.receitaBruta,
    deducoes: dre.deducoes,
    receitaLiquida: dre.receitaLiquida,
    cmv: dre.cmv,
    lucroBruto: dre.lucroBruto,
    despesasOperacionais: dre.despesasOperacionais,
    resultadoOperacional: dre.resultadoOperacional,
    despesasFinanceiras: dre.despesasFinanceiras,
    outrasReceitas: dre.outrasReceitas,
    outrasDespesas: dre.outrasDespesas,
    totalDespesas: dre.totalDespesas,
    lucroLiquido: dre.lucroLiquido,
    movimentacoesFinanceiras: dre.movimentacoesFinanceiras,
    percentuais: dre.percentuais,
    categoriesSnapshot,
    topExpenses,
  };

  const auditHash = buildAuditHash(auditPayload);
  const { nextMonth, nextYear } = getNextMonthYear(month, year);

  const closing = await MonthlyClosing.findOneAndUpdate(
    { month, year },
    {
      month,
      year,

      receitaBruta: dre.receitaBruta,
      deducoes: dre.deducoes,
      receitaLiquida: dre.receitaLiquida,
      cmv: dre.cmv,
      lucroBruto: dre.lucroBruto,
      despesasOperacionais: dre.despesasOperacionais,
      resultadoOperacional: dre.resultadoOperacional,
      despesasFinanceiras: dre.despesasFinanceiras,
      outrasReceitas: dre.outrasReceitas,
      outrasDespesas: dre.outrasDespesas,
      totalDespesas: dre.totalDespesas,
      lucroLiquido: dre.lucroLiquido,
      movimentacoesFinanceiras: dre.movimentacoesFinanceiras,

        snapshotDRE: dre,
        indicators: dre.percentuais,
        categoriesSnapshot,
        topExpensesSnapshot: topExpenses,

      closed: true,
      closedAt,
      closedBy: userId,

      auditHash,
      auditPayload,
      ipAddress: auditInfo.ipAddress || null,
      userAgent: auditInfo.userAgent || null,

      nextMonthOpeningBalance: dre.lucroLiquido,

        $push: {
            versions: {
                calculatedAt: closedAt,
                auditHash,
                values: {
                    receitaBruta: dre.receitaBruta,
                    receitaLiquida: dre.receitaLiquida,
                    lucroBruto: dre.lucroBruto,
                    lucroLiquido: dre.lucroLiquido,
                    movimentacoesFinanceiras: dre.movimentacoesFinanceiras,
                },
            },
        },
    },
    { upsert: true, new: true }
  );

  const nextClosing = await MonthlyClosing.findOne({
    month: nextMonth,
    year: nextYear,
  });

  if (!nextClosing || !nextClosing.closed) {
    await MonthlyClosing.findOneAndUpdate(
      { month: nextMonth, year: nextYear },
      {
        month: nextMonth,
        year: nextYear,
        openingBalance: dre.lucroLiquido,
      },
      { upsert: true, new: true }
    );
  }

  return closing;
};


const getTopExpenseCategories = async (month, year, incluirOrigem = false, limite = 5) => {
    const limiteValidado =
        Number.isInteger(limite) && limite >= 1 && limite <= 10
            ? limite
            : 5;

    const closing = await MonthlyClosing.findOne({

        month,
        year,
        closed: true,
    });


    if (
        closing?.snapshotDRE &&
        Array.isArray(closing.topExpensesSnapshot) &&
        closing.topExpensesSnapshot.length > 0
    ) {
        const ranking = closing.topExpensesSnapshot.slice(0, limiteValidado);


        return incluirOrigem
            ? {
                ranking,
                origemDados: 'snapshot_fechamento',
                limiteSolicitado: limiteValidado,
                quantidadeDisponivel: closing.topExpensesSnapshot.length,
                limiteHistorico: ranking.length < limiteValidado,
            }
            : ranking;

    }



    if (
        closing?.snapshotDRE &&
        Array.isArray(closing.auditPayload?.topExpenses)
    ) {
        const ranking = closing.auditPayload.topExpenses.slice(0, limiteValidado);


        return incluirOrigem
            ? {
                ranking,
                origemDados: 'registro_auditoria',
                limiteSolicitado: limiteValidado,
                quantidadeDisponivel: closing.auditPayload.topExpenses.length,
                limiteHistorico: ranking.length < limiteValidado,
            }
            : ranking;

    }


    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = new Date(Date.UTC(year, month, 1));

    const expenses = await Entry.aggregate([
        {
            $match: {
                date: { $gte: startDate, $lt: endDate },
                type: 'expense',

                dreGroup: {
                    $in: [
                        'deducoes',
                        'cmv',
                        'despesas_operacionais',
                        'despesas_financeiras',
                        'outras_despesas',
                    ],
                },

                deleted: false,
            },
        },
    {
      $group: {
        _id: '$category',
        total: { $sum: { $abs: '$amount' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { total: -1 } },

    { $limit: limiteValidado },

  ]);


    return incluirOrigem
        ? {
            ranking: expenses,
            origemDados: closing
                ? 'recalculado_sem_ranking'
                : 'calculo_atual',
            limiteSolicitado: limiteValidado,
            quantidadeDisponivel: expenses.length,
            limiteHistorico: false,
        }
        : expenses;

};

const getQuickSummary = async (month, year) => {
  const dre = await calculateDRE(month, year);

  return {
    receita: dre.receitaLiquida,
    despesas: dre.totalDespesas,
    lucro: dre.lucroLiquido,
    margem: dre.percentuais.margemLiquida,
  };
};

const isMonthClosed = async (date) => {
  const entryDate = new Date(date);

    const month = entryDate.getUTCMonth() + 1;
    const year = entryDate.getUTCFullYear();

  const closing = await MonthlyClosing.findOne({
    month,
    year,
    closed: true,
  });

  return !!closing;
};

const sortObjectDeep = (obj) => {
  if (Array.isArray(obj)) {
    return obj.map(sortObjectDeep);
  }

  if (obj && typeof obj === 'object') {
    return Object.keys(obj)
      .sort()
      .reduce((acc, key) => {
        acc[key] = sortObjectDeep(obj[key]);
        return acc;
      }, {});
  }

  return obj;
};

const buildAuditHash = (payload) => {
  const normalizedPayload = sortObjectDeep(payload);
  const normalized = JSON.stringify(normalizedPayload);

  return crypto.createHash('sha256').update(normalized).digest('hex');
};

const getNextMonthYear = (month, year) => {
  if (month === 12) {
    return { nextMonth: 1, nextYear: year + 1 };
  }

  return { nextMonth: month + 1, nextYear: year };
};

const buildCategoriesSnapshot = (dre) => {
  return {
    receitaBruta: dre.details?.receitaBrutaItems?.map((item) => ({
      description: item.description,
      category: item.category,
      amount: Math.abs(Number(item.amount || 0)),
      date: item.date,
    })) || [],

    deducoes: dre.details?.deducoesItems?.map((item) => ({
      description: item.description,
      category: item.category,
      amount: Math.abs(Number(item.amount || 0)),
      date: item.date,
    })) || [],

    cmv: dre.details?.cmvItems?.map((item) => ({
      description: item.description,
      category: item.category,
      amount: Math.abs(Number(item.amount || 0)),
      date: item.date,
    })) || [],

    despesasOperacionais: dre.details?.despesasOperacionaisItems?.map((item) => ({
      description: item.description,
      category: item.category,
      amount: Math.abs(Number(item.amount || 0)),
      date: item.date,
    })) || [],

    despesasFinanceiras: dre.details?.despesasFinanceirasItems?.map((item) => ({
      description: item.description,
      category: item.category,
      amount: Math.abs(Number(item.amount || 0)),
      date: item.date,
    })) || [],

    outrasReceitas: dre.details?.outrasReceitasItems?.map((item) => ({
      description: item.description,
      category: item.category,
      amount: Math.abs(Number(item.amount || 0)),
      date: item.date,
    })) || [],

        outrasDespesas: dre.details?.outrasDespesasItems?.map((item) => ({
            description: item.description,
            category: item.category,
            amount: Math.abs(Number(item.amount || 0)),
            date: item.date,
        })) || [],

        movimentacoesFinanceiras: dre.details?.movimentacoesFinanceirasItems?.map((item) => ({
            description: item.description,
            category: item.category,
            type: item.type,
            amount: Math.abs(Number(item.amount || 0)),
            date: item.date instanceof Date ? item.date.toISOString() : item.date,
        })) || [],
    };
};

const aggregateManagerialExpenses = (items, field) => {
    const grouped = new Map();

    for (const item of items) {
        const key = item[field] || 'nao_informado';

        const current = grouped.get(key) || {
            _id: key,
            total: 0,
            count: 0,
        };

        current.total += Math.round(
            Math.abs(Number(item.amount || 0)) * 100
        );

        current.count += 1;

        grouped.set(key, current);
    }

    return [...grouped.values()]
        .map((item) => ({
            ...item,
            total: item.total / 100,
        }))
        .sort((a, b) => b.total - a.total);
};

const calculateAnnualDRE = async (
    year,
    metodologia = 'competencia'
) => {
    const months = [];
    const processedAnnualInstallments = new Set();
    const annualManagerialExpenseItems = [];

    const coberturaMovimentacoesFinanceiras = {
        mesesComDados: [],
        mesesSemDados: [],
    };

    const annual = {
    year,
    receitaBruta: 0,
    deducoes: 0,
    receitaLiquida: 0,
    cmv: 0,
    lucroBruto: 0,
    despesasOperacionais: 0,
    resultadoOperacional: 0,
    despesasFinanceiras: 0,
    outrasReceitas: 0,
    outrasDespesas: 0,
      totalDespesas: 0,
      lucroLiquido: 0,
      emprestimos: 0,
      movimentacoesFinanceiras: {
          entradas: 0,
          saidas: 0,
          saldo: 0,
      },
  };

  for (let month = 1; month <= 12; month++) {
      const dre = metodologia === 'gerencial'
          ? await calculateManagerialDRE(month, year)
          : await calculateDRE(month, year);

      if (metodologia === 'gerencial') {
          const monthlyItems = Object.values(
              dre.details || {}
          ).flat();

          const monthlyExpenseItems = [
              ...(dre.details?.deducoesItems || []),
              ...(dre.details?.cmvItems || []),
              ...(dre.details?.despesasOperacionaisItems || []),
              ...(dre.details?.despesasFinanceirasItems || []),
              ...(dre.details?.outrasDespesasItems || []),
          ].filter((item) => item.type === 'expense');

          annualManagerialExpenseItems.push(
              ...monthlyExpenseItems
          );

          for (const item of monthlyItems) {
              if (item.origemDados !== 'parcela_cartao') {
                  continue;
              }

              const installmentKey = String(item._id);

              if (processedAnnualInstallments.has(installmentKey)) {
                  throw new Error(
                      `Parcela duplicada no exercício ${year}: ${installmentKey}`
                  );
              }

              processedAnnualInstallments.add(installmentKey);
          }
      }

    months.push({
      month,
      receitaBruta: dre.receitaBruta,
      receitaLiquida: dre.receitaLiquida,
      cmv: dre.cmv,
      lucroBruto: dre.lucroBruto,
      despesasOperacionais: dre.despesasOperacionais,
      resultadoOperacional: dre.resultadoOperacional,
      despesasFinanceiras: dre.despesasFinanceiras,
      outrasReceitas: dre.outrasReceitas,
      outrasDespesas: dre.outrasDespesas,
      totalDespesas: dre.totalDespesas,
      lucroLiquido: dre.lucroLiquido,
      movimentacoesFinanceiras: dre.movimentacoesFinanceiras,
      margemLiquida: dre.percentuais?.margemLiquida || '0.00',
      hasEntries: dre.hasEntries,
      closed: dre.closed,
      origemDados: dre.origemDados,
    });

    annual.receitaBruta += dre.receitaBruta;
    annual.deducoes += dre.deducoes;
    annual.receitaLiquida += dre.receitaLiquida;
    annual.cmv += dre.cmv;
    annual.lucroBruto += dre.lucroBruto;
    annual.despesasOperacionais += dre.despesasOperacionais;
    annual.resultadoOperacional += dre.resultadoOperacional;
    annual.despesasFinanceiras += dre.despesasFinanceiras;
    annual.outrasReceitas += dre.outrasReceitas;
      annual.outrasDespesas += dre.outrasDespesas;
      annual.totalDespesas += dre.totalDespesas;
      annual.lucroLiquido += dre.lucroLiquido;

      if (
          dre.hasEntries === true &&
          Number.isFinite(dre.movimentacoesFinanceiras?.entradas) &&
          Number.isFinite(dre.movimentacoesFinanceiras?.saidas) &&
          Number.isFinite(dre.movimentacoesFinanceiras?.saldo) &&
          dre.movimentacoesFinanceiras.entradas >= 0 &&
          dre.movimentacoesFinanceiras.saidas >= 0 &&
          Math.round(dre.movimentacoesFinanceiras.entradas * 100) -
          Math.round(dre.movimentacoesFinanceiras.saidas * 100) ===
          Math.round(dre.movimentacoesFinanceiras.saldo * 100)
      ) {
          coberturaMovimentacoesFinanceiras.mesesComDados.push(month);

          annual.movimentacoesFinanceiras.entradas +=
              dre.movimentacoesFinanceiras.entradas;

          annual.movimentacoesFinanceiras.saidas +=
              dre.movimentacoesFinanceiras.saidas;
      } else {
          coberturaMovimentacoesFinanceiras.mesesSemDados.push(month);
      }
    }

    annual.movimentacoesFinanceiras.saldo =
        annual.movimentacoesFinanceiras.entradas -
        annual.movimentacoesFinanceiras.saidas;

    const startDate = new Date(Date.UTC(year, 0, 1));
    const endDate = new Date(Date.UTC(year + 1, 0, 1));

    const expensesByCategory =
        metodologia === 'gerencial'
            ? aggregateManagerialExpenses(
                annualManagerialExpenseItems,
                'category'
            )
            : await Entry.aggregate([
                {
                    $match: {
                        date: { $gte: startDate, $lt: endDate },
                        type: 'expense',
                        dreGroup: { $ne: 'movimentacoes_financeiras' },
                        deleted: false,
                    },
                },
                {
                    $group: {
                        _id: '$category',
                        total: { $sum: { $abs: '$amount' } },
                        count: { $sum: 1 },
                    },
                },
                { $sort: { total: -1 } },
            ]);

    const expensesByCostCenter =
        metodologia === 'gerencial'
            ? aggregateManagerialExpenses(
                annualManagerialExpenseItems,
                'costCenter'
            )
            : await Entry.aggregate([
                {
                    $match: {
                        date: { $gte: startDate, $lt: endDate },
                        type: 'expense',
                        dreGroup: { $ne: 'movimentacoes_financeiras' },
                        deleted: false,
                    },
                },
                {
                    $group: {
                        _id: '$costCenter',
                        total: { $sum: { $abs: '$amount' } },
                        count: { $sum: 1 },
                    },
                },
                { $sort: { total: -1 } },
            ]);

  const emprestimos = await Entry.aggregate([
    {
      $match: {
            date: { $gte: startDate, $lt: endDate },
        type: 'expense',
            category: {
                $in: ['emprestimos', 'amortizacao_emprestimos'],
            },
        deleted: false,
      },
    },
    {
      $group: {
            _id: null,
        total: { $sum: { $abs: '$amount' } },
        count: { $sum: 1 },
      },
    },
  ]);

  annual.emprestimos = emprestimos[0]?.total || 0;

  const percentuais = {
    margemBruta: calculatePercentage(annual.lucroBruto, annual.receitaLiquida),
    margemOperacional: calculatePercentage(
      annual.resultadoOperacional,
      annual.receitaLiquida
    ),
    margemLiquida: calculatePercentage(annual.lucroLiquido, annual.receitaLiquida),
    cmvPercent: calculatePercentage(annual.cmv, annual.receitaLiquida),
    despesasOperacionaisPercent: calculatePercentage(
      annual.despesasOperacionais,
      annual.receitaLiquida
    ),
    despesasPercent: calculatePercentage(annual.totalDespesas, annual.receitaLiquida),
  };

  return {
    year,
    months,
    annualDRE: annual,
    percentuais,
      expensesByCategory,
      expensesByCostCenter,
      origemAgregacoesAnuais: {
          expensesByCategory:
              metodologia === 'gerencial'
                  ? 'calculo_gerencial_atual'
                  : 'lancamentos_atuais',
          expensesByCostCenter:
              metodologia === 'gerencial'
                  ? 'calculo_gerencial_atual'
                  : 'lancamentos_atuais',
          emprestimosPagosNoAno: 'lancamentos_atuais',
      },
      patrimonialPreview: {
          emprestimosPagosNoAno: annual.emprestimos,
          movimentacoesFinanceiras: annual.movimentacoesFinanceiras,
          coberturaMovimentacoesFinanceiras,
          observacao:
              'Indicador histórico de empréstimos preservado separadamente das movimentações financeiras. Os valores movimentados no período não representam necessariamente o saldo devedor dos empréstimos.',
      },
    totals: {
      receitaAnual: annual.receitaLiquida,
      lucroAnual: annual.lucroLiquido,
      despesasAnual: annual.totalDespesas,
      cmvAnual: annual.cmv,
      margemMedia: percentuais.margemLiquida,
    },
  };
};

module.exports = {
    calculateDRE,
    calculateManagerialDRE,
    calculateAnnualDRE,
    saveMonthlyClosing,
    getTopExpenseCategories,
    getQuickSummary,
    hasEntriesInMonth,
    isMonthClosed,
};
