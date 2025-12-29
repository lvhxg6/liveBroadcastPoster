import * as fc from 'fast-check';
import {
  ChannelType,
  CHANNEL_CONFIGS,
  ALL_CHANNELS,
  getLogosForChannel,
  getQRCodeKeyForChannel
} from './channelConfig';

/**
 * Feature: poster-generator
 * Property 1: 渠道Logo映射正确性
 * Validates: Requirements 1.3, 1.4, 1.5, 1.6
 */
describe('Property 1: 渠道Logo映射正确性', () => {
  const channelArbitrary = fc.constantFrom(...ALL_CHANNELS);

  it('For any valid channel, getLogosForChannel returns the configured logo list', () => {
    fc.assert(
      fc.property(channelArbitrary, (channel: ChannelType) => {
        const logos = getLogosForChannel(channel);
        const expectedLogos = CHANNEL_CONFIGS[channel].logos;
        
        // 验证返回的logo列表与配置一致
        expect(logos).toEqual(expectedLogos);
        // 验证返回的是副本，不是原数组引用
        expect(logos).not.toBe(expectedLogos);
      }),
      { numRuns: 100 }
    );
  });

  it('南大渠道应返回全国AI校友联盟和南大AI俱乐部logo', () => {
    const logos = getLogosForChannel('nanjing');
    expect(logos).toContain('全国AI校友联盟');
    expect(logos).toContain('南大北京校友人工智能俱乐部');
    expect(logos.length).toBe(2);
  });

  it('滴滴渠道应返回三个logo', () => {
    const logos = getLogosForChannel('didi');
    expect(logos).toContain('南大北京校友人工智能俱乐部');
    expect(logos).toContain('全国AI校友联盟');
    expect(logos).toContain('滴滴校友会');
    expect(logos.length).toBe(3);
  });

  it('梦工坊渠道应返回三个logo', () => {
    const logos = getLogosForChannel('dreamfactory');
    expect(logos).toContain('南大北京校友人工智能俱乐部');
    expect(logos).toContain('全国AI校友联盟');
    expect(logos).toContain('梦工坊青年');
    expect(logos.length).toBe(3);
  });

  it('其他渠道应返回全国AI校友联盟和南大AI俱乐部logo', () => {
    const logos = getLogosForChannel('other');
    expect(logos).toContain('全国AI校友联盟');
    expect(logos).toContain('南大北京校友人工智能俱乐部');
    expect(logos.length).toBe(2);
  });
});

/**
 * Feature: poster-generator
 * Property 2: 渠道二维码映射正确性
 * Validates: Requirements 2.3, 2.4, 2.5
 */
describe('Property 2: 渠道二维码映射正确性', () => {
  const channelArbitrary = fc.constantFrom(...ALL_CHANNELS);

  it('For any valid channel, getQRCodeKeyForChannel returns the configured QR code key', () => {
    fc.assert(
      fc.property(channelArbitrary, (channel: ChannelType) => {
        const qrCodeKey = getQRCodeKeyForChannel(channel);
        const expectedKey = CHANNEL_CONFIGS[channel].qrCodeKey;
        
        expect(qrCodeKey).toBe(expectedKey);
      }),
      { numRuns: 100 }
    );
  });

  it('南大渠道应返回qrCode1', () => {
    expect(getQRCodeKeyForChannel('nanjing')).toBe('qrCode1');
  });

  it('滴滴渠道应返回qrCode2', () => {
    expect(getQRCodeKeyForChannel('didi')).toBe('qrCode2');
  });

  it('梦工坊渠道应返回qrCode3', () => {
    expect(getQRCodeKeyForChannel('dreamfactory')).toBe('qrCode3');
  });

  it('其他渠道应返回qrCode3', () => {
    expect(getQRCodeKeyForChannel('other')).toBe('qrCode3');
  });

  it('梦工坊和其他渠道共用qrCode3', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('dreamfactory' as ChannelType, 'other' as ChannelType),
        (channel: ChannelType) => {
          expect(getQRCodeKeyForChannel(channel)).toBe('qrCode3');
        }
      ),
      { numRuns: 100 }
    );
  });
});
