import axios from 'axios';
import type { PosterFormData, GenerateResponse } from '../types/index';

const API_BASE = '/api/poster';

export async function generatePosters(formData: PosterFormData): Promise<GenerateResponse> {
  const data = new FormData();
  
  // 添加文本字段
  data.append('title', formData.title);
  data.append('subtitle', formData.subtitle);
  data.append('description', formData.description);
  data.append('date', formData.date);
  data.append('startTime', formData.startTime);
  data.append('endTime', formData.endTime);
  data.append('guestName', formData.guestName);
  data.append('guestTitle', formData.guestTitle);
  data.append('guestBio', formData.guestBio);
  data.append('channels', JSON.stringify(formData.selectedChannels));
  if (formData.customPrompt) {
    data.append('customPrompt', formData.customPrompt);
  }

  // 添加文件
  if (formData.guestPhoto) {
    data.append('guestPhoto', formData.guestPhoto);
  }
  if (formData.qrCode1) {
    data.append('qrCode1', formData.qrCode1);
  }
  if (formData.qrCode2) {
    data.append('qrCode2', formData.qrCode2);
  }
  if (formData.qrCode3) {
    data.append('qrCode3', formData.qrCode3);
  }

  try {
    const response = await axios.post<GenerateResponse>(`${API_BASE}/generate`, data, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      timeout: 300000 // 5分钟超时
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.response) {
        return error.response.data as GenerateResponse;
      }
      return {
        success: false,
        error: error.message || '网络错误，请重试'
      };
    }
    return {
      success: false,
      error: '未知错误'
    };
  }
}
