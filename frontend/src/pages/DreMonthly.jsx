import React, { useState, useEffect, useRef } from 'react';
import { FileSpreadsheet, Loader, CheckCircle, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { dreService } from '../services/api';
import { formatCurrency } from '../utils/formatCurrency';

const DreMonthly = () => {
  const [loading, setLoading] = useState(true);
  const [closing, setClosing] = useState(false);
    const [dre, setDre] = useState(null);
    const [dreLoadedPeriod, setDreLoadedPeriod] = useState(null);
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [metodologia, setMetodologia] = useState('competencia');

    const isGerencial = metodologia === 'gerencial';

    const tituloDemonstrativo = isGerencial
        ? 'Demonstrativo Gerencial Mensal'
        : 'Demonstração do Resultado do Exercício';

    const labelResultado = isGerencial
        ? 'Resultado Gerencial do Período'
        : 'Resultado Líquido do Período';

    const dreRequestIdRef = useRef(0);

    const movimentacoesFinanceiras = dre?.movimentacoesFinanceiras;

    const possuiMovimentacoesFinanceiras =
        Number.isFinite(movimentacoesFinanceiras?.entradas) &&
        Number.isFinite(movimentacoesFinanceiras?.saidas) &&
        Number.isFinite(movimentacoesFinanceiras?.saldo) &&
        movimentacoesFinanceiras.entradas >= 0 &&
        movimentacoesFinanceiras.saidas >= 0 &&
        Math.round(movimentacoesFinanceiras.entradas * 100) -
        Math.round(movimentacoesFinanceiras.saidas * 100) ===
        Math.round(movimentacoesFinanceiras.saldo * 100);

    const descricoesOrigemDRE = {
        snapshot_fechamento: 'Dados históricos do fechamento mensal.',
        recalculado_sem_snapshot: 'Mês fechado sem snapshot histórico. Valores recalculados a partir dos lançamentos atuais.',
        calculo_atual: 'Demonstrativo calculado a partir dos lançamentos atuais.',
        calculo_gerencial_atual: 'Demonstrativo gerencial calculado a partir dos lançamentos atuais, considerando as parcelas de cartão pelo mês de vencimento, independentemente do pagamento da fatura.',
    };

    const descricaoOrigemDRE =
        Object.prototype.hasOwnProperty.call(descricoesOrigemDRE, dre?.origemDados)
            ? descricoesOrigemDRE[dre.origemDados]
            : 'Origem dos dados não identificada.';

    const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ];

    useEffect(() => {
        loadDRE();
    }, [selectedMonth, selectedYear, metodologia]);

    const loadDRE = async () => {
        const requestId = ++dreRequestIdRef.current;

        try {
            setLoading(true);

            const response = await dreService.getMonthly(
                selectedMonth,
                selectedYear,
                metodologia
            );

            if (requestId !== dreRequestIdRef.current) return;

            setDre(response.data);
            setDreLoadedPeriod({
                month: selectedMonth,
                year: selectedYear,
                metodologia,
            });
        } catch (error) {
            if (requestId !== dreRequestIdRef.current) return;

            setDre(null);
            setDreLoadedPeriod(null);
            toast.error('Erro ao carregar DRE');
            console.error(error);
        } finally {
            if (requestId === dreRequestIdRef.current) {
                setLoading(false);
            }
        }
    };

    const handleCloseMonth = async () => {
        if (metodologia !== 'competencia') {
            toast.error('O fechamento mensal está disponível somente na visão por competência.');
            return;
        }

        if (loading || closing || !possuiDREPeriodoAtual || dre?.closed) return;

        if (!confirm('Tem certeza que deseja fechar este mês? Esta ação será definitiva.')) return;

    try {
      setClosing(true);
        await dreService.closeMonth(selectedMonth, selectedYear);
        toast.success('Mês fechado com sucesso!');
        await loadDRE();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao fechar mês');
    } finally {
      setClosing(false);
    }
  };

  const getDreRows = () => {
    if (!dre) return [];

    return [
      [tituloDemonstrativo.toUpperCase(), '', ''],
      ['Empresa', 'Bebidas & Companhia', ''],
      ['Período', `${months[selectedMonth - 1]} de ${selectedYear}`, ''],
      ['Origem dos Dados', descricaoOrigemDRE, ''],
      ['', '', ''],
      ['Descrição', 'Valor', '% Receita Líquida'],
      ['Receita Bruta', dre.receitaBruta, ''],
      ['(-) Deduções', dre.deducoes, ''],
      ['Receita Líquida', dre.receitaLiquida, '100%'],
      ['(-) CMV', dre.cmv, `${dre.percentuais?.cmvPercent || '0.00'}%`],
      ['Lucro Bruto', dre.lucroBruto, `${dre.percentuais?.margemBruta || '0.00'}%`],
      ['(-) Despesas Operacionais', dre.despesasOperacionais, `${dre.percentuais?.despesasOperacionaisPercent || '0.00'}%`],
      ['Resultado Operacional', dre.resultadoOperacional, `${dre.percentuais?.margemOperacional || '0.00'}%`],
      ['(-) Despesas Financeiras', dre.despesasFinanceiras, ''],
      ['Outras Receitas', dre.outrasReceitas, ''],
      ['Outras Despesas', dre.outrasDespesas, ''],
          [labelResultado, dre.lucroLiquido, `${dre.percentuais?.margemLiquida || '0.00'}%`],
          ['', '', ''],
          ['Movimentações Financeiras — Fora do Resultado Econômico', '', ''],
          ...(possuiMovimentacoesFinanceiras
              ? [
                  ['Entradas Financeiras', movimentacoesFinanceiras.entradas, ''],
                  ['Saídas Financeiras', movimentacoesFinanceiras.saidas, ''],
                  ['Saldo das Movimentações', movimentacoesFinanceiras.saldo, ''],
              ]
              : [
                  ['Informações financeiras indisponíveis ou inconsistentes para este período.', '', ''],
              ]),
          ['', '', ''],
          ['Essas movimentações não integram o resultado econômico do período.', '', ''],
          ['O saldo apresentado não representa necessariamente o caixa disponível ou o saldo devedor dos empréstimos.', '', ''],
      ];
  };

  const handleExportExcel = () => {
    if (!dre) return;

      const worksheet = XLSX.utils.aoa_to_sheet(getDreRows());
      worksheet['!cols'] = [{ wch: 42 }, { wch: 22 }, { wch: 22 }];

      const range = XLSX.utils.decode_range(worksheet['!ref']);

      for (let row = range.s.r; row <= range.e.r; row++) {
          const address = XLSX.utils.encode_cell({ r: row, c: 1 });
          const cell = worksheet[address];

          if (cell?.t === 'n') {
              cell.z = '"R$" #,##0.00;-"R$" #,##0.00';
          }
      }

      const merges = [];

      for (let row = range.s.r; row <= range.e.r; row++) {
          const label = worksheet[XLSX.utils.encode_cell({ r: row, c: 0 })]?.v;

          if (label === 'Origem dos Dados') {
              merges.push({
                  s: { r: row, c: 1 },
                  e: { r: row, c: 2 },
              });
          } else if (
              label === tituloDemonstrativo.toUpperCase() ||
              label === 'Movimentações Financeiras — Fora do Resultado Econômico' ||
              label === 'Informações financeiras indisponíveis ou inconsistentes para este período.' ||
              label === 'Essas movimentações não integram o resultado econômico do período.' ||
              label === 'O saldo apresentado não representa necessariamente o caixa disponível ou o saldo devedor dos empréstimos.'
          ) {
              merges.push({
                  s: { r: row, c: 0 },
                  e: { r: row, c: 2 },
              });
          }
      }

      worksheet['!merges'] = merges;

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, isGerencial ? 'Gerencial Mensal' : 'DRE Mensal');

      XLSX.writeFile(
          workbook,
          `${isGerencial ? 'Demonstrativo_Gerencial' : 'DRE'}_Bebidas_e_Companhia_${months[selectedMonth - 1]}_${selectedYear}.xlsx`
      );

    toast.success('Excel exportado com sucesso!');
  };

  const handleExportPDF = () => {
    if (!dre) return;

    const doc = new jsPDF('p', 'mm', 'a4');
    const emittedAt = new Date().toLocaleString('pt-BR');
    const period = `${months[selectedMonth - 1]} de ${selectedYear}`;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('Bebidas & Companhia', 105, 18, { align: 'center' });

    doc.setFontSize(13);
    doc.text(tituloDemonstrativo, 105, 27, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
      doc.text(`Período: ${period}`, 105, 34, { align: 'center' });
      doc.text(`Data de emissão: ${emittedAt}`, 105, 40, { align: 'center' });

      doc.setFontSize(9);

      const linhasOrigemPDF = doc.splitTextToSize(descricaoOrigemDRE, 178);
      doc.text(linhasOrigemPDF, 105, 46, { align: 'center' });

      const inicioTabelaPDF = 46 + linhasOrigemPDF.length * 4 + 6;

      const tableBody = [
      ['Receita Bruta', formatCurrency(dre.receitaBruta), '-'],
      ['(-) Deduções', formatCurrency(dre.deducoes), '-'],
      ['Receita Líquida', formatCurrency(dre.receitaLiquida), '100.00%'],
      ['(-) CMV', formatCurrency(dre.cmv), `${dre.percentuais?.cmvPercent || '0.00'}%`],
      ['Lucro Bruto', formatCurrency(dre.lucroBruto), `${dre.percentuais?.margemBruta || '0.00'}%`],
      ['(-) Despesas Operacionais', formatCurrency(dre.despesasOperacionais), `${dre.percentuais?.despesasOperacionaisPercent || '0.00'}%`],
      ['Resultado Operacional', formatCurrency(dre.resultadoOperacional), `${dre.percentuais?.margemOperacional || '0.00'}%`],
      ['(-) Despesas Financeiras', formatCurrency(dre.despesasFinanceiras), '-'],
      ['Outras Receitas', formatCurrency(dre.outrasReceitas), '-'],
      ['Outras Despesas', formatCurrency(dre.outrasDespesas), '-'],
      [labelResultado, formatCurrency(dre.lucroLiquido), `${dre.percentuais?.margemLiquida || '0.00'}%`],
    ];

      autoTable(doc, {
          startY: inicioTabelaPDF,
          head: [['Descrição', 'Valor', '% Receita Líquida']],
          body: tableBody,
          theme: 'grid',
          margin: { top: 16, bottom: 20, left: 16, right: 16 },
          headStyles: {
        fillColor: [31, 41, 55],
        textColor: 255,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 10,
        cellPadding: 3,
      },
      columnStyles: {
        0: { cellWidth: 95 },
        1: { cellWidth: 45, halign: 'right' },
        2: { cellWidth: 38, halign: 'right' },
      },
          didParseCell: (data) => {
              const label = data.row.raw?.[0];

              if (
                  label === 'Receita Líquida' ||
                  label === 'Lucro Bruto' ||
                  label === 'Resultado Operacional' ||
                  label === labelResultado
              ) {
                  data.cell.styles.fontStyle = 'bold';
                  data.cell.styles.fillColor = [245, 245, 245];
              }

              if (label === labelResultado) {
                  data.cell.styles.fillColor = [254, 243, 199];
              }
          },
    });

      const movimentacoesBodyPDF = possuiMovimentacoesFinanceiras
          ? [
              ['Entradas Financeiras', formatCurrency(movimentacoesFinanceiras.entradas)],
              ['Saídas Financeiras', formatCurrency(movimentacoesFinanceiras.saidas)],
              ['Saldo das Movimentações', formatCurrency(movimentacoesFinanceiras.saldo)],
          ]
          : [
              [{
                  content: 'Informações financeiras indisponíveis ou inconsistentes para este período.',
                  colSpan: 2,
                  styles: {
                      textColor: [146, 64, 14],
                      fillColor: [255, 251, 235],
                  },
              }],
          ];

      autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 8,
          head: [
              [{
                  content: 'Movimentações Financeiras — Fora do Resultado Econômico',
                  colSpan: 2,
              }],
              ['Descrição', 'Valor'],
          ],
          body: movimentacoesBodyPDF,
          theme: 'grid',
          pageBreak: 'avoid',
          margin: { top: 16, bottom: 20, left: 16, right: 16 },
          headStyles: {
              fillColor: [31, 41, 55],
              textColor: 255,
              fontStyle: 'bold',
          },
          styles: {
              fontSize: 9,
              cellPadding: 2,
          },
          columnStyles: {
              0: { cellWidth: 133 },
              1: { cellWidth: 45, halign: 'right' },
          },
          didParseCell: (data) => {
              if (
                  data.section === 'body' &&
                  data.row.raw?.[0] === 'Saldo das Movimentações'
              ) {
                  data.cell.styles.fontStyle = 'bold';
                  data.cell.styles.fillColor = [245, 245, 245];
              }
          },
      });

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');

      const observacoesFinanceirasPDF = doc.splitTextToSize(
          'Essas movimentações não integram o resultado econômico do período. O saldo apresentado não representa necessariamente o caixa disponível ou o saldo devedor dos empréstimos.',
          178
      );

      const alturaObservacoesPDF = observacoesFinanceirasPDF.length * 4;
      const limiteConteudoPDF = doc.internal.pageSize.getHeight() - 20;

      let inicioObservacoesPDF = doc.lastAutoTable.finalY + 7;

      if (inicioObservacoesPDF + alturaObservacoesPDF + 32 > limiteConteudoPDF) {
          doc.addPage();
          inicioObservacoesPDF = 20;
      }

      doc.setTextColor(100);
      doc.text(observacoesFinanceirasPDF, 16, inicioObservacoesPDF);
      doc.setTextColor(0);

      const finalY = inicioObservacoesPDF + alturaObservacoesPDF + 6;

      if (isGerencial) {
          doc.text(
              'Status: Demonstrativo gerencial — sujeito a alterações',
              14,
              finalY
          );
      } else if (dre.closed) {
          const statusFechamentoPDF =
              dre.origemDados === 'snapshot_fechamento'
                  ? 'Status: Mês fechado — demonstrativo histórico'
                  : dre.origemDados === 'recalculado_sem_snapshot'
                      ? 'Status: Mês fechado — demonstrativo recalculado'
                      : 'Status: Mês fechado — origem histórica não confirmada';

          doc.text(statusFechamentoPDF, 14, finalY);

          if (
              dre.origemDados === 'snapshot_fechamento' &&
              dre.auditHash
          ) {
        doc.text('Hash de auditoria SHA256:', 14, finalY + 7);
        doc.setFontSize(7);
        doc.text(String(dre.auditHash), 14, finalY + 12, { maxWidth: 180 });
        doc.setFontSize(9);
      }

      if (dre.closedAt) {
        doc.text(
          `Fechado em: ${new Date(dre.closedAt).toLocaleString('pt-BR')}`,
          14,
          finalY + 20
        );
      }
    } else {
      doc.text('Status: Relatório preliminar — mês ainda não fechado', 14, finalY);
    }

      const totalPaginasPDF = doc.getNumberOfPages();

      for (let paginaPDF = 1; paginaPDF <= totalPaginasPDF; paginaPDF++) {
          doc.setPage(paginaPDF);

          const larguraPaginaPDF = doc.internal.pageSize.getWidth();
          const alturaPaginaPDF = doc.internal.pageSize.getHeight();

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          doc.setTextColor(120);

          doc.text(
              'Documento gerado pelo Bebcom Financeiro — Bebidas & Companhia',
              larguraPaginaPDF / 2,
              alturaPaginaPDF - 10,
              { align: 'center' }
          );

          doc.text(
              `Página ${paginaPDF} de ${totalPaginasPDF}`,
              larguraPaginaPDF / 2,
              alturaPaginaPDF - 5,
              { align: 'center' }
          );
      }

      const tipoDocumentoPDF = isGerencial
          ? 'Gerencial'
          : !dre.closed
              ? 'Preliminar'
              : dre.origemDados === 'snapshot_fechamento'
                  ? 'Historico'
                  : dre.origemDados === 'recalculado_sem_snapshot'
                      ? 'Recalculado'
                      : 'Origem_Nao_Confirmada';

      doc.save(`DRE_${tipoDocumentoPDF}_Bebidas_e_Companhia_${period.replaceAll(' ', '_')}.pdf`);
      toast.success('PDF gerado com sucesso!');
  };

  const Line = ({ label, value, percent, bold = false, highlight = false }) => (
    <div
      className={`
        flex justify-between gap-4 py-3 border-b border-gray-100
        ${bold ? 'font-bold text-gray-900' : 'text-gray-700'}
        ${highlight ? 'bg-amber-50 px-4 rounded-lg border-none mt-3' : ''}
        print:bg-transparent print:px-0 print:rounded-none
      `}
    >
      <span>{label}</span>
      <div className="text-right whitespace-nowrap">
        <span>{formatCurrency(value || 0)}</span>
        {percent !== undefined && percent !== null && (
          <span className="ml-3 text-sm text-gray-500 print:text-gray-700">
            {percent}%
          </span>
        )}
      </div>
    </div>
  );

  const Section = ({ children }) => (
    <div className="mt-5 mb-2 bg-gray-100 text-gray-800 px-4 py-2 rounded-lg font-semibold print:bg-gray-200 print:rounded-none print:border print:border-gray-300">
      {children}
    </div>
  );

    const possuiDREPeriodoAtual =
        Boolean(dre) &&
        dreLoadedPeriod?.month === selectedMonth &&
        dreLoadedPeriod?.year === selectedYear &&
        dreLoadedPeriod?.metodologia === metodologia;

    if (loading || (dre && !possuiDREPeriodoAtual)) {
        return (
            <div className="flex items-center justify-center h-80">
                <Loader className="w-10 h-10 animate-spin text-amber-500" />
            </div>
        );
    }

    if (!possuiDREPeriodoAtual) {
        return (
            <div className="flex flex-col items-center justify-center h-80 gap-4">
                <p className="text-gray-500">
                    Não foi possível carregar a DRE do período selecionado.
                </p>
                <button
                    onClick={loadDRE}
                    className="px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 text-sm font-medium"
                >
                    Tentar novamente
                </button>
            </div>
        );
    }

  return (
    <div className="p-3 sm:p-4 md:p-6 print:p-0">
      <div className="print:hidden mb-6">
        <div className="flex flex-col md:flex-row justify-between gap-4 md:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Demonstração de Resultados</h1>
            <p className="text-sm text-gray-600 mt-1">DRE mensal da Bebidas & Companhia</p>
          </div>

                  <div className="flex gap-2">
                      <select
                          value={selectedMonth}
                          onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                          disabled={closing}
                          className="input-field w-40 disabled:opacity-50"
                      >
                          {months.map((month, index) => (
                              <option key={month} value={index + 1}>{month}</option>
                          ))}
                      </select>

                      <select
                          value={selectedYear}
                          onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                          disabled={closing}
                          className="input-field w-28 disabled:opacity-50"
                      >
                          {Array.from(
                              { length: new Date().getFullYear() - 2024 + 6 },
                              (_, index) => 2024 + index
                          ).map((year) => (
                              <option key={year} value={year}>{year}</option>
                          ))}
                      </select>
                  </div>
              </div>

              <div className="flex flex-wrap gap-2 mt-5">
                  <button
                      type="button"
                      onClick={() => setMetodologia('competencia')}
                      disabled={closing}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${metodologia === 'competencia'
                              ? 'bg-amber-500 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                  >
                      Por competência
                  </button>

                  <button
                      type="button"
                      onClick={() => setMetodologia('gerencial')}
                      disabled={closing}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${metodologia === 'gerencial'
                              ? 'bg-amber-500 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                  >
                      Visão gerencial
                  </button>
              </div>

              <div className="flex flex-wrap gap-3 mt-5">
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Exportar Excel
          </button>

          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-4 py-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800 text-sm"
          >
                      <FileText className="w-4 h-4" />
                      Exportar PDF
          </button>

                  {metodologia === 'competencia' && (
                      !dre.closed ? (
                          <button
                              onClick={handleCloseMonth}
                              disabled={closing}
                              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm"
                          >
                              {closing ? (
                                  <Loader className="w-4 h-4 animate-spin" />
                              ) : (
                                  <CheckCircle className="w-4 h-4" />
                              )}
                              Fechar Mês
                          </button>
                      ) : (
                          <div className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-lg text-sm">
                              <CheckCircle className="w-4 h-4" />
                              Mês Fechado
                          </div>
                      )
                  )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden print:shadow-none print:rounded-none print:w-full">
        <div className="bg-gradient-to-r from-amber-100 to-orange-100 px-6 py-6 text-center print:bg-white print:border-b print:border-gray-300">
          <h2 className="text-2xl font-bold text-gray-900 print:text-xl">
            Bebidas & Companhia
          </h2>
                  <p className="text-gray-700 mt-1 font-medium">
                      {tituloDemonstrativo}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                      Período: {months[selectedMonth - 1]} de {selectedYear}
                  </p>

                  <p className={`mt-3 text-xs font-medium ${dre.origemDados === 'snapshot_fechamento'
                          ? 'text-green-700'
                          : dre.origemDados === 'calculo_atual'
                              ? 'text-gray-600'
                              : 'text-amber-800'
                      }`}>
                      {descricaoOrigemDRE}
                  </p>
              </div>

        <div className="p-6 print:p-4">
          <Section>1. Receita</Section>
          <Line label="Receita Bruta" value={dre.receitaBruta} />
          <Line label="(-) Deduções" value={dre.deducoes} />
          <Line label="Receita Líquida" value={dre.receitaLiquida} percent="100.00" bold />

          <Section>2. Custos</Section>
          <Line label="(-) CMV" value={dre.cmv} percent={dre.percentuais?.cmvPercent || '0.00'} />
          <Line label="Lucro Bruto" value={dre.lucroBruto} percent={dre.percentuais?.margemBruta || '0.00'} bold />

          <Section>3. Despesas Operacionais</Section>
          <Line label="(-) Despesas Operacionais" value={dre.despesasOperacionais} percent={dre.percentuais?.despesasOperacionaisPercent || '0.00'} />
          <Line label="Resultado Operacional" value={dre.resultadoOperacional} percent={dre.percentuais?.margemOperacional || '0.00'} bold />

          <Section>4. Resultado Financeiro e Outros</Section>
          <Line label="(-) Despesas Financeiras" value={dre.despesasFinanceiras} />
          <Line label="Outras Receitas" value={dre.outrasReceitas} />
          <Line label="Outras Despesas" value={dre.outrasDespesas} />

                  <Line
                      label={labelResultado}
                      value={dre.lucroLiquido}
                      percent={dre.percentuais?.margemLiquida || '0.00'}
                      bold
                      highlight
                  />

                  <div className="mt-8 pt-4 border-t-2 border-gray-200">
                      <Section>Movimentações Financeiras — Fora do Resultado Econômico</Section>

                      {possuiMovimentacoesFinanceiras ? (
                          <>
                              <Line
                                  label="Entradas Financeiras"
                                  value={movimentacoesFinanceiras.entradas}
                              />
                              <Line
                                  label="Saídas Financeiras"
                                  value={movimentacoesFinanceiras.saidas}
                              />
                              <Line
                                  label="Saldo das Movimentações"
                                  value={movimentacoesFinanceiras.saldo}
                                  bold
                              />
                          </>
                      ) : (
                          <p className="text-sm text-amber-700 bg-amber-50 rounded-lg p-3">
                              Informações financeiras indisponíveis ou inconsistentes para este período.
                          </p>
                      )}

                      <p className="mt-3 text-xs text-gray-500">
                          Essas movimentações não integram o resultado econômico do período.
                          O saldo apresentado não representa necessariamente o caixa disponível
                          ou o saldo devedor dos empréstimos.
                      </p>
                  </div>
              </div>

        <div className="px-6 py-4 bg-gray-50 text-center text-xs text-gray-500 print:bg-white print:border-t print:border-gray-300">
          Relatório gerado pelo Bebcom Financeiro
        </div>
      </div>
    </div>
  );
};

export default DreMonthly;
