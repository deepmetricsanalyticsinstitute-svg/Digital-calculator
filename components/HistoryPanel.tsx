import React from 'react';

interface HistoryPanelProps {
  history: string[];
  show: boolean;
  onClose: () => void;
  onRecall: (calculation: string) => void;
  onClear: () => void;
  theme?: 'dark' | 'light';
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ history, show, onClose, onRecall, onClear, theme = 'dark' }) => {
  const panelBg = theme === 'dark' ? 'bg-gray-800' : 'bg-gray-100';
  const textColor = theme === 'dark' ? 'text-white' : 'text-gray-900';
  const subTextColor = theme === 'dark' ? 'text-gray-400' : 'text-gray-600';
  const borderColor = theme === 'dark' ? 'border-gray-700' : 'border-gray-300';
  const itemHover = theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200';
  const closeBtnColor = theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900';

  return (
    <>
      <div
        className={`fixed inset-0 bg-black bg-opacity-60 z-10 transition-opacity duration-300 ${show ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`fixed top-0 right-0 h-full w-4/5 max-w-sm ${panelBg} ${textColor} z-20 shadow-lg transform transition-transform duration-300 ease-in-out flex flex-col ${show ? 'translate-x-0' : 'translate-x-full'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-title"
      >
        <div className={`p-4 border-b ${borderColor} flex justify-between items-center`}>
          <h2 id="history-title" className="text-xl font-semibold">History</h2>
          <button onClick={onClose} className={`${closeBtnColor} text-2xl transition-colors`} aria-label="Close history panel">&times;</button>
        </div>
        
        {history.length > 0 ? (
          <>
            <ul className="p-4 overflow-y-auto flex-grow">
              {history.map((calc, index) => (
                <li 
                  key={index} 
                  className={`py-2 border-b ${borderColor} cursor-pointer ${itemHover} rounded p-2 text-right transition-colors`} 
                  onClick={() => onRecall(calc)}
                  tabIndex={0}
                  onKeyPress={(e) => e.key === 'Enter' && onRecall(calc)}
                >
                  <div className={`${subTextColor} text-sm break-words`}>{calc.split(' = ')[0]}</div>
                  <div className="text-lg font-bold">= {calc.split(' = ')[1]}</div>
                </li>
              ))}
            </ul>
            <div className={`p-4 border-t ${borderColor}`}>
                <button onClick={onClear} className="w-full bg-red-600 hover:bg-red-500 text-white py-3 rounded-lg transition-colors font-semibold">
                    Clear History
                </button>
            </div>
          </>
        ) : (
          <div className={`p-4 text-center ${subTextColor} flex-grow flex items-center justify-center`}>
            <p>No history yet.</p>
          </div>
        )}
      </div>
    </>
  );
};

export default HistoryPanel;