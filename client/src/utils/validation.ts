import type { PosterFormData } from '../types/index';
import { CHANNEL_CONFIGS } from '../types/index';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// 第二步：只验证文字内容
export function validateFormData(formData: PosterFormData): ValidationResult {
  const errors: string[] = [];

  // 必填字段验证
  if (!formData.title.trim()) {
    errors.push('活动标题不能为空');
  }

  if (!formData.guestName.trim()) {
    errors.push('嘉宾姓名不能为空');
  }

  if (!formData.date) {
    errors.push('直播日期不能为空');
  }

  if (!formData.startTime) {
    errors.push('开始时间不能为空');
  }

  if (!formData.endTime) {
    errors.push('结束时间不能为空');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

// 第三步：验证渠道和二维码
export function validateChannelData(formData: PosterFormData): ValidationResult {
  const errors: string[] = [];

  // 渠道验证
  if (formData.selectedChannels.length === 0) {
    errors.push('请至少选择一个渠道');
  }

  // 二维码验证
  for (const channel of formData.selectedChannels) {
    const config = CHANNEL_CONFIGS[channel];
    const qrCodeKey = config.qrCodeKey;
    const qrCode = formData[qrCodeKey];
    
    if (!qrCode) {
      const qrCodeName = qrCodeKey === 'qrCode1' ? '群1' : qrCodeKey === 'qrCode2' ? '群2' : '群3';
      errors.push(`${config.name}需要上传${qrCodeName}二维码`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function validateImageFile(file: File): string | null {
  const maxSize = 5 * 1024 * 1024; // 5MB
  const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp'];

  if (!allowedTypes.includes(file.type)) {
    return '请上传 PNG/JPG/GIF/WebP 格式图片';
  }

  if (file.size > maxSize) {
    return '图片大小不能超过 5MB';
  }

  return null;
}
