import React from 'react';
import type { PosterResult } from '../types/index';

interface PosterPreviewProps {
  posters: PosterResult[];
  isLoading: boolean;
  selectedPreviewChannel: string | null;
  onSelectChannel: (channel: string) => void;
  onDownload: (poster: PosterResult) => void;
  onDownloadAll: () => void;
}

export const PosterPreview: React.FC<PosterPreviewProps> = ({
  posters,
  isLoading,
  selectedPreviewChannel,
  onSelectChannel,
  onDownload,
  onDownloadAll
}) => {
  const selectedPoster = posters.find(p => p.channel === selectedPreviewChannel);

  if (isLoading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">海报预览</h3>
        <div className="flex flex-col items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
          <p className="text-gray-500">正在生成海报...</p>
          <p className="text-sm text-gray-400 mt-2">这可能需要几分钟时间</p>
        </div>
      </div>
    );
  }

  if (posters.length === 0) {
    return (
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">海报预览</h3>
        <div className="flex flex-col items-center justify-center h-96 text-gray-400">
          <svg className="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p>填写信息后点击生成按钮</p>
          <p className="text-sm mt-1">生成的海报将在这里显示</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800">海报预览</h3>
        {posters.length > 1 && (
          <button
            onClick={onDownloadAll}
            className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 text-sm"
          >
            下载全部 ({posters.length})
          </button>
        )}
      </div>

      {/* 渠道切换标签 */}
      <div className="flex space-x-2 mb-4 overflow-x-auto">
        {posters.map(poster => (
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
        <div className="space-y-4">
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
  );
};
