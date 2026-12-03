
const CreditCard = require('../models/CreditCard');
const creditCardService = require('../services/creditCardService');


// Valida a integridade monetária do limite de crédito
const isValidCreditLimit = (creditLimit) => {
    if (
        typeof creditLimit !== 'number' ||
        !Number.isFinite(creditLimit) ||
        creditLimit < 0
    ) {
        return false;
    }

    const limitCents = Math.round(creditLimit * 100);

    return (
        Number.isSafeInteger(limitCents) &&
        creditLimit === limitCents / 100
    );
};


// @desc    Create credit card
// @route   POST /api/credit-cards
const createCreditCard = async (req, res) => {
    try {
        const {
            name,
            institution,
            creditLimit,
            closingDay,
            dueDay,
            notes,
        } = req.body;


        if (!isValidCreditLimit(creditLimit)) {
            return res.status(400).json({
                error: 'O limite de crédito deve ser um valor numérico não negativo, com no máximo duas casas decimais e dentro do intervalo monetário permitido.',
            });
        }


        const creditCard = await CreditCard.create({
            name,
            institution,
            creditLimit,
            closingDay,
            dueDay,
            notes,
            active: true,
            createdBy: req.user._id,
        });

        return res.status(201).json(creditCard);

    } catch (error) {
        console.error('Erro ao cadastrar cartão:', error);


        if (error.code === 11000) {
            return res.status(409).json({
                error: 'Já existe um cartão cadastrado com este nome e instituição financeira.',
            });
        }


        if (error.name === 'ValidationError') {
            return res.status(400).json({
                error: error.message,
            });
        }

        return res.status(500).json({
            error: 'Erro ao cadastrar cartão de crédito.',
        });
    }
};


// @desc    Get credit cards
// @route   GET /api/credit-cards
const getCreditCards = async (req, res) => {
    try {
        const creditCards = await CreditCard.find()
            .sort({ active: -1, name: 1 })
            .populate('createdBy', 'name');

        return res.json(creditCards);

    } catch (error) {
        console.error('Erro ao listar cartões:', error);

        return res.status(500).json({
            error: 'Erro ao listar cartões de crédito.',
        });
    }
};


// @desc    Update credit card
// @route   PUT /api/credit-cards/:id
const updateCreditCard = async (req, res) => {
    try {
        const allowedFields = [
            'name',
            'institution',
            'creditLimit',
            'closingDay',
            'dueDay',
            'notes',
        ];

        const safeData = {};

        for (const field of allowedFields) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                safeData[field] = req.body[field];
            }
        }


        if (
            Object.prototype.hasOwnProperty.call(safeData, 'creditLimit') &&
            !isValidCreditLimit(safeData.creditLimit)
        ) {
            return res.status(400).json({
                error: 'O limite de crédito deve ser um valor numérico não negativo, com no máximo duas casas decimais e dentro do intervalo monetário permitido.',
            });
        }

        const creditCard = await CreditCard.findByIdAndUpdate(
            req.params.id,
            safeData,
            {
                new: true,
                runValidators: true,
            }
        );

        if (!creditCard) {
            return res.status(404).json({
                error: 'Cartão de crédito não encontrado.',
            });
        }

        return res.json(creditCard);

    } catch (error) {
        console.error('Erro ao atualizar cartão:', error);


        if (error.code === 11000) {
            return res.status(409).json({
                error: 'Já existe um cartão cadastrado com este nome e instituição financeira.',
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

        return res.status(500).json({
            error: 'Erro ao atualizar cartão de crédito.',
        });
    }
};


// @desc    Activate or deactivate credit card
// @route   PUT /api/credit-cards/:id/status
const updateCreditCardStatus = async (req, res) => {
    try {
        const { active } = req.body;

        if (typeof active !== 'boolean') {
            return res.status(400).json({
                error: 'O status do cartão deve ser verdadeiro ou falso.',
            });
        }

        const creditCard = await CreditCard.findByIdAndUpdate(
            req.params.id,
            { active },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!creditCard) {
            return res.status(404).json({
                error: 'Cartão de crédito não encontrado.',
            });
        }

        return res.json({
            message: active
                ? 'Cartão ativado com sucesso.'
                : 'Cartão desativado com sucesso.',
            creditCard,
        });

    } catch (error) {
        console.error('Erro ao alterar status do cartão:', error);

        if (
            error.name === 'ValidationError' ||
            error.name === 'CastError'
        ) {
            return res.status(400).json({
                error: error.message,
            });
        }

        return res.status(500).json({
            error: 'Erro ao alterar status do cartão de crédito.',
        });
    }
};


// @desc    Get credit card financial summary
// @route   GET /api/credit-cards/:id/summary
const getCreditCardFinancialSummary = async (req, res) => {
    try {
        const summary =
            await creditCardService.getCreditCardFinancialSummary(
                req.params.id
            );

        return res.json(summary);

    } catch (error) {
        if (
            error instanceof creditCardService.CreditCardBusinessError &&
            [400, 404, 409].includes(error.statusCode)
        ) {
            return res.status(error.statusCode).json({
                error: error.message,
            });
        }

        console.error(
            'Erro ao consultar resumo financeiro do cartão:',
            error
        );

        return res.status(500).json({
            error: 'Erro ao consultar resumo financeiro do cartão de crédito.',
        });
    }
};


// @desc    Get credit card invoices
// @route   GET /api/credit-cards/:id/invoices
const getCreditCardInvoices = async (req, res) => {
    try {
        const invoices =
            await creditCardService.getCreditCardInvoices(
                req.params.id
            );

        return res.json(invoices);

    } catch (error) {
        if (
            error instanceof creditCardService.CreditCardBusinessError &&
            [400, 404, 409].includes(error.statusCode)
        ) {
            return res.status(error.statusCode).json({
                error: error.message,
            });
        }

        console.error(
            'Erro ao consultar faturas do cartão:',
            error
        );

        return res.status(500).json({
            error: 'Erro ao consultar faturas do cartão de crédito.',
        });
    }
};


// @desc    Get credit card invoice details
// @route   GET /api/credit-cards/:id/invoices/:invoiceId
const getCreditCardInvoiceDetails = async (req, res) => {
    try {
        const details =
            await creditCardService.getCreditCardInvoiceDetails(
                req.params.id,
                req.params.invoiceId
            );

        return res.json(details);

    } catch (error) {
        if (
            error instanceof creditCardService.CreditCardBusinessError &&
            [400, 404, 409].includes(error.statusCode)
        ) {
            return res.status(error.statusCode).json({
                error: error.message,
            });
        }

        console.error(
            'Erro ao consultar detalhamento da fatura:',
            error
        );

        return res.status(500).json({
            error: 'Erro ao consultar detalhamento da fatura do cartão de crédito.',
        });
    }
};



module.exports = {
    createCreditCard,
    getCreditCards,
    updateCreditCard,
    updateCreditCardStatus,
    getCreditCardFinancialSummary,
    getCreditCardInvoices,
    getCreditCardInvoiceDetails,
};


