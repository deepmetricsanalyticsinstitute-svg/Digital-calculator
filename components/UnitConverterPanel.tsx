import React, { useState, useEffect } from 'react';

interface UnitConverterPanelProps {
  show: boolean;
  onClose: () => void;
  theme?: 'dark' | 'light';
  onPasteResult: (result: string) => void;
}

const categories = ['Length', 'Weight', 'Temperature', 'Currency'];

const units: { [key: string]: string[] } = {
  Length: ['m', 'km', 'cm', 'mm', 'in', 'ft', 'yd', 'mi'],
  Weight: ['kg', 'g', 'mg', 'lb', 'oz'],
  Temperature: ['Celsius', 'Fahrenheit', 'Kelvin'],
  Currency: ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CNY', 'GHC']
};

const rates: { [key: string]: { [key: string]: number } } = {
  Length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.34 },
  Weight: { kg: 1, g: 0.001, mg: 0.000001, lb: 0.453592, oz: 0.0283495 },
  Currency: { USD: 1, EUR: 0.92, GBP: 0.79, JPY: 150.0, CAD: 1.35, AUD: 1.52, CNY: 7.20, GHC: 15.5 }
};

const UnitConverterPanel: React.FC<UnitConverterPanelProps> = ({ show, onClose, theme = 'dark', onPasteResult }) => {
  const [category, setCategory] = useState('Length');
  const [fromUnit, setFromUnit] = useState(units['Length'][0]);
  const [toUnit, setToUnit] = useState(units['Length'][1]);
  const [inputValue, setInputValue] = useState<string>('1');
  const [result, setResult] = useState<string>('');

  const panelBg = theme === 'dark' ? 'bg-gray-800' : 'bg-gray-100';
  const textColor = theme === 'dark' ? 'text-white' : 'text-gray-900';
  const subTextColor = theme === 'dark' ? 'text-gray-400' : 'text-gray-600';
  const borderColor = theme === 'dark' ? 'border-gray-700' : 'border-gray-300';
  const inputBg = theme === 'dark' ? 'bg-gray-700' : 'bg-white';
  const closeBtnColor = theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900';

  useEffect(() => {
    setFromUnit(units[category][0]);
    setToUnit(units[category][1]);
  }, [category]);

  useEffect(() => {
    convert();
  }, [inputValue, fromUnit, toUnit, category]);

  const convert = () => {
    if (!inputValue) {
        setResult('');
        return;
    }
    const val = parseFloat(inputValue);
    if (isNaN(val)) {
      setResult('Invalid');
      return;
    }

    let res = 0;
    if (category === 'Temperature') {
       let celsius = val;
       if (fromUnit === 'Fahrenheit') celsius = (val - 32) * 5/9;
       if (fromUnit === 'Kelvin') celsius = val - 273.15;

       if (toUnit === 'Celsius') res = celsius;
       else if (toUnit === 'Fahrenheit') res = (celsius * 9/5) + 32;
       else if (toUnit === 'Kelvin') res = celsius + 273.15;
    } else if (category === 'Currency') {
        // Currency rates are "Units per USD" (Base is USD)
        // Convert TO Base (USD): val / fromRate
        // Convert FROM Base (USD): base * toRate
        const baseValue = val / rates[category][fromUnit];
        res = baseValue * rates[category][toUnit];
    } else {
        // Length/Weight rates are "Base Units per Unit" (Base is meters/kg)
        // Convert TO Base: val * fromRate
        // Convert FROM Base: base / toRate
        const baseValue = val * rates[category][fromUnit];
        res = baseValue / rates[category][toUnit];
    }

    // Format to avoid long decimals but keep precision
    const formatted = parseFloat(res.toPrecision(7)); 
    setResult(String(formatted));
  };

  return (
    <>
      <div 
        className={`fixed inset-0 bg-black bg-opacity-60 z-30 transition-opacity duration-300 ${show ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        onClick={onClose}
      />
      <div className={`fixed top-0 left-0 h-full w-4/5 max-w-sm ${panelBg} ${textColor} z-40 shadow-lg transform transition-transform duration-300 ease-in-out flex flex-col ${show ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className={`p-4 border-b ${borderColor} flex justify-between items-center`}>
          <h2 className="text-xl font-semibold">Unit Converter</h2>
          <button onClick={onClose} className={`${closeBtnColor} text-2xl`}>&times;</button>
        </div>

        <div className="p-4 flex flex-col gap-6 overflow-y-auto">
            <div>
                <label className={`block text-xs font-bold uppercase tracking-wide ${subTextColor} mb-2`}>Category</label>
                <select 
                    value={category} 
                    onChange={(e) => setCategory(e.target.value)}
                    className={`w-full p-3 rounded-lg ${inputBg} ${textColor} border ${borderColor} focus:outline-none focus:ring-2 focus:ring-orange-500`}
                >
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
            </div>

            <div className="grid grid-cols-[1fr,auto] gap-3 items-end">
                 <div className="flex-grow">
                    <label className={`block text-xs font-bold uppercase tracking-wide ${subTextColor} mb-2`}>From</label>
                    <input 
                        type="number" 
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        className={`w-full p-3 rounded-lg ${inputBg} ${textColor} border ${borderColor} focus:outline-none focus:ring-2 focus:ring-orange-500`}
                    />
                 </div>
                 <div className="w-24">
                    <select 
                        value={fromUnit} 
                        onChange={(e) => setFromUnit(e.target.value)}
                        className={`w-full p-3 rounded-lg ${inputBg} ${textColor} border ${borderColor} focus:outline-none`}
                    >
                        {units[category].map((u: string) => <option key={u} value={u}>{u}</option>)}
                    </select>
                 </div>
            </div>

            <div className="flex justify-center -my-2 text-orange-500">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                </svg>
            </div>

             <div className="grid grid-cols-[1fr,auto] gap-3 items-end">
                 <div className="flex-grow">
                    <label className={`block text-xs font-bold uppercase tracking-wide ${subTextColor} mb-2`}>To</label>
                    <div className={`w-full p-3 rounded-lg ${inputBg} ${textColor} border ${borderColor} min-h-[50px] flex items-center overflow-x-auto font-mono`}>
                        {result}
                    </div>
                 </div>
                 <div className="w-24">
                    <select 
                        value={toUnit} 
                        onChange={(e) => setToUnit(e.target.value)}
                        className={`w-full p-3 rounded-lg ${inputBg} ${textColor} border ${borderColor} focus:outline-none`}
                    >
                        {units[category].map((u: string) => <option key={u} value={u}>{u}</option>)}
                    </select>
                 </div>
            </div>

            <button 
                onClick={() => {
                    onPasteResult(result);
                    onClose();
                }}
                disabled={!result || result === 'Invalid'}
                className="w-full mt-4 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-lg transition-colors font-semibold shadow-md"
            >
                Use Result
            </button>
            
            {category === 'Currency' && (
                <p className={`text-xs ${subTextColor} mt-1 text-center italic`}>* Rates are approximate.</p>
            )}
        </div>
      </div>
    </>
  );
};

export default UnitConverterPanel;