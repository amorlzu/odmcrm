export interface AIContactSummary {
  summary: string;
  keyFacts: string[];
  sentiment: string;
  engagementLevel: 'high' | 'medium' | 'low';
  suggestedActions: string[];
}

export interface AIDealAnalysis {
  analysis: string;
  winProbability: number;
  risks: string[];
  suggestions: string[];
  questions: string[];
}

export interface AINextAction {
  entityType: 'contact' | 'deal';
  entityId: string;
  entityName: string;
  action: string;
  priority: 'high' | 'medium' | 'low';
  reason: string;
}

export interface AIInteractionInsights {
  sentiment: string;
  actionItems: string[];
  followUps: string[];
  keyTopics: string[];
}
