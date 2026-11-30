export const DATA_TRANSFER_TYPES = ["export", "import"] as const;
export const DATA_TRANSFER_STATUSES = ["pending", "success", "failed"] as const;

export type DataTransferType = (typeof DATA_TRANSFER_TYPES)[number];
export type DataTransferStatus = (typeof DATA_TRANSFER_STATUSES)[number];
