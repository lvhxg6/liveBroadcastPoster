import axios from 'axios';
import type {
  StructureGenerateResponse,
  TextRenderResponse,
  ChannelRenderResponse,
  TemplateListResponse,
  TextContent,
  ChannelType
} from '../types/index';

const API_BASE = '/api';

// 批量生成结构图响应类型
export interface BatchGenerateResponse {
  success: boolean;
  templates?: Array<{ templateId: string; imageUrl: string; layoutVariant: string }>;
  totalRequested?: number;
  totalGenerated?: number;
  errors?: string[];
  error?: string;
}

// 第一步：生成结构图
export async function generateStructure(
  guestPhoto: File,
  style?: string,
  customPrompt?: string
): Promise<StructureGenerateResponse> {
  const data = new FormData();
  data.append('guestPhoto', guestPhoto);
  if (style) data.append('style', style);
  if (customPrompt) data.append('customPrompt', customPrompt);

  try {
    const response = await axios.post<StructureGenerateResponse>(
      `${API_BASE}/structure/generate`,
      data,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 300000
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return error.response.data as StructureGenerateResponse;
    }
    return { success: false, error: '网络错误，请重试' };
  }
}

// 第一步：批量生成结构图（3张）
export async function generateStructureBatch(
  guestPhoto: File,
  style?: string,
  customPrompt?: string,
  count: number = 3
): Promise<BatchGenerateResponse> {
  const data = new FormData();
  data.append('guestPhoto', guestPhoto);
  data.append('count', count.toString());
  if (style) data.append('style', style);
  if (customPrompt) data.append('customPrompt', customPrompt);

  try {
    const response = await axios.post<BatchGenerateResponse>(
      `${API_BASE}/structure/generate-batch`,
      data,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 600000 // 10分钟超时，因为要生成多张
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return error.response.data as BatchGenerateResponse;
    }
    return { success: false, error: '网络错误，请重试' };
  }
}

// 第二步：渲染文字
export async function renderText(
  templateId: string,
  text: TextContent
): Promise<TextRenderResponse> {
  try {
    const response = await axios.post<TextRenderResponse>(
      `${API_BASE}/text/render`,
      { templateId, text },
      { timeout: 60000 }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return error.response.data as TextRenderResponse;
    }
    return { success: false, error: '网络错误，请重试' };
  }
}

// 第三步：渲染渠道素材
export async function renderChannel(
  textRenderedId: string,
  channels: ChannelType[],
  qrCodes: { qrCode1?: File; qrCode2?: File; qrCode3?: File }
): Promise<ChannelRenderResponse> {
  const data = new FormData();
  data.append('textRenderedId', textRenderedId);
  data.append('channels', JSON.stringify(channels));
  
  if (qrCodes.qrCode1) data.append('qrCode1', qrCodes.qrCode1);
  if (qrCodes.qrCode2) data.append('qrCode2', qrCodes.qrCode2);
  if (qrCodes.qrCode3) data.append('qrCode3', qrCodes.qrCode3);

  try {
    const response = await axios.post<ChannelRenderResponse>(
      `${API_BASE}/channel/render`,
      data,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return error.response.data as ChannelRenderResponse;
    }
    return { success: false, error: '网络错误，请重试' };
  }
}

// 获取模板列表
export async function getTemplates(): Promise<TemplateListResponse> {
  try {
    const response = await axios.get<TemplateListResponse>(`${API_BASE}/templates`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return error.response.data as TemplateListResponse;
    }
    return { success: false, error: '获取模板列表失败' };
  }
}

// 删除模板
export async function deleteTemplate(templateId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await axios.delete(`${API_BASE}/template/${templateId}`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return error.response.data;
    }
    return { success: false, error: '删除模板失败' };
  }
}

// 获取模板图片 URL
export function getTemplateImageUrl(templateId: string): string {
  return `${API_BASE}/template/${templateId}`;
}

// 获取文字渲染结果图片 URL
export function getTextRenderedImageUrl(textRenderedId: string): string {
  return `${API_BASE}/text-rendered/${textRenderedId}`;
}
