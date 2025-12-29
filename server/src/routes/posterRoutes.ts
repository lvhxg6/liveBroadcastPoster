import { Router, Request, Response } from 'express';
import multer from 'multer';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { ChannelType, isValidChannel, getLogosForChannel, getQRCodeKeyForChannel } from '../config/channelConfig';
import { buildPrompt, PosterFormData, validateFormData } from '../services/promptBuilder';
import { imageService, loadLogoFile } from '../services/imageService';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

const router = Router();

// 确保输出目录存在
const outputDir = path.join(__dirname, '../../output');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

interface PosterResult {
  channel: string;
  channelName: string;
  imageUrl: string;
  filename: string;
}

router.post(
  '/generate',
  upload.fields([
    { name: 'guestPhoto', maxCount: 1 },
    { name: 'qrCode1', maxCount: 1 },
    { name: 'qrCode2', maxCount: 1 },
    { name: 'qrCode3', maxCount: 1 }
  ]),
  async (req: Request, res: Response) => {
    try {
      // 检查API配置
      if (!imageService.isConfigured()) {
        return res.status(500).json({
          success: false,
          error: 'API key not configured'
        });
      }

      // 解析表单数据
      const formData: PosterFormData = {
        title: req.body.title || '',
        subtitle: req.body.subtitle || '',
        description: req.body.description || '',
        date: req.body.date || '',
        startTime: req.body.startTime || '',
        endTime: req.body.endTime || '',
        guestName: req.body.guestName || '',
        guestTitle: req.body.guestTitle || '',
        guestBio: req.body.guestBio || '',
        customPrompt: req.body.customPrompt || ''
      };

      // 验证表单数据
      const validationErrors = validateFormData(formData);
      if (validationErrors.length > 0) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: validationErrors
        });
      }

      // 解析渠道列表
      let channels: ChannelType[] = [];
      try {
        const channelsParam = req.body.channels;
        if (typeof channelsParam === 'string') {
          channels = JSON.parse(channelsParam);
        } else if (Array.isArray(channelsParam)) {
          channels = channelsParam;
        }
      } catch {
        return res.status(400).json({
          success: false,
          error: 'Invalid channels format'
        });
      }

      if (channels.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'At least one channel must be selected'
        });
      }

      // 验证渠道
      for (const channel of channels) {
        if (!isValidChannel(channel)) {
          return res.status(400).json({
            success: false,
            error: `Invalid channel: ${channel}`
          });
        }
      }

      // 获取上传的文件
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const guestPhoto = files?.guestPhoto?.[0]?.buffer;
      const qrCodes: Record<string, Buffer | undefined> = {
        qrCode1: files?.qrCode1?.[0]?.buffer,
        qrCode2: files?.qrCode2?.[0]?.buffer,
        qrCode3: files?.qrCode3?.[0]?.buffer
      };

      // 为每个渠道生成海报
      const results: PosterResult[] = [];
      const errors: string[] = [];

      for (const channel of channels) {
        const qrCodeKey = getQRCodeKeyForChannel(channel);
        const qrCode = qrCodes[qrCodeKey];

        if (!qrCode) {
          errors.push(`Missing QR code for channel ${channel} (${qrCodeKey})`);
          continue;
        }

        // 加载logo文件
        const logoNames = getLogosForChannel(channel);
        let logos: Buffer[];
        try {
          logos = logoNames.map(name => loadLogoFile(name));
        } catch (error) {
          errors.push(`Failed to load logos for channel ${channel}: ${(error as Error).message}`);
          continue;
        }

        // 构建提示词
        const prompt = buildPrompt({ formData, channel });

        // 调用图像生成服务
        const response = await imageService.generatePoster({
          prompt,
          referenceImages: {
            logos,
            guestPhoto,
            qrCode
          }
        });

        if (response.success && response.imageData) {
          // 保存图片
          const filename = `poster_${channel}_${uuidv4()}.png`;
          const filePath = path.join(outputDir, filename);
          fs.writeFileSync(filePath, response.imageData);

          results.push({
            channel,
            channelName: getChannelName(channel),
            imageUrl: `/api/poster/download/${filename}`,
            filename
          });
        } else {
          errors.push(`Failed to generate poster for channel ${channel}: ${response.error}`);
        }
      }

      if (results.length === 0) {
        return res.status(500).json({
          success: false,
          error: 'Failed to generate any posters',
          details: errors
        });
      }

      res.json({
        success: true,
        posters: results,
        errors: errors.length > 0 ? errors : undefined
      });
    } catch (error) {
      console.error('Error generating poster:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        details: (error as Error).message
      });
    }
  }
);

function getChannelName(channel: ChannelType): string {
  const names: Record<ChannelType, string> = {
    nanjing: '南大渠道',
    didi: '滴滴渠道',
    dreamfactory: '梦工坊渠道',
    other: '其他渠道'
  };
  return names[channel];
}

export default router;
