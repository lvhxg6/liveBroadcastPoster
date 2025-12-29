import * as fc from 'fast-check';
import * as fs from 'fs';
import * as path from 'path';
import { TemplateStore } from './templateStore';

/**
 * Feature: poster-generator-v2
 * Property 5: 模板存储一致性
 * Validates: Requirements 2.1, 2.2
 * 
 * For any 保存的结构图模板，通过 save() 保存后再通过 get() 获取，
 * 应返回相同的图片数据。
 */

describe('TemplateStore Property Tests', () => {
  const testTemplatesDir = path.join(__dirname, '../../test-templates');
  let store: TemplateStore;
  const savedTemplateIds: string[] = [];

  beforeAll(() => {
    // 创建测试目录
    if (!fs.existsSync(testTemplatesDir)) {
      fs.mkdirSync(testTemplatesDir, { recursive: true });
    }
    store = new TemplateStore();
  });

  afterAll(async () => {
    // 清理测试创建的模板
    for (const id of savedTemplateIds) {
      await store.delete(id);
    }
  });

  test('Property 5: 模板存储一致性 - save then get returns same data', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 生成随机图片数据 (小尺寸以加快测试)
        fc.uint8Array({ minLength: 100, maxLength: 1000 }),
        fc.string({ minLength: 1, maxLength: 50 }),
        async (imageBytes, name) => {
          const imageData = Buffer.from(imageBytes);
          
          // 保存模板
          const templateId = await store.save(imageData, name);
          savedTemplateIds.push(templateId);
          
          // 获取模板
          const retrievedData = await store.get(templateId);
          
          // 验证数据一致性
          expect(retrievedData).not.toBeNull();
          expect(retrievedData!.equals(imageData)).toBe(true);
        }
      ),
      { numRuns: 20 } // 减少运行次数以加快测试
    );
  });

  test('get returns null for non-existent template', async () => {
    const result = await store.get('non-existent-id');
    expect(result).toBeNull();
  });

  test('delete removes template', async () => {
    const imageData = Buffer.from([1, 2, 3, 4, 5]);
    const templateId = await store.save(imageData, 'test-delete');
    
    // 确认存在
    const beforeDelete = await store.get(templateId);
    expect(beforeDelete).not.toBeNull();
    
    // 删除
    const deleted = await store.delete(templateId);
    expect(deleted).toBe(true);
    
    // 确认已删除
    const afterDelete = await store.get(templateId);
    expect(afterDelete).toBeNull();
  });

  test('list returns saved templates', async () => {
    const imageData = Buffer.from([1, 2, 3, 4, 5]);
    const templateId = await store.save(imageData, 'test-list');
    savedTemplateIds.push(templateId);
    
    const templates = await store.list();
    const found = templates.find(t => t.id === templateId);
    
    expect(found).toBeDefined();
    expect(found!.name).toBe('test-list');
  });
});
