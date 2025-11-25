import React from 'react';
import { ViewState } from '../types';
import { LayoutDashboard, FileText, HardHat, Database } from 'lucide-react';

interface SidebarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView }) => {
  const menuItems = [
    { id: ViewState.CREATE_BUDGET, label: 'Criar Orçamento', icon: FileText },
    { id: ViewState.SAVED_BUDGETS, label: 'Orçamentos Salvos', icon: Database },
    { id: ViewState.GEN_OBRAS, label: 'Gen Obras AI', icon: HardHat },
  ];

  return (
    <div className="w-64 h-screen bg-azure-900 border-r border-azure-800 flex flex-col shadow-2xl z-10 sticky top-0">
      <div className="p-6 border-b border-azure-800">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-blue-600 bg-clip-text text-transparent">
          AzureGen
        </h1>
        <p className="text-xs text-azure-400 mt-1">Construtech Solutions</p>
      </div>

      <div className="flex-1 py-6 px-3 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onChangeView(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                isActive
                  ? 'bg-azure-600/20 text-cyan-400 border border-azure-600/50'
                  : 'text-slate-400 hover:bg-azure-800/50 hover:text-slate-200'
              }`}
            >
              <Icon size={20} />
              <span className="font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-4 border-t border-azure-800 bg-azure-950/50">
        <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-xs text-slate-400 font-mono">GEMINI API ONLINE</span>
        </div>
        <p className="text-[10px] text-slate-600">
           v1.0.4-beta • Fortaleza-CE
        </p>
      </div>
    </div>
  );
};

export default Sidebar;