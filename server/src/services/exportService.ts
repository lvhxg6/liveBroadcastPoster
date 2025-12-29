import * as fs from 'fs';
import * as path from 'path';
import archiver from 'archiver';
import { ChannelType, CHANNEL_CONFIGS } from '../config/channelConfig';

const POSTERS_DIR = path.join(__dirname, '../../output/posters');

export interface ExportResult {
  success: boolean;
  filename?: string;
  filePath?: string;
  error?: string;
}

/**
 * 获取渠道对应的导出文件名
 */
export function getExportFilename(channel: ChannelType, timestamp?: string): string {
  const config = CHANNEL_CONFIGS[channel];
  const ts = timestamp || new Date().toISOString().slice(0, 10);
  return `海报_${config.name}_${ts}.png`;
}

/**
 * 导出单个海报
 */
export function exportPoster(posterId: string, channel: ChannelType): ExportResult {
  const sourcePath = path.join(POSTERS_DIR, `${posterId}.png`);
  
  if (!fs.existsSync(sourcePath)) {
    return {
      success: false,
      error: 'Poster not found'
    };
  }
  
  const filename = getExportFilename(channel);
  
  return {
    success: true,
    filename,
    filePath: sourcePath
  };
}

/**
 * 批量导出海报为 ZIP
 */
export async function exportPostersAsZip(
  posters: { posterId: string; channel: ChannelType }[],
  outputPath: string
): Promise<ExportResult> {
  return new Promise((resolve) => {
    const output = fs.createWriteStream(outputPath);
    const archive = archiver('zip', { zlib: { level: 9 } });
    
    output.on('close', () => {
      resolve({
        success: true,
        filename: path.basename(outputPath),
        filePath: outputPath
      });
    });
    
    archive.on('error', (err) => {
      resolve({
        success: false,
        error: err.message
      });
    });
    
    archive.pipe(output);
    
    for (const { posterId, channel } of posters) {
      const sourcePath = path.join(POSTERS_DIR, `${posterId}.png`);
      if (fs.existsSync(sourcePath)) {
        const filename = getExportFilename(channel);
        archive.file(sourcePath, { name: filename });
      }
    }
    
    archive.finalize();
  });
}
