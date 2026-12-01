export type AuthEmailFlowMode = 'link' | 'otp';

export function resolveAuthEmailFlowMode(
  value: string | undefined,
): AuthEmailFlowMode {
  return value === 'otp' ? 'otp' : 'link';
}

// Only a build-time operator setting selects the protocol; URL/form values never do.
export const AUTH_EMAIL_FLOW_MODE = resolveAuthEmailFlowMode(
  process.env.NEXT_PUBLIC_AUTH_EMAIL_FLOW,
);
