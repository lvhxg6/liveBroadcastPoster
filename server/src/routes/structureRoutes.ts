import { Router, Request, Response } from 'express';
import multer from 'multer';
import { structureGenerator, LayoutVariant } from '../services/structureGenerator';
import { templateStore } from '../services/templateStore';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

const router = Router();

// 布局变体列表
const LAYOUT_VARIANTS: LayoutVariant[] = ['A', 'B', 'C'];

// POST /api/structure/generate - 生成结构图
router.post(
  '/generate',
  upload.single('guestPhoto'),
  async (req: Request, res: Response) => {
    try {
      if (!structureGenerator.isConfigured()) {
        return res.status(500).json({
          success: false,
          error: 'API key not configured'
        });
      }

      const guestPhoto = req.file?.buffer;
      if (!guestPhoto) {
        return res.status(400).json({
          success: false,
          error: 'Guest photo is required'
        });
      }

      const style = req.body.style || 'tech';
      const customPrompt = req.body.customPrompt;

      const result = await structureGenerator.generate({
        guestPhoto,
        style,
        customPrompt
      });

      if (result.success && result.templateId) {
        res.json({
          success: true,
          templateId: result.templateId,
          imageUrl: `/api/template/${result.templateId}`
        });
      } else {
        res.status(500).json({
          success: false,
          error: result.error || 'Failed to generate structure image'
        });
      }
    } catch (error) {
      console.error('Error generating structure:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        details: (error as Error).message
      });
    }
  }
);

// POST /api/structure/generate-batch - 批量生成结构图（3张）
router.post(
  '/generate-batch',
  upload.single('guestPhoto'),
  async (req: Request, res: Response) => {
    try {
      if (!structureGenerator.isConfigured()) {
        return res.status(500).json({
          success: false,
          error: 'API key not configured'
        });
      }

      const guestPhoto = req.file?.buffer;
      if (!guestPhoto) {
        return res.status(400).json({
          success: false,
          error: 'Guest photo is required'
        });
      }

      const style = req.body.style || 'tech';
      const customPrompt = req.body.customPrompt;
      const count = Math.min(parseInt(req.body.count) || 3, 5); // 最多5张

      // 并行生成多张图片，每张使用不同的布局变体
      const generatePromises = Array(count).fill(null).map((_, index) => {
        const layoutVariant = LAYOUT_VARIANTS[index % LAYOUT_VARIANTS.length];
        return structureGenerator.generate({
          guestPhoto,
          style,
          customPrompt,
          layoutVariant
        });
      });

      const results = await Promise.allSettled(generatePromises);
      
      const successResults: Array<{ templateId: string; imageUrl: string; layoutVariant: string }> = [];
      const errors: string[] = [];

      results.forEach((result, index) => {
        const layoutVariant = LAYOUT_VARIANTS[index % LAYOUT_VARIANTS.length];
        if (result.status === 'fulfilled' && result.value.success && result.value.templateId) {
          successResults.push({
            templateId: result.value.templateId,
            imageUrl: `/api/template/${result.value.templateId}`,
            layoutVariant
          });
        } else {
          const errorMsg = result.status === 'rejected' 
            ? result.reason?.message 
            : result.value.error;
          errors.push(`布局${layoutVariant}: ${errorMsg || '生成失败'}`);
        }
      });

      if (successResults.length === 0) {
        return res.status(500).json({
          success: false,
          error: '所有图片生成失败',
          details: errors
        });
      }

      res.json({
        success: true,
        templates: successResults,
        totalRequested: count,
        totalGenerated: successResults.length,
        errors: errors.length > 0 ? errors : undefined
      });
    } catch (error) {
      console.error('Error generating batch structures:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        details: (error as Error).message
      });
    }
  }
);

// GET /api/templates - 获取模板列表
router.get('/templates', async (req: Request, res: Response) => {
  try {
    const templates = await templateStore.list();
    res.json({
      success: true,
      templates,
      hasDefault: templateStore.hasDefaultTemplate()
    });
  } catch (error) {
    console.error('Error listing templates:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to list templates'
    });
  }
});

// GET /api/template/:id - 获取模板图片
router.get('/template/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // 特殊处理默认模板
    if (id === 'default') {
      if (!templateStore.hasDefaultTemplate()) {
        return res.status(404).json({
          success: false,
          error: 'Default template not found'
        });
      }
      const defaultTemplate = templateStore.getDefaultTemplate();
      res.set('Content-Type', 'image/png');
      return res.send(defaultTemplate);
    }
    
    const imageData = await templateStore.get(id);
    if (!imageData) {
      return res.status(404).json({
        success: false,
        error: 'Template not found'
      });
    }
    
    res.set('Content-Type', 'image/png');
    res.send(imageData);
  } catch (error) {
    console.error('Error getting template:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get template'
    });
  }
});

// DELETE /api/template/:id - 删除模板
router.delete('/template/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const deleted = await templateStore.delete(id);
    
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Template not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Template deleted'
    });
  } catch (error) {
    console.error('Error deleting template:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete template'
    });
  }
});

export default router;
