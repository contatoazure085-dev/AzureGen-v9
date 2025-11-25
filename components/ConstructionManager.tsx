import React, { useState, useEffect, useCallback } from 'react';
import { Budget, ProjectPlan, ScheduleTask } from '../types';
import { generateProjectPlan, replanProject } from '../services/geminiService';
import { Loader2, AlertTriangle, RefreshCw, BarChart3, FileWarning } from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, LineChart, Line 
} from 'recharts';

interface ConstructionManagerProps {
  activeBudget: Budget | null;
}

const ConstructionManager: React.FC<ConstructionManagerProps> = ({ activeBudget }) => {
  const [plan, setPlan] = useState<ProjectPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [setback, setSetback] = useState('');
  const [replanning, setReplanning] = useState(false);

  // Generate initial plan when budget is loaded
  useEffect(() => {
    if (activeBudget && !plan) {
      setLoading(true);
      generateProjectPlan(activeBudget.items)
        .then(setPlan)
        .catch(() => alert("Could not generate initial plan."))
        .finally(() => setLoading(false));
    }
  }, [activeBudget, plan]);

  const handleReplan = async () => {
    if (!plan || !setback) return;
    setReplanning(true);
    try {
        const newPlan = await replanProject(plan, setback);
        setPlan(newPlan);
        setSetback('');
    } catch (e) {
        alert("Replanning failed.");
    } finally {
        setReplanning(false);
    }
  };

  if (!activeBudget) {
    return (
        <div className="h-full flex flex-col items-center justify-center text-slate-500">
            <AlertTriangle size={48} className="mb-4" />
            <h3 className="text-xl font-semibold">Nenhum orçamento selecionado</h3>
            <p>Vá para "Orçamentos Salvos" e selecione uma obra para gerenciar.</p>
        </div>
    );
  }

  if (loading) {
    return (
        <div className="h-full flex flex-col items-center justify-center text-cyan-400">
            <Loader2 size={48} className="animate-spin mb-4" />
            <h3 className="text-xl font-semibold">Gerando Cronogramas com IA...</h3>
            <p className="text-slate-500">Analisando insumos e produtividade.</p>
        </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
        <header className="flex justify-between items-end border-b border-azure-800 pb-4">
            <div>
                <h2 className="text-3xl font-bold text-white flex items-center gap-3">
                    Gen Obras AI <span className="text-sm bg-cyan-900 text-cyan-300 px-2 py-1 rounded font-normal">Active</span>
                </h2>
                <p className="text-slate-400 mt-1">Gerenciamento inteligente para: <span className="text-cyan-400 font-bold">{activeBudget.name}</span></p>
            </div>
        </header>

        {plan && (
            <>
                {/* Gantt Chart Visual */}
                <div className="bg-azure-900 border border-azure-800 rounded-xl p-6 shadow-lg">
                    <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                        <BarChart3 className="text-cyan-400" /> Cronograma Físico
                    </h3>
                    
                    <div className="space-y-4">
                        {plan.schedule.map((task) => (
                            <div key={task.id} className="relative">
                                <div className="flex justify-between text-sm text-slate-400 mb-1">
                                    <span>{task.name}</span>
                                    <span>Semana {task.startWeek} - {task.startWeek + task.durationWeeks}</span>
                                </div>
                                <div className="h-3 bg-azure-950 rounded-full w-full overflow-hidden relative">
                                    {/* Grid lines for weeks - simplified */}
                                    <div className="absolute inset-0 flex">
                                        {[...Array(20)].map((_, i) => (
                                            <div key={i} className="flex-1 border-r border-azure-800/50 h-full"></div>
                                        ))}
                                    </div>
                                    {/* The Task Bar */}
                                    <div 
                                        className="absolute h-full bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full shadow-[0_0_10px_rgba(34,211,238,0.5)]"
                                        style={{
                                            left: `${(task.startWeek / 20) * 100}%`,
                                            width: `${(task.durationWeeks / 20) * 100}%`
                                        }}
                                    ></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Financial Chart */}
                    <div className="bg-azure-900 border border-azure-800 rounded-xl p-6 shadow-lg">
                         <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                            <span className="text-green-400">$</span> Cronograma Financeiro
                        </h3>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={plan.financials}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                                    <XAxis dataKey="week" stroke="#94a3b8" label={{ value: 'Semana', position: 'insideBottomRight', offset: -5 }} />
                                    <YAxis stroke="#94a3b8" />
                                    <RechartsTooltip 
                                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }}
                                    />
                                    <Line type="monotone" dataKey="projectedCost" stroke="#22d3ee" strokeWidth={3} dot={{r: 4}} activeDot={{r: 8}} name="Custo Previsto" />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Risk Report */}
                    <div className="bg-azure-900 border border-azure-800 rounded-xl p-6 shadow-lg flex flex-col">
                        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                             <FileWarning className="text-yellow-500" /> Relatório de Riscos & IA
                        </h3>
                        <div className="flex-1 bg-azure-950 p-4 rounded-lg border border-azure-800 overflow-y-auto max-h-64 prose prose-invert prose-sm text-slate-300">
                             <div dangerouslySetInnerHTML={{ 
                                 __html: plan.riskAnalysis.replace(/\n/g, '<br/>').replace(/\*\*(.*?)\*\*/g, '<b>$1</b>') 
                             }} />
                        </div>
                    </div>
                </div>

                {/* Re-planning Module */}
                <div className="bg-slate-900 border border-red-900/50 rounded-xl p-6 mt-8 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-32 bg-red-600/5 blur-[100px] rounded-full pointer-events-none"></div>
                    
                    <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                        <AlertTriangle className="text-red-500" /> Contratempos & Replanejamento
                    </h3>
                    <p className="text-slate-400 mb-4">Descreva o problema ocorrido na obra. O Gemini irá recalcular o cronograma e sugerir a melhor solução.</p>
                    
                    <div className="flex gap-4">
                        <input 
                            type="text" 
                            className="flex-1 bg-azure-950 border border-azure-700 rounded-lg px-4 text-white focus:outline-none focus:border-red-500"
                            placeholder="Ex: Atraso de 3 dias na entrega do cimento devido à chuva..."
                            value={setback}
                            onChange={(e) => setSetback(e.target.value)}
                        />
                        <button 
                            onClick={handleReplan}
                            disabled={!setback || replanning}
                            className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {replanning ? <Loader2 className="animate-spin" /> : <RefreshCw />}
                            Replanejar
                        </button>
                    </div>
                </div>
            </>
        )}
    </div>
  );
};

export default ConstructionManager;