import sharp from 'sharp';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

export interface TextContent {
  title: string;
  subtitle: string;
  guestName: string;
  guestTitle: string;
  guestBio: string;
  datetime: string;
}

export interface TextLayoutConfig {
  titleArea: { x: number; y: number; fontSize: number; color: string };
  subtitleArea: { x: number; y: number; fontSize: number; color: string };
  guestNameArea: { x: number; y: number; fontSize: number; color: string };
  guestTitleArea: { x: number; y: number; fontSize: number; color: string };
  guestBioArea: { x: number; y: number; fontSize: number; color: string; maxWidth: number };
  datetimeArea: { x: number; y: number; fontSize: number; color: string };
}

export interface TextRenderRequest {
  structureImage: Buffer;
  text: TextContent;
  layout?: TextLayoutConfig;
}

export interface TextRenderResponse {
  success: boolean;
  textRenderedId?: string;
  imageData?: Buffer;
  error?: string;
}

// 默认布局配置 (1080x1920)
export const DEFAULT_TEXT_LAYOUT: TextLayoutConfig = {
  titleArea: { x: 540, y: 180, fontSize: 48, color: '#1a1a2e' },
  subtitleArea: { x: 540, y: 240, fontSize: 26, color: '#4a4a6a' },
  guestNameArea: { x: 540, y: 1150, fontSize: 40, color: '#1a1a2e' },
  guestTitleArea: { x: 540, y: 1200, fontSize: 22, color: '#666666' },
  guestBioArea: { x: 540, y: 1260, fontSize: 18, color: '#555555', maxWidth: 900 },
  datetimeArea: { x: 540, y: 1450, fontSize: 36, color: '#1a1a2e' }
};

const TEXT_RENDERED_DIR = path.join(__dirname, '../../text-rendered');

// 确保目录存在
if (!fs.existsSync(TEXT_RENDERED_DIR)) {
  fs.mkdirSync(TEXT_RENDERED_DIR, { recursive: true });
}

/**
 * 将文字内容转换为 SVG
 */
function createTextSvg(text: TextContent, layout: TextLayoutConfig, width: number, height: number): string {
  // 处理嘉宾介绍的换行
  const bioLines = wrapText(text.guestBio, layout.guestBioArea.maxWidth, layout.guestBioArea.fontSize);
  const bioSvg = bioLines.map((line, i) => 
    `<text x="${layout.guestBioArea.x}" y="${layout.guestBioArea.y + i * (layout.guestBioArea.fontSize + 8)}" 
           font-size="${layout.guestBioArea.fontSize}" fill="${layout.guestBioArea.color}" 
           text-anchor="middle" font-family="PingFang SC, Microsoft YaHei, sans-serif">${escapeXml(line)}</text>`
  ).join('\n');

  return `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <style>
        text { font-family: "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif; }
      </style>
      
      <!-- 标题 -->
      <text x="${layout.titleArea.x}" y="${layout.titleArea.y}" 
            font-size="${layout.titleArea.fontSize}" fill="${layout.titleArea.color}" 
            text-anchor="middle" font-weight="bold">${escapeXml(text.title)}</text>
      
      <!-- 副标题 -->
      <text x="${layout.subtitleArea.x}" y="${layout.subtitleArea.y}" 
            font-size="${layout.subtitleArea.fontSize}" fill="${layout.subtitleArea.color}" 
            text-anchor="middle">${escapeXml(text.subtitle)}</text>
      
      <!-- 嘉宾姓名 -->
      <text x="${layout.guestNameArea.x}" y="${layout.guestNameArea.y}" 
            font-size="${layout.guestNameArea.fontSize}" fill="${layout.guestNameArea.color}" 
            text-anchor="middle" font-weight="bold">${escapeXml(text.guestName)}</text>
      
      <!-- 嘉宾职位 -->
      <text x="${layout.guestTitleArea.x}" y="${layout.guestTitleArea.y}" 
            font-size="${layout.guestTitleArea.fontSize}" fill="${layout.guestTitleArea.color}" 
            text-anchor="middle">${escapeXml(text.guestTitle)}</text>
      
      <!-- 嘉宾介绍 -->
      ${bioSvg}
      
      <!-- 时间 -->
      <text x="${layout.datetimeArea.x}" y="${layout.datetimeArea.y}" 
            font-size="${layout.datetimeArea.fontSize}" fill="${layout.datetimeArea.color}" 
            text-anchor="middle" font-weight="bold">${escapeXml(text.datetime)}</text>
    </svg>
  `;
}

/**
 * 文字换行处理
 */
function wrapText(text: string, maxWidth: number, fontSize: number): string[] {
  if (!text) return [];
  
  // 估算每个字符的宽度（中文字符约等于字体大小）
  const charWidth = fontSize * 0.6;
  const maxChars = Math.floor(maxWidth / charWidth);
  
  const lines: string[] = [];
  let currentLine = '';
  
  for (const char of text) {
    if (currentLine.length >= maxChars) {
      lines.push(currentLine);
      currentLine = char;
    } else {
      currentLine += char;
    }
  }
  
  if (currentLine) {
    lines.push(currentLine);
  }
  
  return lines;
}

/**
 * XML 转义
 */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export class TextRenderer {
  /**
   * 渲染文字到结构图上
   */
  async render(request: TextRenderRequest): Promise<TextRenderResponse> {
    try {
      const layout = request.layout || DEFAULT_TEXT_LAYOUT;
      
      // 获取图片尺寸
      const metadata = await sharp(request.structureImage).metadata();
      const width = metadata.width || 1080;
      const height = metadata.height || 1920;
      
      // 创建文字 SVG
      const textSvg = createTextSvg(request.text, layout, width, height);
      const textBuffer = Buffer.from(textSvg);
      
      // 合成文字到结构图
      const result = await sharp(request.structureImage)
        .composite([
          {
            input: textBuffer,
            top: 0,
            left: 0
          }
        ])
        .png()
        .toBuffer();
      
      // 保存中间结果
      const textRenderedId = crypto.randomUUID();
      const filePath = path.join(TEXT_RENDERED_DIR, `${textRenderedId}.png`);
      fs.writeFileSync(filePath, result);
      
      return {
        success: true,
        textRenderedId,
        imageData: result
      };
    } catch (error) {
      console.error('Text rendering failed:', error);
      return {
        success: false,
        error: `Text rendering failed: ${(error as Error).message}`
      };
    }
  }

  /**
   * 获取文字渲染结果
   */
  async getTextRendered(textRenderedId: string): Promise<Buffer | null> {
    const filePath = path.join(TEXT_RENDERED_DIR, `${textRenderedId}.png`);
    if (!fs.existsSync(filePath)) {
      return null;
    }
    return fs.readFileSync(filePath);
  }
}

export const textRenderer = new TextRenderer();
