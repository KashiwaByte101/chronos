
import React, { useEffect } from 'react';
import { X, ArrowRight, Bell, Sparkles, User } from 'lucide-react';
import { Notification, Agent } from '../types';

interface NotificationToastProps {
  notifications: Notification[];
  agents: Agent[];
  onDismiss: (id: string) => void;
}

export const NotificationToast: React.FC<NotificationToastProps> = ({ notifications, agents, onDismiss }) => {
  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
      {notifications.map((notif) => (
        <ToastItem 
          key={notif.id} 
          notification={notif} 
          agents={agents}
          onDismiss={onDismiss} 
        />
      ))}
    </div>
  );
};

const ToastItem: React.FC<{ notification: Notification; agents: Agent[]; onDismiss: (id: string) => void }> = ({ 
  notification, 
  agents,
  onDismiss 
}) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(notification.id);
    }, 6000); // Auto dismiss after 6s
    return () => clearTimeout(timer);
  }, [notification.id, onDismiss]);

  const agent = notification.agentId ? agents.find(a => a.id === notification.agentId) : null;
  const isHandoff = notification.type === 'handoff';

  return (
    <div className="pointer-events-auto w-80 bg-[#161616] border border-[#333] rounded-lg shadow-2xl shadow-black/50 overflow-hidden animate-in slide-in-from-bottom-5 duration-300 relative group">
      
      {/* Progress bar / Color strip */}
      <div className={`h-1 w-full ${isHandoff ? 'bg-gradient-to-r from-purple-500 to-blue-500' : 'bg-neutral-600'}`} />
      
      <div className="p-4 flex gap-3">
        {/* Icon */}
        <div className={`mt-0.5 w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
          isHandoff ? 'bg-purple-500/10 text-purple-400 ring-1 ring-purple-500/20' : 'bg-neutral-800 text-neutral-400'
        }`}>
          {isHandoff ? <Sparkles size={16} /> : <Bell size={16} />}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-0.5">
             <h4 className={`text-xs font-bold uppercase tracking-wider ${isHandoff ? 'text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400' : 'text-neutral-400'}`}>
               {isHandoff ? 'Collaboration Handoff' : notification.title}
             </h4>
             <button 
               onClick={() => onDismiss(notification.id)}
               className="text-neutral-600 hover:text-neutral-300 transition-colors"
             >
               <X size={14} />
             </button>
          </div>
          
          <p className="text-sm font-medium text-neutral-200 leading-snug">
            {notification.message}
          </p>

          {isHandoff && agent && (
             <div className="mt-2 flex items-center gap-2 text-[10px] text-neutral-500 bg-[#0a0a0a] p-1.5 rounded border border-[#262626]">
                <span style={{ color: agent.color }}>@{agent.name}</span>
                <ArrowRight size={10} />
                <span className="flex items-center gap-1 text-blue-400"><User size={10} /> You</span>
             </div>
          )}
        </div>
      </div>
    </div>
  );
};
