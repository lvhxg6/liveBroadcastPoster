import { Router, Request, Response } from 'express';
import { textRenderer, TextContent } from '../services/textRenderer';
import { templateStore } from '../services/templateStore';

const router = Router();

// POST /api/text/render - 渲染文字到结构图
router.post('/render', async (req: Request, res: Response) => {
  try {
    const { templateId, text, layout } = req.body;

    if (!templateId) {
      return res.status(400).json({
        success: false,
        error: 'Template ID is required'
      });
    }

    if (!text) {
      return res.status(400).json({
        success: false,
        error: 'Text content is required'
      });
    }

    // 验证文字内容
    const textContent: TextContent = {
      title: text.title || '',
      subtitle: text.subtitle || '',
      guestName: text.guestName || '',
      guestTitle: text.guestTitle || '',
      guestBio: text.guestBio || '',
      datetime: text.datetime || ''
    };

    // 获取结构图
    let structureImage: Buffer | null = null;
    
    if (templateId === 'default') {
      if (!templateStore.hasDefaultTemplate()) {
        return res.status(404).json({
          success: false,
          error: 'Default template not found'
        });
      }
      structureImage = templateStore.getDefaultTemplate();
    } else {
      structureImage = await templateStore.get(templateId);
    }

    if (!structureImage) {
      return res.status(404).json({
        success: false,
        error: 'Template not found'
      });
    }

    // 渲染文字
    const result = await textRenderer.render({
      structureImage,
      text: textContent,
      layout
    });

    if (result.success && result.textRenderedId) {
      res.json({
        success: true,
        textRenderedId: result.textRenderedId,
        imageUrl: `/api/text-rendered/${result.textRenderedId}`
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error || 'Failed to render text'
      });
    }
  } catch (error) {
    console.error('Error rendering text:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: (error as Error).message
    });
  }
});

// GET /api/text-rendered/:id - 获取文字渲染结果
router.get('/text-rendered/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const imageData = await textRenderer.getTextRendered(id);
    
    if (!imageData) {
      return res.status(404).json({
        success: false,
        error: 'Text rendered image not found'
      });
    }
    
    res.set('Content-Type', 'image/png');
    res.send(imageData);
  } catch (error) {
    console.error('Error getting text rendered:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get text rendered image'
    });
  }
});

export default router;
