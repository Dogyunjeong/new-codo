/**
 * SafetyService - Service for reporting steps and blocking people
 *
 * Uses ApiClientManager's shared SafetyController to ensure
 * auth handlers are properly configured.
 */

import type { ReportReason, UserSummary } from '@base/shared-types';
import { ApiClientManager } from './api/ApiClientManager';

export class SafetyService {
  private static instance: SafetyService;
  private apiClientManager: ApiClientManager;

  private constructor() {
    this.apiClientManager = ApiClientManager.getInstance();
  }

  static getInstance(): SafetyService {
    if (!SafetyService.instance) {
      SafetyService.instance = new SafetyService();
    }
    return SafetyService.instance;
  }

  private get safetyController() {
    return this.apiClientManager.safetyController;
  }

  /** Safe to repeat: only the first report of a step counts. */
  async reportStep(stepId: string, reason: ReportReason): Promise<void> {
    return this.safetyController.reportStep(stepId, reason);
  }

  /** Hides both people from each other and ends their follows. */
  async blockUser(userId: string): Promise<void> {
    return this.safetyController.blockUser(userId);
  }

  async unblockUser(userId: string): Promise<void> {
    return this.safetyController.unblockUser(userId);
  }

  /** Last blocked first. */
  async getBlockedUsers(): Promise<UserSummary[]> {
    return this.safetyController.getBlockedUsers();
  }
}
