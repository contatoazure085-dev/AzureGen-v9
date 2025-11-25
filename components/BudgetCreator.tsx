import React, { useState, useCallback } from 'react';
import { Plus, Trash2, Calculator, MapPin, Zap, Save, Loader2 } from 'lucide-react';
import { Budget, BudgetItem } from '../types';
import { estimateSeinfraPrices, estimateMarketPrices, optimizeBudget } from '../services/geminiService';

interface BudgetCreatorProps {
  onSave: (budget: Budget) => void;
}

const BudgetCreator: React.FC<BudgetCreatorProps> = ({ onSave }) => {
  const [budgetName, setBudgetName] = useState('');
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [loading, setLoading] = useState<string | null>(null);

  const addItem = () => {
    const newItem: BudgetItem = {
      id: crypto.randomUUID(),
      description: '',
      unit: 'un',
      quantity: 1,
      unitPrice: 0,
      totalPrice: 0,
      source: 'Manual'
    };
    setItems([...items, newItem]);
  };

  const updateItem = (id: string, field: keyof BudgetItem, value: any) => {
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        // Recalculate total if needed
        if (field === 'quantity' || field === 'unitPrice') {
          updated.totalPrice = updated.quantity * updated.unitPrice;
        }
        return updated;
      }
      return item;
    }));
  };

  const removeItem = (id: string) => {
    setItems(items.filter(i => i.id !== id));
  };

  const handleAIAction = async (action: 'seinfra' | 'market' | 'optimize') => {
    if (items.length === 0) return;
    
    setLoading(action);
    try {
      let resultItems: BudgetItem[] = [];
      if (action === 'seinfra') {
        resultItems = await estimateSeinfraPrices(items);
      } else if (action === 'market') {
        resultItems = await estimateMarketPrices(items);
      } else if (action === 'optimize') {
        resultItems = await optimizeBudget(items);
      }
      setItems(resultItems);
    } catch (e) {
      alert("Failed to fetch AI estimates. Please try again.");
    } finally {
      setLoading(null);
    }
  };

  const handleSave = () => {
    if (!budgetName) {
        alert("Please enter a budget name.");
        return;
    }
    const total = items.reduce((sum, item) => sum + item.totalPrice, 0);
    const newBudget: Budget = {
        id: crypto.randomUUID(),
        name: budgetName,
        date: new Date().toLocaleDateString('pt-BR'),
        items: items,
        totalValue: total
    };
    onSave(newBudget);
    setItems([]);
    setBudgetName('');
    alert("Orçamento salvo com sucesso!");
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex justify-between items-center">
        <div>
            <h2 className="text-3xl font-bold text-white mb-2">Criar Orçamento</h2>
            <p className="text-slate-400">Monte sua composição e use a IA para precificar.</p>
        </div>
        <div className="flex gap-2">
             <input
                type="text"
                placeholder="Nome da Obra/Orçamento"
                value={budgetName}
                onChange={(e) => setBudgetName(e.target.value)}
                className="bg-azure-950 border border-azure-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:border-cyan-500 w-64"
             />
             <button 
                onClick={handleSave}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition-colors"
             >
                <Save size={18} /> Salvar
             </button>
        </div>
      </div>

      {/* AI Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={() => handleAIAction('seinfra')}
          disabled={!!loading || items.length === 0}
          className="group relative overflow-hidden bg-azure-800 hover:bg-azure-700 p-4 rounded-xl border border-azure-700 transition-all text-left"
        >
          <div className="relative z-10 flex items-center gap-3">
            <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400 group-hover:text-blue-300">
               {loading === 'seinfra' ? <Loader2 className="animate-spin" /> : <Calculator />}
            </div>
            <div>
                <h3 className="font-bold text-slate-200">SEINFRA IA-Gen</h3>
                <p className="text-xs text-slate-400">Tabela oficial Ceará</p>
            </div>
          </div>
        </button>

        <button
          onClick={() => handleAIAction('market')}
          disabled={!!loading || items.length === 0}
          className="group relative overflow-hidden bg-azure-800 hover:bg-azure-700 p-4 rounded-xl border border-azure-700 transition-all text-left"
        >
          <div className="relative z-10 flex items-center gap-3">
             <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400 group-hover:text-purple-300">
             {loading === 'market' ? <Loader2 className="animate-spin" /> : <MapPin />}
            </div>
            <div>
                <h3 className="font-bold text-slate-200">Fortal IA-Gen</h3>
                <p className="text-xs text-slate-400">Preços de balcão local</p>
            </div>
          </div>
        </button>

        <button
          onClick={() => handleAIAction('optimize')}
          disabled={!!loading || items.length === 0}
          className="group relative overflow-hidden bg-azure-800 hover:bg-azure-700 p-4 rounded-xl border border-azure-700 transition-all text-left"
        >
          <div className="relative z-10 flex items-center gap-3">
            <div className="p-2 bg-cyan-500/20 rounded-lg text-cyan-400 group-hover:text-cyan-300">
                {loading === 'optimize' ? <Loader2 className="animate-spin" /> : <Zap />}
            </div>
            <div>
                <h3 className="font-bold text-slate-200">Otimizar Concorrência</h3>
                <p className="text-xs text-slate-400">Redução estratégica</p>
            </div>
          </div>
        </button>
      </div>

      {/* Data Table */}
      <div className="bg-azure-900/50 rounded-xl border border-azure-800 overflow-hidden shadow-lg">
        <table className="w-full text-left border-collapse">
            <thead>
                <tr className="bg-azure-950 text-slate-400 text-sm uppercase tracking-wider">
                    <th className="p-4 w-12">#</th>
                    <th className="p-4">Serviço / Insumo</th>
                    <th className="p-4 w-24">Und.</th>
                    <th className="p-4 w-24">Qtd.</th>
                    <th className="p-4 w-32">Unit. (R$)</th>
                    <th className="p-4 w-32">Total (R$)</th>
                    <th className="p-4 w-32">Fonte</th>
                    <th className="p-4 w-12"></th>
                </tr>
            </thead>
            <tbody className="divide-y divide-azure-800">
                {items.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-azure-800/30 transition-colors">
                        <td className="p-4 text-slate-500 text-sm">{idx + 1}</td>
                        <td className="p-4">
                            <input 
                                className="w-full bg-transparent text-slate-200 focus:outline-none placeholder-slate-600"
                                placeholder="Ex: Cimento CP-II"
                                value={item.description}
                                onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                            />
                             {item.notes && <div className="text-xs text-cyan-500 mt-1 italic">{item.notes}</div>}
                        </td>
                        <td className="p-4">
                            <input 
                                className="w-full bg-transparent text-slate-300 focus:outline-none text-center"
                                value={item.unit}
                                onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                            />
                        </td>
                        <td className="p-4">
                             <input 
                                type="number"
                                className="w-full bg-transparent text-slate-300 focus:outline-none text-center"
                                value={item.quantity}
                                onChange={(e) => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                            />
                        </td>
                        <td className="p-4">
                             <input 
                                type="number"
                                className="w-full bg-transparent text-cyan-300 font-mono focus:outline-none text-right"
                                value={item.unitPrice}
                                onChange={(e) => updateItem(item.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                            />
                        </td>
                        <td className="p-4 text-right font-mono text-cyan-400 font-bold">
                            {item.totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </td>
                        <td className="p-4">
                            <span className={`text-xs px-2 py-1 rounded-full ${
                                item.source === 'Manual' ? 'bg-slate-700 text-slate-300' :
                                item.source === 'SEINFRA-CE' ? 'bg-blue-900 text-blue-300' :
                                item.source === 'Otimizado' ? 'bg-green-900 text-green-300' :
                                'bg-purple-900 text-purple-300'
                            }`}>
                                {item.source}
                            </span>
                        </td>
                        <td className="p-4">
                            <button onClick={() => removeItem(item.id)} className="text-red-400 hover:text-red-300 transition-colors">
                                <Trash2 size={16} />
                            </button>
                        </td>
                    </tr>
                ))}
                {items.length === 0 && (
                    <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-500">
                            Nenhum item adicionado. Clique em "+" para começar.
                        </td>
                    </tr>
                )}
            </tbody>
            <tfoot className="bg-azure-950 border-t border-azure-800">
                <tr>
                    <td colSpan={5} className="p-4 text-right font-bold text-slate-300">TOTAL ESTIMADO</td>
                    <td className="p-4 text-right font-bold text-2xl text-cyan-400 font-mono">
                        {items.reduce((acc, i) => acc + i.totalPrice, 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </td>
                    <td colSpan={2}></td>
                </tr>
            </tfoot>
        </table>
      </div>

      <button 
        onClick={addItem}
        className="w-full py-3 border-2 border-dashed border-azure-700 text-azure-500 rounded-xl hover:bg-azure-900 hover:border-azure-500 transition-all flex justify-center items-center gap-2 font-medium"
      >
        <Plus size={20} /> Adicionar Item
      </button>

    </div>
  );
};

export default BudgetCreator;