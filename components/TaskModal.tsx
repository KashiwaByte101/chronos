
import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, Sparkles, CheckSquare, Square, User, Bot, 
  Play, Calendar, Clock, Hash, ChevronDown, Trash,
  MoreHorizontal, AlertCircle, CalendarDays, GitFork, List,
  Cpu, Code, Palette, FileText, Search, ArrowRight, BrainCircuit,
  Loader2, Circle
} from 'lucide-react';
import { format } from 'date-fns';
import { Task, Subtask, Track, TaskLog, Agent, SubtaskStatus, Notification } from '../types';
import { decomposeTaskWithAI } from '../services/geminiService';
import { WorkflowGraph } from './WorkflowGraph';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task | null;
  track?: Track;
  agents: Agent[];
  onUpdate: (updatedTask: Task) => void;
  onDelete: (taskId: string) => void;
  onNotify: (notification: Notification) => void;
}

const ICONS: Record<string, any> = {
  cpu: Cpu,
  code: Code,
  design: Palette,
  doc: FileText,
  search: Search
};

export const TaskModal: React.FC<TaskModalProps> = ({ isOpen, onClose, task, track, agents, onUpdate, onDelete, onNotify }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph');
  const [selectedSubtaskId, setSelectedSubtaskId] = useState<string | null>(null);
  
  // Clear selection when modal closes or task changes
  useEffect(() => {
    if (!isOpen) setSelectedSubtaskId(null);
  }, [isOpen, task?.id]);

  const selectedSubtask = useMemo(() => 
    (task?.subtasks || []).find(s => s.id === selectedSubtaskId), 
  [task?.subtasks, selectedSubtaskId]);

  if (!isOpen || !task) return null;

  const handleDecompose = async () => {
    setIsGenerating(true);
    const startLog: TaskLog = {
      id: crypto.randomUUID(),
      type: 'user',
      content: `Requested AI decomposition for task "${task.title}"`,
      timestamp: new Date()
    };
    
    const updatedWithLog = {
      ...task,
      logs: [startLog, ...task.logs]
    };
    onUpdate(updatedWithLog);

    const newSubtasks = await decomposeTaskWithAI(task.title, task.description || "", agents);
    
    let linkedSubtasks = [...newSubtasks];
    if (task.subtasks.length > 0 && newSubtasks.length > 0) {
        const lastTaskId = task.subtasks[task.subtasks.length - 1].id;
        linkedSubtasks[0].dependencies = [lastTaskId];
    }

    const aiLog: TaskLog = {
      id: crypto.randomUUID(),
      type: 'ai',
      content: `Generated ${newSubtasks.length} subtasks and assigned agents: ${Array.from(new Set(newSubtasks.map(s => s.agentId).filter(Boolean))).join(', ') || 'General AI'}`,
      timestamp: new Date()
    };

    onUpdate({
      ...updatedWithLog,
      subtasks: [...task.subtasks, ...linkedSubtasks],
      logs: [aiLog, ...updatedWithLog.logs]
    });
    setIsGenerating(false);
  };

  const checkForHandoffs = (updatedSubtasks: Subtask[], changedSubtaskId: string) => {
    const changedTask = updatedSubtasks.find(s => s.id === changedSubtaskId);
    // Only care if a task was just marked completed
    if (changedTask?.status !== 'completed') return;

    // Find children (tasks that depend on the changed task)
    const children = updatedSubtasks.filter(s => s.dependencies?.includes(changedSubtaskId));

    children.forEach(child => {
        // We only care if the child is a HUMAN task and is currently PENDING
        if (child.assignee === 'human' && child.status === 'pending') {
            // Check if ALL dependencies are now completed
            const allDepsMet = (child.dependencies || []).every(depId => {
                const dep = updatedSubtasks.find(s => s.id === depId);
                return dep?.status === 'completed';
            });

            if (allDepsMet) {
                // TRIGGER NOTIFICATION
                onNotify({
                    id: crypto.randomUUID(),
                    type: 'handoff',
                    title: 'Your Turn',
                    message: `${changedTask.assignee === 'ai' ? 'AI Agent' : 'Previous task'} completed "${changedTask.title}". You are now unblocked to start "${child.title}".`,
                    timestamp: new Date(),
                    agentId: changedTask.agentId
                });
            }
        }
    });
  };

  const cycleStatus = (subtaskId: string) => {
    const updatedSubtasks = task.subtasks.map(st => {
      if (st.id === subtaskId) {
        const nextStatus: SubtaskStatus = 
          st.status === 'pending' ? 'in-progress' :
          st.status === 'in-progress' ? 'completed' : 'pending';
        return { ...st, status: nextStatus };
      }
      return st;
    });

    // Check for notifications before updating state
    const newStatus = updatedSubtasks.find(s => s.id === subtaskId)?.status;
    if (newStatus === 'completed') {
        checkForHandoffs(updatedSubtasks, subtaskId);
    }

    onUpdate({ ...task, subtasks: updatedSubtasks });
  };

  const updateSubtask = (subtaskId: string, updates: Partial<Subtask>) => {
    const updatedSubtasks = task.subtasks.map(st => 
      st.id === subtaskId ? { ...st, ...updates } : st
    );
    
    if (updates.status === 'completed') {
        checkForHandoffs(updatedSubtasks, subtaskId);
    }

    onUpdate({ ...task, subtasks: updatedSubtasks });
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const dateString = e.target.value;
    if (!dateString) return;
    const newDate = new Date(dateString);
    if (!isNaN(newDate.getTime())) {
        onUpdate({ ...task, startTime: newDate });
    }
  };

  const humanTasks = task.subtasks.filter(s => s.assignee === 'human').length;
  const aiTasks = task.subtasks.filter(s => s.assignee === 'ai').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 font-sans">
      <div className="w-full max-w-6xl bg-[#0f0f0f] border border-[#262626] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-start justify-between p-6 pb-2 flex-shrink-0">
          <div className="flex-1 mr-8">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-5 h-5 rounded border border-neutral-700 bg-neutral-800 flex items-center justify-center">
                 <div className="w-3 h-3 rounded-[1px]" style={{ backgroundColor: task.color }} />
              </div>
              <input 
                type="text" 
                value={task.title}
                onChange={(e) => onUpdate({...task, title: e.target.value})}
                className="bg-transparent text-xl font-semibold text-neutral-100 focus:outline-none placeholder:text-neutral-600 w-full"
                placeholder="Task Title"
              />
              {track && (
                <span className="px-2 py-0.5 rounded border border-neutral-800 bg-neutral-900 text-[10px] uppercase tracking-wider text-neutral-500 whitespace-nowrap">
                  {track.title}
                </span>
              )}
            </div>
            <input 
              type="text"
              value={task.description || ''}
              onChange={(e) => onUpdate({...task, description: e.target.value})}
              className="w-full bg-transparent text-sm text-neutral-400 focus:outline-none placeholder:text-neutral-600"
              placeholder="Add a description..."
            />
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="p-2 text-neutral-500 hover:text-neutral-300 transition-colors">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="px-6 py-3 border-b border-[#1f1f1f] flex flex-col gap-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 text-xs text-neutral-500 font-mono">
               <button className="px-2 py-1 rounded hover:bg-[#1f1f1f] text-blue-400 border border-transparent hover:border-[#333] transition-all uppercase font-bold tracking-wide">
                 SCHEDULE
               </button>
               <div className="flex items-center gap-1.5 hover:text-neutral-300 cursor-pointer">
                 <Calendar size={12} />
                 <span>{task.startTime ? format(task.startTime, 'MMM d, HH:mm') : 'null'}</span>
               </div>
               <div className="flex items-center gap-1.5 hover:text-neutral-300 cursor-pointer">
                 <Clock size={12} />
                 <span>{task.durationMinutes}m</span>
               </div>
               <div className="w-px h-3 bg-neutral-800 mx-1" />
               <div className="flex items-center gap-1.5 hover:text-neutral-300 cursor-pointer">
                 <User size={12} />
                 <span>{humanTasks} Human</span>
               </div>
               <div className="flex items-center gap-1.5 hover:text-neutral-300 cursor-pointer">
                 <Bot size={12} />
                 <span>{aiTasks} AI</span>
               </div>
            </div>
            
            <button 
              onClick={handleDecompose}
              disabled={isGenerating}
              className="flex items-center gap-2 px-3 py-1 rounded border border-[#333] bg-[#121212] text-cyan-500 text-xs hover:bg-[#1A1A1A] hover:border-cyan-900/50 transition-all"
            >
              <Sparkles size={12} />
              {isGenerating ? 'ALLOCATING AGENTS...' : 'AUTO-GEN'}
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-[#262626] bg-[#0a0a0a] text-neutral-400 text-xs hover:border-[#404040] transition-colors cursor-pointer group focus-within:border-blue-500/50">
              <CalendarDays size={14} className="text-neutral-500 group-hover:text-neutral-300" />
              <input 
                type="datetime-local" 
                value={task.startTime ? format(task.startTime, "yyyy-MM-dd'T'HH:mm") : ''}
                onChange={handleTimeChange}
                className="bg-transparent border-none text-neutral-300 focus:outline-none w-auto font-mono text-xs color-scheme-dark"
                style={{ colorScheme: 'dark' }}
              />
            </div>

             <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-[#262626] bg-[#0a0a0a] text-neutral-400 text-xs hover:border-[#404040] transition-colors cursor-pointer group focus-within:border-blue-500/50">
               <Clock size={14} className="text-neutral-500 group-hover:text-neutral-300" />
               <input 
                 type="number"
                 min="15"
                 step="15"
                 value={task.durationMinutes}
                 onChange={(e) => onUpdate({...task, durationMinutes: parseInt(e.target.value) || 60})}
                 className="bg-transparent border-none text-neutral-300 focus:outline-none w-10 text-right font-mono text-xs"
               />
               <span className="text-neutral-600">min</span>
             </div>
          </div>
        </div>

        {/* Split View Content */}
        <div className="flex-1 overflow-hidden flex">
          
          {/* Left: Graph/List */}
          <div className={`flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8 bg-[#0a0a0a] ${selectedSubtask ? 'border-r border-[#262626]' : ''}`}>
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Workflow Execution</h3>
                <div className="flex gap-1 bg-[#1a1a1a] p-0.5 rounded-md border border-[#333]">
                  <button 
                    onClick={() => setViewMode('graph')}
                    className={`p-1 rounded text-xs transition-colors ${viewMode === 'graph' ? 'bg-[#333] text-white' : 'text-neutral-500 hover:text-neutral-300'}`}
                    title="Graph View"
                  >
                    <GitFork size={14} />
                  </button>
                  <button 
                    onClick={() => setViewMode('list')}
                    className={`p-1 rounded text-xs transition-colors ${viewMode === 'list' ? 'bg-[#333] text-white' : 'text-neutral-500 hover:text-neutral-300'}`}
                    title="List View"
                  >
                    <List size={14} />
                  </button>
                </div>
              </div>

              {task.subtasks.length === 0 ? (
                 <div className="p-8 border border-dashed border-[#262626] rounded-lg text-center flex flex-col items-center gap-3">
                    <div className="p-3 bg-neutral-900 rounded-full text-neutral-600">
                      <Sparkles size={20} />
                    </div>
                    <div className="text-neutral-500 text-sm">No plan generated yet.</div>
                    <button onClick={handleDecompose} className="text-xs text-blue-400 hover:text-blue-300">Auto-assign Agents</button>
                 </div>
              ) : (
                 <div className="min-h-[300px] h-full">
                   {viewMode === 'graph' ? (
                     <WorkflowGraph 
                        subtasks={task.subtasks} 
                        agents={agents}
                        onToggle={cycleStatus}
                        onSelect={setSelectedSubtaskId}
                        selectedId={selectedSubtaskId}
                     />
                   ) : (
                     <div className="space-y-1">
                        {task.subtasks.map(st => {
                          const agent = st.assignee === 'ai' && st.agentId ? agents.find(a => a.id === st.agentId) : null;
                          const Icon = agent ? (ICONS[agent.icon || 'cpu'] || Bot) : (st.assignee === 'human' ? User : Bot);
                          const isSelected = st.id === selectedSubtaskId;
                          
                          // Check if dependencies are met for Pending Human task
                          const isReady = st.status === 'pending' && st.assignee === 'human' && 
                             (st.dependencies || []).every(depId => task.subtasks.find(p => p.id === depId)?.status === 'completed');

                          return (
                            <div 
                              key={st.id} 
                              onClick={() => setSelectedSubtaskId(st.id)}
                              className={`group flex items-start gap-3 p-2 rounded-md transition-colors cursor-pointer ${
                                isSelected ? 'bg-[#1f1f1f] ring-1 ring-[#404040]' : 'hover:bg-[#141414]'
                              } ${isReady ? 'bg-blue-950/10' : ''}`}
                            >
                              <div 
                                className={`mt-0.5 p-1 rounded ${st.assignee === 'human' ? 'bg-blue-500/10 text-blue-500' : 'bg-neutral-800 text-neutral-400'}`}
                                style={agent ? { backgroundColor: `${agent.color}20`, color: agent.color } : {}}
                              >
                                <Icon size={12} />
                              </div>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  cycleStatus(st.id);
                                }}
                                className={`mt-0.5 ${
                                  st.status === 'completed' ? 'text-emerald-500' : 
                                  st.status === 'in-progress' ? 'text-amber-500' : 'text-neutral-600 group-hover:text-neutral-400'
                                }`}
                              >
                                {st.status === 'completed' ? <CheckSquare size={16} /> : 
                                 st.status === 'in-progress' ? <Loader2 size={16} className="animate-spin" /> : 
                                 <Square size={16} />}
                              </button>
                              <div className="flex flex-col flex-1">
                                <div className="flex items-center gap-2">
                                    <span className={`text-sm leading-relaxed ${st.status === 'completed' ? 'text-neutral-600 line-through' : 'text-neutral-300'}`}>
                                    {st.title}
                                    </span>
                                    {isReady && <span className="text-[9px] font-bold text-blue-400 uppercase tracking-wider px-1.5 py-0.5 bg-blue-500/10 rounded-sm">Your Turn</span>}
                                </div>
                                
                                {st.description && (
                                  <span className="text-xs text-neutral-500 line-clamp-1 mt-0.5">{st.description}</span>
                                )}
                                {agent && <span className="text-[10px] opacity-70 mt-0.5" style={{ color: agent.color }}>@{agent.name}</span>}
                              </div>
                              <div className="opacity-0 group-hover:opacity-100 text-neutral-600">
                                <ArrowRight size={14} />
                              </div>
                            </div>
                          );
                        })}
                     </div>
                   )}
                 </div>
              )}
            </div>

            {/* Logs Section */}
            {!selectedSubtask && (
              <div className="pt-4 border-t border-[#1f1f1f]">
                <div className="flex items-center gap-2 mb-4">
                   <Hash size={12} className="text-neutral-600" />
                   <h3 className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Log</h3>
                </div>
                <div className="space-y-4">
                  {task.logs.slice(0, 3).map(log => (
                    <div key={log.id} className="flex gap-4">
                       <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center border ${
                          log.type === 'ai' ? 'border-cyan-900/50 bg-cyan-950/10 text-cyan-500' : 
                          log.type === 'user' ? 'border-neutral-700 bg-neutral-800 text-neutral-400' :
                          'border-purple-900/50 bg-purple-950/10 text-purple-500'
                       }`}>
                          {log.type === 'ai' ? <Bot size={12} /> : log.type === 'user' ? <User size={12} /> : <AlertCircle size={12} />}
                       </div>
                       <div className="flex-1">
                          <div className="text-xs text-neutral-300">
                            {log.content}
                          </div>
                          <div className="text-[10px] text-neutral-600 font-mono mt-1">
                             {format(log.timestamp, 'HH:mm')}
                          </div>
                       </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          {/* Right: Subtask Editor Sidebar */}
          {selectedSubtask && (
            <div className="w-80 bg-[#0f0f0f] flex flex-col border-l border-[#262626] animate-in slide-in-from-right duration-200">
              <div className="p-4 border-b border-[#262626] flex items-center justify-between bg-[#121212]">
                <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Subtask Details</span>
                <button onClick={() => setSelectedSubtaskId(null)} className="text-neutral-500 hover:text-neutral-300">
                  <X size={16} />
                </button>
              </div>
              
              <div className="p-4 space-y-6 overflow-y-auto custom-scrollbar flex-1">
                
                {/* Status Selector */}
                <div className="flex items-center justify-between bg-[#161616] p-1 rounded-lg border border-[#333]">
                   {(['pending', 'in-progress', 'completed'] as SubtaskStatus[]).map(s => (
                     <button
                       key={s}
                       onClick={() => updateSubtask(selectedSubtask.id, { status: s })}
                       className={`flex-1 py-1.5 text-[10px] uppercase font-bold rounded-md transition-all ${
                         selectedSubtask.status === s 
                           ? s === 'completed' ? 'bg-emerald-950/50 text-emerald-500 shadow-sm' 
                           : s === 'in-progress' ? 'bg-amber-950/50 text-amber-500 shadow-sm'
                           : 'bg-neutral-800 text-white shadow-sm'
                           : 'text-neutral-500 hover:text-neutral-300'
                       }`}
                     >
                       {s === 'pending' ? 'Pending' : s === 'in-progress' ? 'In Progress' : 'Done'}
                     </button>
                   ))}
                </div>

                <div className="text-[10px] font-mono text-neutral-700 text-right">{selectedSubtask.id.slice(0, 8)}</div>

                {/* Title & Desc */}
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-neutral-600 uppercase">Title</label>
                    <input 
                      type="text"
                      value={selectedSubtask.title}
                      onChange={(e) => updateSubtask(selectedSubtask.id, { title: e.target.value })}
                      className="w-full bg-[#161616] border border-[#333] rounded p-2 text-sm text-neutral-200 focus:border-neutral-500 outline-none transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-neutral-600 uppercase">Description</label>
                    <textarea 
                      value={selectedSubtask.description || ''}
                      onChange={(e) => updateSubtask(selectedSubtask.id, { description: e.target.value })}
                      className="w-full bg-[#161616] border border-[#333] rounded p-2 text-xs text-neutral-300 focus:border-neutral-500 outline-none min-h-[100px] resize-none leading-relaxed"
                      placeholder="Add details about this subtask..."
                    />
                  </div>
                </div>

                {/* Assignment */}
                <div className="space-y-3">
                   <label className="text-[10px] font-bold text-neutral-600 uppercase flex items-center gap-2">
                     Assignment
                     <div className="h-px bg-neutral-800 flex-1" />
                   </label>
                   
                   <div className="grid grid-cols-2 gap-2">
                      <button 
                        onClick={() => updateSubtask(selectedSubtask.id, { assignee: 'human', agentId: undefined })}
                        className={`flex items-center justify-center gap-2 p-2 rounded-lg border text-xs font-medium transition-all ${
                          selectedSubtask.assignee === 'human'
                            ? 'bg-blue-950/20 border-blue-800 text-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.1)]'
                            : 'bg-[#161616] border-[#333] text-neutral-500 hover:bg-[#202020]'
                        }`}
                      >
                        <User size={14} /> Human
                      </button>
                      <button 
                        onClick={() => updateSubtask(selectedSubtask.id, { assignee: 'ai' })}
                        className={`flex items-center justify-center gap-2 p-2 rounded-lg border text-xs font-medium transition-all ${
                          selectedSubtask.assignee === 'ai'
                            ? 'bg-purple-950/20 border-purple-800 text-purple-400 shadow-[0_0_10px_rgba(168,85,247,0.1)]'
                            : 'bg-[#161616] border-[#333] text-neutral-500 hover:bg-[#202020]'
                        }`}
                      >
                        <BrainCircuit size={14} /> AI Agent
                      </button>
                   </div>

                   {selectedSubtask.assignee === 'ai' && (
                     <div className="space-y-2 mt-2 animate-in fade-in zoom-in-95">
                       <label className="text-[10px] text-neutral-500">Select Agent</label>
                       <div className="space-y-1">
                         {agents.map(agent => {
                           const Icon = ICONS[agent.icon || 'cpu'] || Bot;
                           const isSelected = selectedSubtask.agentId === agent.id;
                           
                           return (
                             <button
                               key={agent.id}
                               onClick={() => updateSubtask(selectedSubtask.id, { agentId: agent.id })}
                               className={`w-full flex items-center gap-3 p-2 rounded-lg border transition-all text-left group ${
                                 isSelected 
                                   ? 'bg-[#1a1a1a] border-neutral-600' 
                                   : 'border-transparent hover:bg-[#1a1a1a]'
                               }`}
                               style={isSelected ? { borderColor: agent.color } : {}}
                             >
                               <div 
                                 className={`p-1.5 rounded bg-[#222] text-neutral-400 group-hover:text-white transition-colors`}
                                 style={isSelected ? { color: agent.color, backgroundColor: `${agent.color}15` } : {}}
                               >
                                 <Icon size={14} />
                               </div>
                               <div className="flex-1 min-w-0">
                                 <div className={`text-xs font-medium ${isSelected ? 'text-neutral-200' : 'text-neutral-400'}`}>
                                   {agent.name}
                                 </div>
                                 <div className="text-[10px] text-neutral-600 truncate">{agent.role}</div>
                               </div>
                               {isSelected && <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: agent.color }} />}
                             </button>
                           );
                         })}
                       </div>
                     </div>
                   )}
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Footer */}
        {!selectedSubtask && (
          <div className="p-4 bg-[#0f0f0f] border-t border-[#262626] flex justify-between items-center flex-shrink-0">
            <button 
              onClick={() => onDelete(task.id)}
              className="flex items-center gap-2 text-xs text-red-900 hover:text-red-500 transition-colors px-2 py-1 rounded hover:bg-red-950/10"
            >
              <Trash size={12} />
              Delete Task
            </button>
            <div className="text-[10px] text-neutral-600 font-mono">
               TASK_ID: {task.id.split('-')[0]}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
