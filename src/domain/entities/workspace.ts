export const WORKSPACE_NAME_MAX_LENGTH = 60;

export type Workspace = {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
};
