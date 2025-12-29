import { GoogleGenerativeAI } from '@google/generative-ai';
import * as fs from 'fs';
import * as path from 'path';

export interface GeneratePosterRequest {
  prompt: string;
  referenceImages: {
    logos: Buffer[];
    guestPhoto?: Buffer;
    qrCode?: Buffer;
  };
}

export interface GeneratePosterResponse {
  success: boolean;
  imageData?: Buffer;
  error?: string;
}

const MAX_RETRIES = 2;
const RETRY_DELAYS = [1000, 3000];

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export class ImageService {
  private genAI: GoogleGenerativeAI | null = null;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      this.genAI = new GoogleGenerativeAI(apiKey);
    }
  }

  isConfigured(): boolean {
    return this.genAI !== null;
  }

  async generatePoster(request: GeneratePosterRequest): Promise<GeneratePosterResponse> {
    if (!this.genAI) {
      return {
        success: false,
        error: 'API key not configured'
      };
    }

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const result = await this.callGeminiAPI(request);
        return result;
      } catch (error) {
        lastError = error as Error;
        console.error(`Attempt ${attempt + 1} failed:`, error);
        
        if (attempt < MAX_RETRIES) {
          await sleep(RETRY_DELAYS[attempt]);
        }
      }
    }

    return {
      success: false,
      error: `Image generation failed after ${MAX_RETRIES + 1} attempts: ${lastError?.message}`
    };
  }

  private async callGeminiAPI(request: GeneratePosterRequest): Promise<GeneratePosterResponse> {
    if (!this.genAI) {
      throw new Error('API not initialized');
    }

    const model = this.genAI.getGenerativeModel({ 
      model: 'gemini-3-pro-image-preview'
    });

    // 构建内容部分
    const parts: any[] = [];

    // 添加logo图片
    for (const logo of request.referenceImages.logos) {
      parts.push({
        inlineData: {
          mimeType: 'image/png',
          data: logo.toString('base64')
        }
      });
    }

    // 添加嘉宾照片
    if (request.referenceImages.guestPhoto) {
      parts.push({
        inlineData: {
          mimeType: 'image/png',
          data: request.referenceImages.guestPhoto.toString('base64')
        }
      });
    }

    // 添加二维码
    if (request.referenceImages.qrCode) {
      parts.push({
        inlineData: {
          mimeType: 'image/png',
          data: request.referenceImages.qrCode.toString('base64')
        }
      });
    }

    // 添加提示词
    parts.push({ text: request.prompt });

    const result = await model.generateContent({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        responseModalities: ['image', 'text'] as any,
        temperature: 1.0
      } as any
    });

    const response = result.response;
    
    // 查找图片数据
    for (const candidate of response.candidates || []) {
      for (const part of candidate.content?.parts || []) {
        if ((part as any).inlineData) {
          const imageData = Buffer.from((part as any).inlineData.data, 'base64');
          return {
            success: true,
            imageData
          };
        }
      }
    }

    return {
      success: false,
      error: 'No image generated in response'
    };
  }
}

// 加载内置logo文件
export function loadLogoFile(logoName: string): Buffer {
  const logoFiles: Record<string, string> = {
    '全国AI校友联盟': 'log-全国AI校友联盟.png',
    '南大北京校友人工智能俱乐部': 'log-南大北京校友人工智能俱乐部.png',
    '梦工坊青年': 'log-梦工坊青年.png',
    '滴滴校友会': 'log-滴滴校友会.png'
  };

  const filename = logoFiles[logoName];
  if (!filename) {
    throw new Error(`Unknown logo: ${logoName}`);
  }

  const logoPath = path.join(__dirname, '../../public/logos', filename);
  return fs.readFileSync(logoPath);
}

export const imageService = new ImageService();
