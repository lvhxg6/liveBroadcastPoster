import * as fc from 'fast-check';
import sharp from 'sharp';
import { channelRenderer } from './channelRenderer';
import { ALL_CHANNELS, ChannelType } from '../config/channelConfig';

// Property 6: 批量生成复用文字渲染
describe('Property 6: Batch Generation Reuses Text Rendering', () => {
  // 生成测试图片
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

  // 生成随机渠道子集
  const channelSubsetArb = fc.subarray(ALL_CHANNELS, { minLength: 1 });

  it('should produce posters with identical text areas for all channels', async () => {
    await fc.assert(
      fc.asyncProperty(
        channelSubsetArb,
        async (channels: ChannelType[]) => {
          // 创建一个有特定颜色的文字渲染结果
          const textColor = { r: 100, g: 150, b: 200 };
          const textRenderedImage = await createTestImage(1080, 1920, textColor);
          
          // 创建所有需要的二维码
          const qrCodes = {
            qrCode1: await createTestImage(300, 300, { r: 255, g: 0, b: 0 }),
            qrCode2: await createTestImage(300, 300, { r: 0, g: 255, b: 0 }),
            qrCode3: await createTestImage(300, 300, { r: 0, g: 0, b: 255 })
          };
          
          // 批量渲染
          const results = await channelRenderer.renderBatch(
            textRenderedImage,
            channels,
            qrCodes
          );
          
          // 所有渠道都应该成功
          const successfulResults = results.filter(r => r.result.success);
          expect(successfulResults.length).toBe(channels.length);
          
          if (successfulResults.length >= 2) {
            // 比较文字区域（中间部分，排除 logo 和二维码区域）
            const textAreaTop = 150;
            const textAreaHeight = 1300;
            
            const textAreas: Buffer[] = [];
            for (const { result } of successfulResults) {
              if (result.imageData) {
                const textArea = await sharp(result.imageData)
                  .extract({
                    left: 100,
                    top: textAreaTop,
                    width: 880,
                    height: textAreaHeight
                  })
                  .raw()
                  .toBuffer();
                textAreas.push(textArea);
              }
            }
            
            // 所有文字区域应该相同
            if (textAreas.length >= 2) {
              const firstArea = textAreas[0];
              for (let i = 1; i < textAreas.length; i++) {
                expect(textAreas[i].equals(firstArea)).toBe(true);
              }
            }
          }
        }
      ),
      { numRuns: 10 }
    );
  });

  it('should produce different QR code areas for different channels', async () => {
    // 创建文字渲染结果
    const textRenderedImage = await createTestImage(1080, 1920, { r: 50, g: 50, b: 50 });
    
    // 创建不同颜色的二维码
    const qrCodes = {
      qrCode1: await createTestImage(300, 300, { r: 255, g: 0, b: 0 }),   // 红色
      qrCode2: await createTestImage(300, 300, { r: 0, g: 255, b: 0 }),   // 绿色
      qrCode3: await createTestImage(300, 300, { r: 0, g: 0, b: 255 })    // 蓝色
    };
    
    // 渲染南大和滴滴渠道（使用不同的二维码）
    const results = await channelRenderer.renderBatch(
      textRenderedImage,
      ['nanjing', 'didi'],
      qrCodes
    );
    
    expect(results.length).toBe(2);
    expect(results[0].result.success).toBe(true);
    expect(results[1].result.success).toBe(true);
    
    // 提取二维码区域
    const qrAreaConfig = { left: 390, top: 1500, width: 300, height: 300 };
    
    const qrArea1 = await sharp(results[0].result.imageData!)
      .extract(qrAreaConfig)
      .raw()
      .toBuffer();
    
    const qrArea2 = await sharp(results[1].result.imageData!)
      .extract(qrAreaConfig)
      .raw()
      .toBuffer();
    
    // 二维码区域应该不同（因为使用了不同的二维码）
    expect(qrArea1.equals(qrArea2)).toBe(false);
  });

  it('should produce different logo areas for different channels', async () => {
    // 创建文字渲染结果
    const textRenderedImage = await createTestImage(1080, 1920, { r: 30, g: 30, b: 30 });
    
    const qrCodes = {
      qrCode1: await createTestImage(300, 300, { r: 255, g: 255, b: 255 }),
      qrCode2: await createTestImage(300, 300, { r: 255, g: 255, b: 255 }),
      qrCode3: await createTestImage(300, 300, { r: 255, g: 255, b: 255 })
    };
    
    // 渲染南大和滴滴渠道（使用不同的 logo 组合）
    const results = await channelRenderer.renderBatch(
      textRenderedImage,
      ['nanjing', 'didi'],
      qrCodes
    );
    
    expect(results.length).toBe(2);
    expect(results[0].result.success).toBe(true);
    expect(results[1].result.success).toBe(true);
    
    // 提取 logo 区域
    const logoAreaConfig = { left: 40, top: 40, width: 1000, height: 100 };
    
    const logoArea1 = await sharp(results[0].result.imageData!)
      .extract(logoAreaConfig)
      .raw()
      .toBuffer();
    
    const logoArea2 = await sharp(results[1].result.imageData!)
      .extract(logoAreaConfig)
      .raw()
      .toBuffer();
    
    // Logo 区域应该不同（因为使用了不同的 logo 组合）
    expect(logoArea1.equals(logoArea2)).toBe(false);
  });
});
