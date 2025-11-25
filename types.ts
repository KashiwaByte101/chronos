
export type ViewMode = '15m' | '1h' | '1d';

export type SubtaskStatus = 'pending' | 'in-progress' | 'completed';

export interface Agent {
  id: string;
  name: string;
  role: string;
  color: string;
  capabilities: string; // Description for the LLM to understand when to use this agent
  icon?: string; // 'code' | 'design' | 'doc' | 'search'
}

export interface Subtask {
  id: string;
  title: string;
  description?: string; // Detailed explanation of the subtask
  assignee: 'human' | 'ai';
  agentId?: string; // If assignee is 'ai', which specific agent
  status: SubtaskStatus;
  dependencies?: string[]; // IDs of parent subtasks
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'handoff' | 'success' | 'info';
  agentId?: string; // ID of the agent handing off
  timestamp: Date;
}

export interface TaskLog {
  id: string;
  type: 'system' | 'ai' | 'user';
  content: string;
  timestamp: Date;
}

export interface Task {
  id: string;
  trackId: string;
  title: string;
  description?: string;
  startTime: Date;
  durationMinutes: number; // Easier to manage duration than end time for rendering
  color?: string;
  subtasks: Subtask[];
  priority: {
    urgent: boolean;
    important: boolean;
  };
  logs: TaskLog[];
}

export interface ContextItem {
  id: string;
  trackId: string;
  title: string;
  startTime: Date;
  durationMinutes: number;
  thumbnails: string[];
  summary?: string;
}

export interface Track {
  id: string;
  title: string;
  type: 'ai-summary' | 'project' | 'personal' | 'meeting';
  icon?: string;
}

export interface TimeScaleConfig {
  label: string;
  pixelsPerMinute: number;
  tickIntervalMinutes: number;
  format: string;
}
