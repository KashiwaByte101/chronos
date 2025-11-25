
import { GoogleGenAI, Type } from "@google/genai";
import { Subtask, Agent } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const decomposeTaskWithAI = async (
  taskTitle: string, 
  description: string,
  availableAgents: Agent[]
): Promise<Subtask[]> => {
  try {
    const agentsDescription = availableAgents.map(a => 
      `- ID: "${a.id}", Name: "${a.name}", Role: "${a.role}", Capabilities: "${a.capabilities}"`
    ).join('\n');

    const prompt = `
      Break down the task "${taskTitle}" (${description}) into 3-6 actionable subtasks. 
      
      For each subtask:
      1. Provide a clear 'title'.
      2. Provide a brief 'description' (1-2 sentences) explaining what needs to be done.
      3. Determine if it is best suited for a 'human' (requires physical action, critical decision making, or approval) or 'ai'.
      4. If 'ai', select the MOST suitable Agent ID from the list below based on their capabilities.
      
      Available AI Agents:
      ${agentsDescription}

      Return a JSON array.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              assignee: { type: Type.STRING, enum: ['human', 'ai'] },
              agentId: { type: Type.STRING, description: "The ID of the specific AI agent if assignee is ai, otherwise null" }
            },
            required: ['title', 'assignee']
          }
        }
      }
    });

    const data = JSON.parse(response.text || "[]");
    
    return data.map((item: any) => ({
      id: crypto.randomUUID(),
      title: item.title,
      description: item.description || "",
      assignee: item.assignee,
      agentId: item.assignee === 'ai' ? item.agentId : undefined,
      status: 'pending',
      dependencies: [] 
    }));

  } catch (error) {
    console.error("Error decomposing task:", error);
    return [];
  }
};

export const generateScreenSummary = async (hour: number): Promise<string> => {
  try {
    const prompt = `
      Generate a very short, punchy summary (max 10 words) of a software engineer's likely digital activity during the hour of ${hour}:00. 
      Examples: "Deep work on VS Code", "Slack standup meeting", "Browsing documentation", "Debugging React rendering".
      Return just the text string.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        maxOutputTokens: 20,
      }
    });

    return response.text?.trim() || "Activity detected";
  } catch (error) {
    return "Analyzing...";
  }
};
