export type ChannelType = 'nanjing' | 'didi' | 'dreamfactory' | 'other';

export type QRCodeKey = 'qrCode1' | 'qrCode2' | 'qrCode3';

export interface ChannelConfig {
  id: ChannelType;
  name: string;
  logos: string[];
  qrCodeKey: QRCodeKey;
}

export const LOGO_FILES: Record<string, string> = {
  '全国AI校友联盟': 'log-全国AI校友联盟.png',
  '南大北京校友人工智能俱乐部': 'log-南大北京校友人工智能俱乐部.png',
  '梦工坊青年': 'log-梦工坊青年.png',
  '滴滴校友会': 'log-滴滴校友会.png'
};

export const CHANNEL_CONFIGS: Record<ChannelType, ChannelConfig> = {
  nanjing: {
    id: 'nanjing',
    name: '南大渠道',
    logos: ['全国AI校友联盟', '南大北京校友人工智能俱乐部'],
    qrCodeKey: 'qrCode1'
  },
  didi: {
    id: 'didi',
    name: '滴滴渠道',
    logos: ['南大北京校友人工智能俱乐部', '全国AI校友联盟', '滴滴校友会'],
    qrCodeKey: 'qrCode2'
  },
  dreamfactory: {
    id: 'dreamfactory',
    name: '梦工坊渠道',
    logos: ['南大北京校友人工智能俱乐部', '全国AI校友联盟', '梦工坊青年'],
    qrCodeKey: 'qrCode3'
  },
  other: {
    id: 'other',
    name: '其他渠道',
    logos: ['全国AI校友联盟', '南大北京校友人工智能俱乐部'],
    qrCodeKey: 'qrCode3'
  }
};

export const ALL_CHANNELS: ChannelType[] = ['nanjing', 'didi', 'dreamfactory', 'other'];

export function getLogosForChannel(channel: ChannelType): string[] {
  const config = CHANNEL_CONFIGS[channel];
  if (!config) {
    throw new Error(`Invalid channel: ${channel}`);
  }
  return [...config.logos];
}

export function getQRCodeKeyForChannel(channel: ChannelType): QRCodeKey {
  const config = CHANNEL_CONFIGS[channel];
  if (!config) {
    throw new Error(`Invalid channel: ${channel}`);
  }
  return config.qrCodeKey;
}

export function getChannelConfig(channel: ChannelType): ChannelConfig {
  const config = CHANNEL_CONFIGS[channel];
  if (!config) {
    throw new Error(`Invalid channel: ${channel}`);
  }
  return config;
}

export function isValidChannel(channel: string): channel is ChannelType {
  return ALL_CHANNELS.includes(channel as ChannelType);
}
