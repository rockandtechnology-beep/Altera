/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Lancamento, Usuario, CATEGORIAS_LISTA, CategoriaType } from "../types";
import { getLancamentos } from "../lib/db";
import { BpmLogo } from "./BpmLogo";
import { ArrowLeft, CheckCircle, Share2, Download, Printer, AlertCircle, Sparkles } from "lucide-react";
import { motion } from "motion/react";

interface RelatorioViewProps {
  currentUser: Usuario;
  onBack: () => void;
  activeDate: string; // The selected shift date
}

export const RelatorioView: React.FC<RelatorioViewProps> = ({ currentUser, onBack, activeDate }) => {
  const [lancamentosDoTurno, setLancamentosDoTurno] = useState<Lancamento[]>([]);
  const [pendingCategories, setPendingCategories] = useState<CategoriaType[]>([]);
  const [checkedPendings, setCheckedPendings] = useState<Record<string, boolean>>({});
  const [isFinalized, setIsFinalized] = useState(false);

  useEffect(() => {
    // Load lancamentos created by all users for this specific shift date
    const all = getLancamentos();
    const filtered = all.filter((l) => l.data === activeDate);
    setLancamentosDoTurno(filtered);

    // Identify which categories have NO entries for this shift date
    const registeredCategories = new Set(filtered.map((l) => l.categoria));
    const missing = CATEGORIAS_LISTA.filter((cat) => !registeredCategories.has(cat));
    setPendingCategories(missing);

    // Initial checked state
    const initialCheckState: Record<string, boolean> = {};
    missing.forEach((cat) => {
      initialCheckState[cat] = false;
    });
    setCheckedPendings(initialCheckState);
  }, [activeDate]);

  const handleTogglePending = (cat: CategoriaType) => {
    setCheckedPendings((prev) => ({
      ...prev,
      [cat]: !prev[cat],
    }));
  };

  const allPendingsMarked = pendingCategories.every((cat) => checkedPendings[cat] === true);

  const handleFinalize = () => {
    if (!allPendingsMarked) return;
    setIsFinalized(true);
  };

  const handlePrint = () => {
    window.print();
  };

  // Generate complete, self-contained standalone HTML with Tailwind and full report data for download!
  const handleDownloadHTML = () => {
    // Generate the HTML code content
    const totalRegistros = lancamentosDoTurno.length;
    
    let reportRowsHtml = "";
    CATEGORIAS_LISTA.forEach((cat) => {
      const records = lancamentosDoTurno.filter((l) => l.categoria === cat);
      reportRowsHtml += `
        <div style="margin-bottom: 24px; break-inside: avoid;">
          <h3 style="font-size: 14px; font-weight: bold; text-transform: uppercase; color: #002147; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 10px;">
            ■ ${cat}
          </h3>
      `;

      if (records.length > 0) {
        records.forEach((rec) => {
          reportRowsHtml += `
            <div style="font-size: 13px; color: #334155; margin-bottom: 6px; line-height: 1.5;">
              <span style="font-weight: bold; color: #0f172a; margin-right: 6px;">[${rec.horario}]</span>
              <span>${rec.descricao}</span>
            </div>
          `;
        });
      } else {
        reportRowsHtml += `
          <div style="font-size: 13px; color: #64748b; font-style: italic;">
            Sem registros de alterações para o quesito em específico
          </div>
        `;
      }
      reportRowsHtml += `</div>`;
    });

    const fullHtml = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Relatório Operacional de Alterações - ${activeDate}</title>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
      body {
        font-family: 'Inter', sans-serif;
        background-color: #f8fafc;
        margin: 0;
        padding: 40px 20px;
        display: flex;
        justify-content: center;
      }
      .page-container {
        width: 100%;
        max-width: 800px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
        padding: 40px;
        box-sizing: border-box;
      }
      .header-table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 30px;
      }
      .logo-cell {
        width: 90px;
        vertical-align: middle;
      }
      .logo-mock {
        width: 80px;
        height: 80px;
        background: #1e293b;
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 12px;
        border-radius: 6px;
        text-align: center;
      }
      .title-cell {
        vertical-align: middle;
        padding-left: 20px;
      }
      .title-cell h1 {
        margin: 0;
        font-size: 18px;
        font-weight: 700;
        color: #0f172a;
        letter-spacing: -0.5px;
      }
      .title-cell h2 {
        margin: 4px 0 0 0;
        font-size: 13px;
        font-weight: 600;
        color: #475569;
      }
      .title-cell h3 {
        margin: 4px 0 0 0;
        font-size: 12px;
        font-weight: bold;
        color: #002147;
      }
      .metadata-section {
        background: #f1f5f9;
        border-radius: 6px;
        padding: 15px;
        margin-bottom: 30px;
        font-size: 12px;
        color: #334155;
        line-height: 1.6;
      }
      .footer-section {
        margin-top: 50px;
        border-top: 1px solid #e2e8f0;
        padding-top: 15px;
        display: flex;
        justify-content: space-between;
        font-size: 12px;
        color: #64748b;
        font-weight: 600;
      }
      @media print {
        body {
          background: #ffffff;
          padding: 0;
        }
        .page-container {
          border: none;
          box-shadow: none;
          padding: 0;
        }
      }
    </style>
  </head>
  <body>
    <div class="page-container">
      <table class="header-table">
        <tr>
          <td class="logo-cell">
            <div class="logo-mock">9° BPM<br>ALTERA</div>
          </td>
          <td class="title-cell">
            <h1>POLÍCIA MILITAR DE MATO GROSSO DO SUL</h1>
            <h2>9º BATALHÃO DE POLÍCIA MILITAR - CAMPO GRANDE/MS</h2>
            <h3>RELATÓRIO OPERACIONAL DE ALTERAÇÕES - ${activeDate}</h3>
          </td>
        </tr>
      </table>

      <div class="metadata-section">
        <strong>Graduado de Dia (Militar Responsável):</strong> ${currentUser.apelido} (Matrícula: ${currentUser.matricula}) - Contato: ${currentUser.contato}<br>
        <strong>Data de Emissão do Relatório:</strong> ${activeDate}
      </div>

      <div class="report-content">
        ${reportRowsHtml}
      </div>

      <div class="footer-section">
        <div>Total de registros no turno: ${totalRegistros}</div>
        <div>Página 1 de 1</div>
      </div>
    </div>
  </body>
</html>`;

    const blob = new Blob([fullHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `relatorio_alteracoes_${activeDate}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    alert("Link do sistema copiado para a área de transferência! Compartilhe o acesso via WhatsApp ou e-mail.");
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6" id="relatorio-view-container">
      {/* Back to calendar button */}
      <div className="flex items-center gap-3 pb-6 border-b border-slate-200 mb-6">
        <button
          onClick={onBack}
          className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-600"
          title="Voltar ao Calendário"
          id="btn-back-relatorio"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <span className="text-xs font-mono text-pm-gold font-bold tracking-wider uppercase">Turno de Serviço</span>
          <h1 className="text-2xl font-display font-bold text-slate-900">Finalizar Serviço e Relatório</h1>
        </div>
      </div>

      {!isFinalized ? (
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6">
          <div className="flex items-start gap-3 bg-slate-50 border border-slate-200 p-4 rounded-lg">
            <AlertCircle className="w-5 h-5 text-pm-navy shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-pm-navy font-display">Declaração de Ausência de Alterações</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-sans mt-0.5">
                Para fechar o relatório de serviço das 24 horas do turno atual, declare a ausência de alterações nas categorias que não receberam lançamentos. As categorias sinalizadas como "Sem alteração" mostrarão implicitamente no relatório que não houve anormalidades.
              </p>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Categorias pendentes de preenchimento ({pendingCategories.length})
            </h4>

            {pendingCategories.length === 0 ? (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-4 rounded-lg font-sans flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" /> Todas as categorias possuem alterações registradas! O relatório está pronto para envio.
              </div>
            ) : (
              <div className="space-y-2.5" id="pendings-container">
                {pendingCategories.map((cat) => (
                  <div
                    key={cat}
                    onClick={() => handleTogglePending(cat)}
                    className={`flex items-center justify-between p-3.5 border rounded-lg cursor-pointer transition-all ${
                      checkedPendings[cat]
                        ? "bg-slate-50 border-pm-navy ring-1 ring-pm-navy/10"
                        : "bg-white border-slate-200 hover:bg-slate-50/50"
                    }`}
                  >
                    <span className="text-xs font-semibold text-slate-700 font-sans">{cat}</span>
                    <button
                      type="button"
                      className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                        checkedPendings[cat]
                          ? "bg-pm-navy border-pm-navy text-white shadow-xs"
                          : "bg-white border-slate-200 text-slate-500"
                      }`}
                    >
                      {checkedPendings[cat] ? "Sem alteração" : "Marcar Sem Alt."}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              onClick={handleFinalize}
              disabled={!allPendingsMarked}
              className="w-full md:w-auto bg-pm-navy hover:bg-pm-navy/90 border border-pm-gold/20 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-bold px-6 py-2.5 rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              id="btn-confirm-finalize"
            >
              <CheckCircle className="w-4 h-4" /> Enviar Relatório de Turno
            </button>
          </div>
        </div>
      ) : (
        /* The Actual printable visual report */
        <div className="space-y-6">
          {/* Action Header bar for the generated report */}
          <div className="bg-slate-900 text-white rounded-lg p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-pm-gold animate-pulse" />
              <div>
                <span className="block text-xs font-bold text-slate-300">Relatório Consolidado</span>
                <span className="block text-[10px] text-slate-400">Serviço de 24h fechado com sucesso</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleDownloadHTML}
                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-bold px-3 py-2 rounded-lg transition-all border border-slate-700 cursor-pointer"
                id="btn-download-html"
                title="Download código completo da página"
              >
                <Download className="w-3.5 h-3.5" /> Baixar HTML da Página
              </button>
              <button
                onClick={handleShareLink}
                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-bold px-3 py-2 rounded-lg transition-all border border-slate-700 cursor-pointer"
                id="btn-share-link"
              >
                <Share2 className="w-3.5 h-3.5" /> Copiar Link de Acesso
              </button>
              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 bg-pm-navy hover:bg-pm-navy/90 border border-pm-gold/20 text-white text-xs font-bold px-3 py-2 rounded-lg transition-all cursor-pointer"
                id="btn-print-report"
              >
                <Printer className="w-3.5 h-3.5" /> Imprimir / Salvar PDF
              </button>
            </div>
          </div>

          {/* Visual Canvas of the PDF matching layout */}
          <div
            className="bg-white border border-slate-200 rounded-lg p-8 shadow-md max-w-3xl mx-auto print:border-none print:shadow-none print:p-0"
            id="pdf-report-canvas"
          >
            {/* Header Shield Table */}
            <div className="flex items-center gap-6 border-b-2 border-pm-navy pb-5 mb-5">
              <BpmLogo size={75} className="shrink-0" />
              <div>
                <h1 className="text-base md:text-lg font-display font-bold text-pm-navy tracking-tight">
                  POLÍCIA MILITAR DE MATO GROSSO DO SUL
                </h1>
                <h2 className="text-xs md:text-sm font-sans font-bold text-slate-700 uppercase">
                  9º BATALHÃO DE POLÍCIA MILITAR - CAMPO GRANDE/MS
                </h2>
                <h3 className="text-xs font-mono font-bold text-pm-gold mt-1 uppercase">
                  RELATÓRIO OPERACIONAL DE ALTERAÇÕES - {activeDate}
                </h3>
              </div>
            </div>

            {/* Officer Meta Info */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-800 leading-relaxed font-sans mb-6">
              <div>
                <strong className="text-slate-900 font-semibold">Graduado de Dia (Militar Responsável):</strong>{" "}
                {currentUser.apelido} (Matrícula: {currentUser.matricula}) - Contato: {currentUser.contato}
              </div>
              <div className="mt-1">
                <strong className="text-slate-900 font-semibold">Data de Emissão do Relatório:</strong> {activeDate}
              </div>
            </div>

            {/* Sequential Categories */}
            <div className="space-y-5" id="pdf-categories-content">
              {CATEGORIAS_LISTA.map((cat) => {
                const records = lancamentosDoTurno.filter((l) => l.categoria === cat);
                return (
                  <div key={cat} className="break-inside-avoid">
                    <h4 className="text-xs font-bold text-pm-navy uppercase border-b border-slate-200 pb-1 mb-2 tracking-wide font-sans">
                      ■ {cat}
                    </h4>

                    {records.length > 0 ? (
                      <div className="space-y-1.5 pl-2">
                        {records.map((rec) => (
                          <div key={rec.id} className="text-xs text-slate-800 leading-relaxed font-sans">
                            <span className="font-mono font-bold text-slate-900 mr-2">[{rec.horario}]</span>
                            <span className="break-words">{rec.descricao}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 font-sans italic pl-2">
                        Sem registros de alterações para o quesito em específico
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Footer Left Stats / Footer Center Page */}
            <div className="border-t border-slate-200 pt-4 mt-8 flex justify-between items-center text-xs text-slate-500 font-sans font-semibold">
              <div id="footer-left-total">
                Total de registros no turno: {lancamentosDoTurno.length}
              </div>
              <div id="footer-center-page">
                Página 1 de 1
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
