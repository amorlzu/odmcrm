export interface Tag {
  id: string;
  name: string;
  color: string | null;
  createdAt: number;
}

export interface TagCreate {
  name: string;
  color?: string | null;
}

export interface TagUpdate {
  name?: string;
  color?: string | null;
}
