import * as fc from 'fast-check';
import { getDayOfWeek, formatDateTime, isValidDateString, isValidTimeString } from './dateUtils';

/**
 * Feature: poster-generator
 * Property 3: 日期转星期几正确性
 * Validates: Requirements 4.5
 */
describe('Property 3: 日期转星期几正确性', () => {
  // 生成有效的日期字符串
  const validDateArbitrary = fc.date({
    min: new Date('2020-01-01'),
    max: new Date('2030-12-31')
  }).map(date => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });

  const dayOfWeekCN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  it('For any valid date string, getDayOfWeek returns the correct day of week', () => {
    fc.assert(
      fc.property(validDateArbitrary, (dateString: string) => {
        const result = getDayOfWeek(dateString);
        
        // 使用JavaScript Date对象验证
        const date = new Date(dateString);
        const expectedDayIndex = date.getDay();
        const expectedDayOfWeek = dayOfWeekCN[expectedDayIndex];
        
        expect(result).toBe(expectedDayOfWeek);
        expect(dayOfWeekCN).toContain(result);
      }),
      { numRuns: 100 }
    );
  });

  it('已知日期验证：2024-12-21 应该是周六', () => {
    expect(getDayOfWeek('2024-12-21')).toBe('周六');
  });

  it('已知日期验证：2024-12-22 应该是周日', () => {
    expect(getDayOfWeek('2024-12-22')).toBe('周日');
  });

  it('已知日期验证：2024-12-23 应该是周一', () => {
    expect(getDayOfWeek('2024-12-23')).toBe('周一');
  });

  it('无效日期应抛出错误', () => {
    expect(() => getDayOfWeek('invalid-date')).toThrow();
    expect(() => getDayOfWeek('2024-13-01')).toThrow();
    expect(() => getDayOfWeek('')).toThrow();
  });
});

describe('formatDateTime', () => {
  it('应正确格式化日期时间', () => {
    const result = formatDateTime('2024-12-21', '20:30', '21:30');
    expect(result).toBe('12月21日（周六）20:30-21:30');
  });

  it('应正确处理不同月份', () => {
    const result = formatDateTime('2024-01-15', '10:00', '11:00');
    expect(result).toBe('1月15日（周一）10:00-11:00');
  });
});

describe('isValidDateString', () => {
  it('有效日期格式应返回true', () => {
    expect(isValidDateString('2024-12-21')).toBe(true);
    expect(isValidDateString('2024-01-01')).toBe(true);
  });

  it('无效日期格式应返回false', () => {
    expect(isValidDateString('2024/12/21')).toBe(false);
    expect(isValidDateString('12-21-2024')).toBe(false);
    expect(isValidDateString('invalid')).toBe(false);
  });
});

describe('isValidTimeString', () => {
  it('有效时间格式应返回true', () => {
    expect(isValidTimeString('20:30')).toBe(true);
    expect(isValidTimeString('00:00')).toBe(true);
    expect(isValidTimeString('23:59')).toBe(true);
  });

  it('无效时间格式应返回false', () => {
    expect(isValidTimeString('25:00')).toBe(false);
    expect(isValidTimeString('20:60')).toBe(false);
    expect(isValidTimeString('2030')).toBe(false);
  });
});
