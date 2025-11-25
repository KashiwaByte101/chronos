
import React, { useState, useEffect } from 'react';
import { Timeline } from './components/Timeline';
import { TaskModal } from './components/TaskModal';
import { AgentConfigModal } from './components/AgentConfigModal';
import { NotificationToast } from './components/NotificationToast';
import { Track, Task, Subtask, Agent, Notification } from './types';
import { Settings } from 'lucide-react';

const App: React.FC = () => {
  // --- Initial State Setup ---
  const [tracks, setTracks] = useState<Track[]>([
    { id: 't1', title: 'Digital Context', type: 'ai-summary' },
    { id: 't2', title: 'General Planning', type: 'project' },
    { id: 't3', title: 'Product Design', type: 'project' },
    { id: 't4', title: 'Personal', type: 'personal' },
  ]);

  const [agents, setAgents] = useState<Agent[]>([
    { 
      id: 'manus', 
      name: 'Manus', 
      role: 'Full-stack Dev', 
      color: '#f97316', 
      capabilities: 'Writing code, fixing bugs, setting up infrastructure, writing tests.',
      icon: 'code'
    },
    { 
      id: 'figma-ai', 
      name: 'Figma AI', 
      role: 'UI/UX Designer', 
      color: '#ec4899', 
      capabilities: 'Creating UI mocks, design systems, reviewing UX patterns.',
      icon: 'design'
    },
    { 
      id: 'gpt-researcher', 
      name: 'Researcher', 
      role: 'Analyst', 
      color: '#22d3ee', 
      capabilities: 'Market research, summarizing documents, finding information.',
      icon: 'search'
    }
  ]);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAgentConfigOpen, setIsAgentConfigOpen] = useState(false);
  
  // Track which task is currently being edited inline on the timeline
  const [inlineEditingTaskId, setInlineEditingTaskId] = useState<string | null>(null);

  // Seed some data
  useEffect(() => {
    const today = new Date();
    
    const t1 = new Date(today);
    t1.setHours(10, 0, 0, 0);

    const t2 = new Date(today);
    t2.setHours(13, 30, 0, 0);

    // DAG Data Construction for "Task 1"
    const startId = 'node-start';
    const reqReviewId = 'node-req-review';
    const techReviewId = 'node-tech-review';
    const uxDesignId = 'node-ux-design';
    const serverDevId = 'node-server-dev';
    const testCaseId = 'node-test-case';
    const feDevId = 'node-fe-dev';
    const submitTestId = 'node-submit-test';
    const acceptanceId = 'node-acceptance';
    const docsId = 'node-docs';
    const launchId = 'node-launch';
    const endId = 'node-end';

    const dagSubtasks: Subtask[] = [
        { 
          id: startId, 
          title: 'Start', 
          description: 'Initialize the project kick-off.',
          assignee: 'human', 
          status: 'completed', 
          dependencies: [] 
        },
        { 
          id: reqReviewId, 
          title: 'Requirement Review', 
          description: 'Review PRD with stakeholders to confirm scope.',
          assignee: 'human', 
          status: 'completed', 
          dependencies: [startId] 
        },
        { 
          id: techReviewId, 
          title: 'Technical Review', 
          description: 'Assess architectural implications of the new features.',
          assignee: 'human', 
          status: 'completed', 
          dependencies: [reqReviewId] 
        },
        { 
          id: uxDesignId, 
          title: 'UX Design', 
          description: 'Generate high-fidelity mocks for the timeline component.',
          assignee: 'ai', 
          agentId: 'figma-ai', 
          status: 'completed', 
          dependencies: [reqReviewId] 
        },
        { 
          id: serverDevId, 
          title: 'Server Dev', 
          description: 'Implement API endpoints for task persistence.',
          assignee: 'ai', 
          agentId: 'manus', 
          status: 'in-progress', 
          dependencies: [techReviewId] 
        },
        { 
          id: testCaseId, 
          title: 'Test Case Writing', 
          description: 'Draft comprehensive test scenarios for edge cases.',
          assignee: 'ai', 
          agentId: 'gpt-researcher', 
          status: 'pending', 
          dependencies: [techReviewId] 
        },
        { 
          id: feDevId, 
          title: 'FE Dev', 
          description: 'Implement React components for the DAG visualization.',
          assignee: 'ai', 
          agentId: 'manus', 
          status: 'pending', 
          dependencies: [uxDesignId] 
        },
        { 
          id: submitTestId, 
          title: 'Submit for Test', 
          description: 'Deploy to staging and notify QA.',
          assignee: 'human', 
          status: 'pending', 
          dependencies: [serverDevId, testCaseId, feDevId] 
        },
        { 
          id: acceptanceId, 
          title: 'Acceptance', 
          description: 'Final sign-off from product owner.',
          assignee: 'human', 
          status: 'pending', 
          dependencies: [submitTestId] 
        },
        { 
          id: docsId, 
          title: 'Product Docs', 
          description: 'Update user manual and release notes.',
          assignee: 'ai', 
          agentId: 'gpt-researcher', 
          status: 'pending', 
          dependencies: [submitTestId] 
        },
        { 
          id: launchId, 
          title: 'Launch', 
          description: 'Execute production deployment scripts.',
          assignee: 'human', 
          status: 'pending', 
          dependencies: [acceptanceId, docsId] 
        },
        { 
          id: endId, 
          title: 'End', 
          description: 'Project close-out.',
          assignee: 'human', 
          status: 'pending', 
          dependencies: [launchId] 
        },
    ];

    setTasks([
      {
        id: 'task-1',
        trackId: 't2',
        title: 'Launch New Feature',
        description: 'End-to-end development cycle for the new timeline view.',
        startTime: t1,
        durationMinutes: 120,
        color: '#3b82f6', // blue
        priority: { urgent: false, important: true },
        logs: [
          {
            id: 'log-1',
            type: 'system',
            content: 'Project initialized. Workflow generated based on standard dev cycle.',
            timestamp: new Date(t1.getTime() - 1000 * 60 * 5)
          }
        ],
        subtasks: dagSubtasks
      },
      {
        id: 'task-2',
        trackId: 't3',
        title: 'Review UX Mocks',
        description: 'Check the new Figma designs for the calendar view.',
        startTime: t2,
        durationMinutes: 60,
        color: '#ec4899', // pink
        priority: { urgent: true, important: true },
        logs: [],
        subtasks: []
      }
    ]);
  }, []);

  // --- Handlers ---

  const handleTaskClick = (task: Task) => {
    if (inlineEditingTaskId === task.id) return;
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  const handleAddTask = (trackId: string, time: Date) => {
    const newTask: Task = {
      id: crypto.randomUUID(),
      trackId,
      title: '', 
      startTime: time,
      durationMinutes: 60, 
      color: '#a3a3a3',
      priority: { urgent: false, important: false },
      logs: [
        {
          id: crypto.randomUUID(),
          type: 'system',
          content: 'Task initialized via timeline interaction.',
          timestamp: new Date()
        }
      ],
      subtasks: []
    };
    setTasks([...tasks, newTask]);
    setInlineEditingTaskId(newTask.id);
  };

  const handleAddTrack = () => {
    const newTrack: Track = {
      id: crypto.randomUUID(),
      title: 'New Project',
      type: 'project'
    };
    setTracks([...tracks, newTrack]);
  };

  const handleUpdateTask = (updatedTask: Task) => {
    setTasks(tasks.map(t => t.id === updatedTask.id ? updatedTask : t));
    setSelectedTask(updatedTask);
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks(tasks.filter(t => t.id !== taskId));
    setIsModalOpen(false);
    setSelectedTask(null);
  };

  const handleUpdateTrack = (trackId: string, newTitle: string) => {
    setTracks(tracks.map(t => t.id === trackId ? { ...t, title: newTitle } : t));
  };

  // --- Notification Handlers ---

  const handleNotify = (notification: Notification) => {
    setNotifications(prev => [...prev, notification]);
  };

  const handleDismissNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  // --- Inline Editing Handlers ---

  const handleInlineUpdate = (updatedTask: Task) => {
    setTasks(tasks.map(t => t.id === updatedTask.id ? updatedTask : t));
  };

  const handleInlineComplete = () => {
    setInlineEditingTaskId(null);
  };

  const handleInlineOpenModal = (task: Task) => {
    setInlineEditingTaskId(null);
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  const getTrackForTask = (task: Task | null) => {
    if (!task) return undefined;
    return tracks.find(t => t.id === task.trackId);
  };

  return (
    <div className="h-screen w-screen bg-black overflow-hidden relative">
      
      {/* Settings Button */}
      <div className="absolute top-3 right-4 z-50">
        <button 
          onClick={() => setIsAgentConfigOpen(true)}
          className="p-2 bg-neutral-900 border border-neutral-800 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors flex items-center gap-2 text-xs font-medium"
        >
          <Settings size={14} />
          <span>Agents</span>
        </button>
      </div>

      <Timeline 
        tracks={tracks} 
        tasks={tasks} 
        onTaskClick={handleTaskClick}
        onAddTask={handleAddTask}
        onAddTrack={handleAddTrack}
        
        inlineEditingTaskId={inlineEditingTaskId}
        onInlineUpdate={handleInlineUpdate}
        onInlineComplete={handleInlineComplete}
        onInlineOpenModal={handleInlineOpenModal}
      />

      <TaskModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        task={selectedTask}
        track={getTrackForTask(selectedTask)}
        agents={agents}
        onUpdate={handleUpdateTask}
        onDelete={handleDeleteTask}
        onNotify={handleNotify}
      />

      <AgentConfigModal 
        isOpen={isAgentConfigOpen}
        onClose={() => setIsAgentConfigOpen(false)}
        agents={agents}
        onUpdateAgents={setAgents}
      />

      <NotificationToast 
        notifications={notifications}
        agents={agents}
        onDismiss={handleDismissNotification}
      />
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #333;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #444;
        }
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: #333 transparent;
        }
      `}</style>
    </div>
  );
};

export default App;
