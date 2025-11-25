
import React, { useMemo, useState } from 'react';
import { Subtask, Agent } from '../types';
import { CheckCircle2, Circle, User, Bot, PlayCircle, Cpu, Code, Palette, FileText, Search, Loader2 } from 'lucide-react';

interface WorkflowGraphProps {
  subtasks: Subtask[];
  agents: Agent[];
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
  selectedId?: string | null;
}

interface Node {
  id: string;
  data: Subtask;
  rank: number;
  row: number;
  x: number;
  y: number;
  isReady: boolean; // Computed property: true if pending & all deps completed
}

// Layout constants
const NODE_WIDTH = 160;
const NODE_HEIGHT = 40;
const COL_GAP = 60;
const ROW_GAP = 30;
const CANVAS_PADDING = 40;

const ICONS: Record<string, any> = {
  cpu: Cpu,
  code: Code,
  design: Palette,
  doc: FileText,
  search: Search
};

export const WorkflowGraph: React.FC<WorkflowGraphProps> = ({ subtasks, agents, onToggle, onSelect, selectedId }) => {
  // DAG Layout Algorithm
  const layout = useMemo(() => {
    if (subtasks.length === 0) return { nodes: [], edges: [], width: 0, height: 0 };

    const nodes: Record<string, Node> = {};
    const edges: { source: string; target: string }[] = [];

    // 1. Initialize nodes
    subtasks.forEach(t => {
      // Check if ready: Status is pending AND all dependencies are completed
      const deps = t.dependencies || [];
      const allDepsCompleted = deps.length > 0 && deps.every(depId => {
        const parent = subtasks.find(p => p.id === depId);
        return parent?.status === 'completed';
      });

      // Special case: First node is ready if pending
      const isReady = (deps.length === 0 || allDepsCompleted) && t.status === 'pending';

      nodes[t.id] = { id: t.id, data: t, rank: 0, row: 0, x: 0, y: 0, isReady };
    });

    // 2. Build edges and calculate ranks
    let changed = true;
    while (changed) {
      changed = false;
      subtasks.forEach(t => {
        if (!t.dependencies || t.dependencies.length === 0) return;
        
        let maxRank = -1;
        t.dependencies.forEach(depId => {
          if (nodes[depId]) {
            edges.push({ source: depId, target: t.id });
            maxRank = Math.max(maxRank, nodes[depId].rank);
          }
        });

        if (maxRank + 1 > nodes[t.id].rank) {
          nodes[t.id].rank = maxRank + 1;
          changed = true;
        }
      });
    }

    // 3. Group by rank
    const ranks: Node[][] = [];
    Object.values(nodes).forEach(node => {
      if (!ranks[node.rank]) ranks[node.rank] = [];
      ranks[node.rank].push(node);
    });

    // 4. Assign Rows
    ranks.forEach((rankNodes, r) => {
        if (r === 0) {
            rankNodes.forEach((node, i) => node.row = i);
        } else {
             rankNodes.sort((a, b) => {
                 const getAvgDepRow = (n: Node) => {
                     const deps = n.data.dependencies || [];
                     if (deps.length === 0) return 0;
                     const depNodes = deps.map(d => nodes[d]).filter(Boolean);
                     const sum = depNodes.reduce((acc, curr) => acc + curr.row, 0);
                     return sum / depNodes.length;
                 };
                 return getAvgDepRow(a) - getAvgDepRow(b);
             });
             rankNodes.forEach((node, i) => node.row = i);
        }
    });

    // 5. Calculate Coordinates
    const maxRow = Math.max(...ranks.map(r => r.length));
    const maxHeight = maxRow * (NODE_HEIGHT + ROW_GAP);
    const maxWidth = ranks.length * (NODE_WIDTH + COL_GAP);

    ranks.forEach((rankNodes, r) => {
        const rankHeight = rankNodes.length * (NODE_HEIGHT + ROW_GAP) - ROW_GAP;
        const yOffset = (maxHeight - rankHeight) / 2;
        
        rankNodes.forEach((node, i) => {
            node.x = r * (NODE_WIDTH + COL_GAP) + CANVAS_PADDING;
            node.y = yOffset + i * (NODE_HEIGHT + ROW_GAP) + CANVAS_PADDING;
        });
    });

    const uniqueEdges = Array.from(new Set(edges.map(e => `${e.source}|${e.target}`)))
        .map(s => {
            const [source, target] = s.split('|');
            return { source, target };
        });

    return {
        nodes: Object.values(nodes),
        edges: uniqueEdges,
        width: maxWidth + CANVAS_PADDING * 2,
        height: maxHeight + CANVAS_PADDING * 2
    };

  }, [subtasks]);

  return (
    <div className="overflow-x-auto overflow-y-hidden custom-scrollbar bg-[#0f0f0f] rounded-lg border border-[#262626] relative select-none h-full min-h-[300px]">
       <div style={{ width: layout.width, height: layout.height }} className="relative">
           
           {/* Edges */}
           <svg className="absolute inset-0 pointer-events-none" width={layout.width} height={layout.height}>
               <defs>
                   <marker id="arrowhead" markerWidth="6" markerHeight="4" refX="6" refY="2" orient="auto">
                       <polygon points="0 0, 6 2, 0 4" fill="#525252" />
                   </marker>
               </defs>
               {layout.edges.map((edge, i) => {
                   const sourceNode = layout.nodes.find(n => n.id === edge.source);
                   const targetNode = layout.nodes.find(n => n.id === edge.target);
                   if (!sourceNode || !targetNode) return null;

                   const startX = sourceNode.x + NODE_WIDTH;
                   const startY = sourceNode.y + NODE_HEIGHT / 2;
                   const endX = targetNode.x;
                   const endY = targetNode.y + NODE_HEIGHT / 2;

                   const controlPointX1 = startX + COL_GAP / 2;
                   const controlPointX2 = endX - COL_GAP / 2;
                   
                   const isFlowActive = sourceNode.data.status === 'completed' && targetNode.data.status === 'pending';
                   
                   return (
                       <path 
                           key={i}
                           d={`M ${startX} ${startY} C ${controlPointX1} ${startY}, ${controlPointX2} ${endY}, ${endX} ${endY}`}
                           fill="none"
                           stroke={isFlowActive ? "#60a5fa" : "#404040"}
                           strokeWidth={isFlowActive ? "2" : "1.5"}
                           markerEnd="url(#arrowhead)"
                           className={isFlowActive ? "animate-pulse" : ""}
                       />
                   );
               })}
           </svg>

           {/* Nodes */}
           {layout.nodes.map(node => {
               const isStart = node.data.title.toLowerCase() === 'start';
               const isEnd = node.data.title.toLowerCase() === 'end';
               const status = node.data.status;
               const isAI = node.data.assignee === 'ai';
               const agent = isAI && node.data.agentId ? agents.find(a => a.id === node.data.agentId) : null;
               const isSelected = selectedId === node.id;
               const isReady = node.isReady;

               // Styles
               let borderColor = 'border-neutral-700';
               let bgColor = 'bg-neutral-800';
               let textColor = 'text-neutral-300';
               let shadow = '';
               let Icon = User;
               let iconColor = 'text-blue-400';
               let animation = '';

               if (isSelected) {
                   shadow = 'shadow-[0_0_0_2px_rgba(255,255,255,0.1),0_0_20px_rgba(0,0,0,0.5)]';
                   borderColor = 'border-neutral-400';
                   bgColor = 'bg-neutral-700';
               }

               if (isStart || isEnd) {
                   bgColor = isSelected ? 'bg-neutral-800' : 'bg-neutral-900';
                   textColor = 'text-neutral-500';
                   borderColor = isSelected ? 'border-neutral-500' : 'border-neutral-800';
                   Icon = isStart ? PlayCircle : Circle;
                   iconColor = 'text-neutral-500';
               } else if (status === 'completed') {
                   borderColor = isSelected ? 'border-emerald-600' : 'border-emerald-800';
                   bgColor = 'bg-emerald-950/30';
                   textColor = 'text-emerald-400';
                   Icon = CheckCircle2;
                   iconColor = 'text-emerald-500';
               } else if (status === 'in-progress') {
                   borderColor = isSelected ? 'border-amber-600' : 'border-amber-700';
                   bgColor = 'bg-amber-950/30';
                   textColor = 'text-amber-400';
                   Icon = Loader2;
                   iconColor = 'text-amber-500 animate-spin';
               } else {
                   // Pending / Not Started
                   if (isReady && !isAI) {
                       // HUMAN READY TO START - Highlight this!
                       borderColor = 'border-blue-500';
                       bgColor = 'bg-blue-950/40';
                       textColor = 'text-white';
                       shadow = 'shadow-[0_0_15px_rgba(59,130,246,0.3)]';
                       animation = 'animate-pulse';
                       Icon = User;
                       iconColor = 'text-blue-400';
                   } else if (agent) {
                       borderColor = isSelected ? 'border-white/40' : 'border-transparent ring-1';
                       bgColor = 'bg-[#1a1a1a]';
                       textColor = 'text-neutral-200';
                       Icon = ICONS[agent.icon || 'cpu'] || Bot;
                   } else if (isAI) {
                       borderColor = isSelected ? 'border-purple-500' : 'border-purple-800/50';
                       bgColor = 'bg-purple-950/20';
                       textColor = 'text-purple-300';
                       Icon = Bot;
                       iconColor = 'text-purple-400';
                   } else {
                       borderColor = isSelected ? 'border-blue-400' : 'border-blue-800/50';
                       bgColor = 'bg-blue-950/20';
                       textColor = 'text-blue-200';
                       Icon = User;
                       iconColor = 'text-blue-400';
                   }
               }

               return (
                   <div 
                       key={node.id}
                       onClick={(e) => {
                         e.stopPropagation();
                         onSelect(node.id);
                       }}
                       className={`absolute flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all cursor-pointer hover:scale-105 z-10 ${borderColor} ${bgColor} ${shadow} ${animation}`}
                       style={{ 
                           left: node.x, 
                           top: node.y,
                           width: NODE_WIDTH,
                           height: NODE_HEIGHT,
                           ...(agent && status === 'pending' && !isSelected ? { borderColor: agent.color, boxShadow: `0 0 10px ${agent.color}20` } : {})
                       }}
                   >
                       <div className="flex-shrink-0">
                           <Icon 
                             size={14} 
                             className={iconColor} 
                             style={agent && status === 'pending' ? { color: agent.color } : {}}
                           />
                       </div>
                       <div className="flex flex-col overflow-hidden">
                           <span className={`text-[10px] font-medium truncate ${textColor}`}>
                               {node.data.title}
                           </span>
                           {agent && (
                               <span className="text-[8px] opacity-70 truncate leading-none mt-0.5" style={{ color: agent.color }}>
                                   @{agent.name}
                               </span>
                           )}
                           {isReady && !isAI && (
                               <span className="text-[8px] text-blue-400 font-bold uppercase tracking-wider leading-none mt-0.5">
                                   Your Turn
                               </span>
                           )}
                       </div>
                   </div>
               );
           })}
       </div>
    </div>
  );
};
