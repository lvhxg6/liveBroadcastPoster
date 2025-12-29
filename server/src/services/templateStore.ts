import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

export interface Template {
  id: string;
  name: string;
  filename: string;
  createdAt: Date;
}

const TEMPLATES_DIR = path.join(__dirname, '../../templates');
const METADATA_FILE = path.join(TEMPLATES_DIR, 'metadata.json');
const DEFAULT_TEMPLATE_PATH = path.join(__dirname, '../../../pic/template.png');

// 确保模板目录存在
if (!fs.existsSync(TEMPLATES_DIR)) {
  fs.mkdirSync(TEMPLATES_DIR, { recursive: true });
}

function loadMetadata(): Template[] {
  if (!fs.existsSync(METADATA_FILE)) {
    return [];
  }
  try {
    const data = fs.readFileSync(METADATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

function saveMetadata(templates: Template[]): void {
  fs.writeFileSync(METADATA_FILE, JSON.stringify(templates, null, 2));
}

export class TemplateStore {
  /**
   * 保存模板
   */
  async save(imageData: Buffer, name: string): Promise<string> {
    const id = crypto.randomUUID();
    const filename = `${id}.png`;
    const filePath = path.join(TEMPLATES_DIR, filename);
    
    fs.writeFileSync(filePath, imageData);
    
    const templates = loadMetadata();
    templates.push({
      id,
      name,
      filename,
      createdAt: new Date()
    });
    saveMetadata(templates);
    
    return id;
  }

  /**
   * 获取模板图片数据
   */
  async get(templateId: string): Promise<Buffer | null> {
    const templates = loadMetadata();
    const template = templates.find(t => t.id === templateId);
    
    if (!template) {
      return null;
    }
    
    const filePath = path.join(TEMPLATES_DIR, template.filename);
    if (!fs.existsSync(filePath)) {
      return null;
    }
    
    return fs.readFileSync(filePath);
  }

  /**
   * 获取模板列表
   */
  async list(): Promise<Template[]> {
    return loadMetadata();
  }

  /**
   * 删除模板
   */
  async delete(templateId: string): Promise<boolean> {
    const templates = loadMetadata();
    const index = templates.findIndex(t => t.id === templateId);
    
    if (index === -1) {
      return false;
    }
    
    const template = templates[index];
    const filePath = path.join(TEMPLATES_DIR, template.filename);
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    
    templates.splice(index, 1);
    saveMetadata(templates);
    
    return true;
  }

  /**
   * 获取默认模板
   */
  getDefaultTemplate(): Buffer {
    if (!fs.existsSync(DEFAULT_TEMPLATE_PATH)) {
      throw new Error('Default template not found');
    }
    return fs.readFileSync(DEFAULT_TEMPLATE_PATH);
  }

  /**
   * 检查默认模板是否存在
   */
  hasDefaultTemplate(): boolean {
    return fs.existsSync(DEFAULT_TEMPLATE_PATH);
  }

  /**
   * 获取模板文件路径
   */
  getTemplatePath(templateId: string): string | null {
    const templates = loadMetadata();
    const template = templates.find(t => t.id === templateId);
    
    if (!template) {
      return null;
    }
    
    return path.join(TEMPLATES_DIR, template.filename);
  }
}

export const templateStore = new TemplateStore();
