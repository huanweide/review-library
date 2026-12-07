import type { ApiConfig, InviteState } from "./types";
import { isInviteReady } from "./inviteState";

export type SetupStep = "intro" | "flow" | "api" | "project";

function filled(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function isApiConfigReady(config: ApiConfig | null | undefined): boolean {
  return Boolean(config && filled(config.api_key) && filled(config.base_url) && filled(config.model));
}

export function isAiReady(
  invite: InviteState,
  config: ApiConfig | null | undefined,
  serverReady = false
): boolean {
  if (serverReady && !config?.api_key?.trim() && invite.aiMode !== "invite") return true;
  return invite.aiMode === "invite" ? isInviteReady(invite) : isApiConfigReady(config);
}

export function resolveInitialSetupStep(
  invite: InviteState,
  config: ApiConfig | null | undefined,
  setupSeen: boolean,
  serverReady = false
): SetupStep {
  if (isAiReady(invite, config, serverReady)) return "project";
  return setupSeen ? "api" : "intro";
}
