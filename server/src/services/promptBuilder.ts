import { ChannelType, getChannelConfig } from '../config/channelConfig';
import { formatDateTime } from '../utils/dateUtils';

export interface PosterFormData {
  title: string;
  subtitle: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  guestName: string;
  guestTitle: string;
  guestBio: string;
  customPrompt?: string;  // 自定义提示词
}

export interface PromptBuilderInput {
  formData: PosterFormData;
  channel: ChannelType;
}

/**
 * 获取默认提示词模板
 */
export function getDefaultPromptTemplate(): string {
  return `请生成一张专业的活动直播海报图片。

【重要要求】
- 所有文字必须使用简体中文，确保中文字符清晰可读，不要出现乱码
- 必须完整展示我提供的logo图片，不要修改或重新生成logo
- 必须完整展示我提供的二维码图片，保持二维码可扫描
- 必须完整展示我提供的嘉宾照片

【风格要求】
- 科技感、现代感的设计风格
- 使用蓝色、紫色渐变作为主色调
- 背景有科技感的几何图形或光效装饰
- 整体布局清晰、专业
- 海报尺寸为竖版，适合手机分享

【布局要求】
- 顶部：放置组织logo（使用我提供的logo图片）
- 中上部：活动标题和副标题（大字醒目）
- 中部：嘉宾照片和介绍信息
- 中下部：直播时间信息
- 底部：二维码（使用我提供的二维码图片）和引导文字"扫码加入活动群"

【海报内容】
- 主标题：{title}
- 副标题：{subtitle}
- 活动描述：{description}
- 嘉宾姓名：{guestName}
- 嘉宾职位：{guestTitle}
- 嘉宾介绍：{guestBio}
- 直播时间：{dateTime}
- 组织logo：{logos}`;
}

/**
 * 构建海报生成的提示词
 */
export function buildPrompt(input: PromptBuilderInput): string {
  const { formData, channel } = input;
  const channelConfig = getChannelConfig(channel);
  const dateTimeStr = formatDateTime(formData.date, formData.startTime, formData.endTime);
  const logoNames = channelConfig.logos.join('、');

  // 如果有自定义提示词，使用自定义的
  if (formData.customPrompt?.trim()) {
    return formData.customPrompt
      .replace('{title}', formData.title)
      .replace('{subtitle}', formData.subtitle || '')
      .replace('{description}', formData.description || '')
      .replace('{guestName}', formData.guestName)
      .replace('{guestTitle}', formData.guestTitle || '')
      .replace('{guestBio}', formData.guestBio || '')
      .replace('{dateTime}', dateTimeStr)
      .replace('{logos}', logoNames);
  }

  // 使用默认模板
  return getDefaultPromptTemplate()
    .replace('{title}', formData.title)
    .replace('{subtitle}', formData.subtitle || '')
    .replace('{description}', formData.description || '')
    .replace('{guestName}', formData.guestName)
    .replace('{guestTitle}', formData.guestTitle || '')
    .replace('{guestBio}', formData.guestBio || '')
    .replace('{dateTime}', dateTimeStr)
    .replace('{logos}', logoNames);
}

/**
 * 验证表单数据是否包含必要字段
 */
export function validateFormData(formData: Partial<PosterFormData>): string[] {
  const errors: string[] = [];
  
  if (!formData.title?.trim()) {
    errors.push('活动标题不能为空');
  }
  if (!formData.guestName?.trim()) {
    errors.push('嘉宾姓名不能为空');
  }
  if (!formData.date?.trim()) {
    errors.push('直播日期不能为空');
  }
  if (!formData.startTime?.trim()) {
    errors.push('开始时间不能为空');
  }
  if (!formData.endTime?.trim()) {
    errors.push('结束时间不能为空');
  }
  
  return errors;
}
