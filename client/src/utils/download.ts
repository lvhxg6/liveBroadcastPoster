import type { PosterResult } from '../types/index';

export async function downloadPoster(poster: PosterResult): Promise<void> {
  try {
    const response = await fetch(poster.imageUrl);
    const blob = await response.blob();
    
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = poster.filename || `poster_${poster.channel}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Download failed:', error);
    throw new Error('下载失败，请重试');
  }
}

export async function downloadAllPosters(posters: PosterResult[]): Promise<void> {
  for (const poster of posters) {
    await downloadPoster(poster);
    // 添加小延迟避免浏览器阻止多个下载
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}
