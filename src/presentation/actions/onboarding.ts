"use server";

import { redirect } from "next/navigation";
import { createClientSchema } from "@/application/dto/client";
import { setUpFirstProjectSchema } from "@/application/dto/onboarding";
import { createWorkspaceSchema } from "@/application/dto/workspace";
import { ConflictError } from "@/domain/errors/domain-error";
import {
  createClient,
  createWorkspace,
  setUpFirstProject,
} from "@/lib/container";
import { getRequestContext, getUserContext } from "@/lib/request-context";
import {
  APP_HOME_PATH,
  ONBOARDING_CLIENT_PATH,
  ONBOARDING_PROJECT_PATH,
} from "@/lib/routes";
import { domainErrorMessage } from "../errors/domain-message";
import { fieldErrorsOf, formText, type FormState } from "./form-state";

export type WorkspaceStepState = FormState<"name">;
export type ClientStepState = FormState<"name" | "code">;
export type ProjectStepState = FormState<"projectName" | "taskTitle">;

/** Langkah 1: buat workspace, lalu lanjut ke langkah client. */
export async function createWorkspaceAction(
  _previous: WorkspaceStepState,
  formData: FormData,
): Promise<WorkspaceStepState> {
  const values = { name: formText(formData, "name") };
  const parsed = createWorkspaceSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const ctx = await getUserContext();
  try {
    await createWorkspace().execute(ctx, parsed.data);
  } catch (error) {
    // Sudah punya workspace (misal tombol diklik dua kali): lanjutkan saja.
    if (!(error instanceof ConflictError)) throw error;
  }
  redirect(ONBOARDING_CLIENT_PATH);
}

/** Langkah 2: client pertama, lalu lanjut ke langkah project. */
export async function createFirstClientAction(
  _previous: ClientStepState,
  formData: FormData,
): Promise<ClientStepState> {
  const values = {
    name: formText(formData, "name"),
    code: formText(formData, "code"),
  };
  const parsed = createClientSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const ctx = await getRequestContext();
  let clientId: string;
  try {
    ({ id: clientId } = await createClient().execute(ctx, parsed.data));
  } catch (error) {
    if (error instanceof ConflictError) {
      return {
        fieldErrors: { code: "Kode ini sudah dipakai client lain." },
        values,
      };
    }
    const message = domainErrorMessage(error);
    if (message) return { error: message, values };
    throw error;
  }
  redirect(`${ONBOARDING_PROJECT_PATH}?client=${clientId}`);
}

/** Langkah 3: project dan tugas pertama, lalu selesai di halaman Hari Ini. */
export async function createFirstProjectAction(
  _previous: ProjectStepState,
  formData: FormData,
): Promise<ProjectStepState> {
  const values = {
    projectName: formText(formData, "projectName"),
    taskTitle: formText(formData, "taskTitle"),
  };
  const parsed = setUpFirstProjectSchema.safeParse({
    ...values,
    clientId: formText(formData, "clientId"),
  });
  if (!parsed.success) {
    const fieldErrors = fieldErrorsOf<"projectName" | "taskTitle" | "clientId">(
      parsed.error,
    );
    const { clientId: clientError, ...rest } = fieldErrors;
    return { error: clientError, fieldErrors: rest, values };
  }

  const ctx = await getRequestContext();
  try {
    await setUpFirstProject().execute(ctx, parsed.data);
  } catch (error) {
    const message = domainErrorMessage(error);
    if (message) return { error: message, values };
    throw error;
  }
  redirect(APP_HOME_PATH);
}
