const Entry = require('../models/Entry');
const dreService = require('../services/dreService');
const { getCategoryDefinition } = require('../constants/categories');
const creditCardService = require('../services/creditCardService');



const normalizeEntryPayload = (data) => {
    const allowedFields = [
        'type',
        'date',
        'description',
        'amount',
        'category',
        'channel',
        'costCenter',
        'paymentMethod',
        'notes',
    ];

    const payload = {};

    for (const field of allowedFields) {
        if (
            Object.prototype.hasOwnProperty.call(
                data,
                field
            )
        ) {
            payload[field] = data[field];
        }
    }

    if (payload.type === 'income') {
        payload.costCenter = '';
    }

    if (payload.type === 'expense') {
        payload.channel = '';
    }

    return payload;
};

// @desc    Create entry
// @route   POST /api/entries
const createEntry = async (req, res) => {
  try {
    const monthClosed = await dreService.isMonthClosed(req.body.date);

    if (monthClosed) {
      return res.status(400).json({
        error: 'Este mês está fechado e não aceita novos lançamentos.',
      });
    }

      const payload = normalizeEntryPayload(req.body);

      const categoryDefinition = getCategoryDefinition(
          payload.type,
          payload.category
      );


      if (!categoryDefinition) {
          return res.status(400).json({
              error: 'Categoria inválida para o tipo de lançamento.',
          });
      }

      if (payload.category === 'pagamento_fatura_cartao') {
          return res.status(400).json({
              error: 'O pagamento de faturas deve ser realizado pelo módulo de contas a pagar.',
          });
      }

      payload.dreGroup = categoryDefinition.dreGroup;


      const isCreditCardExpense =
          payload.type === 'expense' &&
          payload.paymentMethod === 'credito';

      const {
          creditCard: creditCardId,
          totalInstallments = 1,
          manualFirstDueDate = null,
      } = req.body;

      if (isCreditCardExpense) {
          if (
              typeof creditCardId !== 'string' ||
              !/^[a-fA-F0-9]{24}$/.test(creditCardId)
          ) {
              return res.status(400).json({
                  error: 'Selecione um cartão de crédito válido.',
              });
          }

          if (
              !Number.isInteger(totalInstallments) ||
              totalInstallments < 1 ||
              totalInstallments > 120
          ) {
              return res.status(400).json({
                  error: 'Quantidade de parcelas inválida.',
              });
          }
      }


      if (isCreditCardExpense) {
          const entry = await Entry.db.transaction(
              async (session) => {
                  const [sourceEntry] = await Entry.create(
                      [
                          {
                              ...payload,
                              creditCard: creditCardId,
                              affectsCashFlow: false,
                              creditCardInvoicesGenerated: false,
                              createdBy: req.user._id,
                          },
                      ],
                      { session }
                  );

                  await creditCardService.generateCreditCardInvoices(
                      sourceEntry._id,
                      creditCardId,
                      totalInstallments,
                      req.user._id,
                      session,
                      manualFirstDueDate
                  );

                  return await Entry.findById(
                      sourceEntry._id
                  ).session(session);
              }
          );

          return res.status(201).json(entry);
      }

      const entry = await Entry.create({
          ...payload,
          createdBy: req.user._id,
      });

      return res.status(201).json(entry);



    } catch (error) {
        if (
            error instanceof creditCardService.CreditCardBusinessError &&
            [400, 409].includes(error.statusCode)
        ) {
            return res.status(error.statusCode).json({
                error: error.message,
            });
        }

        if (
            error.name === 'ValidationError' ||
            error.name === 'CastError'
        ) {
            return res.status(400).json({
                error: error.message,
            });
        }

        console.error('Erro ao criar lançamento:', error);

        return res.status(500).json({
            error: 'Não foi possível concluir o cadastro do lançamento.',
        });
    }


};

// @desc    Get all entries with filters
// @route   GET /api/entries
const getEntries = async (req, res) => {
  try {
    const {
  description,
  startDate,
  endDate,
  type,
  category,
  channel,
  costCenter,
  paymentMethod,
} = req.query;

    const query = { deleted: false };

    if (startDate || endDate) {
      query.date = {};

      if (startDate) {
        query.date.$gte = new Date(startDate);
      }

      if (endDate) {
        const end = new Date(endDate);
        end.setUTCHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    if (type) query.type = type;
    if (category) query.category = category;
    if (channel) query.channel = channel;
    if (costCenter) query.costCenter = costCenter;
    if (paymentMethod) query.paymentMethod = paymentMethod;
    if (description) {
  query.description = {
    $regex: description,
    $options: 'i',
  };
}

    const entries = await Entry.find(query)
      .sort({ date: -1 })
      .populate('createdBy', 'name');

    res.json(entries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get single entry
// @route   GET /api/entries/:id
const getEntry = async (req, res) => {
  try {
    const entry = await Entry.findById(req.params.id).populate('createdBy', 'name');

    if (!entry || entry.deleted) {
      return res.status(404).json({ error: 'Lançamento não encontrado' });
    }

    res.json(entry);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Update entry
// @route   PUT /api/entries/:id
const updateEntry = async (req, res) => {
  try {
    const entry = await Entry.findById(req.params.id);

    if (!entry || entry.deleted) {
      return res.status(404).json({ error: 'Lançamento não encontrado' });
      }

      if (
          entry.creditCardInvoicesGenerated === true ||
          entry.creditCard ||
          entry.affectsCashFlow === false
      ) {
          return res.status(400).json({
              error: 'Este lançamento possui controle financeiro vinculado ao módulo de cartões e não pode ser editado diretamente.',
          });
      }

    const originalMonthClosed = await dreService.isMonthClosed(entry.date);

    if (originalMonthClosed) {
      return res.status(400).json({
        error: 'Este mês está fechado e não pode ser alterado.',
      });
    }

    if (req.body.date) {
      const newMonthClosed = await dreService.isMonthClosed(req.body.date);

      if (newMonthClosed) {
        return res.status(400).json({
          error: 'Não é possível mover lançamento para um mês fechado.',
        });
      }
    }

      const { createdBy, deleted, deletedAt, _id, ...rawSafeData } = req.body;

      const safeData = normalizeEntryPayload({
          ...rawSafeData,
          type: rawSafeData.type ?? entry.type,
          category: rawSafeData.category ?? entry.category,
      });

      const effectiveType = safeData.type;
      const effectiveCategory = safeData.category;


      const effectivePaymentMethod =
          safeData.paymentMethod === undefined
              ? entry.paymentMethod
              : safeData.paymentMethod;

      const wasCreditCardExpense =
          entry.type === 'expense' &&
          entry.paymentMethod === 'credito';

      const willBeCreditCardExpense =
          effectiveType === 'expense' &&
          effectivePaymentMethod === 'credito';

      if (
          willBeCreditCardExpense &&
          !wasCreditCardExpense
      ) {
          return res.status(400).json({
              error: 'Não é permitido converter um lançamento convencional em uma compra no cartão de crédito pela edição. Utilize o cadastro de compras no cartão.',
          });
      }


      if (
          entry.category === 'pagamento_fatura_cartao' ||
          effectiveCategory === 'pagamento_fatura_cartao'
      ) {
          return res.status(400).json({
              error: 'Os lançamentos de pagamento de faturas são gerenciados pelo módulo de contas a pagar.',
          });
      }

      const effectiveChannel =
          safeData.channel === undefined
              ? entry.channel
              : safeData.channel;

      const effectiveCostCenter =
          safeData.costCenter === undefined
              ? entry.costCenter
              : safeData.costCenter;

      if (effectiveType === 'income' && !effectiveChannel) {
          return res.status(400).json({
              error: 'Canal de venda é obrigatório para entradas.',
          });
      }

      if (effectiveType === 'expense' && !effectiveCostCenter) {
          return res.status(400).json({
              error: 'Centro de custo é obrigatório para saídas.',
          });
      }

      const classificationChanged =
          effectiveType !== entry.type ||
          effectiveCategory !== entry.category;

      if (classificationChanged) {
          const categoryDefinition = getCategoryDefinition(
              effectiveType,
              effectiveCategory
          );

          if (!categoryDefinition) {
              return res.status(400).json({
                  error: 'Categoria inválida para o tipo de lançamento.',
              });
          }

          safeData.dreGroup = categoryDefinition.dreGroup;
      } else {
          safeData.dreGroup = entry.dreGroup;
      }

      safeData.categoryNormalized = String(effectiveCategory || '')
          .toLowerCase()
          .trim();

      const updated = await Entry.findByIdAndUpdate(
      req.params.id,
      safeData,
      { new: true, runValidators: true }
    );

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Delete entry (soft delete)
// @route   DELETE /api/entries/:id
const deleteEntry = async (req, res) => {
  try {
    const entry = await Entry.findById(req.params.id);

    if (!entry || entry.deleted) {
      return res.status(404).json({ error: 'Lançamento não encontrado' });
      }

      if (entry.category === 'pagamento_fatura_cartao') {
          return res.status(400).json({
              error: 'Não é permitido excluir lançamentos de pagamento de faturas pelo módulo de lançamentos.',
          });
      }


      if (
          entry.creditCardInvoicesGenerated === true ||
          entry.creditCard ||
          entry.affectsCashFlow === false
      ) {
          return res.status(400).json({
              error: 'Este lançamento possui controle financeiro vinculado ao módulo de cartões e não pode ser excluído diretamente.',
          });
      }

    const monthClosed = await dreService.isMonthClosed(entry.date);

    if (monthClosed) {
      return res.status(400).json({
        error: 'Este mês está fechado e não pode ser removido.',
      });
    }

    entry.deleted = true;
    entry.deletedAt = Date.now();

    await entry.save();

    res.json({ message: 'Lançamento removido com sucesso' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  createEntry,
  getEntries,
  getEntry,
  updateEntry,
  deleteEntry,
};
