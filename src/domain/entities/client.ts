export const CLIENT_NAME_MAX_LENGTH = 100;

export type Client = {
  id: string;
  workspaceId: string;
  code: string;
  name: string;
};
