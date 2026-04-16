export const INTERACTION_TYPES = [
  'email',
  'call',
  'meeting',
  'note',
  'task',
  'message',
] as const;

export type InteractionType = (typeof INTERACTION_TYPES)[number];

export const INTERACTION_TYPE_LABELS: Record<InteractionType, string> = {
  email: 'Email',
  call: 'Call',
  meeting: 'Meeting',
  note: 'Note',
  task: 'Task',
  message: 'Message',
};
