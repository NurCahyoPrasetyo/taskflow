import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { UserPreferenceRepository } from "@/domain/repositories/user-preference-repository";
import {
  createRequestContext,
  type RequestContext,
  type UserContext,
} from "../../context/request-context";

/**
 * Melengkapi konteks user dengan workspace aktif, keanggotaan, dan permission-nya.
 * Null bila user belum punya workspace (belum selesai onboarding).
 */
export class ResolveRequestContext {
  constructor(
    private readonly members: MemberRepository,
    private readonly preferences: UserPreferenceRepository,
  ) {}

  async execute(ctx: UserContext): Promise<RequestContext | null> {
    const preferred = await this.preferences.findDefaultWorkspaceId(
      ctx.user.id,
    );
    const membership = await this.members.findActiveMembership(
      ctx.user.id,
      preferred,
    );
    return membership ? createRequestContext(ctx, membership) : null;
  }
}
