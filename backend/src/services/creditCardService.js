
const mongoose = require('mongoose');
const CreditCard = require('../models/CreditCard');
const Account = require('../models/Account');
const Entry = require('../models/Entry');

// Serviço de gerenciamento financeiro dos cartões de crédito

class CreditCardBusinessError extends Error {
    constructor(message, statusCode = 400) {
        super(message);

        this.name = 'CreditCardBusinessError';
        this.statusCode = statusCode;
    }
}

// Cria uma data civil em UTC, respeitando o último dia do mês
const createUTCDate = (year, month, day) => {
    const lastDay = new Date(
        Date.UTC(year, month + 1, 0)
    ).getUTCDate();

    return new Date(
        Date.UTC(year, month, Math.min(day, lastDay))
    );
};

// Valida e normaliza uma data civil em UTC
const normalizeCivilDate = (value) => {
        let date;

        if (value instanceof Date) {
            date = new Date(value.getTime());

            if (
                Number.isNaN(date.getTime()) ||
                date.getUTCHours() !== 0 ||
                date.getUTCMinutes() !== 0 ||
                date.getUTCSeconds() !== 0 ||
                date.getUTCMilliseconds() !== 0
            ) {
                throw new Error('Data da compra inválida.');
            }
        } else {
            if (
                typeof value !== 'string' ||
                !/^\d{4}-\d{2}-\d{2}$/.test(value)
            ) {
                throw new Error('Data da compra inválida.');
            }

            date = new Date(`${value}T00:00:00.000Z`);

            if (
                Number.isNaN(date.getTime()) ||
                date.toISOString().slice(0, 10) !== value
            ) {
                throw new Error('Data da compra inválida.');
            }
        }

        if (
            date.getUTCFullYear() < 1000 ||
            date.getUTCFullYear() > 9999
        ) {
            throw new Error('Ano da compra inválido.');
        }

        return date;
    };




// Calcula o vencimento estimado da primeira parcela
const calculateFirstDueDate = (
    purchaseDate,
    closingDay,
    dueDay
) => {
    const date = normalizeCivilDate(purchaseDate);

    if (
        !Number.isInteger(closingDay) ||
        closingDay < 1 ||
        closingDay > 31 ||
        !Number.isInteger(dueDay) ||
        dueDay < 1 ||
        dueDay > 31
    ) {
        throw new Error(
            'Dias de fechamento ou vencimento inválidos.'
        );
    }

   
    const year = date.getUTCFullYear();
    let month = date.getUTCMonth();

    const closingDate = createUTCDate(
        year,
        month,
        closingDay
    );

    if (date >= closingDate) {
        month += 1;
    }


    const effectiveClosingDate = createUTCDate(
        year,
        month,
        closingDay
    );

    let effectiveDueDate = createUTCDate(
        year,
        month,
        dueDay
    );

    if (effectiveDueDate <= effectiveClosingDate) {
        effectiveDueDate = createUTCDate(
            year,
            month + 1,
            dueDay
        );
    }

    return effectiveDueDate;
};


// Distribui o valor da compra entre as parcelas em centavos

const distributeInstallments = (amount, totalInstallments) => {
    if (
        typeof amount !== 'number' ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        throw new CreditCardBusinessError(
            'Valor da compra inválido.',
            400
        );
    }

    if (
        !Number.isInteger(totalInstallments) ||
        totalInstallments < 1 ||
        totalInstallments > 120
    ) {
        throw new CreditCardBusinessError(
            'Quantidade de parcelas inválida.',
            400
        );
    }

    const totalCents = Math.round(amount * 100);

    if (
        !Number.isSafeInteger(totalCents) ||
        amount !== totalCents / 100
    ) {
        throw new CreditCardBusinessError(
            'O valor da compra deve possuir no máximo duas casas decimais.',
            400
        );
    }

    if (totalCents < totalInstallments) {
        throw new CreditCardBusinessError(
            'Valor insuficiente para a quantidade de parcelas.',
            400
        );
    }

    
    const baseCents = Math.floor(
        totalCents / totalInstallments
    );

    const remainder = totalCents % totalInstallments;

    return Array.from(
        { length: totalInstallments },
        (_, index) => ({
            installmentNumber: index + 1,
            totalInstallments,
            amount: (
                baseCents + (index < remainder ? 1 : 0)
            ) / 100,
        })
    );
};


// Monta o calendário financeiro completo das parcelas

const buildInstallmentSchedule = (
    purchaseDate,
    amount,
    totalInstallments,
    closingDay,
    dueDay,
    manualFirstDueDate = null
) => {
    let firstDueDate = calculateFirstDueDate(
        purchaseDate,
        closingDay,
        dueDay
    );



    if (
        manualFirstDueDate === null &&
        closingDay >= 28 &&
        dueDay > closingDay
    ) {
        throw new CreditCardBusinessError(
            'A configuração de fechamento e vencimento deste cartão exige a confirmação manual do primeiro vencimento.',
            400
        );
    }

    if (manualFirstDueDate !== null) {
        if (
            typeof manualFirstDueDate !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(manualFirstDueDate)
        ) {
            throw new CreditCardBusinessError(
                'Vencimento manual inválido.',
                400
            );
        }

        const manualDate = new Date(
            `${manualFirstDueDate}T00:00:00.000Z`
        );

        if (
            Number.isNaN(manualDate.getTime()) ||
            manualDate.toISOString().slice(0, 10) !== manualFirstDueDate
        ) {
            throw new CreditCardBusinessError(
                'Vencimento manual inválido.',
                400
            );
        }

        const normalizedPurchaseDate = normalizeCivilDate(
            purchaseDate
        );

        if (manualDate < normalizedPurchaseDate) {
            throw new CreditCardBusinessError(
                'O vencimento não pode ser anterior à compra.',
                400
            );
        }

        firstDueDate = manualDate;
    }

    const installments = distributeInstallments(
        amount,
        totalInstallments
    );

    const year = firstDueDate.getUTCFullYear();
    const month = firstDueDate.getUTCMonth();



    return installments.map((installment, index) => {
        const installmentDueDate = index === 0
            ? firstDueDate
            : createUTCDate(
                year,
                month + index,
                dueDay
            );

        const cycleYear = installmentDueDate.getUTCFullYear();

        if (cycleYear < 1000 || cycleYear > 9999) {
            throw new Error('Ano do ciclo da fatura inválido.');
        }

        const cycleMonth = String(
            installmentDueDate.getUTCMonth() + 1
        ).padStart(2, '0');

        const invoiceCycle = `${cycleYear}-${cycleMonth}`;

        return {
            ...installment,
            dueDate: installmentDueDate,
            invoiceCycle,
        };
    });


};

// Localiza a fatura existente de um cartão em determinado ciclo
const findInvoiceByCycle = async (
    creditCardId,
    invoiceCycle,
    session = null
) => {

    if (!mongoose.isObjectIdOrHexString(creditCardId)) {
        throw new Error(
            'Identificador do cartão de crédito inválido.'
        );
    }

    if (
        typeof invoiceCycle !== 'string' ||
        !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(invoiceCycle)
    ) {
        throw new Error(
            'Ciclo da fatura inválido.'
        );
    }

    const query = Account.findOne({
        creditCard: creditCardId,
        invoiceCycle,
        type: 'payable',
        deleted: false,
    });

    if (session) {
        query.session(session);
    }

    return await query.exec();
};


// Verifica se uma fatura existente pode receber novas parcelas
const validateInvoiceForConsolidation = (invoice) => {
    if (!invoice) {
        throw new Error('Fatura não encontrada.');
    }

    if (
        invoice.deleted ||
        invoice.type !== 'payable' ||
        !invoice.creditCard ||
        !invoice.invoiceCycle
    ) {
        throw new Error(
            'Registro inválido para consolidação de fatura.'
        );
    }


    if (
        invoice.generatedEntry ||
        invoice.entryGenerated ||
        invoice.paymentDate
    ) {
        throw new CreditCardBusinessError(
            'Não é permitido alterar uma fatura já liquidada.',
            409
        );
    }

    if (!['pending', 'overdue'].includes(invoice.status)) {
        throw new CreditCardBusinessError(
            'A situação atual da fatura não permite novas parcelas.',
            409
        );
    }

    return true;
};


// Verifica se uma parcela já está vinculada à fatura
const validateDuplicateInstallment = (
    invoice,
    sourceEntryId,
    installmentNumber
) => {
    if (!mongoose.isObjectIdOrHexString(sourceEntryId)) {
        throw new Error(
            'Identificador do lançamento de origem inválido.'
        );
    }

    if (
        !Number.isInteger(installmentNumber) ||
        installmentNumber < 1 ||
        installmentNumber > 120
    ) {
        throw new Error('Número da parcela inválido.');
    }

    if (!invoice || !Array.isArray(invoice.invoiceItems)) {
        throw new Error(
            'Estrutura de parcelas da fatura inválida.'
        );
    }

    const duplicate = invoice.invoiceItems.some(
        (item) =>
            String(item.sourceEntry).toLowerCase() ===
            String(sourceEntryId).toLowerCase() &&
            item.installmentNumber === installmentNumber
    );


    if (duplicate) {
        throw new CreditCardBusinessError(
            'Esta parcela já está vinculada à fatura.',
            409
        );
    }

    return true;
};


// Calcula o valor consolidado da fatura em centavos
const calculateInvoiceTotal = (invoiceItems) => {
    if (!Array.isArray(invoiceItems)) {
        throw new Error(
            'Estrutura de parcelas da fatura inválida.'
        );
    }

    let totalCents = 0;

    for (const item of invoiceItems) {
        if (
            !item ||
            typeof item.amount !== 'number' ||
            !Number.isFinite(item.amount) ||
            item.amount <= 0
        ) {
            throw new Error(
                'Valor de parcela inválido.'
            );
        }

        const itemCents = Math.round(item.amount * 100);

        if (
            !Number.isSafeInteger(itemCents) ||
            item.amount !== itemCents / 100
        ) {
            throw new Error(
                'Precisão monetária da parcela inválida.'
            );
        }

        totalCents += itemCents;

        if (!Number.isSafeInteger(totalCents)) {
            throw new Error(
                'Valor total da fatura excede o limite permitido.'
            );
        }
    }

    return totalCents / 100;
};


// Verifica a consistência financeira de uma fatura existente
const validateInvoiceBalance = (invoice) => {
    if (
        !invoice ||
        !Array.isArray(invoice.invoiceItems) ||
        invoice.invoiceItems.length === 0
    ) {
        throw new Error(
            'Fatura sem parcelas válidas para conferência.'
        );
    }

    if (
        typeof invoice.amount !== 'number' ||
        !Number.isFinite(invoice.amount) ||
        invoice.amount <= 0
    ) {
        throw new Error(
            'Valor registrado da fatura inválido.'
        );
    }

    const registeredCents = Math.round(
        invoice.amount * 100
    );

    if (
        !Number.isSafeInteger(registeredCents) ||
        invoice.amount !== registeredCents / 100
    ) {
        throw new Error(
            'Precisão monetária da fatura inválida.'
        );
    }

    const calculatedTotal = calculateInvoiceTotal(
        invoice.invoiceItems
    );

    const calculatedCents = Math.round(
        calculatedTotal * 100
    );

    if (registeredCents !== calculatedCents) {
        throw new Error(
            'O valor registrado da fatura diverge da soma das parcelas.'
        );
    }

    return true;
};


// Verifica a compatibilidade do vencimento da parcela com a fatura
const validateInvoiceDueDate = (
    invoice,
    installmentDueDate
) => {
    if (!invoice || !invoice.dueDate) {
        throw new Error(
            'Vencimento da fatura existente não encontrado.'
        );
    }

    const registeredDueDate = normalizeCivilDate(
        invoice.dueDate
    );

    const expectedDueDate = normalizeCivilDate(
        installmentDueDate
    );


    if (
        registeredDueDate.getTime() !==
        expectedDueDate.getTime()
    ) {
        throw new CreditCardBusinessError(
            'O vencimento da parcela diverge do vencimento da fatura existente. Confira a data antes de continuar.',
            409
        );
    }


    return true;
};


// Prepara a consolidação de uma parcela em uma fatura existente
const prepareInvoiceConsolidation = (
    invoice,
    sourceEntryId,
    installment
) => {
    validateInvoiceForConsolidation(invoice);
    validateInvoiceBalance(invoice);

    if (
        !installment ||
        installment.invoiceCycle !== invoice.invoiceCycle ||
        !Number.isInteger(installment.totalInstallments) ||
        installment.totalInstallments < 1 ||
        installment.totalInstallments > 120 ||
        !Number.isInteger(installment.installmentNumber) ||
        installment.installmentNumber < 1 ||
        installment.installmentNumber >
        installment.totalInstallments
    ) {
        throw new Error(
            'Parcela incompatível com a fatura existente.'
        );
    }

    validateInvoiceDueDate(
        invoice,
        installment.dueDate
    );

    validateDuplicateInstallment(
        invoice,
        sourceEntryId,
        installment.installmentNumber
    );

    const newItem = {
        sourceEntry: sourceEntryId,
        installmentNumber: installment.installmentNumber,
        totalInstallments: installment.totalInstallments,
        amount: installment.amount,
    };

    const invoiceItems = [
        ...invoice.invoiceItems,
        newItem,
    ];

    const amount = calculateInvoiceTotal(invoiceItems);

    return {
        invoiceItems,
        amount,
    };
};


// Prepara os dados financeiros de uma nova fatura
const prepareNewInvoice = (
    creditCard,
    sourceEntryId,
    installment,
    createdBy
) => {
    if (
        !creditCard ||
        !mongoose.isObjectIdOrHexString(creditCard._id) ||
        creditCard.active !== true
    ) {
        throw new Error(
            'Cartão de crédito inválido ou inativo.'
        );
    }

    if (!mongoose.isObjectIdOrHexString(sourceEntryId)) {
        throw new Error(
            'Identificador do lançamento de origem inválido.'
        );
    }

    if (!mongoose.isObjectIdOrHexString(createdBy)) {
        throw new Error(
            'Usuário responsável inválido.'
        );
    }

    if (
        !installment ||
        typeof installment.invoiceCycle !== 'string' ||
        !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(
            installment.invoiceCycle
        ) ||
        !Number.isInteger(installment.totalInstallments) ||
        installment.totalInstallments < 1 ||
        installment.totalInstallments > 120 ||
        !Number.isInteger(installment.installmentNumber) ||
        installment.installmentNumber < 1 ||
        installment.installmentNumber >
        installment.totalInstallments
    ) {
        throw new Error(
            'Dados da parcela inválidos.'
        );
    }

    const dueDate = normalizeCivilDate(
        installment.dueDate
    );

    if (
        dueDate.toISOString().slice(0, 7) !==
        installment.invoiceCycle
    ) {
        throw new Error(
            'O vencimento não corresponde ao ciclo da nova fatura.'
        );
    }

    const invoiceItems = [
        {
            sourceEntry: sourceEntryId,
            installmentNumber: installment.installmentNumber,
            totalInstallments: installment.totalInstallments,
            amount: installment.amount,
        },
    ];

    const amount = calculateInvoiceTotal(invoiceItems);

    return {
        type: 'payable',
        status: 'pending',
        description: `Fatura ${creditCard.name} - ${installment.invoiceCycle}`,
        person: creditCard.institution,
        amount,
        dueDate,
        category: 'pagamento_fatura_cartao',
        costCenter: 'financeiro',
        creditCard: creditCard._id,
        invoiceCycle: installment.invoiceCycle,
        invoiceItems,
        createdBy,
    };
};


// Valida o lançamento econômico de origem das parcelas
const validateSourceEntry = (
    sourceEntry,
    creditCardId
) => {
    if (!mongoose.isObjectIdOrHexString(creditCardId)) {
        throw new Error(
            'Identificador do cartão de crédito inválido.'
        );
    }

    if (
        !sourceEntry ||
        !mongoose.isObjectIdOrHexString(sourceEntry._id) ||
        sourceEntry.deleted
    ) {
        throw new Error(
            'Lançamento de origem inexistente ou excluído.'
        );
    }

    if (
        sourceEntry.type !== 'expense' ||
        sourceEntry.paymentMethod !== 'credito'
    ) {
        throw new Error(
            'O lançamento de origem deve ser uma despesa realizada no cartão de crédito.'
        );
    }

    if (
        !mongoose.isObjectIdOrHexString(sourceEntry.creditCard) ||
        String(sourceEntry.creditCard).toLowerCase() !==
        String(creditCardId).toLowerCase()
    ) {
        throw new Error(
            'O cartão informado diverge do cartão vinculado ao lançamento.'
        );
    }

    if (sourceEntry.affectsCashFlow !== false) {
        throw new Error(
            'A compra no cartão não pode gerar saída imediata de caixa.'
        );
    }

    if (
        sourceEntry.category === 'pagamento_fatura_cartao'
    ) {
        throw new Error(
            'O pagamento de uma fatura não pode gerar novas parcelas.'
        );
    }

    return true;
};


// Verifica a integridade financeira do calendário de parcelas
const validateInstallmentSchedule = (
    sourceEntry,
    installments
) => {
    if (
        !sourceEntry ||
        !Array.isArray(installments) ||
        installments.length < 1 ||
        installments.length > 120
    ) {
        throw new Error(
            'Calendário de parcelas inválido.'
        );
    }

    const purchaseDate = normalizeCivilDate(
        sourceEntry.date
    );

    const purchaseAmount = calculateInvoiceTotal([
        { amount: sourceEntry.amount },
    ]);

    const totalInstallments = installments.length;

    const cycles = new Set();

    let previousDueDate = null;

    for (let index = 0; index < totalInstallments; index++) {
        const installment = installments[index];

        if (
            !installment ||
            installment.installmentNumber !== index + 1 ||
            installment.totalInstallments !== totalInstallments
        ) {
            throw new Error(
                'Sequência ou quantidade de parcelas inconsistente.'
            );
        }

        const dueDate = normalizeCivilDate(
            installment.dueDate
        );

        if (
            dueDate < purchaseDate ||
            (
                previousDueDate &&
                dueDate <= previousDueDate
            )
        ) {
            throw new Error(
                'Ordem cronológica dos vencimentos inválida.'
            );
        }

        if (
            installment.invoiceCycle !==
            dueDate.toISOString().slice(0, 7) ||
            cycles.has(installment.invoiceCycle)
        ) {
            throw new Error(
                'Ciclo de fatura inválido ou duplicado.'
            );
        }

        cycles.add(installment.invoiceCycle);

        previousDueDate = dueDate;
    }

    const installmentTotal = calculateInvoiceTotal(
        installments
    );

    if (
        Math.round(purchaseAmount * 100) !==
        Math.round(installmentTotal * 100)
    ) {
        throw new Error(
            'O total das parcelas diverge do valor do lançamento de origem.'
        );
    }

    return true;
};


// Verifica se o lançamento já possui obrigações financeiras vinculadas
const validateSourceEntryNotProcessed = async (
    sourceEntryId,
    session = null
) => {
    if (!mongoose.isObjectIdOrHexString(sourceEntryId)) {
        throw new Error(
            'Identificador do lançamento de origem inválido.'
        );
    }

    const query = Account.exists({
        type: 'payable',
        deleted: false,
        'invoiceItems.sourceEntry': sourceEntryId,
    });

    if (session) {
        query.session(session);
    }

    const existingInvoice = await query.exec();


    if (existingInvoice) {
        throw new CreditCardBusinessError(
            'Este lançamento já possui obrigações financeiras vinculadas a faturas de cartão de crédito.',
            409
        );
    }

    return true;
};


// Reserva atomicamente o processamento financeiro do lançamento
const reserveSourceEntryProcessing = async (
    sourceEntryId,
    creditCardId,
    session
) => {
    if (
        !mongoose.isObjectIdOrHexString(sourceEntryId) ||
        !mongoose.isObjectIdOrHexString(creditCardId)
    ) {
        throw new Error(
            'Identificador do lançamento ou cartão inválido.'
        );
    }

    if (
        !session ||
        typeof session.inTransaction !== 'function' ||
        !session.inTransaction()
    ) {
        throw new Error(
            'O processamento das faturas exige uma transação ativa.'
        );
    }

    const sourceEntry = await Entry.findOneAndUpdate(
        {
            _id: sourceEntryId,
            deleted: false,
            type: 'expense',
            paymentMethod: 'credito',
            creditCard: creditCardId,
            affectsCashFlow: false,
            category: {
                $ne: 'pagamento_fatura_cartao',
            },
            creditCardInvoicesGenerated: {
                $ne: true,
            },
        },
        {
            $set: {
                creditCardInvoicesGenerated: true,
            },
        },
        {
            new: true,
            runValidators: true,
            session,
        }
    );


    if (!sourceEntry) {
        const existingSourceEntry = await Entry.findById(
            sourceEntryId
        ).session(session);

        validateSourceEntry(
            existingSourceEntry,
            creditCardId
        );

        if (
            existingSourceEntry.creditCardInvoicesGenerated === true
        ) {
            throw new CreditCardBusinessError(
                'Este lançamento já foi processado para geração de faturas.',
                409
            );
        }

        throw new Error(
            'Não foi possível reservar o processamento financeiro do lançamento.'
        );
    }

    return sourceEntry;
};


// Persiste uma parcela na fatura correspondente ao seu ciclo
const persistInstallmentInvoice = async (
    creditCard,
    sourceEntryId,
    installment,
    createdBy,
    session
) => {
    if (
        !session ||
        typeof session.inTransaction !== 'function' ||
        !session.inTransaction()
    ) {
        throw new Error(
            'A persistência das faturas exige uma transação ativa.'
        );
    }

    const newInvoiceData = prepareNewInvoice(
        creditCard,
        sourceEntryId,
        installment,
        createdBy
    );

    const existingInvoice = await findInvoiceByCycle(
        creditCard._id,
        installment.invoiceCycle,
        session
    );

    if (existingInvoice) {
        if (
            existingInvoice.category !==
            'pagamento_fatura_cartao'
        ) {
            throw new Error(
                'A conta localizada não corresponde a uma fatura gerenciada pelo módulo de cartões.'
            );
        }

        const consolidatedData = prepareInvoiceConsolidation(
            existingInvoice,
            sourceEntryId,
            installment
        );

        existingInvoice.invoiceItems =
            consolidatedData.invoiceItems;

        existingInvoice.amount =
            consolidatedData.amount;

        await existingInvoice.save({
            session,
        });

        return {
            invoice: existingInvoice,
            created: false,
        };
    }

    const [newInvoice] = await Account.create(
        [newInvoiceData],
        {
            session,
        }
    );

    return {
        invoice: newInvoice,
        created: true,
    };
};


// Orquestra a geração das obrigações financeiras de uma compra
const generateCreditCardInvoices = async (
    sourceEntryId,
    creditCardId,
    totalInstallments,
    createdBy,
    session,
    manualFirstDueDate = null
) => {
    if (
        !session ||
        typeof session.inTransaction !== 'function' ||
        !session.inTransaction()
    ) {
        throw new Error(
            'A geração das faturas exige uma transação ativa.'
        );
    }

    if (
        !mongoose.isObjectIdOrHexString(sourceEntryId) ||
        !mongoose.isObjectIdOrHexString(creditCardId) ||
        !mongoose.isObjectIdOrHexString(createdBy)
    ) {
        throw new Error(
            'Identificadores inválidos para geração das faturas.'
        );
    }

    const creditCard = await CreditCard.findOne({
        _id: creditCardId,
        active: true,
    }).session(session);


    if (!creditCard) {
        throw new CreditCardBusinessError(
            'Cartão de crédito inexistente ou inativo.',
            400
        );
    }


    const sourceEntry = await reserveSourceEntryProcessing(
        sourceEntryId,
        creditCardId,
        session
    );

    validateSourceEntry(
        sourceEntry,
        creditCardId
    );

    await validateSourceEntryNotProcessed(
        sourceEntryId,
        session
    );

    const installments = buildInstallmentSchedule(
        sourceEntry.date,
        sourceEntry.amount,
        totalInstallments,
        creditCard.closingDay,
        creditCard.dueDay,
        manualFirstDueDate
    );

    validateInstallmentSchedule(
        sourceEntry,
        installments
    );

    const invoices = [];

    let createdInvoices = 0;
    let consolidatedInvoices = 0;

    for (const installment of installments) {
        const result = await persistInstallmentInvoice(
            creditCard,
            sourceEntryId,
            installment,
            createdBy,
            session
        );

        invoices.push(result.invoice);

        if (result.created) {
            createdInvoices += 1;
        } else {
            consolidatedInvoices += 1;
        }
    }

    return {
        sourceEntryId: sourceEntry._id,
        creditCardId: creditCard._id,
        purchaseAmount: sourceEntry.amount,
        totalInstallments: installments.length,
        createdInvoices,
        consolidatedInvoices,
        invoices,
    };
};


// Calcula o limite comprometido pelas faturas ainda não liquidadas
const calculateCommittedCreditLimit = async (
    creditCardId,
    session = null
) => {
    if (!mongoose.isObjectIdOrHexString(creditCardId)) {
        throw new Error(
            'Identificador do cartão de crédito inválido.'
        );
    }

    const query = Account.find({
        creditCard: creditCardId,
        type: 'payable',
        category: 'pagamento_fatura_cartao',
        deleted: false,
        status: {
            $in: ['pending', 'overdue'],
        },
    });

    if (session) {
        query.session(session);
    }

    const invoices = await query.exec();

    let totalCents = 0;

    for (const invoice of invoices) {
        validateInvoiceBalance(invoice);

        totalCents += Math.round(
            invoice.amount * 100
        );

        if (!Number.isSafeInteger(totalCents)) {
            throw new Error(
                'O limite comprometido excede o valor monetário permitido.'
            );
        }
    }

    return totalCents / 100;
};


// Calcula o limite disponível estimado do cartão de crédito
const calculateAvailableCreditLimit = async (
    creditCardId,
    session = null
) => {
    if (!mongoose.isObjectIdOrHexString(creditCardId)) {
        throw new CreditCardBusinessError(
            'Identificador do cartão de crédito inválido.',
            400
        );
    }

    const query = CreditCard.findById(creditCardId);

    if (session) {
        query.session(session);
    }

    const creditCard = await query.exec();

    if (!creditCard) {
        throw new CreditCardBusinessError(
            'Cartão de crédito não encontrado.',
            404
        );
    }

    const creditLimit = creditCard.creditLimit;

    if (
        typeof creditLimit !== 'number' ||
        !Number.isFinite(creditLimit) ||
        creditLimit < 0
    ) {
        throw new Error(
            'Limite cadastrado do cartão inválido.'
        );
    }

    const limitCents = Math.round(
        creditLimit * 100
    );

    if (
        !Number.isSafeInteger(limitCents) ||
        creditLimit !== limitCents / 100
    ) {
        throw new Error(
            'Precisão monetária do limite cadastrado inválida.'
        );
    }

    const committedLimit =
        await calculateCommittedCreditLimit(
            creditCardId,
            session
        );

    const committedCents = Math.round(
        committedLimit * 100
    );

    const availableCents =
        limitCents - committedCents;

    return availableCents / 100;
};


// Calcula o percentual de comprometimento do limite do cartão
const calculateCreditLimitUsagePercentage = (
    creditLimit,
    committedLimit
) => {
    if (
        typeof creditLimit !== 'number' ||
        !Number.isFinite(creditLimit) ||
        creditLimit < 0
    ) {
        throw new Error(
            'Limite cadastrado do cartão inválido.'
        );
    }

    if (
        typeof committedLimit !== 'number' ||
        !Number.isFinite(committedLimit) ||
        committedLimit < 0
    ) {
        throw new Error(
            'Limite comprometido do cartão inválido.'
        );
    }

    if (creditLimit === 0) {
        return null;
    }

    const percentage =
        (committedLimit / creditLimit) * 100;

    return Number(percentage.toFixed(2));
};


// Consolida os indicadores financeiros de um cartão de crédito
const getCreditCardFinancialSummary = async (
    creditCardId,
    session = null
) => {
    if (!mongoose.isObjectIdOrHexString(creditCardId)) {
        throw new CreditCardBusinessError(
            'Identificador do cartão de crédito inválido.',
            400
        );
    }

    const query = CreditCard.findById(creditCardId);

    if (session) {
        query.session(session);
    }

    const creditCard = await query.exec();

    if (!creditCard) {
        throw new CreditCardBusinessError(
            'Cartão de crédito não encontrado.',
            404
        );
    }

    const creditLimit = creditCard.creditLimit;

    if (
        typeof creditLimit !== 'number' ||
        !Number.isFinite(creditLimit) ||
        creditLimit < 0
    ) {
        throw new Error(
            'Limite cadastrado do cartão inválido.'
        );
    }

    const limitCents = Math.round(
        creditLimit * 100
    );

    if (
        !Number.isSafeInteger(limitCents) ||
        creditLimit !== limitCents / 100
    ) {
        throw new Error(
            'Precisão monetária do limite cadastrado inválida.'
        );
    }

    const committedLimit =
        await calculateCommittedCreditLimit(
            creditCardId,
            session
        );

    const committedCents = Math.round(
        committedLimit * 100
    );

    const availableLimit =
        (limitCents - committedCents) / 100;

    const usagePercentage =
        calculateCreditLimitUsagePercentage(
            creditLimit,
            committedLimit
        );

    return {
        creditCardId: creditCard._id,
        name: creditCard.name,
        institution: creditCard.institution,
        active: creditCard.active,
        closingDay: creditCard.closingDay,
        dueDay: creditCard.dueDay,
        creditLimit,
        committedLimit,
        availableLimit,
        usagePercentage,
        limitExceeded: availableLimit < 0,
        exceededAmount: availableLimit < 0
            ? -availableLimit
            : 0,
    };
};


// Consulta as faturas financeiras vinculadas a um cartão
const getCreditCardInvoices = async (
    creditCardId,
    session = null
) => {
    if (!mongoose.isObjectIdOrHexString(creditCardId)) {
        throw new CreditCardBusinessError(
            'Identificador do cartão de crédito inválido.',
            400
        );
    }

    const cardQuery = CreditCard.findById(
        creditCardId
    );

    if (session) {
        cardQuery.session(session);
    }

    const creditCard = await cardQuery.exec();

    if (!creditCard) {
        throw new CreditCardBusinessError(
            'Cartão de crédito não encontrado.',
            404
        );
    }

    const query = Account.find({
        creditCard: creditCardId,
        type: 'payable',
        category: 'pagamento_fatura_cartao',
        deleted: false,
    }).sort({
        dueDate: 1,
        _id: 1,
    });

    if (session) {
        query.session(session);
    }

    const invoices = await query.exec();

    for (const invoice of invoices) {
        validateInvoiceBalance(invoice);
    }

    return invoices;
};


// Valida a existência do cartão vinculado à fatura
const validateInvoiceCreditCard = async (
    creditCardId,
    session = null
) => {
    if (!mongoose.isObjectIdOrHexString(creditCardId)) {
        throw new CreditCardBusinessError(
            'Identificador do cartão vinculado à fatura inválido.',
            409
        );
    }

    const query = CreditCard.findById(creditCardId);

    if (session) {
        query.session(session);
    }

    const creditCard = await query.exec();

    if (!creditCard) {
        throw new CreditCardBusinessError(
            'O cartão vinculado à fatura não foi encontrado.',
            409
        );
    }

    return creditCard;
};


// Valida a estrutura e a unicidade das parcelas da fatura
const validateInvoiceItems = (invoice) => {
    validateInvoiceBalance(invoice);

    const sourceEntries = new Set();

    for (const item of invoice.invoiceItems) {
        if (
            !mongoose.isObjectIdOrHexString(item.sourceEntry) ||
            !Number.isInteger(item.installmentNumber) ||
            !Number.isInteger(item.totalInstallments) ||
            item.totalInstallments < 1 ||
            item.totalInstallments > 120 ||
            item.installmentNumber < 1 ||
            item.installmentNumber > item.totalInstallments
        ) {
            throw new CreditCardBusinessError(
                'A fatura possui uma parcela com dados estruturais inválidos.',
                409
            );
        }

        const sourceEntryId =
            String(item.sourceEntry).toLowerCase();

        if (sourceEntries.has(sourceEntryId)) {
            throw new CreditCardBusinessError(
                'A fatura possui mais de uma parcela vinculada à mesma compra.',
                409
            );
        }

        sourceEntries.add(sourceEntryId);
    }

    return true;
};


// Consulta os lançamentos econômicos vinculados às parcelas da fatura
const findInvoiceSourceEntries = async (
    invoice,
    session = null
) => {
    const sourceEntryIds = [
        ...new Set(
            invoice.invoiceItems.map(
                (item) => String(item.sourceEntry).toLowerCase()
            )
        ),
    ];

    const query = Entry.find({
        _id: {
            $in: sourceEntryIds,
        },
        deleted: false,
    });

    if (session) {
        query.session(session);
    }

    const sourceEntries = await query.exec();

    if (sourceEntries.length !== sourceEntryIds.length) {
        throw new CreditCardBusinessError(
            'A fatura possui lançamentos de origem inexistentes ou excluídos.',
            409
        );
    }

    return new Map(
        sourceEntries.map(
            (entry) => [
                String(entry._id).toLowerCase(),
                entry,
            ]
        )
    );
};


// Valida a natureza dos lançamentos econômicos vinculados à fatura
const validateInvoiceSourceEntries = async (
    invoice,
    session = null
) => {
    const sourceEntries = await findInvoiceSourceEntries(
        invoice,
        session
    );

    for (const item of invoice.invoiceItems) {
        const sourceEntry = sourceEntries.get(
            String(item.sourceEntry).toLowerCase()
        );

        try {
            validateSourceEntry(
                sourceEntry,
                invoice.creditCard
            );
        } catch (error) {
            throw new CreditCardBusinessError(
                error.message,
                409
            );
        }

        if (
            sourceEntry.creditCardInvoicesGenerated !== true
        ) {
            throw new CreditCardBusinessError(
                'Lançamento de origem sem confirmação de geração das faturas.',
                409
            );
        }
    }

    return sourceEntries;
};


// Valida a correspondência financeira das parcelas com as compras de origem
const validateInvoiceInstallmentAmounts = (
    invoice,
    sourceEntries
) => {
    for (const item of invoice.invoiceItems) {
        const sourceEntry = sourceEntries.get(
            String(item.sourceEntry).toLowerCase()
        );

        if (!sourceEntry) {
            throw new CreditCardBusinessError(
                'Lançamento de origem não encontrado para conferência financeira da parcela.',
                409
            );
        }

        let expectedInstallments;

        try {
            expectedInstallments = distributeInstallments(
                sourceEntry.amount,
                item.totalInstallments
            );
        } catch (error) {
            throw new CreditCardBusinessError(
                error.message,
                409
            );
        }

        const expectedInstallment =
            expectedInstallments[item.installmentNumber - 1];

        if (
            !expectedInstallment ||
            item.amount !== expectedInstallment.amount
        ) {
            throw new CreditCardBusinessError(
                'O valor da parcela diverge do parcelamento esperado para a compra de origem.',
                409
            );
        }
    }

    return true;
};


// Consulta todas as faturas vinculadas às compras de origem
const findSourceEntryInvoices = async (
    sourceEntries,
    session = null
) => {
    if (
        !(sourceEntries instanceof Map) ||
        sourceEntries.size === 0
    ) {
        throw new CreditCardBusinessError(
            'Não existem lançamentos de origem válidos para conferência do parcelamento.',
            409
        );
    }

    const sourceEntryIds = [
        ...sourceEntries.keys(),
    ];

    const query = Account.find({
        deleted: false,
        'invoiceItems.sourceEntry': {
            $in: sourceEntryIds,
        },
    }).sort({
        dueDate: 1,
        _id: 1,
    });

    if (session) {
        query.session(session);
    }

    return await query.exec();
};


// Agrupa as parcelas das faturas por lançamento econômico de origem
const groupSourceEntryInstallments = (
    invoices,
    sourceEntries
) => {
    if (
        !Array.isArray(invoices) ||
        !(sourceEntries instanceof Map) ||
        sourceEntries.size === 0
    ) {
        throw new CreditCardBusinessError(
            'Dados inválidos para agrupamento das parcelas por lançamento de origem.',
            409
        );
    }

    const groupedInstallments = new Map();

    for (const sourceEntryId of sourceEntries.keys()) {
        groupedInstallments.set(
            sourceEntryId,
            []
        );
    }

    for (const invoice of invoices) {
        if (
            !invoice ||
            !Array.isArray(invoice.invoiceItems)
        ) {
            throw new CreditCardBusinessError(
                'Estrutura de fatura inválida durante a conferência do parcelamento.',
                409
            );
        }

        for (const item of invoice.invoiceItems) {
            if (!item) {
                throw new CreditCardBusinessError(
                    'Parcela inválida encontrada durante o agrupamento.',
                    409
                );
            }

            const sourceEntryId =
                String(item.sourceEntry).toLowerCase();

            if (!groupedInstallments.has(sourceEntryId)) {
                continue;
            }

            groupedInstallments.get(sourceEntryId).push({
                invoiceId: invoice._id,
                creditCard: invoice.creditCard,
                invoiceCycle: invoice.invoiceCycle,
                dueDate: invoice.dueDate,
                status: invoice.status,
                type: invoice.type,
                category: invoice.category,
                installmentNumber: item.installmentNumber,
                totalInstallments: item.totalInstallments,
                amount: item.amount,
            });
        }
    }

    return groupedInstallments;
};


// Valida a quantidade e a sequência das parcelas de cada compra
const validateSourceEntryInstallmentSequence = (
    groupedInstallments
) => {
    if (
        !(groupedInstallments instanceof Map) ||
        groupedInstallments.size === 0
    ) {
        throw new CreditCardBusinessError(
            'Agrupamento de parcelas inválido para conferência da sequência.',
            409
        );
    }

    for (const installments of groupedInstallments.values()) {
        if (
            !Array.isArray(installments) ||
            installments.length === 0
        ) {
            throw new CreditCardBusinessError(
                'Existe uma compra sem parcelas financeiras vinculadas.',
                409
            );
        }

        const totalInstallments =
            installments[0]?.totalInstallments;

        if (
            !Number.isInteger(totalInstallments) ||
            totalInstallments < 1 ||
            totalInstallments > 120 ||
            installments.length !== totalInstallments
        ) {
            throw new CreditCardBusinessError(
                'A quantidade de parcelas vinculadas diverge do parcelamento registrado.',
                409
            );
        }

        const installmentNumbers = new Set();

        for (const installment of installments) {
            if (
                !installment ||
                installment.totalInstallments !== totalInstallments ||
                !Number.isInteger(installment.installmentNumber) ||
                installment.installmentNumber < 1 ||
                installment.installmentNumber > totalInstallments
            ) {
                throw new CreditCardBusinessError(
                    'A compra possui uma sequência de parcelas inconsistente.',
                    409
                );
            }

            if (
                installmentNumbers.has(
                    installment.installmentNumber
                )
            ) {
                throw new CreditCardBusinessError(
                    'Foi identificada uma parcela duplicada entre as faturas da compra.',
                    409
                );
            }

            installmentNumbers.add(
                installment.installmentNumber
            );
        }
    }

    return true;
};


// Valida a compatibilidade dos cartões vinculados às parcelas
const validateSourceEntryInstallmentCreditCards = (
    groupedInstallments,
    sourceEntries
) => {
    if (
        !(groupedInstallments instanceof Map) ||
        !(sourceEntries instanceof Map) ||
        groupedInstallments.size === 0 ||
        groupedInstallments.size !== sourceEntries.size
    ) {
        throw new CreditCardBusinessError(
            'Dados inválidos para conferência dos cartões vinculados às parcelas.',
            409
        );
    }

    for (const [sourceEntryId, installments] of groupedInstallments) {
        const sourceEntry = sourceEntries.get(
            sourceEntryId
        );

        if (
            !sourceEntry ||
            !mongoose.isObjectIdOrHexString(
                sourceEntry.creditCard
            )
        ) {
            throw new CreditCardBusinessError(
                'O lançamento de origem não possui um cartão de crédito válido.',
                409
            );
        }

        if (
            !Array.isArray(installments) ||
            installments.length === 0
        ) {
            throw new CreditCardBusinessError(
                'Não existem parcelas válidas para conferência do cartão vinculado.',
                409
            );
        }

        const expectedCreditCardId =
            String(sourceEntry.creditCard).toLowerCase();

        for (const installment of installments) {
            if (
                !installment ||
                !mongoose.isObjectIdOrHexString(
                    installment.creditCard
                ) ||
                String(installment.creditCard).toLowerCase() !==
                expectedCreditCardId
            ) {
                throw new CreditCardBusinessError(
                    'Existe uma parcela vinculada a um cartão diferente daquele utilizado na compra de origem.',
                    409
                );
            }
        }
    }

    return true;
};


// Valida a natureza e a situação das faturas vinculadas às parcelas
const validateSourceEntryInstallmentInvoices = (
    groupedInstallments
) => {
    if (
        !(groupedInstallments instanceof Map) ||
        groupedInstallments.size === 0
    ) {
        throw new CreditCardBusinessError(
            'Agrupamento inválido para conferência das faturas vinculadas.',
            409
        );
    }

    for (const installments of groupedInstallments.values()) {
        if (
            !Array.isArray(installments) ||
            installments.length === 0
        ) {
            throw new CreditCardBusinessError(
                'Não existem parcelas válidas para conferência das faturas.',
                409
            );
        }

        for (const installment of installments) {
            if (
                !installment ||
                !mongoose.isObjectIdOrHexString(
                    installment.invoiceId
                ) ||
                installment.type !== 'payable' ||
                installment.category !==
                'pagamento_fatura_cartao'
            ) {
                throw new CreditCardBusinessError(
                    'Existe uma parcela vinculada a uma obrigação financeira que não corresponde a uma fatura válida.',
                    409
                );
            }

            if (
                !['pending', 'overdue', 'paid'].includes(
                    installment.status
                )
            ) {
                throw new CreditCardBusinessError(
                    'Existe uma parcela vinculada a uma fatura com situação financeira incompatível.',
                    409
                );
            }
        }
    }

    return true;
};


// Valida a integridade cronológica das parcelas de cada compra
const validateSourceEntryInstallmentDates = (
    groupedInstallments,
    sourceEntries
) => {
    if (
        !(groupedInstallments instanceof Map) ||
        !(sourceEntries instanceof Map) ||
        groupedInstallments.size === 0 ||
        groupedInstallments.size !== sourceEntries.size
    ) {
        throw new CreditCardBusinessError(
            'Dados inválidos para conferência cronológica do parcelamento.',
            409
        );
    }

    for (const [sourceEntryId, installments] of groupedInstallments) {
        const sourceEntry = sourceEntries.get(
            sourceEntryId
        );

        if (
            !sourceEntry ||
            !Array.isArray(installments) ||
            installments.length === 0
        ) {
            throw new CreditCardBusinessError(
                'Compra ou parcelamento inválido para conferência cronológica.',
                409
            );
        }

        let purchaseDate;

        try {
            purchaseDate = normalizeCivilDate(
                sourceEntry.date
            );
        } catch (error) {
            throw new CreditCardBusinessError(
                'Data da compra de origem inválida.',
                409
            );
        }

        const orderedInstallments = [
            ...installments,
        ].sort(
            (a, b) =>
                a.installmentNumber - b.installmentNumber
        );

        const cycles = new Set();

        let previousDueDate = null;

        for (const installment of orderedInstallments) {
            let dueDate;

            try {
                dueDate = normalizeCivilDate(
                    installment.dueDate
                );
            } catch (error) {
                throw new CreditCardBusinessError(
                    'Data de vencimento da parcela inválida.',
                    409
                );
            }

            if (
                dueDate < purchaseDate ||
                (
                    previousDueDate &&
                    dueDate <= previousDueDate
                )
            ) {
                throw new CreditCardBusinessError(
                    'A compra possui parcelas com vencimentos em ordem cronológica inválida.',
                    409
                );
            }

            if (
                installment.invoiceCycle !==
                dueDate.toISOString().slice(0, 7) ||
                cycles.has(installment.invoiceCycle)
            ) {
                throw new CreditCardBusinessError(
                    'A compra possui ciclos de faturamento inválidos ou duplicados.',
                    409
                );
            }

            cycles.add(installment.invoiceCycle);

            previousDueDate = dueDate;
        }
    }

    return true;
};


// Valida a integridade financeira do parcelamento completo de cada compra
const validateSourceEntryInstallmentAmounts = (
    groupedInstallments,
    sourceEntries
) => {
    if (
        !(groupedInstallments instanceof Map) ||
        !(sourceEntries instanceof Map) ||
        groupedInstallments.size === 0 ||
        groupedInstallments.size !== sourceEntries.size
    ) {
        throw new CreditCardBusinessError(
            'Dados inválidos para conferência financeira do parcelamento completo.',
            409
        );
    }

    for (const [sourceEntryId, installments] of groupedInstallments) {
        const sourceEntry = sourceEntries.get(
            sourceEntryId
        );

        if (
            !sourceEntry ||
            !Array.isArray(installments) ||
            installments.length === 0
        ) {
            throw new CreditCardBusinessError(
                'Compra ou parcelamento inválido para conferência financeira.',
                409
            );
        }

        let expectedInstallments;
        let installmentTotal;

        try {
            expectedInstallments = distributeInstallments(
                sourceEntry.amount,
                installments.length
            );

            installmentTotal = calculateInvoiceTotal(
                installments
            );
        } catch (error) {
            throw new CreditCardBusinessError(
                error.message,
                409
            );
        }

        for (const installment of installments) {
            const expectedInstallment =
                expectedInstallments[
                installment.installmentNumber - 1
                ];

            if (
                !expectedInstallment ||
                installment.amount !==
                expectedInstallment.amount
            ) {
                throw new CreditCardBusinessError(
                    'Existe uma parcela com valor divergente do parcelamento original da compra.',
                    409
                );
            }
        }

        if (
            Math.round(installmentTotal * 100) !==
            Math.round(sourceEntry.amount * 100)
        ) {
            throw new CreditCardBusinessError(
                'O valor total das parcelas diverge do valor integral da compra de origem.',
                409
            );
        }
    }

    return true;
};


// Centraliza a conferência integral do parcelamento das compras
const validateCompleteSourceEntryInstallments = async (
    sourceEntries,
    session = null
) => {
    const invoices = await findSourceEntryInvoices(
        sourceEntries,
        session
    );

    const groupedInstallments =
        groupSourceEntryInstallments(
            invoices,
            sourceEntries
        );

    validateSourceEntryInstallmentSequence(
        groupedInstallments
    );

    validateSourceEntryInstallmentCreditCards(
        groupedInstallments,
        sourceEntries
    );

    validateSourceEntryInstallmentInvoices(
        groupedInstallments
    );

    validateSourceEntryInstallmentDates(
        groupedInstallments,
        sourceEntries
    );

    validateSourceEntryInstallmentAmounts(
        groupedInstallments,
        sourceEntries
    );

    return true;
};


// Centraliza a validação das compras vinculadas à fatura

const validateInvoicePurchases = async (
    invoice,
    session = null,
    paymentDate = null
) => {
    const sourceEntries = await validateInvoiceSourceEntries(
        invoice,
        session
    );

    if (paymentDate !== null) {
        const normalizedPaymentDate =
            normalizeCivilDate(paymentDate);


        for (const sourceEntry of sourceEntries.values()) {
            let purchaseDate;

            try {
                purchaseDate = normalizeCivilDate(
                    sourceEntry.date
                );
            } catch (error) {
                throw new CreditCardBusinessError(
                    'Uma das compras vinculadas à fatura possui uma data de origem inválida. Confira o lançamento antes de realizar a liquidação.',
                    409
                );
            }


            if (normalizedPaymentDate < purchaseDate) {
                throw new CreditCardBusinessError(
                    'A data de pagamento da fatura não pode ser anterior à data de uma das compras vinculadas.',
                    409
                );
            }
        }
    }

    validateInvoiceInstallmentAmounts(
        invoice,
        sourceEntries
    );

    await validateCompleteSourceEntryInstallments(
        sourceEntries,
        session
    );

    return true;
};


// Consulta uma fatura com os detalhes das compras vinculadas
const getCreditCardInvoiceDetails = async (
    creditCardId,
    invoiceId,
    session = null
) => {
    if (
        !mongoose.isObjectIdOrHexString(creditCardId) ||
        !mongoose.isObjectIdOrHexString(invoiceId)
    ) {
        throw new CreditCardBusinessError(
            'Identificador do cartão ou da fatura inválido.',
            400
        );
    }

    const query = Account.findOne({
        _id: invoiceId,
        creditCard: creditCardId,
        type: 'payable',
        category: 'pagamento_fatura_cartao',
        deleted: false,
    });

    if (session) {
        query.session(session);
    }

    const invoice = await query.exec();

    if (!invoice) {
        throw new CreditCardBusinessError(
            'Fatura de cartão de crédito não encontrada.',
            404
        );
    }

    validateInvoiceBalance(invoice);

    const sourceEntryIds = [
        ...new Set(
            invoice.invoiceItems.map(
                (item) => String(item.sourceEntry)
            )
        ),
    ];

    const entriesQuery = Entry.find({
        _id: {
            $in: sourceEntryIds,
        },
        deleted: false,

    }).select(
        '_id type date description amount category dreGroup costCenter paymentMethod creditCard affectsCashFlow creditCardInvoicesGenerated deleted'
    );


    if (session) {
        entriesQuery.session(session);
    }

    const sourceEntries = await entriesQuery.exec();

    const entriesMap = new Map(
        sourceEntries.map(
            (entry) => [
                String(entry._id),
                entry,
            ]
        )
    );

    const items = invoice.invoiceItems.map((item) => {
        const sourceEntry = entriesMap.get(
            String(item.sourceEntry)
        );

        validateSourceEntry(
            sourceEntry,
            creditCardId
        );

        if (
            sourceEntry.creditCardInvoicesGenerated !== true
        ) {
            throw new Error(
                'Lançamento de origem sem confirmação de geração das faturas.'
            );
        }

        return {
            sourceEntryId: sourceEntry._id,
            purchaseDate: sourceEntry.date,
            description: sourceEntry.description,
            category: sourceEntry.category,
            dreGroup: sourceEntry.dreGroup,
            costCenter: sourceEntry.costCenter,
            purchaseAmount: sourceEntry.amount,
            installmentNumber: item.installmentNumber,
            totalInstallments: item.totalInstallments,
            installmentAmount: item.amount,
        };
    });

    return {
        invoiceId: invoice._id,
        creditCardId: invoice.creditCard,
        invoiceCycle: invoice.invoiceCycle,
        description: invoice.description,
        status: invoice.status,
        dueDate: invoice.dueDate,
        paymentDate: invoice.paymentDate,
        amount: invoice.amount,
        itemsCount: items.length,
        items,
    };
};


module.exports = {
    CreditCardBusinessError,
    calculateFirstDueDate,
    distributeInstallments,
    buildInstallmentSchedule,
    findInvoiceByCycle,
    validateInvoiceForConsolidation,
    validateDuplicateInstallment,
    calculateInvoiceTotal,
    validateInvoiceBalance,
    validateInvoiceDueDate,
    prepareInvoiceConsolidation,
    prepareNewInvoice,
    validateSourceEntry,
    validateInstallmentSchedule,
    validateSourceEntryNotProcessed,
    reserveSourceEntryProcessing,
    persistInstallmentInvoice,
    generateCreditCardInvoices,
    calculateCommittedCreditLimit,
    calculateAvailableCreditLimit,
    calculateCreditLimitUsagePercentage,
    getCreditCardFinancialSummary,
    getCreditCardInvoices,
    validateInvoiceCreditCard,
    validateInvoiceItems,
    validateInvoicePurchases,
    getCreditCardInvoiceDetails,
};


