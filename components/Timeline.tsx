
import React, { useRef, useEffect, useState, useMemo } from 'react';
import { format, addMinutes, differenceInMinutes } from 'date-fns';
import { Track, Task, ViewMode, TimeScaleConfig } from '../types';
import { BrainCircuit, Briefcase, User, Plus, ChevronLeft, ChevronRight, Layers, Maximize2, ListTodo } from 'lucide-react';
import { Button } from './Button';

// Config for different zoom levels
const TIME_SCALES: Record<ViewMode, TimeScaleConfig> = {
  '15m': { label: '15 Min', pixelsPerMinute: 20, tickIntervalMinutes: 15, format: 'HH:mm' },
  '1h': { label: '1 Hour', pixelsPerMinute: 2.5, tickIntervalMinutes: 60, format: 'h a' },
  '1d': { label: 'Day', pixelsPerMinute: 0.3, tickIntervalMinutes: 1440, format: 'EEE d' },
};

interface TimelineProps {
  tracks: Track[];
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: (trackId: string, time: Date) => void;
  onAddTrack: () => void;
  
  // Inline editing props
  inlineEditingTaskId?: string | null;
  onInlineUpdate?: (task: Task) => void;
  onInlineComplete?: () => void;
  onInlineOpenModal?: (task: Task) => void;
}

// Inline Editor Component
const InlineTaskEditor: React.FC<{
  task: Task;
  style: React.CSSProperties;
  onUpdate: (task: Task) => void;
  onComplete: () => void;
  onOpenModal: (task: Task) => void;
}> = ({ task, style, onUpdate, onComplete, onOpenModal }) => {
  const [localTitle, setLocalTitle] = useState(task.title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const handleCommit = () => {
    const finalTitle = localTitle.trim() || "New Task";
    onUpdate({ ...task, title: finalTitle });
    onComplete();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCommit();
    } else if (e.key === 'Escape') {
      handleCommit();
    }
  };

  return (
    <div 
      className="absolute top-1/2 -translate-y-1/2 h-16 rounded-lg border border-purple-500 bg-neutral-900 shadow-[0_0_20px_rgba(168,85,247,0.15)] z-50 flex flex-col overflow-hidden ring-1 ring-purple-500/50 animate-in fade-in zoom-in-95 duration-100"
      style={style}
    >
      <div className="h-full w-1 absolute left-0 top-0 bg-purple-500" />
      <div className="pl-3 pr-1 py-1.5 flex flex-col h-full justify-center w-full">
         <div className="flex items-center gap-1 w-full">
            <input 
              ref={inputRef}
              className="bg-transparent border-none outline-none text-xs font-semibold text-white w-full placeholder:text-neutral-500"
              value={localTitle}
              onChange={(e) => setLocalTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleCommit}
              placeholder="Type task name..."
            />
            <button 
                className="p-1 hover:bg-neutral-800 rounded text-neutral-400 hover:text-purple-400 transition-colors shrink-0"
                onMouseDown={(e) => {
                    e.preventDefault(); 
                    onUpdate({ ...task, title: localTitle.trim() || "New Task" });
                    onOpenModal(task);
                }}
                title="Open details"
            >
                <Maximize2 size={12} />
            </button>
         </div>
         <div className="flex items-center gap-2 mt-1 pl-0.5">
           <span className="text-[9px] text-neutral-400 font-mono bg-neutral-800 px-1 py-0.5 rounded">
              {task.durationMinutes}m
           </span>
         </div>
      </div>
    </div>
  );
};

export const Timeline: React.FC<TimelineProps> = ({ 
  tracks, 
  tasks, 
  onTaskClick, 
  onAddTask, 
  onAddTrack,
  inlineEditingTaskId,
  onInlineUpdate,
  onInlineComplete,
  onInlineOpenModal
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('1h');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [hoveredContextItem, setHoveredContextItem] = useState<any | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  
  const dailyReport = {
    title: "Daily Work Summary (July 22, 2024)",
    summary: "Today's focus was on frontend development, primarily implementing the new virtual DOM and refining the UI for dark mode. Significant progress was made on core features, with a few minor bugs identified and logged.",
    keyPoints: [
      "Completed core diffing algorithm for virtual DOM, boosting performance by 20%.",
      "Finalized and merged the new dark mode color palette.",
      "Triaged 12 new bug reports and assigned action items.",
      "Integrated Manus retrieval API, identifying a minor error-handling bug."
    ],
    suggestions: "Consider allocating a dedicated block for unit testing the virtual DOM implementation tomorrow to ensure stability. It would also be beneficial to review the newly logged bugs to prioritize fixes for the upcoming sprint."
  };

  const hourlyTip = {
    title: "Real-time Analysis & Suggestions",
    analysis: "You've been in a 'deep work' state for the last 90 minutes, focused on the virtual DOM implementation. Your activity shows high engagement with the codebase and low context switching.",
    suggestion: "Excellent focus! To maintain this momentum, consider taking a short 5-10 minute break to recharge before diving into the next task. This can help prevent burnout and maintain high-quality output."
  };

  // Start the timeline at 00:00 of the current day for simplicity in this demo
  const timelineStart = useMemo(() => {
    const date = new Date(currentTime);
    date.setHours(0, 0, 0, 0);
    return date;
  }, [currentTime]);
  
  // Calculate total minutes to render based on view mode
  const totalMinutes = useMemo(() => {
    return viewMode === '1d' ? 7 * 24 * 60 : 24 * 60; // 7 days or 1 day
  }, [viewMode]);

  const config = TIME_SCALES[viewMode];
  const totalWidth = totalMinutes * config.pixelsPerMinute;

  // Scroll to 8am on mount (only for day-level views, not week view)
  useEffect(() => {
    if (scrollContainerRef.current && viewMode !== '1d') {
      const minutesTo8AM = 8 * 60;
      scrollContainerRef.current.scrollLeft = minutesTo8AM * config.pixelsPerMinute - 100;
    }
  }, [config.pixelsPerMinute, viewMode]);

  // Mock Digital Context Items
  const contextItems = useMemo(() => {
    const items = [
      {
        startOffset: 9 * 60 + 15, // 09:15
        duration: 45,
        title: 'Morning Sync & Linear Issue Triage',
        overview: 'Discussed Q3 roadmap and triaged 12 new bug reports.',
        details: 'Key decisions made on feature prioritization. Action items assigned for design mockups and API specs. Follow-up meeting scheduled for Friday.',
      },
      {
        startOffset: 10 * 60 + 30, // 10:30
        duration: 90,
        title: 'Deep Work: Virtual DOM Implementation',
        overview: 'Implemented the core diffing algorithm for the new virtual DOM.',
        details: 'Performance is up 20% in benchmark tests. Next steps are to integrate with the component library and write unit tests.',
      },
      {
        startOffset: 13 * 60 + 15, // 13:15
        duration: 60,
        title: 'UX Review: Dark Mode Palettes',
        overview: 'Finalized the color palette for dark mode.',
        details: 'Accessibility check passed with WCAG 2.1 AA compliance. The new palette will be added to the design system library by EOD.',
      },
      {
        startOffset: 15 * 60, // 15:00
        duration: 120,
        title: 'MineContext Multi-channel Work & IDG/Manus Retrieval',
        overview: 'Integrated Manus retrieval API with the multi-channel context system.',
        details: 'Successfully tested end-to-end flow. Found a minor bug in the error handling for the retrieval service, which has been logged as a high-priority ticket.',
      }
    ];
    return items.map((item, i) => ({
      id: `ctx-${i}`,
      ...item,
      startTime: addMinutes(timelineStart, item.startOffset)
    }));
  }, [timelineStart]);

  // --- Helpers ---

  const getLeftPosition = (date: Date) => {
    const diff = differenceInMinutes(date, timelineStart);
    return diff * config.pixelsPerMinute;
  };

  const getWidth = (minutes: number) => {
    return minutes * config.pixelsPerMinute;
  };

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>, trackId: string) => {
    if (!scrollContainerRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scrollLeft = scrollContainerRef.current.scrollLeft;
    const clickX = e.currentTarget.getBoundingClientRect().left;
    const relativeX = e.clientX - rect.left + scrollLeft; // Relative to timeline start
    
    // Ensure we don't click outside bounds
    if (relativeX > totalWidth) return;

    const minutes = relativeX / config.pixelsPerMinute;
    
    // Round based on view mode
    let roundedMinutes;
    if (viewMode === '15m') {
       roundedMinutes = Math.round(minutes / 15) * 15;
    } else if (viewMode === '1d') {
       roundedMinutes = Math.round(minutes / 60) * 60;
    } else {
       roundedMinutes = Math.round(minutes / 15) * 15;
    }

    const roundedTime = addMinutes(timelineStart, roundedMinutes);
    onAddTask(trackId, roundedTime);
  };

  // --- Renderers ---

  const renderTimeTicks = () => {
    const ticks = [];
    const numTicks = totalMinutes / config.tickIntervalMinutes;

    for (let i = 0; i <= numTicks; i++) {
      const minutes = i * config.tickIntervalMinutes;
      const left = minutes * config.pixelsPerMinute;
      const time = addMinutes(timelineStart, minutes);
      
      ticks.push(
        <div 
          key={i} 
          className="absolute top-0 bottom-0 border-l border-neutral-800 pointer-events-none group"
          style={{ left: `${left}px` }}
        >
          <div className={`
            pl-2 text-[10px] font-medium select-none sticky top-0 pt-2 text-neutral-500
          `}>
            {format(time, config.format)}
          </div>
        </div>
      );
    }
    return ticks;
  };

  const renderTrack = (track: Track) => {
    const trackTasks = tasks.filter(t => t.trackId === track.id);
    const isContextTrack = track.type === 'ai-summary';
    const trackHeight = isContextTrack ? (viewMode === '1d' ? 'h-[300px]' : (viewMode === '1h' ? 'h-[200px]' : 'h-[120px]')) : 'h-[140px]';

    return (
      <div key={track.id} className={`group flex border-b border-neutral-800/50 relative hover:bg-neutral-900/30 transition-colors ${trackHeight}`}>
        {/* Sticky Header */}
        <div className="sticky left-0 z-20 w-64 flex-shrink-0 bg-neutral-950/95 backdrop-blur border-r border-neutral-800 p-4 flex flex-col justify-center shadow-[4px_0_24px_rgba(0,0,0,0.2)]">
          <div className="flex items-center gap-3 mb-1">
            <div className={`p-2 rounded-md ${isContextTrack ? 'bg-purple-500/10 text-purple-400' : 'bg-neutral-800 text-neutral-400'}`}>
              {isContextTrack ? <BrainCircuit size={16} /> : 
               track.type === 'project' ? <Briefcase size={16} /> : <User size={16} />}
            </div>
            <span className={`font-medium text-sm ${isContextTrack ? 'text-purple-100' : 'text-neutral-200'}`}>
              {track.title}
            </span>
          </div>
          <div className="text-[10px] text-neutral-500 pl-11">
            {isContextTrack ? 'Real-time screen analysis' : `${trackTasks.length} tasks scheduled`}
          </div>
        </div>

        {/* Timeline Track Area */}
        <div 
          className="relative h-full"
          style={{ width: totalWidth }}
          onClick={(e) => !isContextTrack && handleTrackClick(e, track.id)}
        >
          {/* Background Grid (Visual Guide) */}
          <div className="absolute inset-0 w-full h-full pointer-events-none" 
               style={{ 
                 backgroundImage: `linear-gradient(to right, #262626 1px, transparent 1px)`,
                 backgroundSize: `${config.pixelsPerMinute * (viewMode === '15m' ? 15 : (viewMode === '1d' ? 1440 : 60))}px 100%` 
               }} 
          />

          {/* Track Content */}
          {isContextTrack ? (
            <div className="relative w-full h-full">
              {viewMode === '1d' && (() => {
                const startOfDay = new Date(currentTime);
                startOfDay.setHours(0, 0, 0, 0);
                const left = getLeftPosition(startOfDay);
                const width = getWidth(24 * 60);
                if (left < -width || left > totalWidth) return null;
                return (
                  <div className="absolute h-full p-2" style={{ left: `${left}px`, width: `${width}px` }}>
                    <div className="h-full w-full rounded-lg bg-gradient-to-br from-gray-800 to-gray-900 p-6 text-white shadow-2xl flex flex-col">
                      <h3 className="text-lg font-bold text-purple-300 mb-3">{dailyReport.title}</h3>
                      <p className="text-sm text-gray-300 mb-4 leading-relaxed">{dailyReport.summary}</p>
                      <div className="border-t border-gray-700 pt-4 mb-4">
                        <h4 className="font-semibold text-gray-200 mb-2">Key Points:</h4>
                        <ul className="list-disc list-inside text-sm text-gray-400 space-y-1">
                          {dailyReport.keyPoints.map((point, i) => <li key={i}>{point}</li>)}
                        </ul>
                      </div>
                      <div className="mt-auto border-t border-gray-700 pt-4">
                        <h4 className="font-semibold text-gray-200 mb-2">Suggestions for Tomorrow:</h4>
                        <p className="text-sm text-gray-400 italic">{dailyReport.suggestions}</p>
                      </div>
                    </div>
                  </div>
                );
              })()}
              {viewMode === '1h' && (() => {
                const startOfHour = new Date(currentTime);
                startOfHour.setMinutes(0, 0, 0);
                const left = getLeftPosition(startOfHour);
                const width = getWidth(60);
                if (left < -width || left > totalWidth) return null;
                return (
                  <div className="absolute h-full p-2" style={{ left: `${left}px`, width: `${width}px` }}>
                    <div className="h-full w-full rounded-lg bg-blue-900/50 border border-blue-700/50 p-6 text-white shadow-lg flex flex-col justify-center items-center text-center">
                      <BrainCircuit size={24} className="text-blue-300 mb-3" />
                      <h3 className="text-lg font-bold text-blue-200 mb-2">{hourlyTip.title}</h3>
                      <p className="text-sm text-blue-300 mb-4 max-w-md">{hourlyTip.analysis}</p>
                      <div className="bg-blue-800/60 rounded-md p-3 mt-2">
                        <p className="text-sm text-white font-medium">💡 {hourlyTip.suggestion}</p>
                      </div>
                    </div>
                  </div>
                );
              })()}
              {viewMode === '15m' && contextItems.map((item) => {
                const isHovered = hoveredContextItem?.id === item.id;
                const left = getLeftPosition(item.startTime);
                const width = getWidth(item.duration);

                if (left < -width || left > totalWidth) return null;

                return (
                  <div
                    key={item.id}
                    className="absolute h-full p-2 cursor-pointer top-0"
                    style={{
                      left: `${left}px`,
                      width: `${width}px`,
                    }}
                    onMouseEnter={() => setHoveredContextItem(item)}
                    onMouseLeave={() => setHoveredContextItem(null)}
                  >
                    <div
                      className={`h-full w-full rounded-md p-3 text-white shadow-lg transition-all duration-200 ease-in-out ${
                        isHovered ? 'bg-blue-700 scale-105' : 'bg-blue-600'
                      }`}
                    >
                      <h4 className="font-bold text-sm mb-1 truncate">{item.title}</h4>
                      <p className="text-xs text-neutral-200 leading-relaxed whitespace-pre-wrap">
                        {isHovered ? item.details : item.overview}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            // Standard Tasks
            trackTasks.map(task => {
              const left = getLeftPosition(task.startTime);
              const width = getWidth(task.durationMinutes);
              const aiSubtasks = task.subtasks.filter(s => s.assignee === 'ai').length;
              const totalSubtasks = task.subtasks.length;
              
              if (left < -width || left > totalWidth) return null;

              const isInlineEditing = task.id === inlineEditingTaskId;

              if (isInlineEditing && onInlineUpdate && onInlineComplete && onInlineOpenModal) {
                return (
                  <InlineTaskEditor 
                    key={task.id}
                    task={task}
                    style={{ left, width: Math.max(width - 2, 100) }} // Minimum width for input visibility
                    onUpdate={onInlineUpdate}
                    onComplete={onInlineComplete}
                    onOpenModal={onInlineOpenModal}
                  />
                );
              }

              return (
                <div
                  key={task.id}
                  onClick={(e) => { e.stopPropagation(); onTaskClick(task); }}
                  className="absolute top-1/2 -translate-y-1/2 h-16 rounded-lg border border-white/5 bg-neutral-800 hover:bg-neutral-700 hover:border-neutral-600 hover:shadow-lg hover:shadow-black/40 transition-all cursor-pointer overflow-hidden group/card z-10"
                  style={{ left, width: Math.max(width - 2, 20) }}
                >
                  <div className="h-full w-1 absolute left-0 top-0" style={{ backgroundColor: task.color }} />
                  {width > 30 && (
                    <div className="p-2 pl-3 flex flex-col justify-center h-full">
                      <div className="font-medium text-xs text-neutral-200 truncate">{task.title || "New Task"}</div>
                      
                      {/* Subtask Indicator */}
                      {totalSubtasks > 0 && (
                        <div className="flex items-center gap-1.5 mt-1.5 opacity-90">
                          {/* Subtask Icon */}
                          <ListTodo size={10} className="text-neutral-500" />
                          
                          {/* Progress Bar */}
                          <div className="flex h-1 w-12 bg-neutral-950/80 rounded-full overflow-hidden border border-white/5">
                            <div 
                              className="h-full bg-neutral-400 group-hover:bg-indigo-400 transition-colors" 
                              style={{ width: `${(task.subtasks.filter(t=>t.status === 'completed').length / totalSubtasks) * 100}%` }} 
                            />
                          </div>
                          
                          {/* Completion Text */}
                          <span className="text-[8px] text-neutral-500 font-mono leading-none">
                            {task.subtasks.filter(t=>t.status === 'completed').length}/{totalSubtasks}
                          </span>

                          {aiSubtasks > 0 && (
                            <span className="text-[9px] text-purple-400 flex items-center gap-0.5 ml-0.5">
                              <BotIcon />
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-neutral-950 text-neutral-200 font-sans selection:bg-purple-500/30">
      {/* Controls Header */}
      <div className="h-14 border-b border-neutral-800 px-4 flex items-center justify-between bg-neutral-950 z-30">
        <div className="flex items-center gap-4">
          <div className="text-lg font-bold tracking-tight flex items-center gap-2 text-white">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center text-white shadow-inner">
                <Layers size={18} />
            </div>
            Chronos AI
          </div>
          <div className="h-6 w-px bg-neutral-800 mx-2" />
          <div className="flex items-center gap-1 text-sm text-neutral-400">
             <Button variant="ghost" size="sm"><ChevronLeft size={16}/></Button>
             <span className="font-mono text-neutral-200 w-32 text-center">{format(currentTime, 'MMMM d')}</span>
             <Button variant="ghost" size="sm"><ChevronRight size={16}/></Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-neutral-900 p-1 rounded-lg border border-neutral-800">
            {(['15m', '1h', '1d'] as ViewMode[]).map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                  viewMode === mode 
                    ? 'bg-neutral-800 text-white shadow-sm' 
                    : 'text-neutral-500 hover:text-neutral-300'
                }`}
              >
                {TIME_SCALES[mode].label}
              </button>
            ))}
          </div>
          <Button variant="primary" size="sm" className="ml-2" onClick={onAddTrack}>
            <Plus size={14} className="mr-1" /> New Track
          </Button>
        </div>
      </div>

      {/* Main Scrollable Area */}
      <div 
        ref={scrollContainerRef}
        className="flex-1 overflow-x-auto overflow-y-auto relative custom-scrollbar"
      >
        <div className="min-w-max relative">
          {/* Time Header Row */}
          <div className="sticky top-0 z-20 flex border-b border-neutral-800 bg-neutral-950/95 backdrop-blur h-10">
            <div className="w-64 flex-shrink-0 sticky left-0 bg-neutral-950 border-r border-neutral-800 z-30" />
            <div className="relative h-full" style={{ width: totalWidth }}>
               {renderTimeTicks()}
            </div>
          </div>

          {/* Tracks */}
          <div className="flex flex-col pb-20">
            {tracks.map(renderTrack)}
          </div>
        </div>
      </div>
    </div>
  );
};

const BotIcon = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 8V4H8" />
    <rect width="16" height="12" x="4" y="8" rx="2" />
    <path d="M2 14h2" />
    <path d="M20 14h2" />
    <path d="M15 13v2" />
    <path d="M9 13v2" />
  </svg>
);
