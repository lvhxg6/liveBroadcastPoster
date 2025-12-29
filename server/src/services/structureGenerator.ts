import { GoogleGenerativeAI } from '@google/generative-ai';
import { templateStore } from './templateStore';

export type LayoutVariant = 'A' | 'B' | 'C';

export interface StructureGenerateRequest {
  guestPhoto: Buffer;
  style?: 'tech' | 'gradient';
  customPrompt?: string;
  layoutVariant?: LayoutVariant;
}

export interface StructureGenerateResponse {
  success: boolean;
  templateId?: string;
  imageData?: Buffer;
  error?: string;
}

const MAX_RETRIES = 2;
const RETRY_DELAYS = [1000, 3000];

// 不同布局变体的描述
const LAYOUT_VARIANTS: Record<LayoutVariant, string> = {
  A: `布局方案A - 经典居中布局：
- 嘉宾照片居中放置，占据画面中心约40%区域
- 照片上方是标题区域，下方是介绍区域
- 整体对称、稳重的设计风格`,
  
  B: `布局方案B - 左侧人物布局：
- 嘉宾照片放置在画面左侧，约占40%宽度
- 右侧留出大面积空间用于文字展示
- 现代、动感的不对称设计风格`,
  
  C: `布局方案C - 大图背景布局：
- 嘉宾照片作为大背景，添加半透明遮罩
- 文字区域叠加在照片上方
- 沉浸感强、视觉冲击力大的设计风格`
};

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export class StructureGenerator {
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

  /**
   * 构建结构图提示词
   */
  buildPrompt(style: string = 'tech', layoutVariant: LayoutVariant = 'A'): string {
    const styleDesc = style === 'gradient' 
      ? '使用蓝紫色渐变背景，添加柔和的光效'
      : '使用蓝紫色渐变背景，添加几何图形和科技感光效装饰';

    const layoutDesc = LAYOUT_VARIANTS[layoutVariant];

    return `生成一张科技感的活动海报结构图，要求：

${layoutDesc}

具体要求：
1. 将提供的嘉宾照片融入设计，可以添加边框或光效装饰
2. ${styleDesc}
3. 在顶部预留 logo 区域（约 120px 高度的纯色或半透明区域，不要添加任何内容）
4. 在嘉宾照片上方或旁边预留标题区域（约 200px 高度，不要添加任何文字）
5. 预留文字介绍区域（约 300px 高度，不要添加任何文字）
6. 在底部预留二维码区域（约 350px 高度，不要添加任何内容）
7. 重要：不要在图片中添加任何文字、logo或二维码，只保留占位区域
8. 海报尺寸：1080x1920 竖版
9. 整体风格要专业、现代、科技感`;
  }

  /**
   * 生成结构图
   */
  async generate(request: StructureGenerateRequest): Promise<StructureGenerateResponse> {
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
        
        if (result.success && result.imageData) {
          // 保存为模板
          const templateId = await templateStore.save(
            result.imageData,
            `结构图_${new Date().toISOString().slice(0, 10)}`
          );
          
          return {
            success: true,
            templateId,
            imageData: result.imageData
          };
        }
        
        return result;
      } catch (error) {
        lastError = error as Error;
        console.error(`Structure generation attempt ${attempt + 1} failed:`, error);
        
        if (attempt < MAX_RETRIES) {
          await sleep(RETRY_DELAYS[attempt]);
        }
      }
    }

    return {
      success: false,
      error: `Structure generation failed after ${MAX_RETRIES + 1} attempts: ${lastError?.message}`
    };
  }

  private async callGeminiAPI(request: StructureGenerateRequest): Promise<StructureGenerateResponse> {
    if (!this.genAI) {
      throw new Error('API not initialized');
    }

    const model = this.genAI.getGenerativeModel({ 
      model: 'gemini-3-pro-image-preview'
    });

    const prompt = request.customPrompt || this.buildPrompt(request.style, request.layoutVariant);

    const parts: any[] = [
      {
        inlineData: {
          mimeType: 'image/png',
          data: request.guestPhoto.toString('base64')
        }
      },
      { text: prompt }
    ];

    const result = await model.generateContent({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        responseModalities: ['image', 'text'] as any,
        temperature: 1.0
      } as any
    });

    const response = result.response;
    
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

export const structureGenerator = new StructureGenerator();
