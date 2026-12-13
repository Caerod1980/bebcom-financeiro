// IA Bebcom — catálogo inicial, fonte Manual v0.61.
// IDs com sufixos são referências de interface, não novos IDs do motor.
// Planejamento diário: pendente de recuperação da frase exata.
export const questionLibrary = [
  {
    "id": "FC",
    "label": "Fluxo de caixa",
    "questions": [
      {
        "id": "FC01",
        "label": "Como está o fluxo de caixa deste mês?",
        "template": "Como está o fluxo de caixa deste mês?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "FC02",
        "label": "Como foi o fluxo de caixa no mês passado?",
        "template": "Como foi o fluxo de caixa no mês passado?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "FC03",
        "label": "Como foi o fluxo de caixa em [mês] de [ano]?",
        "template": "Como foi o fluxo de caixa em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "FC04",
        "label": "Como está o fluxo de caixa de hoje?",
        "template": "Como está o fluxo de caixa de hoje?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "FC05",
        "label": "Como foi o fluxo de caixa de ontem?",
        "template": "Como foi o fluxo de caixa de ontem?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "FC06",
        "label": "Como está o fluxo de caixa desta semana?",
        "template": "Como está o fluxo de caixa desta semana?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "FC07",
        "label": "Como foi o fluxo de caixa da semana passada?",
        "template": "Como foi o fluxo de caixa da semana passada?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "FC08",
        "label": "Como foi o fluxo de caixa nos últimos [quantidade] dias?",
        "template": "Como foi o fluxo de caixa nos últimos [quantidade] dias?",
        "parameters": [
          "quantidade"
        ],
        "rules": {
          "choices": {
            "quantidade": [
              "7",
              "15",
              "30"
            ]
          }
        }
      },
      {
        "id": "FC09",
        "label": "Como foi o fluxo de caixa no dia [data]?",
        "template": "Como foi o fluxo de caixa no dia [data]?",
        "parameters": [
          "data"
        ],
        "rules": {}
      }
    ]
  },
  {
    "id": "TM",
    "label": "Ticket médio",
    "questions": [
      {
        "id": "TM01",
        "label": "Qual é o ticket médio deste mês?",
        "template": "Qual é o ticket médio deste mês?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "TM02",
        "label": "Qual foi o ticket médio em [mês] de [ano]?",
        "template": "Qual foi o ticket médio em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "TM03",
        "label": "Compare o ticket médio de [mês base] de [ano base] com [mês analisado] de [ano analisado].",
        "template": "Compare o ticket médio de [mês base] de [ano base] com [mês analisado] de [ano analisado].",
        "parameters": [
          "mês base",
          "ano base",
          "mês analisado",
          "ano analisado"
        ],
        "rules": {
          "ascending": true
        }
      },
      {
        "id": "TM04",
        "label": "Como está a evolução do ticket médio?",
        "template": "Como está a evolução do ticket médio?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "TM05",
        "label": "Como posso aumentar o ticket médio?",
        "template": "Como posso aumentar o ticket médio?",
        "parameters": [],
        "rules": {}
      }
    ]
  },
  {
    "id": "RO",
    "label": "Riscos operacionais",
    "questions": [
      {
        "id": "RO01",
        "label": "Quais pontos merecem atenção na operação?",
        "template": "Quais pontos merecem atenção na operação?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "RO02",
        "label": "Qual é o score de risco operacional?",
        "template": "Qual é o score de risco operacional?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "RO03",
        "label": "Mostre o semáforo executivo.",
        "template": "Mostre o semáforo executivo.",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "RO04",
        "label": "Como está minha operação?",
        "template": "Como está minha operação?",
        "parameters": [],
        "rules": {}
      }
    ]
  },
  {
    "id": "CD",
    "label": "Controle de despesas",
    "questions": [
      {
        "id": "CD01",
        "label": "Como estão minhas despesas neste mês?",
        "template": "Como estão minhas despesas neste mês?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "CD02",
        "label": "Quais foram as [quantidade] maiores despesas em [mês] de [ano]?",
        "template": "Quais foram as [quantidade] maiores despesas em [mês] de [ano]?",
        "parameters": [
          "quantidade",
          "mês",
          "ano"
        ],
        "rules": {
          "choices": {
            "quantidade": [
              "três",
              "cinco",
              "dez"
            ]
          }
        }
      },
      {
        "id": "CD04",
        "label": "Qual foi o total de despesas com a descrição [termo] em [ano]?",
        "template": "Qual foi o total de despesas com a descrição [termo] em [ano]?",
        "parameters": [
          "termo",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD05",
        "label": "Qual foi o total de despesas em [mês] de [ano]?",
        "template": "Qual foi o total de despesas em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD06",
        "label": "Quais foram os [quantidade] maiores fornecedores em [mês] de [ano]?",
        "template": "Quais foram os [quantidade] maiores fornecedores em [mês] de [ano]?",
        "parameters": [
          "quantidade",
          "mês",
          "ano"
        ],
        "rules": {
          "choices": {
            "quantidade": [
              "três",
              "cinco",
              "dez"
            ]
          }
        }
      },
      {
        "id": "CD07",
        "label": "Quanto comprei da [fornecedor] em [mês] de [ano]?",
        "template": "Quanto comprei da [fornecedor] em [mês] de [ano]?",
        "parameters": [
          "fornecedor",
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD08",
        "label": "Quanto paguei para [fornecedor] em [mês] de [ano]?",
        "template": "Quanto paguei para [fornecedor] em [mês] de [ano]?",
        "parameters": [
          "fornecedor",
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD09",
        "label": "Quando paguei para [fornecedor] em [mês] de [ano]?",
        "template": "Quando paguei para [fornecedor] em [mês] de [ano]?",
        "parameters": [
          "fornecedor",
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD10",
        "label": "Quando foi o último pagamento para [fornecedor]?",
        "template": "Quando foi o último pagamento para [fornecedor]?",
        "parameters": [
          "fornecedor"
        ],
        "rules": {}
      },
      {
        "id": "CD11",
        "label": "Qual foi o total de despesas com [termo] em [mês] de [ano]?",
        "template": "Qual foi o total de despesas com [termo] em [mês] de [ano]?",
        "parameters": [
          "termo",
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD12",
        "label": "Qual despesa merece atenção neste mês?",
        "template": "Qual despesa merece atenção neste mês?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "CD13",
        "label": "Onde estou gastando mais neste mês?",
        "template": "Onde estou gastando mais neste mês?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "CD14",
        "label": "Quais despesas cresceram neste mês?",
        "template": "Quais despesas cresceram neste mês?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "CD03.1",
        "label": "Quanto gastei com funcionários em [mês] de [ano]?",
        "template": "Quanto gastei com funcionários em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD03.2",
        "label": "Quanto foi o aluguel em [mês] de [ano]?",
        "template": "Quanto foi o aluguel em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD03.3",
        "label": "Quanto foi o gasto com energia em [mês] de [ano]?",
        "template": "Quanto foi o gasto com energia em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD03.4",
        "label": "Quanto foi o gasto com impostos em [mês] de [ano]?",
        "template": "Quanto foi o gasto com impostos em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD03.5",
        "label": "Quanto foi o gasto com empréstimos em [mês] de [ano]?",
        "template": "Quanto foi o gasto com empréstimos em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD03.6",
        "label": "Quanto foi o gasto com compras de mercadorias em [mês] de [ano]?",
        "template": "Quanto foi o gasto com compras de mercadorias em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD03.7",
        "label": "Quanto foi o gasto com taxas de cartão em [mês] de [ano]?",
        "template": "Quanto foi o gasto com taxas de cartão em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD03.8",
        "label": "Quanto foi o gasto com taxas Mercado Pago em [mês] de [ano]?",
        "template": "Quanto foi o gasto com taxas Mercado Pago em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD03.9",
        "label": "Quanto foi o gasto com taxas iFood em [mês] de [ano]?",
        "template": "Quanto foi o gasto com taxas iFood em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD04.m",
        "label": "Em [mês] de [ano], qual foi o total de despesas com a descrição [termo] em [ano]?",
        "template": "Em [mês] de [ano], qual foi o total de despesas com a descrição [termo] em [ano]?",
        "parameters": [
          "mês",
          "ano",
          "termo"
        ],
        "rules": {}
      },
      {
        "id": "CD05.a",
        "label": "Qual foi o total de despesas em [ano]?",
        "template": "Qual foi o total de despesas em [ano]?",
        "parameters": [
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD06.a",
        "label": "Quais foram os cinco maiores fornecedores pelo valor total de compras em [ano]?",
        "template": "Quais foram os cinco maiores fornecedores pelo valor total de compras em [ano]?",
        "parameters": [
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD11.a",
        "label": "Qual foi o total de despesas com [termo] em [ano]?",
        "template": "Qual foi o total de despesas com [termo] em [ano]?",
        "parameters": [
          "termo",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD12.m",
        "label": "Qual despesa merece atenção em [mês] de [ano]?",
        "template": "Qual despesa merece atenção em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD12.a",
        "label": "Qual gasto merece atenção em [ano]?",
        "template": "Qual gasto merece atenção em [ano]?",
        "parameters": [
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD13.m",
        "label": "Onde estou gastando mais em [mês] de [ano]?",
        "template": "Onde estou gastando mais em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD13.a",
        "label": "Onde gasto mais em [ano]?",
        "template": "Onde gasto mais em [ano]?",
        "parameters": [
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD14.m",
        "label": "Quais despesas cresceram em [mês] de [ano]?",
        "template": "Quais despesas cresceram em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "CD14.c",
        "label": "Quais despesas cresceram de [mês base] de [ano base] para [mês analisado] de [ano analisado]?",
        "template": "Quais despesas cresceram de [mês base] de [ano base] para [mês analisado] de [ano analisado]?",
        "parameters": [
          "mês base",
          "ano base",
          "mês analisado",
          "ano analisado"
        ],
        "rules": {
          "ascending": true
        }
      },
      {
        "id": "CD15.1",
        "label": "Qual fornecedor mais aumentou as compras neste mês?",
        "template": "Qual fornecedor mais aumentou as compras neste mês?",
        "parameters": [],
        "rules": {
          "closedMonths": false,
          "sameYear": false,
          "ascending": false
        }
      },
      {
        "id": "CD15.2",
        "label": "Qual fornecedor mais reduziu as compras neste mês?",
        "template": "Qual fornecedor mais reduziu as compras neste mês?",
        "parameters": [],
        "rules": {
          "closedMonths": false,
          "sameYear": false,
          "ascending": false
        }
      },
      {
        "id": "CD15.3",
        "label": "Qual fornecedor mais aumentou as compras em [mês] de [ano]?",
        "template": "Qual fornecedor mais aumentou as compras em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": false,
          "sameYear": false,
          "ascending": false
        }
      },
      {
        "id": "CD15.4",
        "label": "Qual fornecedor mais reduziu as compras em [mês] de [ano]?",
        "template": "Qual fornecedor mais reduziu as compras em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": false,
          "sameYear": false,
          "ascending": false
        }
      },
      {
        "id": "CD15.5",
        "label": "Qual fornecedor mais aumentou as compras de [mês base] de [ano base] para [mês analisado] de [ano analisado]?",
        "template": "Qual fornecedor mais aumentou as compras de [mês base] de [ano base] para [mês analisado] de [ano analisado]?",
        "parameters": [
          "mês base",
          "ano base",
          "mês analisado",
          "ano analisado"
        ],
        "rules": {
          "closedMonths": false,
          "sameYear": false,
          "ascending": true
        }
      },
      {
        "id": "CD17.1",
        "label": "As compras de mercadorias cresceram mais que as entradas financeiras em [mês] de [ano]?",
        "template": "As compras de mercadorias cresceram mais que as entradas financeiras em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": false,
          "sameYear": false,
          "ascending": false
        }
      },
      {
        "id": "CD17.2",
        "label": "As compras de mercadorias cresceram mais que as entradas financeiras neste mês?",
        "template": "As compras de mercadorias cresceram mais que as entradas financeiras neste mês?",
        "parameters": [],
        "rules": {
          "closedMonths": false,
          "sameYear": false,
          "ascending": false
        }
      },
      {
        "id": "CD17.3",
        "label": "As compras de mercadorias cresceram mais que as entradas financeiras de [mês base] de [ano] para [mês analisado] de [ano]?",
        "template": "As compras de mercadorias cresceram mais que as entradas financeiras de [mês base] de [ano] para [mês analisado] de [ano]?",
        "parameters": [
          "mês base",
          "ano",
          "mês analisado"
        ],
        "rules": {
          "closedMonths": true,
          "sameYear": true,
          "ascending": true
        }
      },
      {
        "id": "CD18.1",
        "label": "Se eu reduzir [percentual]% nas compras de mercadorias neste mês, qual seria o resultado financeiro?",
        "template": "Se eu reduzir [percentual]% nas compras de mercadorias neste mês, qual seria o resultado financeiro?",
        "parameters": [
          "percentual"
        ],
        "rules": {
          "closedMonths": false,
          "sameYear": false,
          "ascending": false
        }
      },
      {
        "id": "CD18.2",
        "label": "Se eu reduzir [percentual]% nas compras de mercadorias em [mês] de [ano], qual seria o resultado financeiro?",
        "template": "Se eu reduzir [percentual]% nas compras de mercadorias em [mês] de [ano], qual seria o resultado financeiro?",
        "parameters": [
          "percentual",
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": false,
          "sameYear": false,
          "ascending": false
        }
      }
    ]
  },
  {
    "id": "DRE",
    "label": "Análise da DRE",
    "questions": [
      {
        "id": "DRE01",
        "label": "Como foi a DRE do mês passado?",
        "template": "Como foi a DRE do mês passado?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "DRE02",
        "label": "Compare a DRE de [mês base] de [ano base] com [mês analisado] de [ano analisado].",
        "template": "Compare a DRE de [mês base] de [ano base] com [mês analisado] de [ano analisado].",
        "parameters": [
          "mês base",
          "ano base",
          "mês analisado",
          "ano analisado"
        ],
        "rules": {
          "closedMonths": true,
          "sameYear": true,
          "ascending": true
        }
      },
      {
        "id": "DRE03",
        "label": "Estou ganhando ou perdendo dinheiro em [mês] de [ano]?",
        "template": "Estou ganhando ou perdendo dinheiro em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "DRE03.atual",
        "label": "Estou ganhando ou perdendo dinheiro neste mês?",
        "template": "Estou ganhando ou perdendo dinheiro neste mês?",
        "parameters": [],
        "rules": {}
      }
    ]
  },
  {
    "id": "CP",
    "label": "Contas a pagar",
    "questions": [
      {
        "id": "CP01.1",
        "label": "Quais são as contas a pagar pendentes?",
        "template": "Quais são as contas a pagar pendentes?",
        "parameters": [],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP01.2",
        "label": "Quais são as contas a pagar vencidas?",
        "template": "Quais são as contas a pagar vencidas?",
        "parameters": [],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP01.3",
        "label": "Quais são as contas a pagar que vencem hoje?",
        "template": "Quais são as contas a pagar que vencem hoje?",
        "parameters": [],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP01.4",
        "label": "Quais são as contas a pagar que vencem amanhã?",
        "template": "Quais são as contas a pagar que vencem amanhã?",
        "parameters": [],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP01.5",
        "label": "Quais são as contas a pagar em [mês] de [ano]?",
        "template": "Quais são as contas a pagar em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP01.6",
        "label": "Quais são as contas a pagar de [data inicial] a [data final]?",
        "template": "Quais são as contas a pagar de [data inicial] a [data final]?",
        "parameters": [
          "data inicial",
          "data final"
        ],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP01.7",
        "label": "Quais são as contas a pagar vencidas e que vencem hoje?",
        "template": "Quais são as contas a pagar vencidas e que vencem hoje?",
        "parameters": [],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP02",
        "label": "Quanto devo para [fornecedor]?",
        "template": "Quanto devo para [fornecedor]?",
        "parameters": [
          "fornecedor"
        ],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP02.4",
        "label": "Quais são as contas a pagar para [fornecedor] em [mês] de [ano]?",
        "template": "Quais são as contas a pagar para [fornecedor] em [mês] de [ano]?",
        "parameters": [
          "fornecedor",
          "mês",
          "ano"
        ],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP02.5",
        "label": "Quais são as contas a pagar para [fornecedor] nos próximos 7 dias?",
        "template": "Quais são as contas a pagar para [fornecedor] nos próximos 7 dias?",
        "parameters": [
          "fornecedor"
        ],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP03.1",
        "label": "Quais são as contas com vencimento no dia [data]?",
        "template": "Quais são as contas com vencimento no dia [data]?",
        "parameters": [
          "data"
        ],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP03.2",
        "label": "Quais são os vencimentos dos próximos 7 dias?",
        "template": "Quais são os vencimentos dos próximos 7 dias?",
        "parameters": [],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP04",
        "label": "Faça uma análise dos meus vencimentos.",
        "template": "Faça uma análise dos meus vencimentos.",
        "parameters": [],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP05",
        "label": "Quais fornecedores concentram os maiores valores em contas a pagar?",
        "template": "Quais fornecedores concentram os maiores valores em contas a pagar?",
        "parameters": [],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP06",
        "label": "Quais são os cinco maiores fornecedores em contas a pagar nos próximos 7 dias?",
        "template": "Quais são os cinco maiores fornecedores em contas a pagar nos próximos 7 dias?",
        "parameters": [],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP07",
        "label": "Qual fornecedor tem o maior valor a receber da Bebcom nos próximos 7 dias?",
        "template": "Qual fornecedor tem o maior valor a receber da Bebcom nos próximos 7 dias?",
        "parameters": [],
        "rules": {
          "allowFuture": true
        }
      },
      {
        "id": "CP.T99",
        "label": "Qual dia tem mais pagamentos nos próximos 7 dias?",
        "template": "Qual dia tem mais pagamentos nos próximos 7 dias?",
        "parameters": [],
        "rules": {
          "allowFuture": true
        }
      }
    ]
  },
  {
    "id": "CT",
    "label": "Comparativos",
    "questions": [
      {
        "id": "CT02",
        "label": "Compare [mês base] de [ano base] com [mês analisado] de [ano analisado].",
        "template": "Compare [mês base] de [ano base] com [mês analisado] de [ano analisado].",
        "parameters": [
          "mês base",
          "ano base",
          "mês analisado",
          "ano analisado"
        ],
        "rules": {
          "sameYear": true,
          "ascending": true,
          "closedMonths": true
        }
      },
      {
        "id": "CT02.parcial",
        "label": "Compare [mês base] de [ano base] com [mês analisado] de [ano analisado] até o dia [N].",
        "template": "Compare [mês base] de [ano base] com [mês analisado] de [ano analisado] até o dia [N].",
        "parameters": [
          "mês base",
          "ano base",
          "mês analisado",
          "ano analisado",
          "N"
        ],
        "rules": {
          "sameYear": true
        }
      },
      {
        "id": "CT03.1",
        "label": "O que mais cresceu em [mês] de [ano]?",
        "template": "O que mais cresceu em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": true
        }
      },
      {
        "id": "CT03.2",
        "label": "O que mais caiu em [mês] de [ano]?",
        "template": "O que mais caiu em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": true
        }
      },
      {
        "id": "CT04",
        "label": "Qual indicador mais evoluiu em [mês] de [ano]?",
        "template": "Qual indicador mais evoluiu em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": true
        }
      },
      {
        "id": "CT06.1",
        "label": "A loja física cresceu em [mês] de [ano]?",
        "template": "A loja física cresceu em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": true
        }
      },
      {
        "id": "CT06.2",
        "label": "O iFood cresceu em [mês] de [ano]?",
        "template": "O iFood cresceu em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": true
        }
      },
      {
        "id": "CT07.1",
        "label": "Qual canal mais cresceu em [mês] de [ano]?",
        "template": "Qual canal mais cresceu em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": true
        }
      },
      {
        "id": "CT07.2",
        "label": "Qual canal mais caiu em [mês] de [ano]?",
        "template": "Qual canal mais caiu em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": true
        }
      },
      {
        "id": "CT08.1",
        "label": "Qual despesa mais cresceu em [mês] de [ano]?",
        "template": "Qual despesa mais cresceu em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": true
        }
      },
      {
        "id": "CT08.2",
        "label": "Qual despesa mais caiu em [mês] de [ano]?",
        "template": "Qual despesa mais caiu em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": true
        }
      },
      {
        "id": "CT08.func",
        "label": "Os funcionários estão pesando mais em [mês] de [ano]?",
        "template": "Os funcionários estão pesando mais em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": true
        }
      },
      {
        "id": "CT09",
        "label": "A loja está vendendo para mais clientes ou vendendo melhor para os mesmos clientes em [mês] de [ano]?",
        "template": "A loja está vendendo para mais clientes ou vendendo melhor para os mesmos clientes em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": true
        }
      },
      {
        "id": "CT10",
        "label": "O PIX cresceu em [mês] de [ano]?",
        "template": "O PIX cresceu em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "closedMonths": true
        }
      },
      {
        "id": "CT11",
        "label": "Como a Bebcom evoluiu ao longo dos anos?",
        "template": "Como a Bebcom evoluiu ao longo dos anos?",
        "parameters": [],
        "rules": {}
      }
    ]
  },
  {
    "id": "RF",
    "label": "Rankings",
    "questions": [
      {
        "id": "RF01.1",
        "label": "Qual foi o mês com maior faturamento da história da Bebcom?",
        "template": "Qual foi o mês com maior faturamento da história da Bebcom?",
        "parameters": [],
        "rules": {
          "note": "Relatórios gerenciais; podem incluir períodos parciais."
        }
      },
      {
        "id": "RF01.2",
        "label": "Qual foi o mês com menor faturamento da história da Bebcom?",
        "template": "Qual foi o mês com menor faturamento da história da Bebcom?",
        "parameters": [],
        "rules": {
          "note": "Relatórios gerenciais; podem incluir períodos parciais."
        }
      },
      {
        "id": "RF01.a",
        "label": "Qual foi o mês com maior faturamento do ano de [ano]?",
        "template": "Qual foi o mês com maior faturamento do ano de [ano]?",
        "parameters": [
          "ano"
        ],
        "rules": {
          "note": "Relatórios gerenciais; podem incluir períodos parciais."
        }
      },
      {
        "id": "RF02.1",
        "label": "Qual foi o mês com maior ticket médio da história da Bebcom?",
        "template": "Qual foi o mês com maior ticket médio da história da Bebcom?",
        "parameters": [],
        "rules": {
          "note": "Relatórios gerenciais; podem incluir períodos parciais."
        }
      },
      {
        "id": "RF02.2",
        "label": "Qual foi o mês com menor ticket médio da história da Bebcom?",
        "template": "Qual foi o mês com menor ticket médio da história da Bebcom?",
        "parameters": [],
        "rules": {
          "note": "Relatórios gerenciais; podem incluir períodos parciais."
        }
      },
      {
        "id": "RF02.a",
        "label": "Qual foi o mês com menor ticket médio do ano de [ano]?",
        "template": "Qual foi o mês com menor ticket médio do ano de [ano]?",
        "parameters": [
          "ano"
        ],
        "rules": {
          "note": "Relatórios gerenciais; podem incluir períodos parciais."
        }
      },
      {
        "id": "RF03.1",
        "label": "Qual foi o melhor trimestre da história da Bebcom?",
        "template": "Qual foi o melhor trimestre da história da Bebcom?",
        "parameters": [],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento."
        }
      },
      {
        "id": "RF03.2",
        "label": "Qual foi o pior trimestre da história da Bebcom?",
        "template": "Qual foi o pior trimestre da história da Bebcom?",
        "parameters": [],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento."
        }
      },
      {
        "id": "RF03.3",
        "label": "Qual foi o melhor semestre da história da Bebcom?",
        "template": "Qual foi o melhor semestre da história da Bebcom?",
        "parameters": [],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento."
        }
      },
      {
        "id": "RF03.4",
        "label": "Qual foi o pior semestre da história da Bebcom?",
        "template": "Qual foi o pior semestre da história da Bebcom?",
        "parameters": [],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento."
        }
      },
      {
        "id": "RF03.5",
        "label": "Qual foi o melhor ano da história da Bebcom?",
        "template": "Qual foi o melhor ano da história da Bebcom?",
        "parameters": [],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento."
        }
      },
      {
        "id": "RF03.6",
        "label": "Qual foi o pior ano da história da Bebcom?",
        "template": "Qual foi o pior ano da história da Bebcom?",
        "parameters": [],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento."
        }
      },
      {
        "id": "RF04.1",
        "label": "Qual foi o dia com maior faturamento em [mês] de [ano]?",
        "template": "Qual foi o dia com maior faturamento em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento.",
          "minYear": 2026
        }
      },
      {
        "id": "RF04.2",
        "label": "Qual foi o dia com menor faturamento em [mês] de [ano]?",
        "template": "Qual foi o dia com menor faturamento em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento.",
          "minYear": 2026
        }
      },
      {
        "id": "RF04.3",
        "label": "Quais foram os cinco melhores dias de [mês] de [ano]?",
        "template": "Quais foram os cinco melhores dias de [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento.",
          "minYear": 2026
        }
      },
      {
        "id": "RF05.1",
        "label": "Qual foi o melhor fim de semana de [mês] de [ano]?",
        "template": "Qual foi o melhor fim de semana de [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento.",
          "minYear": 2026
        }
      },
      {
        "id": "RF05.2",
        "label": "Qual foi o pior fim de semana de [mês] de [ano]?",
        "template": "Qual foi o pior fim de semana de [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento.",
          "minYear": 2026
        }
      },
      {
        "id": "RF06.1",
        "label": "Qual foi a melhor semana de [mês] de [ano]?",
        "template": "Qual foi a melhor semana de [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento.",
          "minYear": 2026
        }
      },
      {
        "id": "RF06.2",
        "label": "Qual foi a pior semana de [mês] de [ano]?",
        "template": "Qual foi a pior semana de [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento.",
          "minYear": 2026
        }
      },
      {
        "id": "RF06.3",
        "label": "Qual foi a melhor semana de [ano]?",
        "template": "Qual foi a melhor semana de [ano]?",
        "parameters": [
          "ano"
        ],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento.",
          "minYear": 2026
        }
      },
      {
        "id": "RF06.4",
        "label": "Qual foi a pior semana de [ano]?",
        "template": "Qual foi a pior semana de [ano]?",
        "parameters": [
          "ano"
        ],
        "rules": {
          "note": "Períodos com registros disponíveis; não comprova fechamento.",
          "minYear": 2026
        }
      }
    ]
  },
  {
    "id": "SF",
    "label": "Sustentabilidade financeira",
    "questions": [
      {
        "id": "SF01",
        "label": "A situação financeira da Bebcom foi sustentável em [mês] de [ano]?",
        "template": "A situação financeira da Bebcom foi sustentável em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      }
    ]
  },
  {
    "id": "PD",
    "label": "Planejamento e decisões",
    "questions": [
      {
        "id": "PD.prioridade",
        "label": "Qual é a minha prioridade financeira neste momento?",
        "template": "Qual é a minha prioridade financeira neste momento?",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "PD.recuperacao",
        "label": "Monte um plano de recuperação financeira para a Bebcom.",
        "template": "Monte um plano de recuperação financeira para a Bebcom.",
        "parameters": [],
        "rules": {}
      },
      {
        "id": "PD.projecao",
        "label": "Qual é a projeção de fechamento de [mês] de [ano]?",
        "template": "Qual é a projeção de fechamento de [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {}
      },
      {
        "id": "PD.pagamentos",
        "label": "Quem devo pagar primeiro?",
        "template": "Quem devo pagar primeiro?",
        "parameters": [],
        "rules": {}
      }
    ]
  },
  {
    "id": "MOV",
    "label": "Movimentações",
    "questions": [
      {
        "id": "MOV.T130",
        "label": "Qual foi o total de despesas pagas via Pix em [mês] de [ano]?",
        "template": "Qual foi o total de despesas pagas via Pix em [mês] de [ano]?",
        "parameters": [
          "mês",
          "ano"
        ],
        "rules": {
          "note": "Despesas registradas com forma Pix; não confirmação bancária."
        }
      }
    ]
  }
];
export default questionLibrary;

// Valida preenchimento; regras temporais adicionais serão aplicadas no componente.
export function buildQuestion(query, values = {}) {
  if (!query || typeof query.template !== 'string') throw new Error('Consulta inválida.');
  return query.template.replace(/\[([^\]]+)\]/g, (_, key) => {
    const value = String(values[key] ?? '').trim();
    if (!value || /[\[\]\r\n]/.test(value)) throw new Error('Preencha: ' + key);
    const choices = query.rules?.choices?.[key];
    if (choices && !choices.includes(value)) throw new Error('Opção inválida: ' + key);
    return value;
  });
}
