async function getTargetHash(deployHookUrl: string, commitHash?: string): Promise<string> {
  // Retain the old prefix for callers without a pin. A pending push must not
  // block another commit destined for the same Worker and hook.
  const target = commitHash ? JSON.stringify([deployHookUrl, commitHash]) : deployHookUrl
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(target))
  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 16)
}

export async function getWorkflowId(workerToWait: string | undefined, deployHookUrl: string, commitHash?: string): Promise<string> {
  if (!workerToWait) {
    return crypto.randomUUID()
  }

  const prefix = await getWorkflowIdPrefix(workerToWait, deployHookUrl, commitHash)
  return `${prefix}${crypto.randomUUID()}`
}

export async function getWorkflowIdPrefix(workerToWait: string, deployHookUrl: string, commitHash?: string): Promise<string> {
  const targetHash = await getTargetHash(deployHookUrl, commitHash)
  return `worker-${workerToWait}-hook-${targetHash}-`
}

export function getDeployHookLogContext(deployHookUrl: string): { host: string, pathname: string } {
  const url = new URL(deployHookUrl)
  const segments = url.pathname.split('/').filter(Boolean)
  const pathname = segments.length > 0
    ? `/${[...segments.slice(0, -1), '[redacted]'].join('/')}`
    : '/'

  return {
    host: url.host,
    pathname,
  }
}

export function toError(error: unknown): Error {
  if (error instanceof Error) {
    return error
  }

  return new Error(String(error))
}
