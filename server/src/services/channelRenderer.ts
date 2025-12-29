import sharp from 'sharp';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { ChannelType, CHANNEL_CONFIGS, LOGO_FILES } from '../config/channelConfig';

export interface ChannelLayoutConfig {
  logoArea: { x: number; y: number; width: number; height: number };
  qrCodeArea: { x: number; y: number; width: number; height: number };
  qrCodeHintArea: { x: number; y: number; fontSize: number; color: string };
}

export interface ChannelRenderRequest {
  textRenderedImage: Buffer;
  channel: ChannelType;
  qrCode: Buffer;
  layout?: ChannelLayoutConfig;
}

export interface ChannelRenderResponse {
  success: boolean;
  posterId?: string;
  imageData?: Buffer;
  error?: string;
}

// 默认布局配置 (1080x1920)
export const DEFAULT_CHANNEL_LAYOUT: ChannelLayoutConfig = {
  logoArea: { x: 40, y: 40, width: 1000, height: 100 },
  qrCodeArea: { x: 390, y: 1500, width: 300, height: 300 },
  qrCodeHintArea: { x: 540, y: 1820, fontSize: 20, color: '#B0B0B0' }
};

const POSTERS_DIR = path.join(__dirname, '../../output/posters');
const LOGOS_DIR = path.join(__dirname, '../../public/logos');

// 确保目录存在
if (!fs.existsSync(POSTERS_DIR)) {
  fs.mkdirSync(POSTERS_DIR, { recursive: true });
}

/**
 * 加载渠道的所有 logo 并水平排列合成
 */
async function loadAndCompositeLogos(
  channel: ChannelType,
  layout: ChannelLayoutConfig
): Promise<Buffer> {
  const config = CHANNEL_CONFIGS[channel];
  const logoNames = config.logos;
  
  // 加载所有 logo
  const logoBuffers: Buffer[] = [];
  for (const logoName of logoNames) {
    const logoFile = LOGO_FILES[logoName];
    if (logoFile) {
      const logoPath = path.join(LOGOS_DIR, logoFile);
      if (fs.existsSync(logoPath)) {
        logoBuffers.push(fs.readFileSync(logoPath));
      }
    }
  }
  
  if (logoBuffers.length === 0) {
    throw new Error(`No logos found for channel: ${channel}`);
  }
  
  // 计算每个 logo 的目标尺寸
  const logoHeight = layout.logoArea.height;
  const totalWidth = layout.logoArea.width;
  const logoWidth = Math.floor(totalWidth / logoBuffers.length) - 10; // 留间距
  
  // 调整每个 logo 尺寸
  const resizedLogos: { buffer: Buffer; width: number }[] = [];
  for (const logoBuffer of logoBuffers) {
    const resized = await sharp(logoBuffer)
      .resize({ height: logoHeight, fit: 'inside' })
      .toBuffer();
    const metadata = await sharp(resized).metadata();
    resizedLogos.push({ buffer: resized, width: metadata.width || logoWidth });
  }
  
  // 计算总宽度和起始位置（居中）
  const actualTotalWidth = resizedLogos.reduce((sum, l) => sum + l.width + 10, -10);
  
  // 创建透明背景画布
  const canvas = sharp({
    create: {
      width: actualTotalWidth,
      height: logoHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  });
  
  // 合成所有 logo
  const composites: sharp.OverlayOptions[] = [];
  let currentX = 0;
  for (const logo of resizedLogos) {
    composites.push({
      input: logo.buffer,
      left: currentX,
      top: 0
    });
    currentX += logo.width + 10;
  }
  
  return canvas.composite(composites).png().toBuffer();
}

/**
 * 创建二维码提示文字 SVG
 */
function createQRCodeHintSvg(channel: ChannelType, layout: ChannelLayoutConfig): string {
  const config = CHANNEL_CONFIGS[channel];
  const hintText = `扫码加入${config.name.replace('渠道', '')}群`;
  
  return `
    <svg width="300" height="40" xmlns="http://www.w3.org/2000/svg">
      <text x="150" y="25" 
            font-size="${layout.qrCodeHintArea.fontSize}" 
            fill="${layout.qrCodeHintArea.color}" 
            text-anchor="middle" 
            font-family="PingFang SC, Microsoft YaHei, sans-serif">
        ${hintText}
      </text>
    </svg>
  `;
}

export class ChannelRenderer {
  /**
   * 渲染渠道素材（logo + 二维码）到文字渲染结果上
   */
  async render(request: ChannelRenderRequest): Promise<ChannelRenderResponse> {
    try {
      const layout = request.layout || DEFAULT_CHANNEL_LAYOUT;
      
      // 获取图片尺寸
      const metadata = await sharp(request.textRenderedImage).metadata();
      const width = metadata.width || 1080;
      const height = metadata.height || 1920;
      
      // 1. 加载并合成 logos
      const logosComposite = await loadAndCompositeLogos(request.channel, layout);
      const logosMetadata = await sharp(logosComposite).metadata();
      const logosWidth = logosMetadata.width || layout.logoArea.width;
      
      // 计算 logo 居中位置
      const logoX = Math.floor((width - logosWidth) / 2);
      
      // 2. 调整二维码尺寸（保持原图质量）
      const qrCodeResized = await sharp(request.qrCode)
        .resize(layout.qrCodeArea.width, layout.qrCodeArea.height, { fit: 'contain' })
        .png()
        .toBuffer();
      
      // 3. 创建二维码提示文字
      const hintSvg = createQRCodeHintSvg(request.channel, layout);
      const hintBuffer = Buffer.from(hintSvg);
      
      // 4. 合成所有元素
      const result = await sharp(request.textRenderedImage)
        .composite([
          // Logo 区域
          {
            input: logosComposite,
            left: logoX,
            top: layout.logoArea.y
          },
          // 二维码
          {
            input: qrCodeResized,
            left: layout.qrCodeArea.x,
            top: layout.qrCodeArea.y
          },
          // 二维码提示文字
          {
            input: hintBuffer,
            left: layout.qrCodeHintArea.x - 150, // 居中
            top: layout.qrCodeHintArea.y - 25
          }
        ])
        .png()
        .toBuffer();
      
      // 保存海报
      const posterId = `${request.channel}_${crypto.randomUUID()}`;
      const filePath = path.join(POSTERS_DIR, `${posterId}.png`);
      fs.writeFileSync(filePath, result);
      
      return {
        success: true,
        posterId,
        imageData: result
      };
    } catch (error) {
      console.error('Channel rendering failed:', error);
      return {
        success: false,
        error: `Channel rendering failed: ${(error as Error).message}`
      };
    }
  }

  /**
   * 批量渲染多个渠道
   */
  async renderBatch(
    textRenderedImage: Buffer,
    channels: ChannelType[],
    qrCodes: Record<string, Buffer>,
    layout?: ChannelLayoutConfig
  ): Promise<{ channel: ChannelType; result: ChannelRenderResponse }[]> {
    const results: { channel: ChannelType; result: ChannelRenderResponse }[] = [];
    
    for (const channel of channels) {
      const config = CHANNEL_CONFIGS[channel];
      const qrCode = qrCodes[config.qrCodeKey];
      
      if (!qrCode) {
        results.push({
          channel,
          result: {
            success: false,
            error: `Missing QR code for channel: ${channel} (requires ${config.qrCodeKey})`
          }
        });
        continue;
      }
      
      const result = await this.render({
        textRenderedImage,
        channel,
        qrCode,
        layout
      });
      
      results.push({ channel, result });
    }
    
    return results;
  }

  /**
   * 获取海报
   */
  getPoster(posterId: string): Buffer | null {
    const filePath = path.join(POSTERS_DIR, `${posterId}.png`);
    if (!fs.existsSync(filePath)) {
      return null;
    }
    return fs.readFileSync(filePath);
  }

  /**
   * 获取海报文件路径
   */
  getPosterPath(posterId: string): string | null {
    const filePath = path.join(POSTERS_DIR, `${posterId}.png`);
    if (!fs.existsSync(filePath)) {
      return null;
    }
    return filePath;
  }
}

export const channelRenderer = new ChannelRenderer();
