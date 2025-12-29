import * as fc from 'fast-check';
import { getExportFilename } from './exportService';
import { ALL_CHANNELS, ChannelType, CHANNEL_CONFIGS } from '../config/channelConfig';

// Property 7: 导出文件命名正确性
describe('Property 7: Export File Naming', () => {
  const channelArb = fc.constantFrom(...ALL_CHANNELS);
  const timestampArb = fc.date({
    min: new Date('2020-01-01'),
    max: new Date('2030-12-31')
  }).map(d => d.toISOString().slice(0, 10));

  it('should include channel name in export filename', () => {
    fc.assert(
      fc.property(
        channelArb,
        timestampArb,
        (channel: ChannelType, timestamp: string) => {
          const filename = getExportFilename(channel, timestamp);
          const config = CHANNEL_CONFIGS[channel];
          
          // 文件名应包含渠道名称
          expect(filename).toContain(config.name);
          
          // 文件名应以 .png 结尾
          expect(filename).toMatch(/\.png$/);
          
          // 文件名应包含时间戳
          expect(filename).toContain(timestamp);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should generate unique filenames for different channels', () => {
    const timestamp = '2024-12-28';
    const filenames = ALL_CHANNELS.map(channel => getExportFilename(channel, timestamp));
    
    // 所有文件名应该不同
    const uniqueFilenames = new Set(filenames);
    expect(uniqueFilenames.size).toBe(ALL_CHANNELS.length);
  });

  it('should generate valid filename characters', () => {
    fc.assert(
      fc.property(
        channelArb,
        (channel: ChannelType) => {
          const filename = getExportFilename(channel);
          
          // 文件名不应包含非法字符
          const invalidChars = /[<>:"/\\|?*]/;
          expect(filename).not.toMatch(invalidChars);
        }
      ),
      { numRuns: 50 }
    );
  });
});
