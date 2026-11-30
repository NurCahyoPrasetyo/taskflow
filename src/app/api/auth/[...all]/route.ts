import { handleAuthRequest } from "@/lib/container";

// Endpoint Better Auth (/api/auth/*): daftar, masuk, keluar, dan sesi.
export const GET = handleAuthRequest;
export const POST = handleAuthRequest;
