/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { RegistroEstatistica, CATEGORIAS_LISTA, Usuario } from "../types";
import { getEstatisticas, getUsuarios } from "../lib/db";
import { BarChart3, Calendar, Filter, ArrowLeft, RefreshCw, Layers, Users } from "lucide-react";
import { motion } from "motion/react";

interface EstatisticasViewProps {
  onBack: () => void;
}

export const EstatisticasView: React.FC<EstatisticasViewProps> = ({ onBack }) => {
  const [estatisticas, setEstatisticas] = useState<RegistroEstatistica[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  
  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>("TODAS");
  const [selectedMilitar, setSelectedMilitar] = useState<string>("TODOS");
  const [selectedPeriod, setSelectedPeriod] = useState<"semanal" | "mensal" | "anual">("mensal");

  useEffect(() => {
    setEstatisticas(getEstatisticas());
    setUsuarios(getUsuarios());
  }, []);

  // Helpers to check week, month, year
  const getWeekNumber = (d: Date) => {
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    return { year: date.getUTCFullYear(), week: weekNo };
  };

  const getFilteredStats = () => {
    return estatisticas.filter((e) => {
      const matchCat = selectedCategory === "TODAS" || e.categoria === selectedCategory;
      const matchMil = selectedMilitar === "TODOS" || e.militarMatricula === selectedMilitar;
      return matchCat && matchMil;
    });
  };

  // Aggregations
  const filtered = getFilteredStats();
  
  // Calculate stats for current week, month, year
  const hoje = new Date();
  const currentYear = hoje.getFullYear();
  const currentMonth = hoje.getMonth() + 1; // 1-indexed
  const currentWeekInfo = getWeekNumber(hoje);

  let totalSemana = 0;
  let totalMes = 0;
  let totalAno = 0;

  filtered.forEach((e) => {
    const itemDate = new Date(e.data + "T12:00:00"); // Avoid timezone shift
    if (isNaN(itemDate.getTime())) return;

    const itemYear = itemDate.getFullYear();
    const itemMonth = itemDate.getMonth() + 1;
    const itemWeekInfo = getWeekNumber(itemDate);

    // Annual
    if (itemYear === currentYear) {
      totalAno += e.quantidade;
    }
    // Monthly
    if (itemYear === currentYear && itemMonth === currentMonth) {
      totalMes += e.quantidade;
    }
    // Weekly
    if (itemWeekInfo.year === currentWeekInfo.year && itemWeekInfo.week === currentWeekInfo.week) {
      totalSemana += e.quantidade;
    }
  });

  // Prepare chart data based on selectedPeriod
  // "mensal" -> months of current year
  // "semanal" -> weeks of current year
  // "anual" -> past 5 years

  interface ChartItem {
    label: string;
    count: number;
    color: string;
  }

  let chartData: ChartItem[] = [];

  const MONTHS_PT = [
    "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", 
    "Jul", "Ago", "Set", "Out", "Nov", "Dez"
  ];

  if (selectedPeriod === "mensal") {
    // Aggregation by month for current year
    const monthsData = Array(12).fill(0);
    filtered.forEach((e) => {
      const date = new Date(e.data + "T12:00:00");
      if (date.getFullYear() === currentYear) {
        monthsData[date.getMonth()] += e.quantidade;
      }
    });

    chartData = monthsData.map((val, idx) => ({
      label: MONTHS_PT[idx],
      count: val,
      color: "bg-pm-navy",
    }));
  } else if (selectedPeriod === "semanal") {
    // Let's aggregate by last 8 weeks
    const last8Weeks: { label: string; year: number; week: number; count: number }[] = [];
    for (let i = 7; i >= 0; i--) {
      const targetDate = new Date(hoje.getTime() - i * 7 * 24 * 60 * 60 * 1000);
      const winfo = getWeekNumber(targetDate);
      last8Weeks.push({
        label: `S${winfo.week}/${String(winfo.year).slice(-2)}`,
        year: winfo.year,
        week: winfo.week,
        count: 0,
      });
    }

    filtered.forEach((e) => {
      const date = new Date(e.data + "T12:00:00");
      const winfo = getWeekNumber(date);
      const found = last8Weeks.find((w) => w.year === winfo.year && w.week === winfo.week);
      if (found) {
        found.count += e.quantidade;
      }
    });

    chartData = last8Weeks.map((w) => ({
      label: w.label,
      count: w.count,
      color: "bg-pm-navy",
    }));
  } else {
    // Annual: last 5 years
    const last5Years = [currentYear - 4, currentYear - 3, currentYear - 2, currentYear - 1, currentYear];
    const yearsData = last5Years.map((y) => ({ label: String(y), count: 0, color: "bg-pm-navy" }));

    filtered.forEach((e) => {
      const date = new Date(e.data + "T12:00:00");
      const year = date.getFullYear();
      const found = yearsData.find((y) => y.label === String(year));
      if (found) {
        found.count += e.quantidade;
      }
    });

    chartData = yearsData;
  }

  const maxVal = Math.max(...chartData.map((item) => item.count), 1);

  // Group by category counts for beautiful sidebar stats
  const categorySummary: { name: string; count: number }[] = CATEGORIAS_LISTA.map((cat) => ({
    name: cat,
    count: filtered.filter((e) => e.categoria === cat).reduce((sum, item) => sum + item.quantidade, 0),
  })).filter((c) => c.count > 0).sort((a, b) => b.count - a.count);

  // Group by military counts for beautiful sidebar stats
  const militarySummary: { name: string; count: number }[] = usuarios.map((user) => ({
    name: user.apelido,
    count: filtered.filter((e) => e.militarMatricula === user.matricula).reduce((sum, item) => sum + item.quantidade, 0),
  })).filter((c) => c.count > 0).sort((a, b) => b.count - a.count);

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6" id="estatisticas-panel-container">
      {/* Header */}
      <div className="flex items-center gap-3 pb-6 border-b border-slate-200">
        <button
          onClick={onBack}
          className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-600"
          title="Voltar"
          id="btn-back-stats"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <span className="text-xs font-mono text-pm-gold font-bold tracking-wider uppercase">Indicadores Gerais</span>
          <h1 className="text-2xl font-display font-bold text-slate-900">Estatísticas Operacionais</h1>
        </div>
      </div>

      {/* Counters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="block text-xs font-semibold text-slate-500 font-sans">Esta Semana</span>
            <span className="block text-2xl font-bold text-pm-navy font-display mt-1">{totalSemana}</span>
            <span className="block text-[10px] text-emerald-600 font-medium mt-0.5">Turno atual ativo</span>
          </div>
          <div className="p-3 bg-slate-100 text-pm-navy rounded-lg">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="block text-xs font-semibold text-slate-500 font-sans">Este Mês</span>
            <span className="block text-2xl font-bold text-pm-navy font-display mt-1">{totalMes}</span>
            <span className="block text-[10px] text-pm-navy font-medium mt-0.5">Mês de {MONTHS_PT[currentMonth - 1]}</span>
          </div>
          <div className="p-3 bg-slate-100 text-pm-navy rounded-lg">
            <BarChart3 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="block text-xs font-semibold text-slate-500 font-sans">Este Ano ({currentYear})</span>
            <span className="block text-2xl font-bold text-pm-navy font-display mt-1">{totalAno}</span>
            <span className="block text-[10px] text-slate-500 font-medium mt-0.5">Acumulado anual</span>
          </div>
          <div className="p-3 bg-slate-100 text-pm-navy rounded-lg">
            <Layers className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Interactive Filters Area */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm mt-6">
        <h2 className="text-sm font-semibold text-slate-800 font-display mb-4 flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500" /> Filtragem de Estatísticas
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Categoria */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Categoria da Alteração</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 font-sans"
              id="select-stats-category"
            >
              <option value="TODAS">Todas as Categorias (Filtro Geral)</option>
              {CATEGORIAS_LISTA.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Militar */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Militar Lançador</label>
            <select
              value={selectedMilitar}
              onChange={(e) => setSelectedMilitar(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 font-sans"
              id="select-stats-militar"
            >
              <option value="TODOS">Todos os Militares</option>
              {usuarios.map((user) => (
                <option key={user.matricula} value={user.matricula}>
                  {user.apelido} (Mtr: {user.matricula})
                </option>
              ))}
            </select>
          </div>

          {/* Period type buttons */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Intervalo de Agrupamento</label>
            <div className="grid grid-cols-3 gap-1 bg-slate-50 border border-slate-200 rounded-lg p-1">
              <button
                onClick={() => setSelectedPeriod("semanal")}
                className={`py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                  selectedPeriod === "semanal"
                    ? "bg-pm-navy text-white shadow-xs border border-pm-gold/20"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Semanal
              </button>
              <button
                onClick={() => setSelectedPeriod("mensal")}
                className={`py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                  selectedPeriod === "mensal"
                    ? "bg-pm-navy text-white shadow-xs border border-pm-gold/20"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Mensal
              </button>
              <button
                onClick={() => setSelectedPeriod("anual")}
                className={`py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                  selectedPeriod === "anual"
                    ? "bg-pm-navy text-white shadow-xs border border-pm-gold/20"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Anual
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Graphs & Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        {/* Main Chart Card */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center pb-4 border-b border-slate-100 mb-6">
              <h3 className="text-sm font-semibold text-slate-800 font-display">
                Gráfico Operacional - Registros por Período
              </h3>
              <span className="text-[10px] text-slate-400 font-mono">
                Valores calculados em tempo real
              </span>
            </div>

            {/* Visual Bar Chart */}
            <div className="space-y-4 pt-2">
              {chartData.map((item) => {
                const percentage = Math.max(3, (item.count / maxVal) * 100);
                return (
                  <div key={item.label} className="flex items-center gap-3 group">
                    {/* Month Label */}
                    <span className="w-10 text-xs font-mono font-semibold text-slate-600 text-right">
                      {item.label}
                    </span>

                    {/* Bar container */}
                    <div className="flex-1 bg-slate-50 h-7 rounded-lg overflow-hidden relative border border-slate-100 flex items-center px-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                        className={`h-full absolute left-0 top-0 opacity-80 group-hover:opacity-100 transition-opacity ${item.color}`}
                      />
                      {/* Count Badge overlay */}
                      <span className="z-10 text-[10px] font-mono font-bold text-slate-800 ml-1">
                        {item.count > 0 ? `${item.count} registro(s)` : ""}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-[10px] text-slate-400 font-sans border-t border-slate-100 pt-4 mt-6">
            * Registros marcados como "Sem Alteração" ou sem alterações registradas são desconsiderados conforme as regras operacionais da PMMS.
          </div>
        </div>

        {/* Sidebar Breakdowns */}
        <div className="lg:col-span-4 space-y-6">
          {/* Top Categories */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
            <h3 className="text-xs font-bold text-slate-800 font-display pb-3 border-b border-slate-100 mb-3 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-pm-gold" /> Rank por Categoria
            </h3>

            {categorySummary.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6 font-sans">Sem lançamentos para ranquear.</p>
            ) : (
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {categorySummary.map((cat, idx) => (
                  <div key={cat.name} className="flex justify-between items-center text-xs">
                    <span className="text-slate-600 truncate max-w-[200px]" title={cat.name}>
                      {idx + 1}. {cat.name}
                    </span>
                    <span className="font-mono font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md">
                      {cat.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top Militaries */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
            <h3 className="text-xs font-bold text-slate-800 font-display pb-3 border-b border-slate-100 mb-3 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-pm-gold" /> Rank por Militar
            </h3>

            {militarySummary.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6 font-sans">Sem lançamentos para ranquear.</p>
            ) : (
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {militarySummary.map((mil, idx) => (
                  <div key={mil.name} className="flex justify-between items-center text-xs">
                    <span className="text-slate-600 truncate" title={mil.name}>
                      {idx + 1}. {mil.name}
                    </span>
                    <span className="font-mono font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md">
                      {mil.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
