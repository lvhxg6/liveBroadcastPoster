import React, { useEffect, useState } from 'react';
import type { Template } from '../types/index';
import { getTemplates, deleteTemplate, getTemplateImageUrl } from '../api/v2Api';

interface TemplateSelectorProps {
  selectedTemplateId: string | null;
  onSelect: (templateId: string | null) => void;
  onGenerateNew?: () => void;  // 保留但设为可选
  isGenerating: boolean;
}

export const TemplateSelector: React.FC<TemplateSelectorProps> = ({
  selectedTemplateId,
  onSelect,
  // onGenerateNew 不再使用，生成按钮移到父组件
  isGenerating
}) => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [hasDefault, setHasDefault] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadTemplates = async () => {
    setLoading(true);
    const response = await getTemplates();
    if (response.success) {
      setTemplates(response.templates || []);
      setHasDefault(response.hasDefault || false);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  // 当生成完成后刷新模板列表
  useEffect(() => {
    if (!isGenerating) {
      loadTemplates();
    }
  }, [isGenerating]);

  const handleDelete = async (templateId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('确定要删除这个模板吗？')) return;
    
    const response = await deleteTemplate(templateId);
    if (response.success) {
      if (selectedTemplateId === templateId) {
        onSelect(null);
      }
      loadTemplates();
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const allTemplates = [
    ...(hasDefault ? [{ id: 'default', name: '默认模板', isDefault: true }] : []),
    ...templates.map(t => ({ ...t, isDefault: false }))
  ];

  if (allTemplates.length === 0) {
    return (
      <div className="text-center py-4 text-gray-500 text-sm">
        <p>暂无已保存的模板</p>
        <p className="mt-1">上传嘉宾照片后点击上方按钮生成</p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-gray-600 mb-3">或选择已有模板：</p>
      <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
        {allTemplates.map(template => (
          <div
            key={template.id}
            onClick={() => onSelect(template.id)}
            className={`relative p-2 rounded-lg border-2 cursor-pointer transition-all ${
              selectedTemplateId === template.id
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <img
              src={getTemplateImageUrl(template.id)}
              alt={template.name}
              className="w-full h-20 object-cover rounded"
            />
            <p className="text-xs text-gray-600 mt-1 truncate">{template.name}</p>
            {!('isDefault' in template && template.isDefault) && (
              <button
                onClick={(e) => handleDelete(template.id, e)}
                className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs hover:bg-red-600 flex items-center justify-center"
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>
      
      {selectedTemplateId && (
        <div className="mt-3 p-2 bg-green-50 rounded text-sm text-green-700">
          ✓ 已选择模板，可以进行下一步
        </div>
      )}
    </div>
  );
};
