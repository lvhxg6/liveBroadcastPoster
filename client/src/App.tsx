import { useState } from 'react';
import { PosterForm } from './components/PosterForm';
import { ChannelSelector } from './components/ChannelSelector';
import { PosterPreview } from './components/PosterPreview';
import type { PosterFormData, PosterResult, ChannelType } from './types/index';
import { validateFormData } from './utils/validation';
import { downloadPoster, downloadAllPosters } from './utils/download';
import { generatePosters } from './api/posterApi';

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

function App() {
  const [formData, setFormData] = useState<PosterFormData>(initialFormData);
  const [posters, setPosters] = useState<PosterResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPreviewChannel, setSelectedPreviewChannel] = useState<string | null>(null);

  const handleFormChange = (data: Partial<PosterFormData>) => {
    setFormData(prev => ({ ...prev, ...data }));
  };

  const handleChannelChange = (channels: ChannelType[]) => {
    setFormData(prev => ({ ...prev, selectedChannels: channels }));
  };

  const handleGenerate = async () => {
    setError(null);
    
    // 验证表单
    const validation = validateFormData(formData);
    if (!validation.isValid) {
      setError(validation.errors.join('\n'));
      return;
    }

    setIsLoading(true);
    setPosters([]);

    try {
      const response = await generatePosters(formData);
      
      if (response.success && response.posters) {
        setPosters(response.posters);
        if (response.posters.length > 0) {
          setSelectedPreviewChannel(response.posters[0].channel);
        }
      } else {
        setError(response.error || '生成失败');
      }
    } catch (err) {
      setError('生成失败，请重试');
    } finally {
      setIsLoading(false);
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
      await downloadAllPosters(posters);
    } catch (err) {
      setError('下载失败，请重试');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-4 px-4">
          <h1 className="text-2xl font-bold text-gray-900">活动海报生成器</h1>
          <p className="text-sm text-gray-500 mt-1">快速生成多渠道活动宣传海报</p>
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 左侧：表单 */}
          <div className="space-y-6">
            <PosterForm formData={formData} onChange={handleFormChange} />
            <ChannelSelector
              selectedChannels={formData.selectedChannels}
              onChange={handleChannelChange}
            />
            <button
              onClick={handleGenerate}
              disabled={isLoading}
              className={`w-full py-3 px-4 rounded-lg text-white font-medium transition-colors ${
                isLoading
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {isLoading ? '生成中...' : '生成海报'}
            </button>
          </div>

          {/* 右侧：预览 */}
          <div className="lg:sticky lg:top-6 lg:self-start">
            <PosterPreview
              posters={posters}
              isLoading={isLoading}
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

export default App;
