import { useState, useCallback } from 'react';
import { PosterForm } from './components/PosterForm';
import { ChannelSelector } from './components/ChannelSelector';
import { TemplateSelector } from './components/TemplateSelector';
import { ThreeStepPreview } from './components/ThreeStepPreview';
import type { PosterFormData, PosterResult, ChannelType, ThreeStepState, TextContent } from './types/index';
import { DEFAULT_PROMPT_TEMPLATE } from './types/index';
import { validateFormData } from './utils/validation';
import { downloadPoster, downloadAllPosters } from './utils/download';
import {
  generateStructureBatch,
  renderText,
  renderChannel,
  getTemplateImageUrl,
  getTextRenderedImageUrl
} from './api/v2Api';

const initialFormData: PosterFormData = {
  title: '',
  subtitle: '',
  description: '',
  date: '',
  startTime: '',
  endTime: '',
  guestName: '',
  guestTitle: '',
  guestBio: '',
  guestPhoto: null,
  qrCode1: null,
  qrCode2: null,
  qrCode3: null,
  selectedChannels: [],
  customPrompt: ''
};

const initialStepState: ThreeStepState = {
  templateId: null,
  structureImageUrl: null,
  isGeneratingStructure: false,
  textRenderedId: null,
  textRenderedImageUrl: null,
  isRenderingText: false,
  finalPosters: [],
  isRenderingChannel: false,
  currentStep: 1
};

// 批量生成的候选图片
interface GeneratedCandidate {
  templateId: string;
  imageUrl: string;
  layoutVariant: string;
}

// 布局变体名称映射
const LAYOUT_VARIANT_NAMES: Record<string, string> = {
  A: '经典居中',
  B: '左侧人物',
  C: '大图背景'
};

// 格式化日期时间
function formatDateTime(date: string, startTime: string, endTime: string): string {
  if (!date) return '';
  const d = new Date(date);
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const weekday = weekdays[d.getDay()];
  return `${month}月${day}日（${weekday}）${startTime}-${endTime}`;
}

function AppV2() {
  const [formData, setFormData] = useState<PosterFormData>(initialFormData);
  const [stepState, setStepState] = useState<ThreeStepState>(initialStepState);
  const [error, setError] = useState<string | null>(null);
  const [selectedPreviewChannel, setSelectedPreviewChannel] = useState<string | null>(null);
  const [generatedCandidates, setGeneratedCandidates] = useState<GeneratedCandidate[]>([]);

  const handleFormChange = (data: Partial<PosterFormData>) => {
    setFormData(prev => ({ ...prev, ...data }));
  };

  const handleChannelChange = (channels: ChannelType[]) => {
    setFormData(prev => ({ ...prev, selectedChannels: channels }));
  };

  // 选择模板
  const handleSelectTemplate = useCallback((templateId: string | null) => {
    setStepState(prev => ({
      ...prev,
      templateId,
      structureImageUrl: templateId ? getTemplateImageUrl(templateId) : null,
      // 重置后续步骤
      textRenderedId: null,
      textRenderedImageUrl: null,
      finalPosters: [],
      currentStep: 1
    }));
    setError(null);
  }, []);

  // 第一步：批量生成新结构图（3张）
  const handleGenerateStructure = async () => {
    if (!formData.guestPhoto) {
      setError('请先上传嘉宾照片');
      return;
    }

    setError(null);
    setGeneratedCandidates([]); // 清空之前的候选
    setStepState(prev => ({ 
      ...prev, 
      isGeneratingStructure: true,
      templateId: null,
      structureImageUrl: null,
      textRenderedId: null,
      textRenderedImageUrl: null,
      finalPosters: [],
      currentStep: 1
    }));

    try {
      const response = await generateStructureBatch(
        formData.guestPhoto,
        'tech',
        formData.customPrompt || undefined,
        3 // 生成3张
      );

      if (response.success && response.templates && response.templates.length > 0) {
        setGeneratedCandidates(response.templates);
        setStepState(prev => ({
          ...prev,
          isGeneratingStructure: false
        }));
        
        // 如果有错误但也有成功的，显示警告
        if (response.errors && response.errors.length > 0) {
          setError(`部分图片生成失败: ${response.errors.join(', ')}`);
        }
      } else {
        setError(response.error || '生成结构图失败');
        setStepState(prev => ({ ...prev, isGeneratingStructure: false }));
      }
    } catch (err) {
      setError('生成结构图失败，请重试');
      setStepState(prev => ({ ...prev, isGeneratingStructure: false }));
    }
  };

  // 选择一张候选图片作为模板
  const handleSelectCandidate = (candidate: GeneratedCandidate) => {
    setStepState(prev => ({
      ...prev,
      templateId: candidate.templateId,
      structureImageUrl: candidate.imageUrl,
      // 重置后续步骤
      textRenderedId: null,
      textRenderedImageUrl: null,
      finalPosters: [],
      currentStep: 1
    }));
    setError(null);
  };

  // 第二步：渲染文字
  const handleRenderText = async () => {
    if (!stepState.templateId) {
      setError('请先选择或生成结构图模板');
      return;
    }

    // 验证必填字段
    const validation = validateFormData(formData);
    if (!validation.isValid) {
      setError(validation.errors.join('\n'));
      return;
    }

    setError(null);
    setStepState(prev => ({ ...prev, isRenderingText: true, currentStep: 2 }));

    const textContent: TextContent = {
      title: formData.title,
      subtitle: formData.subtitle,
      guestName: formData.guestName,
      guestTitle: formData.guestTitle,
      guestBio: formData.guestBio,
      datetime: formatDateTime(formData.date, formData.startTime, formData.endTime)
    };

    try {
      const response = await renderText(stepState.templateId, textContent);

      if (response.success && response.textRenderedId) {
        setStepState(prev => ({
          ...prev,
          textRenderedId: response.textRenderedId!,
          textRenderedImageUrl: response.imageUrl || getTextRenderedImageUrl(response.textRenderedId!),
          isRenderingText: false,
          // 重置第三步
          finalPosters: [],
          currentStep: 2
        }));
      } else {
        setError(response.error || '渲染文字失败');
        setStepState(prev => ({ ...prev, isRenderingText: false }));
      }
    } catch (err) {
      setError('渲染文字失败，请重试');
      setStepState(prev => ({ ...prev, isRenderingText: false }));
    }
  };

  // 第三步：渲染渠道素材
  const handleRenderChannel = async () => {
    if (!stepState.textRenderedId) {
      setError('请先完成文字渲染');
      return;
    }

    // 如果没有选择渠道，默认选择所有渠道
    const channels = formData.selectedChannels.length > 0 
      ? formData.selectedChannels 
      : ['nanjing', 'didi', 'menggongfang', 'other'] as ChannelType[];

    // 检查二维码
    const requiredQRCodes = new Set<string>();
    for (const channel of channels) {
      if (channel === 'nanjing') requiredQRCodes.add('qrCode1');
      else if (channel === 'didi') requiredQRCodes.add('qrCode2');
      else requiredQRCodes.add('qrCode3');
    }

    const missingQRCodes: string[] = [];
    if (requiredQRCodes.has('qrCode1') && !formData.qrCode1) missingQRCodes.push('群1二维码');
    if (requiredQRCodes.has('qrCode2') && !formData.qrCode2) missingQRCodes.push('群2二维码');
    if (requiredQRCodes.has('qrCode3') && !formData.qrCode3) missingQRCodes.push('群3二维码');

    if (missingQRCodes.length > 0) {
      setError(`请上传: ${missingQRCodes.join(', ')}`);
      return;
    }

    setError(null);
    setStepState(prev => ({ ...prev, isRenderingChannel: true, currentStep: 3 }));

    try {
      const response = await renderChannel(
        stepState.textRenderedId,
        channels,
        {
          qrCode1: formData.qrCode1 || undefined,
          qrCode2: formData.qrCode2 || undefined,
          qrCode3: formData.qrCode3 || undefined
        }
      );

      if (response.success && response.posters) {
        setStepState(prev => ({
          ...prev,
          finalPosters: response.posters!,
          isRenderingChannel: false,
          currentStep: 3
        }));
        if (response.posters.length > 0) {
          setSelectedPreviewChannel(response.posters[0].channel);
        }
      } else {
        setError(response.error || '生成海报失败');
        setStepState(prev => ({ ...prev, isRenderingChannel: false }));
      }
    } catch (err) {
      setError('生成海报失败，请重试');
      setStepState(prev => ({ ...prev, isRenderingChannel: false }));
    }
  };

  const handleDownload = async (poster: PosterResult) => {
    try {
      await downloadPoster(poster);
    } catch (err) {
      setError('下载失败，请重试');
    }
  };

  const handleDownloadAll = async () => {
    try {
      await downloadAllPosters(stepState.finalPosters);
    } catch (err) {
      setError('下载失败，请重试');
    }
  };

  const isStep1Complete = !!stepState.templateId;
  const isStep2Complete = !!stepState.textRenderedId;
  const isAnyLoading = stepState.isGeneratingStructure || stepState.isRenderingText || stepState.isRenderingChannel;
  const [showPromptEditor, setShowPromptEditor] = useState(false);

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-4 px-4">
          <h1 className="text-2xl font-bold text-gray-900">活动海报生成器 V2</h1>
          <p className="text-sm text-gray-500 mt-1">三步生成：结构图 → 文字渲染 → 渠道素材</p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 px-4">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700 whitespace-pre-line">{error}</p>
            <button
              onClick={() => setError(null)}
              className="mt-2 text-sm text-red-600 hover:text-red-800"
            >
              关闭
            </button>
          </div>
        )}

        {/* 步骤进度条 */}
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <div className="flex items-center justify-center space-x-4">
            <div className={`flex items-center ${isStep1Complete ? 'text-green-600' : 'text-blue-600'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                isStep1Complete ? 'bg-green-500' : 'bg-blue-500'
              }`}>
                {isStep1Complete ? '✓' : '1'}
              </div>
              <span className="ml-2 font-medium">选择结构图</span>
            </div>
            <div className={`w-16 h-1 ${isStep1Complete ? 'bg-green-500' : 'bg-gray-300'}`} />
            <div className={`flex items-center ${isStep2Complete ? 'text-green-600' : isStep1Complete ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                isStep2Complete ? 'bg-green-500' : isStep1Complete ? 'bg-blue-500' : 'bg-gray-300'
              }`}>
                {isStep2Complete ? '✓' : '2'}
              </div>
              <span className="ml-2 font-medium">渲染文字</span>
            </div>
            <div className={`w-16 h-1 ${isStep2Complete ? 'bg-green-500' : 'bg-gray-300'}`} />
            <div className={`flex items-center ${stepState.finalPosters.length > 0 ? 'text-green-600' : isStep2Complete ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                stepState.finalPosters.length > 0 ? 'bg-green-500' : isStep2Complete ? 'bg-blue-500' : 'bg-gray-300'
              }`}>
                {stepState.finalPosters.length > 0 ? '✓' : '3'}
              </div>
              <span className="ml-2 font-medium">生成海报</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 左侧：表单和操作 */}
          <div className="space-y-6">
            {/* 第一步：结构图 */}
            <div className="bg-white p-6 rounded-lg shadow border-l-4 border-blue-500">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-800">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-500 text-white text-sm mr-2">1</span>
                  选择或生成结构图
                </h3>
              </div>
              
              {/* 嘉宾照片上传 */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  嘉宾照片 <span className="text-gray-400">(生成新结构图时需要)</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    handleFormChange({ guestPhoto: file });
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
                {formData.guestPhoto && (
                  <p className="mt-1 text-xs text-green-600">✓ 已选择: {formData.guestPhoto.name}</p>
                )}
              </div>

              {/* AI 提示词编辑（折叠） */}
              <div className="mb-4">
                <button
                  type="button"
                  onClick={() => setShowPromptEditor(!showPromptEditor)}
                  className="text-sm text-gray-500 hover:text-gray-700 flex items-center"
                >
                  <span className="mr-1">{showPromptEditor ? '▼' : '▶'}</span>
                  高级：自定义AI生成提示词
                </button>
                {showPromptEditor && (
                  <div className="mt-3 space-y-2 p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500">
                      控制AI生成结构图的风格和布局。留空则使用默认提示词。
                    </p>
                    <textarea
                      value={formData.customPrompt}
                      onChange={(e) => handleFormChange({ customPrompt: e.target.value })}
                      placeholder="留空使用默认提示词，或输入自定义提示词..."
                      rows={6}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs font-mono"
                    />
                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={() => handleFormChange({ customPrompt: '' })}
                        className="text-xs text-gray-500 hover:text-gray-700"
                      >
                        清空
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFormChange({ customPrompt: DEFAULT_PROMPT_TEMPLATE })}
                        className="text-xs text-blue-500 hover:text-blue-700"
                      >
                        填入默认模板
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 生成按钮 */}
              <button
                onClick={handleGenerateStructure}
                disabled={stepState.isGeneratingStructure || !formData.guestPhoto}
                className={`w-full py-3 px-4 rounded-lg text-white font-medium transition-colors mb-4 ${
                  stepState.isGeneratingStructure || !formData.guestPhoto
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {stepState.isGeneratingStructure ? '生成中（3张）...' : '🎨 AI 生成3张结构图'}
              </button>

              {/* 候选图片选择区域 */}
              {generatedCandidates.length > 0 && !stepState.templateId && (
                <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h4 className="text-sm font-medium text-blue-800 mb-3">
                    请选择一张结构图（点击选择）
                  </h4>
                  <div className="grid grid-cols-3 gap-3">
                    {generatedCandidates.map((candidate) => (
                      <div
                        key={candidate.templateId}
                        onClick={() => handleSelectCandidate(candidate)}
                        className="cursor-pointer border-2 border-transparent hover:border-blue-500 rounded-lg overflow-hidden transition-all hover:shadow-lg"
                      >
                        <img
                          src={candidate.imageUrl}
                          alt={`布局${candidate.layoutVariant}`}
                          className="w-full h-auto"
                        />
                        <div className="text-center text-xs py-1 bg-white">
                          <span className="font-medium text-blue-600">方案{candidate.layoutVariant}</span>
                          <span className="text-gray-500 ml-1">
                            {LAYOUT_VARIANT_NAMES[candidate.layoutVariant] || ''}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 已选择的结构图提示 */}
              {stepState.templateId && (
                <div className="mb-4 p-3 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-green-700">✓ 已选择结构图</span>
                    <button
                      onClick={() => {
                        setStepState(prev => ({
                          ...prev,
                          templateId: null,
                          structureImageUrl: null
                        }));
                      }}
                      className="text-xs text-green-600 hover:text-green-800"
                    >
                      重新选择
                    </button>
                  </div>
                </div>
              )}

              {/* 模板选择 */}
              <TemplateSelector
                selectedTemplateId={stepState.templateId}
                onSelect={handleSelectTemplate}
                onGenerateNew={handleGenerateStructure}
                isGenerating={stepState.isGeneratingStructure}
              />
            </div>

            {/* 第二步：文字内容 */}
            <div className={`bg-white p-6 rounded-lg shadow border-l-4 ${isStep1Complete ? 'border-purple-500' : 'border-gray-300'}`}>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-white text-sm mr-2 ${
                  isStep1Complete ? 'bg-purple-500' : 'bg-gray-300'
                }`}>2</span>
                填写活动信息并渲染文字
              </h3>
              
              {!isStep1Complete && (
                <div className="mb-4 p-3 bg-yellow-50 rounded-lg text-sm text-yellow-700">
                  请先完成第一步：选择或生成结构图
                </div>
              )}

              <PosterForm formData={formData} onChange={handleFormChange} />

              <button
                onClick={handleRenderText}
                disabled={!isStep1Complete || isAnyLoading}
                className={`w-full py-3 px-4 rounded-lg text-white font-medium transition-colors mt-4 ${
                  !isStep1Complete || isAnyLoading
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-purple-600 hover:bg-purple-700'
                }`}
              >
                {stepState.isRenderingText ? '渲染中...' : '✏️ 渲染文字到结构图'}
              </button>
            </div>

            {/* 第三步：渠道选择 */}
            <div className={`bg-white p-6 rounded-lg shadow border-l-4 ${isStep2Complete ? 'border-green-500' : 'border-gray-300'}`}>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-white text-sm mr-2 ${
                  isStep2Complete ? 'bg-green-500' : 'bg-gray-300'
                }`}>3</span>
                选择渠道并生成海报
              </h3>

              {!isStep2Complete && (
                <div className="mb-4 p-3 bg-yellow-50 rounded-lg text-sm text-yellow-700">
                  请先完成第二步：渲染文字
                </div>
              )}

              <ChannelSelector
                selectedChannels={formData.selectedChannels}
                onChange={handleChannelChange}
              />

              {/* 二维码上传 */}
              <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                <h4 className="text-sm font-medium text-gray-700 mb-3">上传二维码</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">群1 (南大)</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFormChange({ qrCode1: e.target.files?.[0] || null })}
                      className="w-full text-xs"
                    />
                    {formData.qrCode1 && <span className="text-xs text-green-600">✓</span>}
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">群2 (滴滴)</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFormChange({ qrCode2: e.target.files?.[0] || null })}
                      className="w-full text-xs"
                    />
                    {formData.qrCode2 && <span className="text-xs text-green-600">✓</span>}
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">群3 (梦工坊/其他)</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFormChange({ qrCode3: e.target.files?.[0] || null })}
                      className="w-full text-xs"
                    />
                    {formData.qrCode3 && <span className="text-xs text-green-600">✓</span>}
                  </div>
                </div>
              </div>

              <button
                onClick={handleRenderChannel}
                disabled={!isStep2Complete || isAnyLoading}
                className={`w-full py-3 px-4 rounded-lg text-white font-medium transition-colors mt-4 ${
                  !isStep2Complete || isAnyLoading
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {stepState.isRenderingChannel ? '生成中...' : '🖼️ 生成最终海报'}
              </button>
            </div>
          </div>

          {/* 右侧：预览 */}
          <div className="lg:sticky lg:top-6 lg:self-start">
            <ThreeStepPreview
              structureImageUrl={stepState.structureImageUrl}
              isGeneratingStructure={stepState.isGeneratingStructure}
              textRenderedImageUrl={stepState.textRenderedImageUrl}
              isRenderingText={stepState.isRenderingText}
              finalPosters={stepState.finalPosters}
              isRenderingChannel={stepState.isRenderingChannel}
              currentStep={stepState.currentStep}
              selectedPreviewChannel={selectedPreviewChannel}
              onSelectChannel={setSelectedPreviewChannel}
              onDownload={handleDownload}
              onDownloadAll={handleDownloadAll}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default AppV2;
