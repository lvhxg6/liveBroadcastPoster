export type ChannelType = 'nanjing' | 'didi' | 'dreamfactory' | 'other';

export interface PosterFormData {
  title: string;
  subtitle: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  guestName: string;
  guestTitle: string;
  guestBio: string;
  guestPhoto: File | null;
  qrCode1: File | null;
  qrCode2: File | null;
  qrCode3: File | null;
  selectedChannels: ChannelType[];
  customPrompt: string;  // 自定义提示词
}

// V2 三步架构类型
export interface Template {
  id: string;
  name: string;
  filename: string;
  createdAt: string;
}

export interface TextContent {
  title: string;
  subtitle: string;
  guestName: string;
  guestTitle: string;
  guestBio: string;
  datetime: string;
}

export interface ThreeStepState {
  // 第一步：结构图
  templateId: string | null;
  structureImageUrl: string | null;
  isGeneratingStructure: boolean;
  
  // 第二步：文字渲染
  textRenderedId: string | null;
  textRenderedImageUrl: string | null;
  isRenderingText: boolean;
  
  // 第三步：渠道素材
  finalPosters: PosterResult[];
  isRenderingChannel: boolean;
  
  // 当前步骤
  currentStep: 1 | 2 | 3;
}

export interface ChannelConfig {
  id: ChannelType;
  name: string;
  logos: string[];
  qrCodeKey: 'qrCode1' | 'qrCode2' | 'qrCode3';
}

export interface PosterResult {
  channel: string;
  channelName: string;
  imageUrl: string;
  filename?: string;
  posterId?: string;
}

export interface GenerateResponse {
  success: boolean;
  posters?: PosterResult[];
  error?: string;
  details?: string[];
}

// V2 API 响应类型
export interface StructureGenerateResponse {
  success: boolean;
  templateId?: string;
  imageUrl?: string;
  error?: string;
}

export interface TextRenderResponse {
  success: boolean;
  textRenderedId?: string;
  imageUrl?: string;
  error?: string;
}

export interface ChannelRenderResponse {
  success: boolean;
  posters?: PosterResult[];
  error?: string;
  errors?: string[];
}

export interface TemplateListResponse {
  success: boolean;
  templates?: Template[];
  hasDefault?: boolean;
  error?: string;
}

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


export const DEFAULT_PROMPT_TEMPLATE = `请生成一张专业的活动直播海报图片。

【重要要求】
- 所有文字必须使用简体中文，确保中文字符清晰可读，不要出现乱码
- 必须完整展示我提供的logo图片，不要修改或重新生成logo
- 必须完整展示我提供的二维码图片，保持二维码可扫描
- 必须完整展示我提供的嘉宾照片

【风格要求】
- 科技感、现代感的设计风格
- 使用蓝色、紫色渐变作为主色调
- 背景有科技感的几何图形或光效装饰
- 整体布局清晰、专业
- 海报尺寸为竖版，适合手机分享

【布局要求】
- 顶部：放置组织logo（使用我提供的logo图片）
- 中上部：活动标题和副标题（大字醒目）
- 中部：嘉宾照片和介绍信息
- 中下部：直播时间信息
- 底部：二维码（使用我提供的二维码图片）和引导文字"扫码加入活动群"

【海报内容】
- 主标题：{title}
- 副标题：{subtitle}
- 活动描述：{description}
- 嘉宾姓名：{guestName}
- 嘉宾职位：{guestTitle}
- 嘉宾介绍：{guestBio}
- 直播时间：{dateTime}
- 组织logo：{logos}`;
