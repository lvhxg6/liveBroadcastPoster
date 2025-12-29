import { Router, Request, Response } from 'express';
import multer from 'multer';
import { channelRenderer } from '../services/channelRenderer';
import { textRenderer } from '../services/textRenderer';
import { ChannelType, isValidChannel, CHANNEL_CONFIGS } from '../config/channelConfig';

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

// POST /api/channel/render - 渲染渠道素材
router.post(
  '/render',
  upload.fields([
    { name: 'qrCode1', maxCount: 1 },
    { name: 'qrCode2', maxCount: 1 },
    { name: 'qrCode3', maxCount: 1 }
  ]),
  async (req: Request, res: Response) => {
    try {
      const { textRenderedId } = req.body;

      if (!textRenderedId) {
        return res.status(400).json({
          success: false,
          error: 'Text rendered ID is required'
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

      // 获取文字渲染结果
      const textRenderedImage = await textRenderer.getTextRendered(textRenderedId);
      if (!textRenderedImage) {
        return res.status(404).json({
          success: false,
          error: 'Text rendered image not found'
        });
      }

      // 获取上传的二维码
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const qrCodes: Record<string, Buffer> = {};
      
      if (files?.qrCode1?.[0]?.buffer) {
        qrCodes.qrCode1 = files.qrCode1[0].buffer;
      }
      if (files?.qrCode2?.[0]?.buffer) {
        qrCodes.qrCode2 = files.qrCode2[0].buffer;
      }
      if (files?.qrCode3?.[0]?.buffer) {
        qrCodes.qrCode3 = files.qrCode3[0].buffer;
      }

      // 检查所需的二维码是否都已上传
      const requiredQRCodes = new Set<string>();
      for (const channel of channels) {
        requiredQRCodes.add(CHANNEL_CONFIGS[channel].qrCodeKey);
      }
      
      const missingQRCodes: string[] = [];
      for (const qrKey of requiredQRCodes) {
        if (!qrCodes[qrKey]) {
          missingQRCodes.push(qrKey);
        }
      }
      
      if (missingQRCodes.length > 0) {
        return res.status(400).json({
          success: false,
          error: `Missing QR codes: ${missingQRCodes.join(', ')}`
        });
      }

      // 批量渲染
      const results = await channelRenderer.renderBatch(
        textRenderedImage,
        channels,
        qrCodes
      );

      const posters = results
        .filter(r => r.result.success)
        .map(r => ({
          channel: r.channel,
          channelName: CHANNEL_CONFIGS[r.channel].name,
          imageUrl: `/api/poster/download/${r.result.posterId}.png`,
          posterId: r.result.posterId
        }));

      const errors = results
        .filter(r => !r.result.success)
        .map(r => `${r.channel}: ${r.result.error}`);

      if (posters.length === 0) {
        return res.status(500).json({
          success: false,
          error: 'Failed to generate any posters',
          details: errors
        });
      }

      res.json({
        success: true,
        posters,
        errors: errors.length > 0 ? errors : undefined
      });
    } catch (error) {
      console.error('Error rendering channel:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        details: (error as Error).message
      });
    }
  }
);

// GET /api/poster/download/:filename - 下载海报
router.get('/poster/download/:filename', (req: Request, res: Response) => {
  try {
    const { filename } = req.params;
    const posterId = filename.replace('.png', '');
    
    const posterData = channelRenderer.getPoster(posterId);
    if (!posterData) {
      return res.status(404).json({
        success: false,
        error: 'Poster not found'
      });
    }
    
    res.set('Content-Type', 'image/png');
    res.set('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(posterData);
  } catch (error) {
    console.error('Error downloading poster:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to download poster'
    });
  }
});

export default router;
