import React from 'react';
import type { ChannelType } from '../types/index';
import { CHANNEL_CONFIGS, ALL_CHANNELS } from '../types/index';

interface ChannelSelectorProps {
  selectedChannels: ChannelType[];
  onChange: (channels: ChannelType[]) => void;
}

export const ChannelSelector: React.FC<ChannelSelectorProps> = ({
  selectedChannels,
  onChange
}) => {
  const handleToggle = (channel: ChannelType) => {
    if (selectedChannels.includes(channel)) {
      onChange(selectedChannels.filter(c => c !== channel));
    } else {
      onChange([...selectedChannels, channel]);
    }
  };

  const handleSelectAll = () => {
    if (selectedChannels.length === ALL_CHANNELS.length) {
      onChange([]);
    } else {
      onChange([...ALL_CHANNELS]);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800">选择渠道</h3>
        <button
          type="button"
          onClick={handleSelectAll}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          {selectedChannels.length === ALL_CHANNELS.length ? '取消全选' : '全选'}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {ALL_CHANNELS.map(channel => {
          const config = CHANNEL_CONFIGS[channel];
          const isSelected = selectedChannels.includes(channel);
          
          return (
            <div
              key={channel}
              onClick={() => handleToggle(channel)}
              className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                isSelected
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center mb-2">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => {}}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="ml-2 font-medium text-gray-800">{config.name}</span>
              </div>
              <div className="text-xs text-gray-500">
                <p className="mb-1">Logo: {config.logos.join(' + ')}</p>
                <p>二维码: {config.qrCodeKey === 'qrCode1' ? '群1' : config.qrCodeKey === 'qrCode2' ? '群2' : '群3'}</p>
              </div>
            </div>
          );
        })}
      </div>
      {selectedChannels.length === 0 && (
        <p className="mt-3 text-sm text-red-500">请至少选择一个渠道</p>
      )}
    </div>
  );
};
