import * as fc from 'fast-check';
import { buildPrompt, PosterFormData, validateFormData } from './promptBuilder';
import { ChannelType, ALL_CHANNELS } from '../config/channelConfig';

/**
 * Feature: poster-generator
 * Property 4: 提示词包含必要元素
 * Validates: Requirements 6.2, 6.5
 */
describe('Property 4: 提示词包含必要元素', () => {
  // 生成有效的表单数据（使用字母数字字符避免特殊字符问题）
  const safeStringArb = (minLen: number, maxLen: number) => 
    fc.stringOf(fc.constantFrom(...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789中文测试活动嘉宾 '.split('')), { minLength: minLen, maxLength: maxLen })
      .filter(s => s.trim().length >= minLen);

  const formDataArbitrary = fc.record({
    title: safeStringArb(1, 50),
    subtitle: safeStringArb(0, 100),
    description: safeStringArb(0, 200),
    date: fc.date({
      min: new Date('2020-01-01'),
      max: new Date('2030-12-31')
    }).map(date => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }),
    startTime: fc.integer({ min: 0, max: 23 }).chain(hour =>
      fc.integer({ min: 0, max: 59 }).map(minute =>
        `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
      )
    ),
    endTime: fc.integer({ min: 0, max: 23 }).chain(hour =>
      fc.integer({ min: 0, max: 59 }).map(minute =>
        `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
      )
    ),
    guestName: safeStringArb(1, 20),
    guestTitle: safeStringArb(0, 50),
    guestBio: safeStringArb(0, 200)
  });

  const channelArbitrary = fc.constantFrom(...ALL_CHANNELS);

  it('For any valid form data and channel, buildPrompt generates a prompt containing title, guest name, and time', () => {
    fc.assert(
      fc.property(
        formDataArbitrary,
        channelArbitrary,
        (formData: PosterFormData, channel: ChannelType) => {
          const prompt = buildPrompt({ formData, channel });
          
          // 验证提示词包含活动标题
          expect(prompt).toContain(formData.title);
          
          // 验证提示词包含嘉宾姓名
          expect(prompt).toContain(formData.guestName);
          
          // 验证提示词包含时间信息
          expect(prompt).toContain(formData.startTime);
          expect(prompt).toContain(formData.endTime);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('提示词应包含渠道对应的logo名称', () => {
    const formData: PosterFormData = {
      title: 'AIGC实战案例',
      subtitle: '一堂课讲清楚',
      description: 'AI生成小说、歌词、短剧',
      date: '2024-12-21',
      startTime: '20:30',
      endTime: '21:30',
      guestName: '黄福祥',
      guestTitle: 'CTO',
      guestBio: '创业公司联合创始人'
    };

    // 南大渠道
    const nanjingPrompt = buildPrompt({ formData, channel: 'nanjing' });
    expect(nanjingPrompt).toContain('全国AI校友联盟');
    expect(nanjingPrompt).toContain('南大北京校友人工智能俱乐部');

    // 滴滴渠道
    const didiPrompt = buildPrompt({ formData, channel: 'didi' });
    expect(didiPrompt).toContain('滴滴校友会');

    // 梦工坊渠道
    const dreamfactoryPrompt = buildPrompt({ formData, channel: 'dreamfactory' });
    expect(dreamfactoryPrompt).toContain('梦工坊青年');
  });

  it('提示词应包含格式化的日期时间', () => {
    const formData: PosterFormData = {
      title: '测试活动',
      subtitle: '',
      description: '',
      date: '2024-12-21',
      startTime: '20:30',
      endTime: '21:30',
      guestName: '测试嘉宾',
      guestTitle: '',
      guestBio: ''
    };

    const prompt = buildPrompt({ formData, channel: 'nanjing' });
    expect(prompt).toContain('12月21日');
    expect(prompt).toContain('周六');
    expect(prompt).toContain('20:30-21:30');
  });
});

describe('validateFormData', () => {
  it('完整的表单数据应无错误', () => {
    const formData: PosterFormData = {
      title: '测试活动',
      subtitle: '副标题',
      description: '描述',
      date: '2024-12-21',
      startTime: '20:30',
      endTime: '21:30',
      guestName: '测试嘉宾',
      guestTitle: '职位',
      guestBio: '介绍'
    };
    
    const errors = validateFormData(formData);
    expect(errors).toHaveLength(0);
  });

  it('缺少必填字段应返回错误', () => {
    const formData = {
      title: '',
      guestName: '',
      date: '',
      startTime: '',
      endTime: ''
    };
    
    const errors = validateFormData(formData);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors).toContain('活动标题不能为空');
    expect(errors).toContain('嘉宾姓名不能为空');
  });
});
