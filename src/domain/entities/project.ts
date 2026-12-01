export const PROJECT_NAME_MAX_LENGTH = 100;

export type Project = {
  id: string;
  workspaceId: string;
  clientId: string;
  name: string;
  slug: string;
};
