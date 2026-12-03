import React, { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { creditCardService } from '../services/api';

const getTodayInputDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const normalizeDateForInput = (date) => {
  if (!date) return '';

  if (typeof date === 'string') {
    return date.slice(0, 10);
  }

  return '';
};

const EntryForm = ({ onSubmit, onClose, initialData = null }) => {
  const normalizeInitialData = (data) => {
    if (!data) {
      return {
        type: 'income',
        date: getTodayInputDate(),
        description: '',
        amount: '',
        category: '',
        channel: '',
        costCenter: '',
        paymentMethod: '',
        dreGroup: '',
        notes: '',
      };
    }

    return {
      ...data,
      date: normalizeDateForInput(data.date),
      amount: data.amount || '',
      channel: data.channel || '',
      costCenter: data.costCenter || '',
      paymentMethod: data.paymentMethod || '',
      notes: data.notes || '',
    };
  };

  const [formData, setFormData] = useState(normalizeInitialData(initialData));

  const [creditCards, setCreditCards] = useState([]);
  const [creditCardsLoading, setCreditCardsLoading] = useState(false);
  const [creditCardsError, setCreditCardsError] = useState(null);

  const [selectedCreditCard, setSelectedCreditCard] = useState('');
  const [totalInstallments, setTotalInstallments] = useState('1');
  const [manualFirstDueDate, setManualFirstDueDate] = useState('');

  const [creditCardValidationError, setCreditCardValidationError] = useState(null);

  const submissionLockRef = useRef(false);

  const [isSubmitting, setIsSubmitting] = useState(false);





  const isCreditCardExpense =
        !initialData &&
        formData.type === 'expense' &&
        formData.paymentMethod === 'credito';
    const selectedCardForPurchase = creditCards.find(
        (card) =>
            card._id === selectedCreditCard &&
            card.active === true
    );

    const requiresManualFirstDueDate = Boolean(
        isCreditCardExpense &&
        selectedCardForPurchase &&
        selectedCardForPurchase.closingDay >= 28 &&
        selectedCardForPurchase.dueDay >
        selectedCardForPurchase.closingDay
    );

    useEffect(() => {

        if (!isCreditCardExpense) {
            setCreditCards([]);
            setCreditCardsLoading(false);
            setCreditCardsError(null);

            setSelectedCreditCard('');
            setTotalInstallments('1');
            setManualFirstDueDate('');

            setCreditCardValidationError(null);

            return;
        }

        let cancelled = false;

        const loadCreditCards = async () => {
            try {
                setCreditCardsLoading(true);
                setCreditCardsError(null);
                setCreditCards([]);

                const response = await creditCardService.getAll();

                if (!Array.isArray(response.data)) {
                    throw new Error('Resposta inválida ao consultar cartões.');
                }

                const activeCards = response.data.filter(
                    (card) => card?.active === true
                );

                if (!cancelled) {
                    setCreditCards(activeCards);
                }
            } catch (error) {
                if (!cancelled) {
                    console.error('Erro ao consultar cartões de crédito:', error);

                    setCreditCards([]);
                    setCreditCardsError(
                        error.response?.data?.error ||
                        'Não foi possível consultar os cartões de crédito.'
                    );
                }
            } finally {
                if (!cancelled) {
                    setCreditCardsLoading(false);
                }
            }
        };

        loadCreditCards();

        return () => {
            cancelled = true;
        };
    }, [isCreditCardExpense]);

  const categories = {
    income: [
      { value: 'vendas_loja_fisica', label: 'Venda Loja Física', dreGroup: 'receita_bruta' },
      { value: 'vendas_delivery', label: 'Venda Delivery', dreGroup: 'receita_bruta' },
      { value: 'vendas_ifood', label: 'Venda iFood', dreGroup: 'receita_bruta' },
      { value: 'vendas_lounge', label: 'Venda Lounge', dreGroup: 'receita_bruta' },
      { value: 'eventos', label: 'Eventos', dreGroup: 'receita_bruta' },
      { value: 'emprestimos_recebidos', label: 'Empréstimos Recebidos', dreGroup: 'movimentacoes_financeiras' },
      { value: 'outras_receitas', label: 'Outras Receitas', dreGroup: 'outras_receitas' },
    ],
    expense: [
      { value: 'compras_mercadorias', label: 'Compras de Mercadorias', dreGroup: 'cmv' },
      { value: 'funcionarios', label: 'Funcionários', dreGroup: 'despesas_operacionais' },
      { value: 'perdas', label: 'Perdas', dreGroup: 'outras_despesas' },
      { value: 'motoboy', label: 'Motoboy', dreGroup: 'despesas_operacionais' },
      { value: 'aluguel', label: 'Aluguel', dreGroup: 'despesas_operacionais' },
      { value: 'energia', label: 'Energia', dreGroup: 'despesas_operacionais' },
      { value: 'agua', label: 'Água', dreGroup: 'despesas_operacionais' },
      { value: 'internet', label: 'Internet', dreGroup: 'despesas_operacionais' },
      { value: 'sistema', label: 'Sistema', dreGroup: 'despesas_operacionais' },
      { value: 'contador', label: 'Contador', dreGroup: 'despesas_operacionais' },
      { value: 'marketing', label: 'Marketing', dreGroup: 'despesas_operacionais' },
      { value: 'taxas_cartao', label: 'Taxas de Cartão', dreGroup: 'despesas_financeiras' },
      { value: 'taxas_mercado_pago', label: 'Taxas Mercado Pago', dreGroup: 'despesas_financeiras' },
      { value: 'taxas_ifood', label: 'Taxas iFood', dreGroup: 'despesas_financeiras' },
      { value: 'emprestimos', label: 'Empréstimos', dreGroup: 'despesas_financeiras' },
      { value: 'amortizacao_emprestimos', label: 'Amortização de Empréstimos', dreGroup: 'movimentacoes_financeiras' },
      { value: 'juros', label: 'Juros', dreGroup: 'despesas_financeiras' },
      { value: 'impostos', label: 'Impostos', dreGroup: 'deducoes' },
      { value: 'manutencao', label: 'Manutenção', dreGroup: 'despesas_operacionais' },
      { value: 'materiais_limpeza', label: 'Materiais de Limpeza', dreGroup: 'despesas_operacionais' },
      { value: 'embalagens', label: 'Embalagens', dreGroup: 'despesas_operacionais' },
      { value: 'outras_despesas', label: 'Outras Despesas', dreGroup: 'outras_despesas' },
    ],
  };

  const channels = [
    { value: 'loja_fisica', label: 'Loja Física' },
    { value: 'bebcom_delivery', label: 'Bebcom Delivery' },
    { value: 'ifood', label: 'iFood' },
    { value: 'whatsapp', label: 'WhatsApp' },
    { value: 'bebcom_lounge', label: 'Bebcom Lounge' },
    { value: 'eventos', label: 'Eventos' },
    { value: 'outros', label: 'Outros' },
  ];

  const costCenters = [
    { value: 'operacao_loja', label: 'Operação Loja' },
    { value: 'delivery', label: 'Delivery' },
    { value: 'ifood', label: 'iFood' },
    { value: 'lounge', label: 'Lounge' },
    { value: 'marketing', label: 'Marketing' },
    { value: 'administrativo', label: 'Administrativo' },
    { value: 'estrutura', label: 'Estrutura' },
    { value: 'impostos', label: 'Impostos' },
    { value: 'financeiro', label: 'Financeiro' },
    { value: 'estoque', label: 'Estoque' },
    { value: 'outros', label: 'Outros' },
  ];

  const paymentMethods = [
    { value: 'dinheiro', label: 'Dinheiro' },
    { value: 'pix', label: 'PIX' },
    { value: 'debito', label: 'Débito' },
    { value: 'credito', label: 'Crédito' },
    { value: 'mercado_pago', label: 'Mercado Pago' },
    { value: 'ifood_repasse', label: 'iFood Repasse' },
    { value: 'boleto', label: 'Boleto' },
    { value: 'voucher', label: 'Voucher' },
    { value: 'outros', label: 'Outros' },
  ];

  const handleChange = (e) => {
      const { name, value } = e.target;

      if (
          name === 'date' &&
          isCreditCardExpense &&
          value !== formData.date
      ) {
          setManualFirstDueDate('');
          setCreditCardValidationError(null);
      }


      if (
          name === 'amount' &&
          isCreditCardExpense &&
          value !== formData.amount
      ) {
          setCreditCardValidationError(null);
      }

    if (name === 'type') {
      setFormData({
        ...formData,
        type: value,
        category: '',
        dreGroup: '',
        channel: value === 'income' ? formData.channel : '',
        costCenter: value === 'expense' ? formData.costCenter : '',
      });
      return;
    }

    if (name === 'category') {
      const selectedCategory = categories[formData.type].find(
        (cat) => cat.value === value
      );

      setFormData({
        ...formData,
        category: value,
        dreGroup: selectedCategory?.dreGroup || '',
      });
      return;
    }

    setFormData({
      ...formData,
      [name]: value,
    });
  };


    const validateCreditCardPurchase = () => {
        if (creditCardsLoading) {
            return 'Aguarde a conclusão da consulta dos cartões de crédito.';
        }

        if (creditCardsError) {
            return 'Não foi possível consultar os cartões de crédito.';
        }

        if (creditCards.length === 0) {
            return 'Nenhum cartão de crédito ativo está disponível.';
        }

        if (
            !selectedCreditCard ||
            !/^[a-fA-F0-9]{24}$/.test(selectedCreditCard)
        ) {
            return 'Selecione um cartão de crédito válido.';
        }

        const selectedCard = creditCards.find(
            (card) =>
                card._id === selectedCreditCard &&
                card.active === true
        );

        if (!selectedCard) {
            return 'O cartão selecionado não está disponível para novas compras.';
        }

        const installments = Number(totalInstallments);

        if (
            !Number.isInteger(installments) ||
            installments < 1 ||
            installments > 120
        ) {
            return 'Informe uma quantidade de parcelas entre 1 e 120.';
        }

        const purchaseAmount = Number(formData.amount);
        const purchaseAmountInCents = Math.round(purchaseAmount * 100);

        if (
            !Number.isFinite(purchaseAmount) ||
            purchaseAmount <= 0 ||
            !Number.isSafeInteger(purchaseAmountInCents) ||
            purchaseAmountInCents < 1 ||
            Math.abs(purchaseAmount * 100 - purchaseAmountInCents) > 1e-8
        ) {
            return 'Informe um valor válido para a compra, com até duas casas decimais.';
        }

        if (purchaseAmountInCents < installments) {
            return 'O valor de cada parcela deve ser de pelo menos R$ 0,01.';
        }

        const isValidCivilDate = (value) => {
            if (
                typeof value !== 'string' ||
                !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)
            ) {
                return false;
            }

            const date = new Date(`${value}T00:00:00.000Z`);

            return (
                Number.isFinite(date.getTime()) &&
                date.toISOString().slice(0, 10) === value
            );
        };

        if (!isValidCivilDate(formData.date)) {
            return 'Informe uma data válida para a compra.';
        }

        if (manualFirstDueDate !== '') {
            if (!isValidCivilDate(manualFirstDueDate)) {
                return 'Informe uma data válida para o vencimento da primeira fatura.';
            }

            if (manualFirstDueDate < formData.date) {
                return 'O vencimento da primeira fatura não pode ser anterior à data da compra.';
            }
        }

        if (
            manualFirstDueDate === '' &&
            selectedCard.closingDay >= 28 &&
            selectedCard.dueDay > selectedCard.closingDay
        ) {
            return 'A configuração de fechamento e vencimento deste cartão exige a confirmação manual do primeiro vencimento.';
        }

        return null;
    };



    const handleSubmit = async (e) => {

        e.preventDefault();

        if (submissionLockRef.current) {
            return;
        }


      if (isCreditCardExpense) {
          const validationError = validateCreditCardPurchase();

          setCreditCardValidationError(validationError);

          if (validationError) {
              return;
          }
      }


    const payload = {
      ...formData,
      amount: Math.abs(parseFloat(formData.amount)),
      channel: formData.type === 'income' ? formData.channel : '',
      costCenter: formData.type === 'expense' ? formData.costCenter : '',
    };

      if (isCreditCardExpense) {
          payload.creditCard = selectedCreditCard;
          payload.totalInstallments = Number(totalInstallments);
          payload.manualFirstDueDate = manualFirstDueDate || null;
      }

        submissionLockRef.current = true;
        setIsSubmitting(true);



        try {
            await onSubmit(payload);
        } catch (error) {
            console.error('Erro ao salvar lançamento:', error);

            const errorMessage =
                error.response?.data?.error ||
                'Não foi possível salvar o lançamento.';

            if (isCreditCardExpense) {
                setCreditCardValidationError(errorMessage);
            } else {
                alert(errorMessage);
            }
        } finally {
            submissionLockRef.current = false;
            setIsSubmitting(false);
        }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-5 sm:p-6 border-b">
          <h2 className="text-xl font-semibold">
            {initialData ? 'Editar Lançamento' : 'Novo Lançamento'}
          </h2>


                  <button
                      type="button"
                      onClick={onClose}
                      className="text-gray-400 hover:text-gray-600"
                      disabled={isSubmitting}
                  >
                      <X className="w-6 h-6" />
                  </button>
        </div>

              <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">

                  <fieldset disabled={isSubmitting} className="space-y-4 min-w-0">

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tipo *
              </label>

              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="input-field"
                required
              >
                <option value="income">Entrada (Receita)</option>
                <option value="expense">Saída (Despesa)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Data *
              </label>

              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="input-field"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Descrição *
            </label>

            <input
              type="text"
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="input-field"
              placeholder={
                formData.type === 'income'
                  ? 'Ex: Faturamento loja física'
                  : 'Ex: Ambev / Santander / Energia'
              }
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Valor *
              </label>

              <input
                type="number"
                step="0.01"
                min="0.01"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                className="input-field"
                placeholder="0,00"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Categoria *
              </label>

              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="input-field"
                required
              >
                <option value="">Selecione...</option>

                {categories[formData.type].map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {formData.type === 'income' ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Canal de Venda *
                </label>

                <select
                  name="channel"
                  value={formData.channel}
                  onChange={handleChange}
                  className="input-field"
                  required
                >
                  <option value="">Selecione...</option>

                  {channels.map((channel) => (
                    <option key={channel.value} value={channel.value}>
                      {channel.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Centro de Custo *
                </label>

                <select
                  name="costCenter"
                  value={formData.costCenter}
                  onChange={handleChange}
                  className="input-field"
                  required
                >
                  <option value="">Selecione...</option>

                  {costCenters.map((center) => (
                    <option key={center.value} value={center.value}>
                      {center.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Forma de Pagamento
              </label>

              <select
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={handleChange}
                className="input-field"
              >
                <option value="">Selecione...</option>

                {paymentMethods.map((method) => (
                  <option key={method.value} value={method.value}>
                    {method.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

                  {isCreditCardExpense && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-4">
                          <div>
                              <h3 className="text-sm font-semibold text-amber-900">
                                  Compra com cartão de crédito
                              </h3>

                              <p className="mt-1 text-xs text-amber-700">
                                  Informe o cartão e as condições de parcelamento da compra.
                              </p>
                          </div>

                          <div>
                              <label className="block text-sm font-medium text-amber-900 mb-1">
                                  Cartão de crédito *
                              </label>

                              <select
                                  name="creditCard"
                                  value={selectedCreditCard}

                                  onChange={(e) => {
                                      setSelectedCreditCard(e.target.value);
                                      setManualFirstDueDate('');
                                      setCreditCardValidationError(null);
                                  }}
                                  className="input-field"
                                  disabled={
                                      creditCardsLoading ||
                                      Boolean(creditCardsError) ||
                                      creditCards.length === 0
                                  }
                                  required
                              >
                                  <option value="">Selecione o cartão...</option>

                                  {creditCards.map((card) => (
                                      <option key={card._id} value={card._id}>
                                          {card.name} — {card.institution}
                                      </option>
                                  ))}
                              </select>

                              {creditCardsLoading && (
                                  <p className="mt-2 text-xs text-amber-700">
                                      Consultando cartões de crédito...
                                  </p>
                              )}

                              {!creditCardsLoading && creditCardsError && (
                                  <p
                                      role="alert"
                                      className="mt-2 text-xs text-red-600"
                                  >
                                      {creditCardsError}
                                  </p>
                              )}

                              {!creditCardsLoading &&
                                  !creditCardsError &&
                                  creditCards.length === 0 && (
                                      <p className="mt-2 text-xs text-amber-700">
                                          Nenhum cartão ativo disponível.
                                          Cadastre ou ative um cartão no
                                          gerenciador de cartões, na página de Contas.
                                      </p>
                                  )}
                          </div>

                          <div>
                              <label className="block text-sm font-medium text-amber-900 mb-1">
                                  Quantidade de parcelas *
                              </label>

                              <input
                                  type="number"
                                  name="totalInstallments"
                                  min="1"
                                  max="120"
                                  step="1"
                                  value={totalInstallments}

                                  onChange={(e) => {
                                      setTotalInstallments(e.target.value);
                                      setCreditCardValidationError(null);
                                  }}
                                  className="input-field"
                                  disabled={
                                      creditCardsLoading ||
                                      Boolean(creditCardsError) ||
                                      !selectedCreditCard
                                  }
                                  required
                              />

                              <p className="mt-1 text-xs text-amber-700">
                                  Informe 1 para compras no crédito à vista.
                              </p>
                          </div>
                          <div>

                              <label className="block text-sm font-medium text-amber-900 mb-1">
                                  Vencimento da primeira fatura
                                  {requiresManualFirstDueDate ? ' *' : ' (opcional)'}
                              </label>

                              <input
                                  type="date"
                                  name="manualFirstDueDate"
                                  value={manualFirstDueDate}

                                  onChange={(e) => {
                                      setManualFirstDueDate(e.target.value);
                                      setCreditCardValidationError(null);
                                  }}
                                  min={formData.date}
                                  className="input-field"
                                  disabled={
                                      creditCardsLoading ||
                                      Boolean(creditCardsError) ||
                                      !selectedCreditCard
                                  }

                                  required={requiresManualFirstDueDate}
                              />


                              <p className="mt-1 text-xs text-amber-700">
                                  {requiresManualFirstDueDate
                                      ? 'A configuração deste cartão exige que você informe o vencimento real da primeira fatura.'
                                      : 'Deixe em branco para utilizar o cálculo automático conforme as regras do cartão, quando disponível.'}
                              </p>
                          </div>

                          <div className="rounded-lg border border-amber-200 bg-white p-3 space-y-2">
                              <p className="text-xs font-semibold text-amber-900">
                                  Tratamento financeiro da compra
                              </p>

                              <p className="text-xs text-gray-700">
                                  <strong>Competência:</strong> o valor integral da
                                  compra será registrado no mês da aquisição,
                                  conforme sua categoria.
                              </p>

                              <p className="text-xs text-gray-700">
                                  <strong>Fluxo de caixa:</strong> a saída financeira
                                  será registrada somente no pagamento das faturas.
                              </p>

                              <p className="text-xs text-gray-700">
                                  <strong>Contas a pagar:</strong> as parcelas serão
                                  vinculadas automaticamente às respectivas faturas
                                  do cartão.
                              </p>

                              <p className="text-xs font-medium text-amber-800">
                                  O pagamento da fatura não duplicará a despesa na DRE.
                              </p>
                          </div>

                          {creditCardValidationError && (
                              <div
                                  role="alert"
                                  className="rounded-lg border border-red-200 bg-red-50 p-3"
                              >
                                  <p className="text-sm font-semibold text-red-800">
                                      Não foi possível salvar a compra
                                  </p>

                                  <p className="mt-1 text-xs text-red-700">
                                      {creditCardValidationError}
                                  </p>
                              </div>
                          )}
                      </div>
                  )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Observação
            </label>

            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              className="input-field"
              rows="3"
              placeholder="Informações adicionais..."
            />
          </div>
          </fieldset>

          <div className="flex flex-col sm:flex-row gap-3 pt-4">

                      <button
                          type="submit"
                          className="btn-primary flex-1"
                          disabled={isSubmitting}
                      >

                          {isSubmitting ? 'Salvando...' : 'Salvar Lançamento'}

                      </button>


                      <button
                          type="button"
                          onClick={onClose}
                          className="btn-secondary"
                          disabled={isSubmitting}
                      >
                          Cancelar
                      </button>

          </div>
        </form>
      </div>
    </div>
  );
};

export default EntryForm;
