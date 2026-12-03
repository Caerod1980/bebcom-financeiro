
import React, { useState, useEffect, useRef } from 'react';
import {
    CreditCard,
    ChevronDown,
    ChevronUp,
} from 'lucide-react';


import { creditCardService } from '../services/api';


const formatCardCurrency = (value) => {
    if (!Number.isFinite(value)) {
        return '—';
    }

    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    }).format(value);
};


const formatCardDate = (value) => {
    if (typeof value !== 'string') {
        return '—';
    }

    const date = new Date(value);

    if (
        !Number.isFinite(date.getTime()) ||
        date.toISOString() !== value ||
        date.getUTCHours() !== 0 ||
        date.getUTCMinutes() !== 0 ||
        date.getUTCSeconds() !== 0 ||
        date.getUTCMilliseconds() !== 0
    ) {
        return '—';
    }

    return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(date);
};


const formatInvoiceCycle = (value) => {
    if (
        typeof value !== 'string' ||
        !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value)
    ) {
        return '—';
    }

    const [year, month] = value.split('-');

    const months = [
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

    return `${months[Number(month) - 1]}/${year}`;
};


const CreditCardManager = ({ refreshTrigger = 0 }) => {
    const [expanded, setExpanded] = useState(false);
    const lastProcessedRefreshRef = useRef(refreshTrigger);

    const [cards, setCards] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState(null);


    const [cardSummaries, setCardSummaries] = useState({});
    const [summaryLoading, setSummaryLoading] = useState({});
    const [summaryErrors, setSummaryErrors] = useState({});

    const [expandedInvoices, setExpandedInvoices] = useState({});
    const [cardInvoices, setCardInvoices] = useState({});
    const [invoicesLoading, setInvoicesLoading] = useState({});
    const [invoicesErrors, setInvoicesErrors] = useState({});


    const [expandedInvoiceDetails, setExpandedInvoiceDetails] = useState({});
    const [invoiceDetails, setInvoiceDetails] = useState({});
    const [invoiceDetailsLoading, setInvoiceDetailsLoading] = useState({});
    const [invoiceDetailsErrors, setInvoiceDetailsErrors] = useState({});


    const [showForm, setShowForm] = useState(false);
    const [editingCard, setEditingCard] = useState(null);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState(null);


    const [statusUpdating, setStatusUpdating] = useState({});
    const [statusErrors, setStatusErrors] = useState({});


    const [formData, setFormData] = useState({
        name: '',
        institution: '',
        creditLimit: '',
        closingDay: '',
        dueDay: '',
        notes: '',
    });




    const handleNewCard = () => {
        if (
            saving ||
            loading ||
            showForm ||
            Boolean(loadError) ||
            Object.values(statusUpdating).some(Boolean) ||
            Object.values(summaryLoading).some(Boolean) ||
            Object.values(invoicesLoading).some(Boolean) ||
            Object.values(invoiceDetailsLoading).some(Boolean)
        ) {
            return;
        }

        setEditingCard(null);
        setFormError(null);

        setFormData({
            name: '',
            institution: '',
            creditLimit: '',
            closingDay: '',
            dueDay: '',
            notes: '',
        });

        setShowForm(true);
    };




    const handleEditCard = (card) => {
        if (
            !card?._id ||
            saving ||
            loading ||
            showForm ||
            Object.values(statusUpdating).some(Boolean) ||
            Object.values(summaryLoading).some(Boolean) ||
            Object.values(invoicesLoading).some(Boolean) ||
            Object.values(invoiceDetailsLoading).some(Boolean)
        ) {
            return;
        }

        setEditingCard(card);
        setFormError(null);

        setFormData({
            name: card.name || '',
            institution: card.institution || '',
            creditLimit: String(card.creditLimit ?? ''),
            closingDay: String(card.closingDay ?? ''),
            dueDay: String(card.dueDay ?? ''),
            notes: card.notes || '',
        });

        setShowForm(true);
    };


    const handleCloseForm = () => {
        if (saving) return;

        setShowForm(false);
        setEditingCard(null);
        setFormError(null);

        setFormData({
            name: '',
            institution: '',
            creditLimit: '',
            closingDay: '',
            dueDay: '',
            notes: '',
        });
    };


    const handleFormChange = (field, value) => {
        if (saving) return;

        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));

        setFormError(null);
    };


    const validateCardForm = () => {
        if (!formData.name.trim()) {
            return 'Informe o nome do cartão.';
        }

        if (!formData.institution.trim()) {
            return 'Informe a instituição financeira.';
        }

        if (!formData.creditLimit.trim()) {
            return 'Informe o limite total do cartão.';
        }

        const creditLimit = Number(formData.creditLimit);

        if (!Number.isFinite(creditLimit) || creditLimit < 0) {
            return 'Informe um limite total válido, maior ou igual a zero.';
        }

        const limitInCents = Math.round(creditLimit * 100);

        if (
            !Number.isSafeInteger(limitInCents) ||
            Math.abs(creditLimit - limitInCents / 100) > 0.00000001
        ) {
            return 'Informe um limite monetário válido, com até duas casas decimais.';
        }

        const closingDay = Number(formData.closingDay);

        if (
            !Number.isInteger(closingDay) ||
            closingDay < 1 ||
            closingDay > 31
        ) {
            return 'Informe um dia de fechamento entre 1 e 31.';
        }

        const dueDay = Number(formData.dueDay);

        if (
            !Number.isInteger(dueDay) ||
            dueDay < 1 ||
            dueDay > 31
        ) {
            return 'Informe um dia de vencimento entre 1 e 31.';
        }

        return null;
    };




    const handleSaveCard = async () => {
        if (
            !showForm ||
            saving ||
            loading ||
            Object.values(statusUpdating).some(Boolean) ||
            Object.values(summaryLoading).some(Boolean) ||
            Object.values(invoicesLoading).some(Boolean) ||
            Object.values(invoiceDetailsLoading).some(Boolean)
        ) {
            return;
        }

        const validationError = validateCardForm();

        if (validationError) {
            setFormError(validationError);
            return;
        }

        const payload = {
            name: formData.name.trim(),
            institution: formData.institution.trim(),
            creditLimit: Math.round(Number(formData.creditLimit) * 100) / 100,
            closingDay: Number(formData.closingDay),
            dueDay: Number(formData.dueDay),
            notes: formData.notes.trim(),
        };

        try {
            setSaving(true);
            setFormError(null);

            if (editingCard) {
                await creditCardService.update(editingCard._id, payload);
            } else {
                await creditCardService.create(payload);
            }

            setShowForm(false);
            setEditingCard(null);
            setFormError(null);

            setFormData({
                name: '',
                institution: '',
                creditLimit: '',
                closingDay: '',
                dueDay: '',
                notes: '',
            });

            await loadCreditCards();

        } catch (error) {
            console.error('Erro ao salvar cartão de crédito:', error);

            setFormError(
                error.response?.data?.error ||
                'Não foi possível salvar o cartão de crédito.'
            );
        } finally {
            setSaving(false);
        }
    };


    const handleToggleCardStatus = async (card) => {
        if (
            !card?._id ||
            typeof card.active !== 'boolean' ||
            saving ||
            loading ||
            showForm ||
            Object.values(statusUpdating).some(Boolean) ||
            Object.values(summaryLoading).some(Boolean) ||
            Object.values(invoicesLoading).some(Boolean) ||
            Object.values(invoiceDetailsLoading).some(Boolean)
        ) {
            return;
        }

        const nextStatus = !card.active;

        const confirmationMessage = nextStatus
            ? `Deseja reativar o cartão "${card.name}"? Ele voltará a estar disponível para novas compras.`
            : `Deseja desativar o cartão "${card.name}"? As compras, faturas e obrigações financeiras existentes serão preservadas.`;

        if (!window.confirm(confirmationMessage)) {
            return;
        }

        try {
            setStatusUpdating((prev) => ({
                ...prev,
                [card._id]: true,
            }));

            setStatusErrors((prev) => ({
                ...prev,
                [card._id]: null,
            }));

            await creditCardService.updateStatus(
                card._id,
                nextStatus
            );

            await loadCreditCards();

        } catch (error) {
            console.error('Erro ao atualizar status do cartão:', error);

            setStatusErrors((prev) => ({
                ...prev,
                [card._id]:
                    error.response?.data?.error ||
                    'Não foi possível atualizar o status do cartão.',
            }));

        } finally {
            setStatusUpdating((prev) => ({
                ...prev,
                [card._id]: false,
            }));
        }
    };


    const loadCardSummary = async (cardId) => {
        if (!cardId) return;

        try {
            setSummaryLoading((prev) => ({
                ...prev,
                [cardId]: true,
            }));

            setSummaryErrors((prev) => ({
                ...prev,
                [cardId]: null,
            }));

            const response = await creditCardService.getSummary(cardId);

            const summary = response.data;

            if (
                !summary ||
                String(summary.creditCardId) !== String(cardId) ||
                !Number.isFinite(summary.creditLimit) ||
                !Number.isFinite(summary.committedLimit) ||
                !Number.isFinite(summary.availableLimit) ||
                (
                    summary.usagePercentage !== null &&
                    !Number.isFinite(summary.usagePercentage)
                ) ||
                typeof summary.limitExceeded !== 'boolean' ||
                !Number.isFinite(summary.exceededAmount)
            ) {
                throw new Error('Resumo financeiro do cartão inválido.');
            }

            setCardSummaries((prev) => ({
                ...prev,
                [cardId]: summary,
            }));

        } catch (error) {
            console.error('Erro ao carregar resumo financeiro do cartão:', error);

            setCardSummaries((prev) => {
                const updated = { ...prev };
                delete updated[cardId];
                return updated;
            });

            setSummaryErrors((prev) => ({
                ...prev,
                [cardId]:
                    error.response?.data?.error ||
                    'Não foi possível carregar os indicadores financeiros.',
            }));

        } finally {
            setSummaryLoading((prev) => ({
                ...prev,
                [cardId]: false,
            }));
        }
    };



    const loadCardInvoices = async (cardId) => {
        if (
            !cardId ||
            saving ||
            loading ||
            showForm ||
            Object.values(statusUpdating).some(Boolean) ||
            Object.values(summaryLoading).some(Boolean) ||
            Object.values(invoicesLoading).some(Boolean) ||
            Object.values(invoiceDetailsLoading).some(Boolean)
        ) {
            return;
        }

        try {
            setInvoicesLoading((prev) => ({
                ...prev,
                [cardId]: true,
            }));


            setInvoicesErrors((prev) => ({
                ...prev,
                [cardId]: null,
            }));

            const previousInvoiceIds = (
                cardInvoices[cardId] || []
            ).map((invoice) => invoice._id);

            const clearPreviousInvoiceDetails = (prev) => {
                const updated = { ...prev };

                for (const invoiceId of previousInvoiceIds) {
                    delete updated[invoiceId];
                }

                return updated;
            };

            setExpandedInvoiceDetails(clearPreviousInvoiceDetails);
            setInvoiceDetails(clearPreviousInvoiceDetails);
            setInvoiceDetailsLoading(clearPreviousInvoiceDetails);
            setInvoiceDetailsErrors(clearPreviousInvoiceDetails);

            const response = await creditCardService.getInvoices(cardId);

            if (!Array.isArray(response.data)) {
                throw new Error('Resposta inválida ao carregar faturas.');
            }


            const invoiceIds = new Set();

            for (const invoice of response.data) {
                if (
                    !invoice ||
                    typeof invoice._id !== 'string' ||
                    !/^[a-fA-F0-9]{24}$/.test(invoice._id) ||
                    String(invoice.creditCard) !== String(cardId) ||
                    invoice.type !== 'payable' ||
                    invoice.category !== 'pagamento_fatura_cartao' ||
                    typeof invoice.invoiceCycle !== 'string' ||
                    !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(invoice.invoiceCycle) ||
                    !Number.isFinite(invoice.amount) ||
                    invoice.amount <= 0 ||
                    !['pending', 'overdue', 'paid', 'cancelled'].includes(invoice.status) ||
                    invoiceIds.has(invoice._id)
                ) {
                    throw new Error('A consulta retornou uma fatura com dados inválidos.');
                }


                const dueDate = new Date(invoice.dueDate);

                if (
                    typeof invoice.dueDate !== 'string' ||
                    !Number.isFinite(dueDate.getTime()) ||
                    dueDate.toISOString() !== invoice.dueDate ||
                    dueDate.getUTCHours() !== 0 ||
                    dueDate.getUTCMinutes() !== 0 ||
                    dueDate.getUTCSeconds() !== 0 ||
                    dueDate.getUTCMilliseconds() !== 0 ||
                    dueDate.toISOString().slice(0, 7) !== invoice.invoiceCycle
                ) {
                    throw new Error('A consulta retornou uma fatura com vencimento inválido.');
                }


                if (invoice.status === 'paid') {
                    const paymentDate = new Date(invoice.paymentDate);

                    if (
                        typeof invoice.paymentDate !== 'string' ||
                        !Number.isFinite(paymentDate.getTime()) ||
                        paymentDate.toISOString() !== invoice.paymentDate ||
                        paymentDate.getUTCHours() !== 0 ||
                        paymentDate.getUTCMinutes() !== 0 ||
                        paymentDate.getUTCSeconds() !== 0 ||
                        paymentDate.getUTCMilliseconds() !== 0
                    ) {
                        throw new Error('A consulta retornou uma fatura paga com data de pagamento inválida.');
                    }

                } else if (
                    invoice.paymentDate !== null &&
                    invoice.paymentDate !== undefined
                ) {
                    throw new Error('A consulta retornou uma fatura não liquidada com data de pagamento.');
                }


                invoiceIds.add(invoice._id);
            }


            setCardInvoices((prev) => ({
                ...prev,
                [cardId]: response.data,
            }));

        } catch (error) {
            console.error('Erro ao carregar faturas do cartão:', error);

            setCardInvoices((prev) => {
                const updated = { ...prev };
                delete updated[cardId];
                return updated;
            });

            setInvoicesErrors((prev) => ({
                ...prev,
                [cardId]:
                    error.response?.data?.error ||
                    'Não foi possível carregar as faturas do cartão.',
            }));

        } finally {
            setInvoicesLoading((prev) => ({
                ...prev,
                [cardId]: false,
            }));
        }
    };


    const loadInvoiceDetails = async (cardId, invoiceId) => {
        if (
            !cardId ||
            !invoiceId ||
            saving ||
            loading ||
            showForm ||
            Object.values(statusUpdating).some(Boolean) ||
            Object.values(summaryLoading).some(Boolean) ||
            Object.values(invoicesLoading).some(Boolean) ||
            Object.values(invoiceDetailsLoading).some(Boolean)
        ) {
            return;
        }

        try {
            setInvoiceDetailsLoading((prev) => ({
                ...prev,
                [invoiceId]: true,
            }));

            setInvoiceDetailsErrors((prev) => ({
                ...prev,
                [invoiceId]: null,
            }));

            const response = await creditCardService.getInvoiceDetails(
                cardId,
                invoiceId
            );

            const details = response.data;

            if (
                !details ||
                String(details.invoiceId) !== String(invoiceId) ||
                String(details.creditCardId) !== String(cardId) ||
                !Array.isArray(details.items)
            ) {
                throw new Error('Resposta inválida ao carregar detalhes da fatura.');
            }


            if (
                !Number.isInteger(details.itemsCount) ||
                details.itemsCount <= 0 ||
                details.itemsCount !== details.items.length
            ) {
                throw new Error('Quantidade de itens da fatura inválida.');
            }


            const invoiceDueDate = new Date(details.dueDate);

            if (
                typeof details.dueDate !== 'string' ||
                !Number.isFinite(invoiceDueDate.getTime()) ||
                invoiceDueDate.toISOString() !== details.dueDate ||
                invoiceDueDate.getUTCHours() !== 0 ||
                invoiceDueDate.getUTCMinutes() !== 0 ||
                invoiceDueDate.getUTCSeconds() !== 0 ||
                invoiceDueDate.getUTCMilliseconds() !== 0 ||
                typeof details.invoiceCycle !== 'string' ||
                !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(details.invoiceCycle) ||
                invoiceDueDate.toISOString().slice(0, 7) !== details.invoiceCycle
            ) {
                throw new Error('O detalhamento contém um vencimento de fatura inválido.');
            }


            const sourceEntryIds = new Set();

            for (const item of details.items) {
                if (
                    !item ||
                    typeof item.sourceEntryId !== 'string' ||
                    !/^[a-fA-F0-9]{24}$/.test(item.sourceEntryId) ||
                    typeof item.description !== 'string' ||
                    !item.description.trim() ||
                    typeof item.category !== 'string' ||
                    !item.category.trim() ||
                    typeof item.dreGroup !== 'string' ||
                    !item.dreGroup.trim() ||
                    typeof item.costCenter !== 'string' ||
                    !item.costCenter.trim() ||
                    !Number.isFinite(item.purchaseAmount) ||
                    item.purchaseAmount <= 0 ||
                    !Number.isFinite(item.installmentAmount) ||
                    item.installmentAmount <= 0 ||
                    item.installmentAmount > item.purchaseAmount ||
                    !Number.isInteger(item.totalInstallments) ||
                    item.totalInstallments < 1 ||
                    item.totalInstallments > 120 ||
                    !Number.isInteger(item.installmentNumber) ||
                    item.installmentNumber < 1 ||
                    item.installmentNumber > item.totalInstallments ||
                    sourceEntryIds.has(item.sourceEntryId)
                ) {
                    throw new Error('A fatura contém uma compra ou parcela com dados inválidos.');
                }


                const purchaseDate = new Date(item.purchaseDate);

                if (
                    typeof item.purchaseDate !== 'string' ||
                    !Number.isFinite(purchaseDate.getTime()) ||
                    purchaseDate.toISOString() !== item.purchaseDate ||
                    purchaseDate.getUTCHours() !== 0 ||
                    purchaseDate.getUTCMinutes() !== 0 ||
                    purchaseDate.getUTCSeconds() !== 0 ||
                    purchaseDate.getUTCMilliseconds() !== 0 ||
                    purchaseDate.getTime() > invoiceDueDate.getTime()
                ) {
                    throw new Error('A fatura contém uma compra com data inválida.');
                }


                sourceEntryIds.add(item.sourceEntryId);
            }


            const invoiceAmountInCents = Math.round(details.amount * 100);

            if (
                !Number.isFinite(details.amount) ||
                details.amount <= 0 ||
                !Number.isSafeInteger(invoiceAmountInCents) ||
                invoiceAmountInCents <= 0 ||
                Math.abs(details.amount - invoiceAmountInCents / 100) > 0.00000001
            ) {
                throw new Error('O valor total da fatura é inválido.');
            }

            let installmentsTotalInCents = 0;

            for (const item of details.items) {
                const purchaseAmountInCents = Math.round(item.purchaseAmount * 100);
                const installmentAmountInCents = Math.round(item.installmentAmount * 100);

                if (
                    !Number.isSafeInteger(purchaseAmountInCents) ||
                    purchaseAmountInCents <= 0 ||
                    !Number.isSafeInteger(installmentAmountInCents) ||
                    installmentAmountInCents <= 0 ||
                    Math.abs(item.purchaseAmount - purchaseAmountInCents / 100) > 0.00000001 ||
                    Math.abs(item.installmentAmount - installmentAmountInCents / 100) > 0.00000001
                ) {
                    throw new Error('A fatura contém valores monetários inválidos.');
                }

                installmentsTotalInCents += installmentAmountInCents;

                if (!Number.isSafeInteger(installmentsTotalInCents)) {
                    throw new Error('O total das parcelas excede o limite monetário seguro.');
                }
            }

            if (installmentsTotalInCents !== invoiceAmountInCents) {
                throw new Error('A soma das parcelas não corresponde ao valor total da fatura.');
            }


            const listedInvoice = cardInvoices[cardId]?.find(
                (invoice) => invoice._id === invoiceId
            );

            if (!listedInvoice) {
                throw new Error('A fatura não foi localizada na listagem atual.');
            }

            if (
                details.invoiceCycle !== listedInvoice.invoiceCycle ||
                details.dueDate !== listedInvoice.dueDate ||
                details.status !== listedInvoice.status ||
                Math.round(listedInvoice.amount * 100) !== invoiceAmountInCents ||
                (details.paymentDate ?? null) !== (listedInvoice.paymentDate ?? null)
            ) {
                throw new Error('Os dados da fatura foram alterados. Atualize a listagem antes de consultar novamente.');
            }

            setInvoiceDetails((prev) => ({
                ...prev,
                [invoiceId]: details,
            }));

        } catch (error) {
            console.error('Erro ao carregar detalhes da fatura:', error);

            setInvoiceDetails((prev) => {
                const updated = { ...prev };
                delete updated[invoiceId];
                return updated;
            });


            setInvoiceDetailsErrors((prev) => ({
                ...prev,
                [invoiceId]:
                    error.response?.data?.error ||
                    (!error.isAxiosError && error.message) ||
                    'Não foi possível carregar os detalhes da fatura.',
            }));

        } finally {
            setInvoiceDetailsLoading((prev) => ({
                ...prev,
                [invoiceId]: false,
            }));
        }
    };


    const handleToggleInvoiceDetails = (cardId, invoiceId) => {
        if (
            !cardId ||
            !invoiceId ||
            saving ||
            loading ||
            showForm ||
            Object.values(statusUpdating).some(Boolean) ||
            Object.values(summaryLoading).some(Boolean) ||
            Object.values(invoicesLoading).some(Boolean) ||
            Object.values(invoiceDetailsLoading).some(Boolean)
        ) {
            return;
        }

        const listedInvoice = cardInvoices[cardId]?.find(
            (invoice) => invoice._id === invoiceId
        );

        if (!expandedInvoices[cardId] || !listedInvoice) {
            return;
        }

        const isExpanded = Boolean(
            expandedInvoiceDetails[invoiceId]
        );

        setExpandedInvoiceDetails((prev) => ({
            ...prev,
            [invoiceId]: !isExpanded,
        }));

        if (!isExpanded) {
            loadInvoiceDetails(cardId, invoiceId);
        }
    };

    const handleToggleInvoices = (cardId) => {
        if (
            !cardId ||
            saving ||
            loading ||
            showForm ||
            Object.values(statusUpdating).some(Boolean) ||
            Object.values(summaryLoading).some(Boolean) ||
            Object.values(invoicesLoading).some(Boolean) ||
            Object.values(invoiceDetailsLoading).some(Boolean)
        ) {
            return;
        }

        const isExpanded = Boolean(expandedInvoices[cardId]);

        setExpandedInvoices((prev) => ({
            ...prev,
            [cardId]: !isExpanded,
        }));

        if (!isExpanded) {
            loadCardInvoices(cardId);
        }
    };




    const loadCreditCards = async () => {
        if (
            Object.values(invoicesLoading).some(Boolean) ||
            Object.values(invoiceDetailsLoading).some(Boolean)
        ) {
            return;
        }

        try {
            setLoading(true);
            setLoadError(null);


            const response = await creditCardService.getAll();

            if (!Array.isArray(response.data)) {
                throw new Error('Resposta inválida ao carregar cartões.');
            }

            setCards(response.data);

            setCardSummaries({});
            setSummaryLoading({});
            setSummaryErrors({});


            setExpandedInvoices({});
            setCardInvoices({});
            setInvoicesLoading({});
            setInvoicesErrors({});

            setExpandedInvoiceDetails({});
            setInvoiceDetails({});
            setInvoiceDetailsLoading({});
            setInvoiceDetailsErrors({});

            await Promise.all(
                response.data.map((card) =>
                    loadCardSummary(card._id)
                )
            );

        } catch (error) {

            console.error('Erro ao carregar cartões de crédito:', error);

            setLoadError(
                error.response?.data?.error ||
                'Não foi possível carregar os cartões de crédito.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (lastProcessedRefreshRef.current === refreshTrigger) {
            return;
        }

        if (
            saving ||
            loading ||
            showForm ||
            Object.values(statusUpdating).some(Boolean) ||
            Object.values(summaryLoading).some(Boolean) ||
            Object.values(invoicesLoading).some(Boolean) ||
            Object.values(invoiceDetailsLoading).some(Boolean)
        ) {
            return;
        }

        lastProcessedRefreshRef.current = refreshTrigger;

        if (expanded) {
            loadCreditCards();
        }
    }, [
        refreshTrigger,
        expanded,
        saving,
        loading,
        showForm,
        statusUpdating,
        summaryLoading,
        invoicesLoading,
        invoiceDetailsLoading,
    ]);

    return (
        <div className="bg-white rounded-2xl shadow-sm border p-5 mb-6">
            <button
                type="button"



                onClick={() => {
                    if (
                        saving ||
                        loading ||
                        Object.values(statusUpdating).some(Boolean) ||
                        Object.values(summaryLoading).some(Boolean) ||
                        Object.values(invoicesLoading).some(Boolean) ||
                        Object.values(invoiceDetailsLoading).some(Boolean)
                    ) {
                        return;
                    }

                    if (!expanded) {
                        loadCreditCards();
                    }

                    setExpanded((prev) => !prev);
                }}

                disabled={
                    saving ||
                    loading ||
                    Object.values(statusUpdating).some(Boolean) ||
                    Object.values(summaryLoading).some(Boolean) ||
                    Object.values(invoicesLoading).some(Boolean) ||
                    Object.values(invoiceDetailsLoading).some(Boolean)
                }
                aria-expanded={expanded}
                className="w-full flex items-center justify-between gap-4 text-left disabled:cursor-not-allowed"
            >
                <div className="flex items-center gap-3">
                    <div className="bg-amber-100 p-3 rounded-xl">
                        <CreditCard className="w-6 h-6 text-amber-600" />
                    </div>

                    <div>
                        <h2 className="text-lg font-semibold text-gray-900">
                            Cartões de Crédito
                        </h2>

                        <p className="text-sm text-gray-600">
                            Gerenciamento de limites, compras e faturas
                        </p>
                    </div>
                </div>

                {expanded ? (
                    <ChevronUp className="w-5 h-5 text-gray-500 shrink-0" />
                ) : (
                    <ChevronDown className="w-5 h-5 text-gray-500 shrink-0" />
                )}
            </button>


            {expanded && (
                <div className="mt-5 pt-5 border-t border-gray-200">

                    <div className="flex items-center justify-between gap-3 mb-5">
                        <h3 className="text-sm font-semibold text-gray-700">
                            Meus cartões
                        </h3>


                        <button
                            type="button"

                            onClick={handleNewCard}

                            disabled={
                                saving ||
                                loading ||
                                showForm ||
                                Boolean(loadError) ||
                                Object.values(statusUpdating).some(Boolean) ||
                                Object.values(summaryLoading).some(Boolean) ||
                                Object.values(invoicesLoading).some(Boolean) ||
                                Object.values(invoiceDetailsLoading).some(Boolean)
                            }

                            className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            + Novo cartão
                        </button>
                    </div>


                    {showForm && (
                        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 mb-5">
                            <div className="flex items-center justify-between gap-3 mb-5">
                                <div>
                                    <h3 className="text-base font-semibold text-gray-900">
                                        {editingCard
                                            ? 'Editar cartão de crédito'
                                            : 'Novo cartão de crédito'}
                                    </h3>

                                    <p className="text-xs text-gray-500 mt-1">
                                        Informe os dados financeiros do cartão.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleCloseForm}
                                    disabled={saving}
                                    className="text-sm font-medium text-gray-500 hover:text-gray-900 disabled:opacity-50"
                                >
                                    Fechar
                                </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label
                                        htmlFor="credit-card-name"
                                        className="block text-sm font-medium text-gray-700 mb-1"
                                    >
                                        Nome do cartão *
                                    </label>

                                    <input
                                        id="credit-card-name"
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => handleFormChange('name', e.target.value)}
                                        disabled={saving}
                                        placeholder="Ex.: Santander Empresarial"
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:bg-gray-100"
                                        required
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="credit-card-institution"
                                        className="block text-sm font-medium text-gray-700 mb-1"
                                    >
                                        Instituição financeira *
                                    </label>

                                    <input
                                        id="credit-card-institution"
                                        type="text"
                                        value={formData.institution}
                                        onChange={(e) => handleFormChange('institution', e.target.value)}
                                        disabled={saving}
                                        placeholder="Ex.: Santander"
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:bg-gray-100"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                                <div>
                                    <label
                                        htmlFor="credit-card-limit"
                                        className="block text-sm font-medium text-gray-700 mb-1"
                                    >
                                        Limite total (R$) *
                                    </label>

                                    <input
                                        id="credit-card-limit"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={formData.creditLimit}
                                        onChange={(e) => handleFormChange('creditLimit', e.target.value)}
                                        disabled={saving}
                                        placeholder="0,00"
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:bg-gray-100"
                                        required
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="credit-card-closing-day"
                                        className="block text-sm font-medium text-gray-700 mb-1"
                                    >
                                        Dia de fechamento *
                                    </label>

                                    <input
                                        id="credit-card-closing-day"
                                        type="number"
                                        min="1"
                                        max="31"
                                        step="1"
                                        value={formData.closingDay}
                                        onChange={(e) => handleFormChange('closingDay', e.target.value)}
                                        disabled={saving}
                                        placeholder="Ex.: 20"
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:bg-gray-100"
                                        required
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="credit-card-due-day"
                                        className="block text-sm font-medium text-gray-700 mb-1"
                                    >
                                        Dia de vencimento *
                                    </label>

                                    <input
                                        id="credit-card-due-day"
                                        type="number"
                                        min="1"
                                        max="31"
                                        step="1"
                                        value={formData.dueDay}
                                        onChange={(e) => handleFormChange('dueDay', e.target.value)}
                                        disabled={saving}
                                        placeholder="Ex.: 27"
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:bg-gray-100"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="mt-4">
                                <label
                                    htmlFor="credit-card-notes"
                                    className="block text-sm font-medium text-gray-700 mb-1"
                                >
                                    Observações
                                </label>

                                <textarea
                                    id="credit-card-notes"
                                    rows={3}
                                    value={formData.notes}
                                    onChange={(e) => handleFormChange('notes', e.target.value)}
                                    disabled={saving}
                                    placeholder="Informações complementares sobre o cartão..."
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:bg-gray-100 resize-y"
                                />

                                <p className="text-xs text-gray-500 mt-1">
                                    Não informe números completos de cartões, senhas ou códigos de segurança.
                                </p>
                            </div>


                            {formError && (
                                <div
                                    role="alert"
                                    className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3"
                                >
                                    <p className="text-sm font-medium text-red-700">
                                        {formError}
                                    </p>
                                </div>
                            )}

                            <div className="flex flex-wrap items-center justify-end gap-3 mt-5 pt-4 border-t border-gray-200">
                                <button

                                    type="button"
                                    onClick={handleCloseForm}
                                    disabled={saving}
                                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Cancelar
                                </button>



                                <button
                                    type="button"

                                    onClick={handleSaveCard}
                                    disabled={
                                        !showForm ||
                                        saving ||
                                        loading ||
                                        Object.values(statusUpdating).some(Boolean) ||
                                        Object.values(summaryLoading).some(Boolean) ||
                                        Object.values(invoicesLoading).some(Boolean) ||
                                        Object.values(invoiceDetailsLoading).some(Boolean)
                                    }
                                    className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >

                                    {saving
                                        ? 'Salvando...'
                                        : editingCard
                                            ? 'Salvar alterações'
                                            : 'Cadastrar cartão'}
                                </button>
                            </div>
                        </div>
                    )}


                    {loading ? (
                        <div className="py-8 text-center">
                            <p className="text-sm text-gray-500 animate-pulse">
                                Carregando cartões de crédito...
                            </p>
                        </div>
                    ) : loadError ? (
                        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                            <p className="text-sm font-medium text-red-700">
                                {loadError}
                            </p>


                            <button
                                type="button"

                                onClick={loadCreditCards}
                                disabled={
                                    saving ||
                                    loading ||
                                    showForm ||
                                    Object.values(statusUpdating).some(Boolean) ||
                                    Object.values(summaryLoading).some(Boolean) ||
                                    Object.values(invoicesLoading).some(Boolean) ||
                                    Object.values(invoiceDetailsLoading).some(Boolean)
                                }
                                className="mt-3 text-sm font-medium text-red-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Tentar novamente
                            </button>

                        </div>
                    ) : cards.length === 0 ? (
                        <div className="py-8 text-center">
                            <CreditCard className="w-10 h-10 text-gray-300 mx-auto mb-3" />

                            <p className="text-sm font-medium text-gray-700">
                                Nenhum cartão cadastrado
                            </p>

                            <p className="text-xs text-gray-500 mt-1">
                                Cadastre seu primeiro cartão de crédito.
                            </p>
                        </div>
                    ) : (

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {cards.map((card) => (
                                <div
                                    key={card._id}
                                    className="border border-gray-200 rounded-xl p-4"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="bg-amber-100 p-3 rounded-xl shrink-0">
                                                <CreditCard className="w-5 h-5 text-amber-600" />
                                            </div>

                                            <div className="min-w-0">
                                                <h3 className="font-semibold text-gray-900 break-words">
                                                    {card.name}
                                                </h3>

                                                <p className="text-sm text-gray-500 break-words">
                                                    {card.institution}
                                                </p>
                                            </div>
                                        </div>

                                        <span
                                            className={`px-2 py-1 rounded-full text-xs font-medium shrink-0 ${card.active
                                                ? 'bg-green-100 text-green-700'
                                                : 'bg-gray-100 text-gray-600'
                                                }`}
                                        >
                                            {card.active ? 'Ativo' : 'Inativo'}
                                        </span>
                                    </div>


                                    {!card.active && (
                                        <div className="mt-4 bg-gray-50 border border-gray-200 rounded-lg p-3">
                                            <p className="text-sm font-semibold text-gray-700">
                                                Cartão desativado
                                            </p>

                                            <p className="text-xs text-gray-600 mt-1">
                                                Indisponível para novas compras. As faturas,
                                                parcelas e obrigações financeiras existentes
                                                permanecem registradas e poderão ser liquidadas.
                                            </p>
                                        </div>
                                    )}


                                    <div className="mt-4 pt-4 border-t border-gray-100">
                                        {summaryLoading[card._id] ? (
                                            <p className="text-sm text-gray-500 animate-pulse">
                                                Carregando indicadores financeiros...
                                            </p>
                                        ) : summaryErrors[card._id] ? (
                                            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                                <p role="alert" className="text-xs text-red-700">
                                                    {summaryErrors[card._id]}
                                                </p>


                                                <button
                                                    type="button"

                                                    onClick={() => loadCardSummary(card._id)}
                                                    disabled={
                                                        saving ||
                                                        loading ||
                                                        showForm ||
                                                        Object.values(statusUpdating).some(Boolean) ||
                                                        Object.values(summaryLoading).some(Boolean) ||
                                                        Object.values(invoicesLoading).some(Boolean) ||
                                                        Object.values(invoiceDetailsLoading).some(Boolean)
                                                    }
                                                    className="mt-2 text-xs font-medium text-red-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    Tentar novamente
                                                </button>

                                            </div>
                                        ) : cardSummaries[card._id] ? (
                                            <>

                                                <div>
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <p className="text-xs text-gray-500">
                                                            Limite total contratado
                                                        </p>

                                                        <button
                                                            type="button"
                                                            onClick={() => loadCardSummary(card._id)}
                                                            disabled={
                                                                saving ||
                                                                loading ||
                                                                showForm ||
                                                                Object.values(statusUpdating).some(Boolean) ||
                                                                Object.values(summaryLoading).some(Boolean) ||
                                                                Object.values(invoicesLoading).some(Boolean) ||
                                                                Object.values(invoiceDetailsLoading).some(Boolean)
                                                            }
                                                            className="text-xs font-medium text-amber-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                                        >
                                                            Atualizar indicadores
                                                        </button>
                                                    </div>

                                                    <p className="text-2xl font-bold text-gray-900 mt-1">
                                                        {formatCardCurrency(cardSummaries[card._id].creditLimit)}
                                                    </p>
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                                                    <div>
                                                        <p className="text-xs text-gray-500">
                                                            Limite comprometido
                                                        </p>

                                                        <p className="text-lg font-semibold text-amber-600">
                                                            {formatCardCurrency(cardSummaries[card._id].committedLimit)}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <p className="text-xs text-gray-500">
                                                            Disponível estimado
                                                        </p>

                                                        <p className={`text-lg font-semibold ${cardSummaries[card._id].availableLimit < 0
                                                            ? 'text-red-600'
                                                            : 'text-green-600'
                                                            }`}>
                                                            {formatCardCurrency(cardSummaries[card._id].availableLimit)}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="mt-5">
                                                    <div className="flex items-center justify-between gap-2 mb-2">
                                                        <p className="text-xs text-gray-500">
                                                            Utilização do limite
                                                        </p>

                                                        <p className={`text-sm font-semibold ${cardSummaries[card._id].limitExceeded
                                                            ? 'text-red-600'
                                                            : 'text-gray-900'
                                                            }`}>
                                                            {cardSummaries[card._id].usagePercentage === null
                                                                ? 'Não aplicável'
                                                                : `${cardSummaries[card._id].usagePercentage.toLocaleString('pt-BR', {
                                                                    maximumFractionDigits: 2,
                                                                })}%`}
                                                        </p>
                                                    </div>

                                                    {cardSummaries[card._id].usagePercentage !== null && (
                                                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full transition-all duration-300 ${cardSummaries[card._id].limitExceeded
                                                                    ? 'bg-red-500'
                                                                    : 'bg-amber-500'
                                                                    }`}
                                                                style={{
                                                                    width: `${Math.max(
                                                                        0,
                                                                        Math.min(
                                                                            100,
                                                                            cardSummaries[card._id].usagePercentage
                                                                        )
                                                                    )}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>

                                                {cardSummaries[card._id].limitExceeded && (
                                                    <div
                                                        role="alert"
                                                        className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3"
                                                    >
                                                        <p className="text-sm font-semibold text-red-700">
                                                            Limite excedido
                                                        </p>

                                                        <p className="text-xs text-red-600 mt-1">
                                                            O comprometimento supera o limite contratado em{' '}
                                                            <strong>
                                                                {formatCardCurrency(cardSummaries[card._id].exceededAmount)}
                                                            </strong>.
                                                        </p>
                                                    </div>
                                                )}


                                            </>
                                        ) : (

                                            <div>
                                                <p className="text-xs text-gray-500">
                                                    Indicadores financeiros indisponíveis.
                                                </p>

                                                <button
                                                    type="button"
                                                    onClick={() => loadCardSummary(card._id)}
                                                    disabled={
                                                        saving ||
                                                        loading ||
                                                        showForm ||
                                                        Object.values(statusUpdating).some(Boolean) ||
                                                        Object.values(summaryLoading).some(Boolean) ||
                                                        Object.values(invoicesLoading).some(Boolean) ||
                                                        Object.values(invoiceDetailsLoading).some(Boolean)
                                                    }
                                                    className="mt-2 text-xs font-medium text-amber-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    Consultar indicadores
                                                </button>
                                            </div>
                                        )}
                                    </div>


                                    <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-100">
                                        <div>
                                            <p className="text-xs text-gray-500">
                                                Fechamento
                                            </p>

                                            <p className="text-sm font-semibold text-gray-900">
                                                Dia {card.closingDay}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-gray-500">
                                                Vencimento
                                            </p>

                                            <p className="text-sm font-semibold text-gray-900">
                                                Dia {card.dueDay}
                                            </p>
                                        </div>
                                    </div>


                                    <div className="mt-4 pt-4 border-t border-gray-100">
                                        <button
                                            type="button"

                                            onClick={() => handleToggleInvoices(card._id)}
                                            disabled={
                                                saving ||
                                                loading ||
                                                showForm ||
                                                Object.values(statusUpdating).some(Boolean) ||
                                                Object.values(summaryLoading).some(Boolean) ||
                                                Object.values(invoicesLoading).some(Boolean) ||
                                                Object.values(invoiceDetailsLoading).some(Boolean)
                                            }
                                            aria-expanded={Boolean(expandedInvoices[card._id])}
                                            className="w-full flex items-center justify-between gap-3 px-4 py-3 border border-amber-200 rounded-lg text-sm font-medium text-amber-700 hover:bg-amber-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <span>
                                                {invoicesLoading[card._id]
                                                    ? 'Consultando faturas...'
                                                    : expandedInvoices[card._id]
                                                        ? 'Ocultar faturas'
                                                        : 'Consultar faturas'}
                                            </span>

                                            {expandedInvoices[card._id] ? (
                                                <ChevronUp className="w-4 h-4 shrink-0" />
                                            ) : (
                                                <ChevronDown className="w-4 h-4 shrink-0" />
                                            )}
                                        </button>
                                    </div>


                                    {expandedInvoices[card._id] && (
                                        <div className="mt-3 bg-gray-50 border border-gray-200 rounded-xl p-4">
                                            {invoicesLoading[card._id] ? (
                                                <p className="text-sm text-gray-500 animate-pulse" role="status">
                                                    Carregando faturas do cartão...
                                                </p>
                                            ) : invoicesErrors[card._id] ? (
                                                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                                    <p role="alert" className="text-xs text-red-700">
                                                        {invoicesErrors[card._id]}
                                                    </p>

                                                    <button
                                                        type="button"

                                                        onClick={() => loadCardInvoices(card._id)}
                                                        disabled={
                                                            saving ||
                                                            loading ||
                                                            showForm ||
                                                            Object.values(statusUpdating).some(Boolean) ||
                                                            Object.values(summaryLoading).some(Boolean) ||
                                                            Object.values(invoicesLoading).some(Boolean) ||
                                                            Object.values(invoiceDetailsLoading).some(Boolean)
                                                        }
                                                        className="mt-2 text-xs font-medium text-red-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                                    >
                                                        Tentar novamente
                                                    </button>
                                                </div>
                                            ) : !Array.isArray(cardInvoices[card._id]) ? (

                                                <div>
                                                    <p className="text-xs text-gray-500">
                                                        Informações das faturas indisponíveis.
                                                    </p>

                                                    <button
                                                        type="button"
                                                        onClick={() => loadCardInvoices(card._id)}
                                                        disabled={
                                                            saving ||
                                                            loading ||
                                                            showForm ||
                                                            Object.values(statusUpdating).some(Boolean) ||
                                                            Object.values(summaryLoading).some(Boolean) ||
                                                            Object.values(invoicesLoading).some(Boolean) ||
                                                            Object.values(invoiceDetailsLoading).some(Boolean)
                                                        }
                                                        className="mt-2 text-xs font-medium text-amber-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                                    >
                                                        Consultar faturas
                                                    </button>
                                                </div>

                                            ) : cardInvoices[card._id].length === 0 ? (
                                                <div className="py-4 text-center">
                                                    <CreditCard className="w-8 h-8 text-gray-300 mx-auto mb-2" />

                                                    <p className="text-sm font-medium text-gray-700">
                                                        Nenhuma fatura registrada
                                                    </p>


                                                    <p className="text-xs text-gray-500 mt-1">
                                                        As faturas serão geradas a partir das compras vinculadas a este cartão.
                                                    </p>

                                                    <button
                                                        type="button"
                                                        onClick={() => loadCardInvoices(card._id)}
                                                        disabled={
                                                            saving ||
                                                            loading ||
                                                            showForm ||
                                                            Object.values(statusUpdating).some(Boolean) ||
                                                            Object.values(summaryLoading).some(Boolean) ||
                                                            Object.values(invoicesLoading).some(Boolean) ||
                                                            Object.values(invoiceDetailsLoading).some(Boolean)
                                                        }
                                                        className="mt-3 text-xs font-medium text-amber-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                                    >
                                                        Atualizar faturas
                                                    </button>
                                                </div>
                                            ) : (


                                                <div className="space-y-3">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <p className="text-xs font-medium text-gray-500">
                                                            Faturas encontradas: {cardInvoices[card._id].length}
                                                        </p>

                                                        <button
                                                            type="button"
                                                            onClick={() => loadCardInvoices(card._id)}
                                                            disabled={
                                                                saving ||
                                                                loading ||
                                                                showForm ||
                                                                Object.values(statusUpdating).some(Boolean) ||
                                                                Object.values(summaryLoading).some(Boolean) ||
                                                                Object.values(invoicesLoading).some(Boolean) ||
                                                                Object.values(invoiceDetailsLoading).some(Boolean)
                                                            }
                                                            className="text-xs font-medium text-amber-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                                        >
                                                            Atualizar faturas
                                                        </button>
                                                    </div>

                                                    {cardInvoices[card._id].map((invoice) => (
                                                        <div
                                                            key={invoice._id}
                                                            className="bg-white border border-gray-200 rounded-lg p-3"
                                                        >
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <p className="text-sm font-semibold text-gray-900">
                                                                    {formatInvoiceCycle(invoice.invoiceCycle)}
                                                                </p>

                                                                <span
                                                                    className={`px-2 py-1 rounded-full text-xs font-medium ${invoice.status === 'paid'
                                                                        ? 'bg-green-100 text-green-700'
                                                                        : invoice.status === 'overdue'
                                                                            ? 'bg-red-100 text-red-700'
                                                                            : invoice.status === 'cancelled'
                                                                                ? 'bg-gray-100 text-gray-600'
                                                                                : 'bg-amber-100 text-amber-700'
                                                                        }`}
                                                                >
                                                                    {{
                                                                        pending: 'Pendente',
                                                                        overdue: 'Vencida',
                                                                        paid: 'Paga',
                                                                        cancelled: 'Cancelada',
                                                                    }[invoice.status]}
                                                                </span>
                                                            </div>

                                                            <p className="text-xl font-bold text-gray-900 mt-2">
                                                                {formatCardCurrency(invoice.amount)}
                                                            </p>

                                                            <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <span className="text-xs text-gray-500">
                                                                        Vencimento
                                                                    </span>

                                                                    <span className="text-xs font-medium text-gray-700">
                                                                        {formatCardDate(invoice.dueDate)}
                                                                    </span>
                                                                </div>

                                                                {invoice.status === 'paid' && (
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <span className="text-xs text-gray-500">
                                                                            Data de pagamento
                                                                        </span>

                                                                        <span className="text-xs font-medium text-green-700">
                                                                            {formatCardDate(invoice.paymentDate)}
                                                                        </span>
                                                                    </div>
                                                                )}
                                                            </div>

                                                            <div className="mt-3 pt-3 border-t border-gray-100">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleToggleInvoiceDetails(card._id, invoice._id)
                                                                    }
                                                                    disabled={
                                                                        saving ||
                                                                        loading ||
                                                                        showForm ||
                                                                        Object.values(statusUpdating).some(Boolean) ||
                                                                        Object.values(summaryLoading).some(Boolean) ||
                                                                        Object.values(invoicesLoading).some(Boolean) ||
                                                                        Object.values(invoiceDetailsLoading).some(Boolean)
                                                                    }
                                                                    aria-expanded={
                                                                        Boolean(expandedInvoiceDetails[invoice._id])
                                                                    }
                                                                    className="w-full flex items-center justify-between gap-2 px-3 py-2 border border-amber-200 rounded-lg text-xs font-medium text-amber-700 hover:bg-amber-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                                >
                                                                    <span>
                                                                        {invoiceDetailsLoading[invoice._id]
                                                                            ? 'Consultando detalhes...'
                                                                            : expandedInvoiceDetails[invoice._id]
                                                                                ? 'Ocultar detalhes'
                                                                                : 'Consultar detalhes'}
                                                                    </span>

                                                                    {expandedInvoiceDetails[invoice._id] ? (
                                                                        <ChevronUp className="w-4 h-4 shrink-0" />
                                                                    ) : (
                                                                        <ChevronDown className="w-4 h-4 shrink-0" />
                                                                    )}
                                                                </button>
                                                            </div>


                                                            {expandedInvoiceDetails[invoice._id] && (
                                                                <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-3">
                                                                    {invoiceDetailsLoading[invoice._id] ? (
                                                                        <p
                                                                            role="status"
                                                                            className="text-xs text-gray-500 animate-pulse"
                                                                        >
                                                                            Carregando compras e parcelas da fatura...
                                                                        </p>
                                                                    ) : invoiceDetailsErrors[invoice._id] ? (
                                                                        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                                                            <p role="alert" className="text-xs text-red-700">
                                                                                {invoiceDetailsErrors[invoice._id]}
                                                                            </p>

                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    loadInvoiceDetails(card._id, invoice._id)
                                                                                }
                                                                                disabled={
                                                                                    saving ||
                                                                                    loading ||
                                                                                    showForm ||
                                                                                    Object.values(statusUpdating).some(Boolean) ||
                                                                                    Object.values(summaryLoading).some(Boolean) ||
                                                                                    Object.values(invoicesLoading).some(Boolean) ||
                                                                                    Object.values(invoiceDetailsLoading).some(Boolean)
                                                                                }
                                                                                className="mt-2 text-xs font-medium text-red-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                                                            >
                                                                                Tentar novamente
                                                                            </button>
                                                                        </div>

                                                                    ) : !invoiceDetails[invoice._id] ? (

                                                                        <div>
                                                                            <p className="text-xs text-gray-500">
                                                                                Detalhes da fatura indisponíveis.
                                                                            </p>

                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    loadInvoiceDetails(card._id, invoice._id)
                                                                                }
                                                                                disabled={
                                                                                    saving ||
                                                                                    loading ||
                                                                                    showForm ||
                                                                                    Object.values(statusUpdating).some(Boolean) ||
                                                                                    Object.values(summaryLoading).some(Boolean) ||
                                                                                    Object.values(invoicesLoading).some(Boolean) ||
                                                                                    Object.values(invoiceDetailsLoading).some(Boolean)
                                                                                }
                                                                                className="mt-2 text-xs font-medium text-amber-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                                                            >
                                                                                Consultar detalhes
                                                                            </button>
                                                                        </div>
                                                                    ) : (

                                                                        <div className="space-y-3">
                                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                                <p className="text-xs font-semibold text-gray-700">
                                                                                    Compras e parcelas
                                                                                </p>


                                                                                <div className="flex flex-wrap items-center gap-3">
                                                                                    <span className="text-xs text-gray-500">
                                                                                        {invoiceDetails[invoice._id].itemsCount}{' '}
                                                                                        {invoiceDetails[invoice._id].itemsCount === 1
                                                                                            ? 'item'
                                                                                            : 'itens'}
                                                                                    </span>

                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() =>
                                                                                            loadInvoiceDetails(card._id, invoice._id)
                                                                                        }
                                                                                        disabled={
                                                                                            saving ||
                                                                                            loading ||
                                                                                            showForm ||
                                                                                            Object.values(statusUpdating).some(Boolean) ||
                                                                                            Object.values(summaryLoading).some(Boolean) ||
                                                                                            Object.values(invoicesLoading).some(Boolean) ||
                                                                                            Object.values(invoiceDetailsLoading).some(Boolean)
                                                                                        }
                                                                                        className="text-xs font-medium text-amber-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                                                                    >
                                                                                        Atualizar detalhes
                                                                                    </button>
                                                                                </div>
                                                                            </div>

                                                                            {invoiceDetails[invoice._id].items.map((item) => (
                                                                                <div
                                                                                    key={item.sourceEntryId}
                                                                                    className="bg-white border border-gray-200 rounded-lg p-3"
                                                                                >
                                                                                    <p className="text-sm font-semibold text-gray-900 break-words">
                                                                                        {item.description}
                                                                                    </p>


                                                                                    <p className="text-xs text-gray-500 mt-1">
                                                                                        Compra em {formatCardDate(item.purchaseDate)}
                                                                                    </p>

                                                                                    <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
                                                                                        <div className="flex items-center justify-between gap-2">
                                                                                            <span className="text-xs text-gray-500">
                                                                                                Valor original da compra
                                                                                            </span>

                                                                                            <span className="text-xs font-medium text-gray-700">
                                                                                                {formatCardCurrency(item.purchaseAmount)}
                                                                                            </span>
                                                                                        </div>

                                                                                        <div className="flex items-center justify-between gap-2">
                                                                                            <span className="text-xs text-gray-500">
                                                                                                Parcela
                                                                                            </span>

                                                                                            <span className="text-xs font-medium text-gray-700">
                                                                                                {item.installmentNumber}/{item.totalInstallments}
                                                                                            </span>
                                                                                        </div>

                                                                                        <div className="flex items-center justify-between gap-2">
                                                                                            <span className="text-xs font-medium text-gray-700">
                                                                                                Valor nesta fatura
                                                                                            </span>

                                                                                            <span className="text-sm font-semibold text-amber-700">
                                                                                                {formatCardCurrency(item.installmentAmount)}
                                                                                            </span>
                                                                                        </div>
                                                                                    </div>

                                                                                </div>
                                                                            ))}

                                                                            <div className="mt-3 pt-3 border-t border-gray-200">
                                                                                <div className="flex items-center justify-between gap-3 bg-amber-50 border border-amber-200 rounded-lg p-3">
                                                                                    <span className="text-xs font-semibold text-amber-800">
                                                                                        Total das parcelas nesta fatura
                                                                                    </span>

                                                                                    <span className="text-base font-bold text-amber-800">
                                                                                        {formatCardCurrency(invoiceDetails[invoice._id].amount)}
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}


                                    {statusErrors[card._id] && (
                                        <div
                                            role="alert"
                                            className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3"
                                        >
                                            <p className="text-sm font-semibold text-red-700">
                                                Falha na atualização do status
                                            </p>

                                            <p className="text-xs text-red-600 mt-1">
                                                {statusErrors[card._id]}
                                            </p>
                                        </div>
                                    )}


                                    <div className="flex flex-wrap items-center justify-end gap-2 mt-4 pt-4 border-t border-gray-100">
                                        <button
                                            type="button"

                                            onClick={() => handleToggleCardStatus(card)}

                                            disabled={
                                                saving ||
                                                loading ||
                                                showForm ||
                                                Object.values(statusUpdating).some(Boolean) ||
                                                Object.values(summaryLoading).some(Boolean) ||
                                                Object.values(invoicesLoading).some(Boolean) ||
                                                Object.values(invoiceDetailsLoading).some(Boolean)
                                            }

                                            className={`px-3 py-2 border rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${card.active
                                                ? 'border-red-200 text-red-700 hover:bg-red-50'
                                                : 'border-green-200 text-green-700 hover:bg-green-50'
                                                }`}
                                        >
                                            {statusUpdating[card._id]
                                                ? 'Atualizando...'
                                                : card.active
                                                    ? 'Desativar cartão'
                                                    : 'Reativar cartão'}
                                        </button>

                                        <button
                                            type="button"


                                            onClick={() => handleEditCard(card)}
                                            disabled={
                                                saving ||
                                                loading ||
                                                showForm ||
                                                Object.values(statusUpdating).some(Boolean) ||
                                                Object.values(summaryLoading).some(Boolean) ||
                                                Object.values(invoicesLoading).some(Boolean) ||
                                                Object.values(invoiceDetailsLoading).some(Boolean)
                                            }

                                            className="px-3 py-2 border border-amber-200 rounded-lg text-sm font-medium text-amber-700 hover:bg-amber-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Editar cartão
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default CreditCardManager;
