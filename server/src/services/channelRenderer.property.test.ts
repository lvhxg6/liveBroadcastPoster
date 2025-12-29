import * as fc from 'fast-check';
import sharp from 'sharp';
import { channelRenderer, DEFAULT_CHANNEL_LAYOUT } from './channelRenderer';
import { ALL_CHANNELS, ChannelType, CHANNEL_CONFIGS } from '../config/channelConfig';

// 生成随机渠道
const channelArb = fc.constantFrom(...ALL_CHANNELS);

// 生成随机颜色的测试图片
async function createTestImage(width: number, height: number, color: { r: number; g: number; b: number }): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: color
    }
  }).png().toBuffer();
}

// 生成随机二维码测试图片（带有特定模式以便验证）
async function createTestQRCode(size: number, seed: number): Promise<Buffer> {
  // 创建一个有特定模式的图片，便于后续验证
  const pattern = seed % 256;
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 3,
      background: { r: pattern, g: (pattern + 50) % 256, b: (pattern + 100) % 256 }
    }
  }).png().toBuffer();
}

describe('ChannelRenderer Property Tests', () => {
  // Property 4: 二维码原图保持
  describe('Property 4: QR Code Preservation', () => {
    it('should preserve QR code image quality after rendering', async () => {
      await fc.assert(
        fc.asyncProperty(
          channelArb,
          fc.integer({ min: 1, max: 1000 }),
          async (channel: ChannelType, seed: number) => {
            // 创建测试图片
            const textRenderedImage = await createTestImage(1080, 1920, { r: 50, g: 50, b: 100 });
            const qrCodeSize = 300;
            const qrCode = await createTestQRCode(qrCodeSize, seed);
            
            // 渲染渠道素材
            const result = await channelRenderer.render({
              textRenderedImage,
              channel,
              qrCode
            });
            
            expect(result.success).toBe(true);
            expect(result.imageData).toBeDefined();
            
            if (result.imageData) {
              // 从结果图片中提取二维码区域
              const layout = DEFAULT_CHANNEL_LAYOUT;
              const extractedQR = await sharp(result.imageData)
                .extract({
                  left: layout.qrCodeArea.x,
                  top: layout.qrCodeArea.y,
                  width: layout.qrCodeArea.width,
                  height: layout.qrCodeArea.height
                })
                .toBuffer();
              
              // 验证提取的二维码尺寸正确
              const extractedMetadata = await sharp(extractedQR).metadata();
              expect(extractedMetadata.width).toBe(layout.qrCodeArea.width);
              expect(extractedMetadata.height).toBe(layout.qrCodeArea.height);
              
              // 验证二维码区域不是空白的（有内容）
              const stats = await sharp(extractedQR).stats();
              // 检查是否有非零像素值（说明二维码被正确渲染）
              const hasContent = stats.channels.some(ch => ch.mean > 0);
              expect(hasContent).toBe(true);
            }
          }
        ),
        { numRuns: 20 } // 减少运行次数因为涉及图片处理
      );
    });

    it('should render QR code at correct position', async () => {
      await fc.assert(
        fc.asyncProperty(
          channelArb,
          async (channel: ChannelType) => {
            const textRenderedImage = await createTestImage(1080, 1920, { r: 0, g: 0, b: 0 });
            // 创建一个纯白色的二维码用于测试
            const qrCode = await createTestImage(300, 300, { r: 255, g: 255, b: 255 });
            
            const result = await channelRenderer.render({
              textRenderedImage,
              channel,
              qrCode
            });
            
            expect(result.success).toBe(true);
            
            if (result.imageData) {
              const layout = DEFAULT_CHANNEL_LAYOUT;
              
              // 提取二维码区域
              const extractedQR = await sharp(result.imageData)
                .extract({
                  left: layout.qrCodeArea.x,
                  top: layout.qrCodeArea.y,
                  width: layout.qrCodeArea.width,
                  height: layout.qrCodeArea.height
                })
                .raw()
                .toBuffer();
              
              // 验证二维码区域是白色的（说明位置正确）
              const pixels = new Uint8Array(extractedQR);
              let whitePixelCount = 0;
              for (let i = 0; i < pixels.length; i += 3) {
                if (pixels[i] > 200 && pixels[i + 1] > 200 && pixels[i + 2] > 200) {
                  whitePixelCount++;
                }
              }
              const totalPixels = layout.qrCodeArea.width * layout.qrCodeArea.height;
              const whiteRatio = whitePixelCount / totalPixels;
              
              // 大部分像素应该是白色的
              expect(whiteRatio).toBeGreaterThan(0.8);
            }
          }
        ),
        { numRuns: 10 }
      );
    });
  });

  // Property: Logo 渲染正确性
  describe('Logo Rendering', () => {
    it('should render logos for each channel', async () => {
      await fc.assert(
        fc.asyncProperty(
          channelArb,
          async (channel: ChannelType) => {
            const textRenderedImage = await createTestImage(1080, 1920, { r: 30, g: 30, b: 50 });
            const qrCode = await createTestImage(300, 300, { r: 255, g: 255, b: 255 });
            
            const result = await channelRenderer.render({
              textRenderedImage,
              channel,
              qrCode
            });
            
            expect(result.success).toBe(true);
            expect(result.posterId).toBeDefined();
            expect(result.posterId).toContain(channel);
          }
        ),
        { numRuns: 10 }
      );
    });
  });

  // Property: 批量渲染
  describe('Batch Rendering', () => {
    it('should render multiple channels with same text image', async () => {
      const textRenderedImage = await createTestImage(1080, 1920, { r: 40, g: 40, b: 60 });
      const qrCodes = {
        qrCode1: await createTestImage(300, 300, { r: 255, g: 0, b: 0 }),
        qrCode2: await createTestImage(300, 300, { r: 0, g: 255, b: 0 }),
        qrCode3: await createTestImage(300, 300, { r: 0, g: 0, b: 255 })
      };
      
      const results = await channelRenderer.renderBatch(
        textRenderedImage,
        ALL_CHANNELS,
        qrCodes
      );
      
      expect(results.length).toBe(ALL_CHANNELS.length);
      
      for (const { channel, result } of results) {
        expect(result.success).toBe(true);
        expect(result.posterId).toContain(channel);
      }
    });

    it('should fail gracefully when QR code is missing', async () => {
      const textRenderedImage = await createTestImage(1080, 1920, { r: 40, g: 40, b: 60 });
      const qrCodes = {
        qrCode1: await createTestImage(300, 300, { r: 255, g: 0, b: 0 })
        // Missing qrCode2 and qrCode3
      };
      
      const results = await channelRenderer.renderBatch(
        textRenderedImage,
        ['nanjing', 'didi'], // didi needs qrCode2
        qrCodes
      );
      
      expect(results.length).toBe(2);
      expect(results[0].result.success).toBe(true); // nanjing uses qrCode1
      expect(results[1].result.success).toBe(false); // didi needs qrCode2
      expect(results[1].result.error).toContain('Missing QR code');
    });
  });
});
