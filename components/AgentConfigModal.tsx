
import React, { useState } from 'react';
import { X, Plus, Trash2, Cpu, Code, Palette, FileText, Search, Settings } from 'lucide-react';
import { Agent } from '../types';

interface AgentConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  agents: Agent[];
  onUpdateAgents: (agents: Agent[]) => void;
}

const ICONS = [
  { id: 'cpu', icon: Cpu, label: 'General' },
  { id: 'code', icon: Code, label: 'Code' },
  { id: 'design', icon: Palette, label: 'Design' },
  { id: 'doc', icon: FileText, label: 'Docs' },
  { id: 'search', icon: Search, label: 'Research' },
];

export const AgentConfigModal: React.FC<AgentConfigModalProps> = ({ isOpen, onClose, agents, onUpdateAgents }) => {
  const [newAgent, setNewAgent] = useState<Partial<Agent>>({
    name: '',
    role: '',
    color: '#a855f7',
    capabilities: '',
    icon: 'cpu'
  });

  if (!isOpen) return null;

  const handleAdd = () => {
    if (!newAgent.name || !newAgent.role) return;
    
    const agent: Agent = {
      id: newAgent.name.toLowerCase().replace(/\s+/g, '-'),
      name: newAgent.name,
      role: newAgent.role,
      color: newAgent.color || '#a855f7',
      capabilities: newAgent.capabilities || 'General tasks',
      icon: newAgent.icon || 'cpu'
    };

    onUpdateAgents([...agents, agent]);
    setNewAgent({ name: '', role: '', color: '#a855f7', capabilities: '', icon: 'cpu' });
  };

  const handleDelete = (id: string) => {
    onUpdateAgents(agents.filter(a => a.id !== id));
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 font-sans">
      <div className="w-full max-w-2xl bg-[#0f0f0f] border border-[#262626] rounded-xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#1f1f1f]">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-neutral-800 rounded-lg text-neutral-400">
              <Settings size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-neutral-100">AI Agents Configuration</h2>
              <p className="text-xs text-neutral-500">Configure specialist agents for automatic task delegation.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-neutral-500 hover:text-neutral-300 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[60vh] custom-scrollbar">
          
          {/* Add New Agent Form */}
          <div className="bg-[#161616] p-4 rounded-lg border border-[#262626] space-y-4">
            <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Add New Agent</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-neutral-400">Name</label>
                <input 
                  type="text" 
                  value={newAgent.name}
                  onChange={e => setNewAgent({...newAgent, name: e.target.value})}
                  placeholder="e.g., Manus"
                  className="w-full bg-[#0a0a0a] border border-[#333] rounded px-3 py-2 text-sm text-white focus:border-neutral-500 outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-neutral-400">Role</label>
                <input 
                  type="text" 
                  value={newAgent.role}
                  onChange={e => setNewAgent({...newAgent, role: e.target.value})}
                  placeholder="e.g., Senior Engineer"
                  className="w-full bg-[#0a0a0a] border border-[#333] rounded px-3 py-2 text-sm text-white focus:border-neutral-500 outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-neutral-400">Capabilities (for AI matching)</label>
              <textarea 
                value={newAgent.capabilities}
                onChange={e => setNewAgent({...newAgent, capabilities: e.target.value})}
                placeholder="e.g., Python coding, data analysis, debugging complex algorithms..."
                className="w-full bg-[#0a0a0a] border border-[#333] rounded px-3 py-2 text-sm text-white focus:border-neutral-500 outline-none resize-none h-20"
              />
            </div>

            <div className="flex gap-4">
              <div className="space-y-1 flex-1">
                <label className="text-xs text-neutral-400">Icon</label>
                <div className="flex gap-2">
                  {ICONS.map(i => {
                    const Icon = i.icon;
                    const isSelected = newAgent.icon === i.id;
                    return (
                      <button
                        key={i.id}
                        onClick={() => setNewAgent({...newAgent, icon: i.id})}
                        className={`p-2 rounded border ${isSelected ? 'bg-neutral-800 border-neutral-500 text-white' : 'bg-[#0a0a0a] border-[#333] text-neutral-500 hover:text-neutral-300'}`}
                      >
                        <Icon size={16} />
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-neutral-400">Color</label>
                <input 
                  type="color" 
                  value={newAgent.color}
                  onChange={e => setNewAgent({...newAgent, color: e.target.value})}
                  className="h-9 w-20 bg-transparent cursor-pointer rounded overflow-hidden"
                />
              </div>
            </div>

            <div className="pt-2">
              <button 
                onClick={handleAdd}
                className="w-full py-2 bg-white text-black font-medium text-sm rounded hover:bg-neutral-200 transition-colors flex items-center justify-center gap-2"
              >
                <Plus size={16} /> Add Agent
              </button>
            </div>
          </div>

          {/* Existing Agents List */}
          <div className="space-y-3">
             <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Active Agents</h3>
             {agents.map(agent => {
                const Icon = ICONS.find(i => i.id === agent.icon)?.icon || Cpu;
                return (
                  <div key={agent.id} className="flex items-center gap-4 p-3 bg-[#161616] border border-[#262626] rounded-lg group">
                    <div 
                      className="w-10 h-10 rounded-lg flex items-center justify-center shadow-inner"
                      style={{ backgroundColor: `${agent.color}20`, color: agent.color }}
                    >
                      <Icon size={20} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-neutral-200 text-sm">{agent.name}</span>
                        <span className="text-[10px] bg-neutral-800 text-neutral-400 px-1.5 py-0.5 rounded border border-neutral-700">{agent.role}</span>
                      </div>
                      <div className="text-xs text-neutral-500 truncate max-w-md mt-0.5">{agent.capabilities}</div>
                    </div>
                    <button 
                      onClick={() => handleDelete(agent.id)}
                      className="p-2 text-neutral-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
             })}
          </div>

        </div>
      </div>
    </div>
  );
};
