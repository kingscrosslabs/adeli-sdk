import type { ApiResponse, RequestOptions } from '../core/types.js';
import type { OperationSuccessBody as SuccessBody } from '../core/generated.js';
import type { Transport } from '../core/transport.js';
import { operations } from '../operations.js';
export type XUsageResponse = SuccessBody<'getXUsage'>;
/**
 * The workspace's posts, messages and comments, across all its profiles, against its plan's limits.
 * On Free, `period` is `'free'`: a lifetime allowance that never resets, so `resetsAt` is null.
 * On a paid plan, `period` is the UTC month (`YYYY-MM`) and `resetsAt` is the 1st of the next month.
 * `limit` is null where the plan never refuses.
 */
export type UsageResponse = SuccessBody<'getUsage'>;

export class UsageResource {
  constructor(private readonly transport: Transport) {}
  /** The workspace's sends against its plan's limits. Past a limit, sends fail with `402 usage_limit_reached`; on Free its `details.resetsAt` is absent. Check `resetsAt` for null before using it as a date. */
  getUsage(_args: Record<never, never> = {}, options: RequestOptions = {}): Promise<ApiResponse<UsageResponse>> {
    return this.transport.request({ operation: operations.getUsage, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  getXUsage(_args: Record<never, never> = {}, options: RequestOptions = {}): Promise<ApiResponse<XUsageResponse>> {
    return this.transport.request({ operation: operations.getXUsage, signal: options.signal, timeoutMs: options.timeoutMs });
  }
}
