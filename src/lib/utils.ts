import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import Taro from '@tarojs/taro'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// 设备性能分级
export function getDevicePerformanceTier(): 'high' | 'medium' | 'low' {
  try {
    const sysInfo = Taro.getSystemInfoSync()
    const benchmark = (sysInfo as any).benchmarkLevel ?? -1
    if (benchmark >= 30 || benchmark === -1) return 'high'
    if (benchmark >= 15) return 'medium'
    return 'low'
  } catch {
    return 'medium'
  }
}

// 根据设备性能获取粒子参数
export function getWateringParticleConfig() {
  const tier = getDevicePerformanceTier()
  if (tier === 'low') return { totalParticles: 8, waterDrops: 3, showSplash: false, showGlow: false }
  if (tier === 'medium') return { totalParticles: 9, waterDrops: 4, showSplash: true, showGlow: true }
  return { totalParticles: 10, waterDrops: 4, showSplash: true, showGlow: true }
}
