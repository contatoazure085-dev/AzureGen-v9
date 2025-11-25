import React from 'react';
import { Budget } from '../types';
import { FileText, ArrowRight, Trash } from 'lucide-react';

interface BudgetListProps {
  budgets: Budget[];
  onSelect: (budget: Budget) => void;
  onDelete: (id: string) => void;
}

const BudgetList: React.FC<BudgetListProps> = ({ budgets, onSelect, onDelete }) => {
  return (
    <div className="space-y-6 animate-fadeIn">
       <div className="flex justify-between items-center mb-8">
            <h2 className="text-3xl font-bold text-white">Orçamentos Salvos</h2>
            <div className="bg-azure-900 px-4 py-2 rounded-lg text-slate-400 text-sm">
                Sessão Atual
            </div>
      </div>

      {budgets.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 border border-azure-800 rounded-2xl bg-azure-900/20 text-slate-500">
            <FileText size={48} className="mb-4 opacity-50" />
            <p>Nenhum orçamento salvo nesta sessão.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {budgets.map(budget => (
                <div key={budget.id} className="bg-azure-900 border border-azure-800 rounded-xl p-6 hover:border-cyan-500 transition-all hover:shadow-lg hover:shadow-cyan-900/20 group">
                    <div className="flex justify-between items-start mb-4">
                        <div className="p-3 bg-azure-950 rounded-lg text-cyan-400">
                            <FileText size={24} />
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); onDelete(budget.id); }}
                          className="text-slate-600 hover:text-red-400 p-2"
                        >
                            <Trash size={16} />
                        </button>
                    </div>
                    
                    <h3 className="text-xl font-bold text-white mb-1">{budget.name}</h3>
                    <p className="text-sm text-slate-400 mb-4">Criado em: {budget.date}</p>
                    
                    <div className="flex justify-between items-end">
                        <div>
                            <p className="text-xs text-slate-500 uppercase font-bold">Valor Total</p>
                            <p className="text-lg text-cyan-300 font-mono font-bold">
                                {budget.totalValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </p>
                        </div>
                        <button 
                            onClick={() => onSelect(budget)}
                            className="bg-azure-700 hover:bg-cyan-600 text-white p-2 rounded-full transition-colors"
                        >
                            <ArrowRight size={20} />
                        </button>
                    </div>
                </div>
            ))}
        </div>
      )}
    </div>
  );
};

export default BudgetList;