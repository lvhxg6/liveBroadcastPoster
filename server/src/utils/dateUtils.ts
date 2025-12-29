const DAY_OF_WEEK_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

/**
 * 将日期字符串转换为中文星期几
 * @param dateString 日期字符串，格式为 YYYY-MM-DD
 * @returns 中文星期几，如 "周一"
 */
export function getDayOfWeek(dateString: string): string {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    throw new Error(`Invalid date string: ${dateString}`);
  }
  const dayIndex = date.getDay();
  return DAY_OF_WEEK_CN[dayIndex];
}

/**
 * 格式化日期时间显示
 * @param dateString 日期字符串，格式为 YYYY-MM-DD
 * @param startTime 开始时间，格式为 HH:mm
 * @param endTime 结束时间，格式为 HH:mm
 * @returns 格式化的日期时间字符串，如 "12月21日（周日）20:30-21:30"
 */
export function formatDateTime(
  dateString: string,
  startTime: string,
  endTime: string
): string {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    throw new Error(`Invalid date string: ${dateString}`);
  }
  
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const dayOfWeek = getDayOfWeek(dateString);
  
  return `${month}月${day}日（${dayOfWeek}）${startTime}-${endTime}`;
}

/**
 * 验证日期字符串格式是否有效
 * @param dateString 日期字符串
 * @returns 是否有效
 */
export function isValidDateString(dateString: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return false;
  }
  const date = new Date(dateString);
  return !isNaN(date.getTime());
}

/**
 * 验证时间字符串格式是否有效
 * @param timeString 时间字符串，格式为 HH:mm
 * @returns 是否有效
 */
export function isValidTimeString(timeString: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(timeString)) {
    return false;
  }
  const [hours, minutes] = timeString.split(':').map(Number);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}
