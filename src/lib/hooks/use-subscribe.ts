import Taro from '@tarojs/taro';
import { useCallback } from 'react';
import {
  SUBSCRIBE_COOLDOWN,
  EVENING_WINDOW,
  FREEZE_WINDOW,
} from '@/config/subscribe';

// localStorage 前缀
const LS_PREFIX = 'sub_miniapp_';

// 存储 key 定义
const KEYS = {
  SOW_REFUSED: `${LS_PREFIX}sow_refused`,
  SOW_ACCEPTED: `${LS_PREFIX}sow_accepted`,
  HARVEST_ACCEPTED_AT: `${LS_PREFIX}harvest_accepted_at`,
  EVENING_REFUSED_AT: `${LS_PREFIX}evening_refused_at`,
  EVENING_ACCEPTED_AT: `${LS_PREFIX}evening_accepted_at`,
  FREEZE_REMINDER_AT: `${LS_PREFIX}freeze_reminder_at`,
} as const;

// 获取某目标拒绝 key
const getHarvestRefusedKey = (goalId: number) => `${LS_PREFIX}harvest_refused_${goalId}`;

interface SubscribeResult {
  accepted: boolean;
  templateId: string;
}

export function useSubscribe() {
  // ========== 核心方法 ==========

  /** 调用微信订阅消息 API（必须在用户点击同步链中调用） */
  const requestSubscribe = useCallback(
    async (templateId: string): Promise<SubscribeResult> => {
      try {
        const res = await (Taro as any).requestSubscribeMessage({
          tmplIds: [templateId],
        });
        const status = res[templateId];
        const accepted = status === 'accept';
        return { accepted, templateId };
      } catch {
        return { accepted: false, templateId };
      }
    },
    []
  );

  // ========== 场景1：播种成功 ==========

  const shouldTriggerSow = useCallback((): boolean => {
    try {
      const refused = Taro.getStorageSync(KEYS.SOW_REFUSED);
      const accepted = Taro.getStorageSync(KEYS.SOW_ACCEPTED);
      return refused !== true && accepted !== true;
    } catch {
      return true;
    }
  }, []);

  const markSowRefused = useCallback(() => {
    Taro.setStorageSync(KEYS.SOW_REFUSED, true);
  }, []);

  const markSowAccepted = useCallback(() => {
    Taro.setStorageSync(KEYS.SOW_ACCEPTED, true);
  }, []);

  // ========== 场景2：果实即将成熟 ==========

  const shouldTriggerHarvest = useCallback((goalId: number): boolean => {
    try {
      // 该目标是否已拒绝
      const refused = Taro.getStorageSync(getHarvestRefusedKey(goalId));
      if (refused === true) return false;

      // 全局 7 天冷却（最多触发 2 次）
      const acceptedAt = Taro.getStorageSync(KEYS.HARVEST_ACCEPTED_AT);
      if (acceptedAt) {
        const lastTime = new Date(acceptedAt).getTime();
        const sevenDays = SUBSCRIBE_COOLDOWN.HARVEST_GLOBAL_DAYS * 24 * 60 * 60 * 1000;
        if (Date.now() - lastTime < sevenDays) {
          // 检查7天内是否已触发过2次
          const countKey = `${LS_PREFIX}harvest_trigger_count_7d`;
          const countData = Taro.getStorageSync(countKey);
          if (countData) {
            const { count, weekStart } = countData;
            if (Date.now() - weekStart < sevenDays && count >= 2) {
              return false;
            }
          }
        }
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const markHarvestRefused = useCallback((goalId: number) => {
    Taro.setStorageSync(getHarvestRefusedKey(goalId), true);
  }, []);

  const markHarvestAccepted = useCallback(() => {
    const now = new Date().toISOString();
    Taro.setStorageSync(KEYS.HARVEST_ACCEPTED_AT, now);

    // 更新7天计数
    const countKey = `${LS_PREFIX}harvest_trigger_count_7d`;
    try {
      const existing = Taro.getStorageSync(countKey);
      if (existing) {
        const sevenDays = SUBSCRIBE_COOLDOWN.HARVEST_GLOBAL_DAYS * 24 * 60 * 60 * 1000;
        if (Date.now() - existing.weekStart < sevenDays) {
          Taro.setStorageSync(countKey, { count: existing.count + 1, weekStart: existing.weekStart });
        } else {
          Taro.setStorageSync(countKey, { count: 1, weekStart: Date.now() });
        }
      } else {
        Taro.setStorageSync(countKey, { count: 1, weekStart: Date.now() });
      }
    } catch {
      // ignore
    }
  }, []);

  // ========== 场景3：断签前挽留 ==========

  const shouldTriggerEvening = useCallback(
    (hasActiveGoals: boolean, checkedToday: boolean): boolean => {
      if (!hasActiveGoals) return false;
      if (checkedToday) return false;

      const hour = new Date().getHours();
      if (hour < EVENING_WINDOW.START_HOUR || hour > EVENING_WINDOW.END_HOUR) return false;

      try {
        // 冷却期检查
        const refusedAt = Taro.getStorageSync(KEYS.EVENING_REFUSED_AT);
        if (refusedAt) {
          const cooldown = SUBSCRIBE_COOLDOWN.EVENING_DAYS * 24 * 60 * 60 * 1000;
          if (Date.now() - new Date(refusedAt).getTime() < cooldown) return false;
        }
        const acceptedAt = Taro.getStorageSync(KEYS.EVENING_ACCEPTED_AT);
        if (acceptedAt) {
          const cooldown = SUBSCRIBE_COOLDOWN.EVENING_DAYS * 24 * 60 * 60 * 1000;
          if (Date.now() - new Date(acceptedAt).getTime() < cooldown) return false;
        }
        return true;
      } catch {
        return false;
      }
    },
    []
  );

  const markEveningRefused = useCallback(() => {
    Taro.setStorageSync(KEYS.EVENING_REFUSED_AT, new Date().toISOString());
  }, []);

  const markEveningAccepted = useCallback(() => {
    Taro.setStorageSync(KEYS.EVENING_ACCEPTED_AT, new Date().toISOString());
  }, []);

  return {
    requestSubscribe,
    shouldTriggerSow,
    shouldTriggerHarvest,
    shouldTriggerEvening,
    markSowRefused,
    markSowAccepted,
    markHarvestRefused,
    markHarvestAccepted,
    markEveningRefused,
    markEveningAccepted,
  };
}

// 冻结提醒：只在早上 8-9 点触发，7 天冷却
export const useFreezeSubscribe = () => {
  const shouldTrigger = useCallback((hasFrozenGoals: boolean): boolean => {
    if (!hasFrozenGoals) return false
    const hour = new Date().getHours()
    if (hour < FREEZE_WINDOW.START_HOUR || hour > FREEZE_WINDOW.END_HOUR) return false
    try {
      const lastTriggered = Taro.getStorageSync(KEYS.FREEZE_REMINDER_AT)
      if (lastTriggered) {
        const cooldown = SUBSCRIBE_COOLDOWN.FREEZE_DAYS * 24 * 60 * 60 * 1000
        if (Date.now() - new Date(lastTriggered).getTime() < cooldown) return false
      }
      return true
    } catch { return false }
  }, [])

  const markTriggered = useCallback(() => {
    Taro.setStorageSync(KEYS.FREEZE_REMINDER_AT, new Date().toISOString())
  }, [])

  return { shouldTrigger, markTriggered }
}
