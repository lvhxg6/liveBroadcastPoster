import React from 'react';
import type { PosterResult } from '../types/index';

interface ThreeStepPreviewProps {
  // 第一步结果
  structureImageUrl: string | null;
  isGeneratingStructure: boolean;
  
  // 第二步结果
  textRenderedImageUrl: string | null;
  isRenderingText: boolean;
  
  // 第三步结果
  finalPosters: PosterResult[];
  isRenderingChannel: boolean;
  
  // 当前步骤
  currentStep: 1 | 2 | 3;
  
  // 预览选择
  selectedPreviewChannel: string | null;
  onSelectChannel: (channel: string) => void;
  
  // 下载
  onDownload: (poster: PosterResult) => void;
  onDownloadAll: () => void;
}

export const ThreeStepPreview: React.FC<ThreeStepPreviewProps> = ({
  structureImageUrl,
  isGeneratingStructure,
  textRenderedImageUrl,
  isRenderingText,
  finalPosters,
  isRenderingChannel,
  currentStep,
  selectedPreviewChannel,
  onSelectChannel,
  onDownload,
  onDownloadAll
}) => {
  const selectedPoster = finalPosters.find(p => p.channel === selectedPreviewChannel);

  // 步骤指示器
  const StepIndicator = () => (
    <div className="flex items-center justify-center space-x-2 mb-6">
      {[1, 2, 3].map(step => (
        <React.Fragment key={step}>
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              step < currentStep
                ? 'bg-green-500 text-white'
                : step === currentStep
                ? 'bg-blue-500 text-white'
                : 'bg-gray-200 text-gray-500'
            }`}
          >
            {step < currentStep ? '✓' : step}
          </div>
          {step < 3 && (
            <div
              className={`w-12 h-1 ${
                step < currentStep ? 'bg-green-500' : 'bg-gray-200'
              }`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );

  // 加载状态
  const LoadingState = ({ message }: { message: string }) => (
    <div className="flex flex-col items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
      <p className="text-gray-500">{message}</p>
    </div>
  );

  // 空状态
  const EmptyState = ({ message, hint }: { message: string; hint: string }) => (
    <div className="flex flex-col items-center justify-center h-64 text-gray-400">
      <svg className="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
      <p>{message}</p>
      <p className="text-sm mt-1">{hint}</p>
    </div>
  );

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h3 className="text-lg font-semibold mb-4 text-gray-800">预览</h3>
      
      <StepIndicator />

      {/* 第一步：结构图 */}
      {currentStep === 1 && (
        <div>
          <h4 className="text-sm font-medium text-gray-600 mb-3">第一步：结构图</h4>
          {isGeneratingStructure ? (
            <LoadingState message="正在生成结构图..." />
          ) : structureImageUrl ? (
            <div className="border rounded-lg overflow-hidden">
              <img src={structureImageUrl} alt="结构图" className="w-full h-auto" />
            </div>
          ) : (
            <EmptyState message="暂无结构图" hint="选择模板或生成新结构图" />
          )}
        </div>
      )}

      {/* 第二步：文字渲染 */}
      {currentStep === 2 && (
        <div>
          <h4 className="text-sm font-medium text-gray-600 mb-3">第二步：文字渲染</h4>
          {isRenderingText ? (
            <LoadingState message="正在渲染文字..." />
          ) : textRenderedImageUrl ? (
            <div className="border rounded-lg overflow-hidden">
              <img src={textRenderedImageUrl} alt="文字渲染结果" className="w-full h-auto" />
            </div>
          ) : (
            <EmptyState message="暂无文字渲染结果" hint="完成第一步后点击渲染文字" />
          )}
        </div>
      )}

      {/* 第三步：最终海报 */}
      {currentStep === 3 && (
        <div>
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-sm font-medium text-gray-600">第三步：最终海报</h4>
            {finalPosters.length > 1 && (
              <button
                onClick={onDownloadAll}
                className="px-3 py-1 bg-green-500 text-white rounded-md hover:bg-green-600 text-sm"
              >
                下载全部 ({finalPosters.length})
              </button>
            )}
          </div>
          
          {isRenderingChannel ? (
            <LoadingState message="正在生成海报..." />
          ) : finalPosters.length > 0 ? (
            <div className="space-y-4">
              {/* 渠道切换标签 */}
              <div className="flex space-x-2 overflow-x-auto">
                {finalPosters.map(poster => (
                  <button
                    key={poster.channel}
                    onClick={() => onSelectChannel(poster.channel)}
                    className={`px-4 py-2 rounded-md text-sm whitespace-nowrap transition-colors ${
                      selectedPreviewChannel === poster.channel
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {poster.channelName}
                  </button>
                ))}
              </div>

              {/* 海报图片 */}
              {selectedPoster && (
                <div className="space-y-3">
                  <div className="border rounded-lg overflow-hidden">
                    <img
                      src={selectedPoster.imageUrl}
                      alt={`${selectedPoster.channelName}海报`}
                      className="w-full h-auto"
                    />
                  </div>
                  <button
                    onClick={() => onDownload(selectedPoster)}
                    className="w-full px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
                  >
                    下载 {selectedPoster.channelName} 海报
                  </button>
                </div>
              )}
            </div>
          ) : (
            <EmptyState message="暂无海报" hint="完成第二步后选择渠道生成海报" />
          )}
        </div>
      )}
    </div>
  );
};
