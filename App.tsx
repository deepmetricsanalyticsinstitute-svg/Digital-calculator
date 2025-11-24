import React, { useState, useEffect, useRef } from 'react';
import CalculatorButton from './components/CalculatorButton';
import HistoryPanel from './components/HistoryPanel';
import UnitConverterPanel from './components/UnitConverterPanel';

// FIX: Add SpeechRecognition types to the global window object to resolve TypeScript errors.
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

// For browsers that support SpeechRecognition under a vendor prefix.
// FIX: Renamed to SpeechRecognitionAPI to avoid shadowing the global SpeechRecognition type (if it existed).
const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;

const App: React.FC = () => {
  const [displayValue, setDisplayValue] = useState<string>('0');
  const [firstOperand, setFirstOperand] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForSecondOperand, setWaitingForSecondOperand] = useState<boolean>(false);
  const [angleMode, setAngleMode] = useState<'rad' | 'deg'>('rad');
  const [history, setHistory] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [showConverter, setShowConverter] = useState<boolean>(false);
  const [memory, setMemory] = useState<number>(() => {
    const saved = localStorage.getItem('calculator_memory');
    return saved ? parseFloat(saved) : 0;
  });
  
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const savedTheme = localStorage.getItem('calculator_theme');
    return (savedTheme === 'light' || savedTheme === 'dark') ? savedTheme : 'dark';
  });

  // Speech recognition state
  const [isListening, setIsListening] = useState<boolean>(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  // FIX: Use 'any' for the ref type since SpeechRecognition type is not available in the global scope.
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    localStorage.setItem('calculator_memory', String(memory));
  }, [memory]);

  useEffect(() => {
    localStorage.setItem('calculator_theme', theme);
  }, [theme]);

  useEffect(() => {
    // FIX: Use renamed constant to check for browser support.
    if (!SpeechRecognitionAPI) {
      setSpeechError("Speech recognition is not supported in this browser.");
      return;
    }

    // FIX: Use renamed constant to instantiate SpeechRecognition.
    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      setSpeechError(null);
    };

    recognition.onerror = (event: any) => {
      if (event.error !== 'no-speech') {
        setSpeechError(`Error: ${event.error}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      // Automatically press equals if an operation is pending
      if (operator && firstOperand !== null && !waitingForSecondOperand) {
        handleEquals();
      }
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[event.results.length - 1][0].transcript.trim();
      processSpeech(transcript);
    };

    recognitionRef.current = recognition;
  }, [operator, firstOperand, waitingForSecondOperand]); // Re-create handler closures when state changes

  const processSpeech = (transcript: string): void => {
    clearAll();
    let processedTranscript = transcript.toLowerCase();
    
    const replacements: { [key: string]: string } = {
        'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5',
        'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'zero': '0',
        'point': '.', 'dot': '.',
        'plus': '+', 'add': '+',
        'minus': '-', 'subtract': '-',
        'times': '*', 'multiply by': '*', 'multiplied by': '*',
        'divided by': '/', 'divide': '/',
        'power': '^', 'to the power of': '^'
    };

    // Replace multi-word phrases first
    processedTranscript = processedTranscript
      .replace(/multiply by/g, ' * ')
      .replace(/multiplied by/g, ' * ')
      .replace(/divided by/g, ' / ')
      .replace(/to the power of/g, ' ^ ');
    
    const parts = processedTranscript.split(' ');

    let commandQueue: (() => void)[] = [];
    
    // Handle specific phrases like "square root of 64"
    if (processedTranscript.startsWith('square root of')) {
        const numberPart = processedTranscript.substring('square root of'.length).trim();
        const numericValue = numberPart.split('').map(char => replacements[char] || char).join('');
        setDisplayValue(numericValue);
        commandQueue.push(handleSquareRoot);
    } else {
        parts.forEach(part => {
            if (replacements[part]) {
                const action = replacements[part];
                if (['+', '-', '*', '/', '^'].includes(action)) {
                    commandQueue.push(() => performOperation(action));
                } else {
                    commandQueue.push(() => inputDigit(action));
                }
            } else if (!isNaN(parseFloat(part))) {
                commandQueue.push(() => {
                    if (waitingForSecondOperand) {
                        setDisplayValue(part);
                        setWaitingForSecondOperand(false);
                    } else {
                        setDisplayValue(displayValue === '0' ? part : displayValue + part);
                    }
                });
            }
        });
    }

    // Execute commands sequentially
    commandQueue.forEach(cmd => cmd());
  };


  const handleListen = () => {
    if (isListening || !recognitionRef.current) {
      return;
    }
    try {
        recognitionRef.current.start();
    } catch (e) {
        console.error("Speech recognition could not be started: ", e);
        setSpeechError("Could not start listening. Please check permissions.");
    }
  };


  const inputDigit = (digit: string): void => {
    if (waitingForSecondOperand) {
      setDisplayValue(digit);
      setWaitingForSecondOperand(false);
    } else {
      setDisplayValue(displayValue === '0' ? digit : displayValue + digit);
    }
  };

  const inputDecimal = (): void => {
    if (waitingForSecondOperand) {
      setDisplayValue('0.');
      setWaitingForSecondOperand(false);
      return;
    }
    if (!displayValue.includes('.')) {
      setDisplayValue(displayValue + '.');
    }
  };

  const clearAll = (): void => {
    setDisplayValue('0');
    setFirstOperand(null);
    setOperator(null);
    setWaitingForSecondOperand(false);
  };

  const handleBackspace = (): void => {
    if (!waitingForSecondOperand && displayValue.length > 0) {
        if (displayValue.length === 1) {
            setDisplayValue('0');
        } else {
            setDisplayValue(displayValue.slice(0, -1));
        }
    }
  };
  
  const toggleSign = (): void => {
    setDisplayValue(
      displayValue.charAt(0) === '-'
        ? displayValue.substring(1)
        : '-' + displayValue
    );
  };

  const applyUnaryOperation = (operation: (n: number) => number, getExpression: (n: number) => string): void => {
    const inputValue = parseFloat(displayValue);
    if (isNaN(inputValue)) return;
    const result = operation(inputValue);

    const expression = getExpression(inputValue);
    setHistory(prevHistory => [`${expression} = ${result}`, ...prevHistory].slice(0, 50));
    
    setDisplayValue(String(result));
    setWaitingForSecondOperand(true);
  };

  const inputPercent = (): void => {
    applyUnaryOperation(n => n / 100, n => `${n}%`);
  };

  const toggleAngleMode = (): void => {
    setAngleMode(prevMode => (prevMode === 'rad' ? 'deg' : 'rad'));
  };

  const toggleTheme = (): void => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleTrig = (func: 'sin' | 'cos' | 'tan') => {
    applyUnaryOperation((n) => {
      const radians = angleMode === 'deg' ? n * (Math.PI / 180) : n;
      switch (func) {
        case 'sin':
          return Math.sin(radians);
        case 'cos':
          return Math.cos(radians);
        case 'tan':
          const cosVal = Math.cos(radians);
          if (Math.abs(cosVal) < 1e-15) return NaN;
          return Math.tan(radians);
        default:
          return NaN;
      }
    }, n => `${func}(${n})`);
  };

  const handleSquareRoot = () => applyUnaryOperation(Math.sqrt, n => `√(${n})`);
  const handleSquare = () => applyUnaryOperation((n) => Math.pow(n, 2), n => `sqr(${n})`);

  // Memory Functions
  const handleMemoryClear = () => {
    setMemory(0);
    setWaitingForSecondOperand(true);
  };

  const handleMemoryRecall = () => {
    setDisplayValue(String(memory));
    setWaitingForSecondOperand(true);
  };

  const handleMemoryAdd = () => {
    setMemory((prev) => prev + parseFloat(displayValue));
    setWaitingForSecondOperand(true);
  };

  const handleMemorySubtract = () => {
    setMemory((prev) => prev - parseFloat(displayValue));
    setWaitingForSecondOperand(true);
  };

  const performOperation = (nextOperator: string): void => {
    const inputValue = parseFloat(displayValue);

    if (firstOperand === null) {
      setFirstOperand(inputValue);
    } else if (operator) {
      const result = calculate(firstOperand, inputValue, operator);
      setDisplayValue(String(result));
      setFirstOperand(result);
    }

    setWaitingForSecondOperand(true);
    setOperator(nextOperator);
  };

  const calculate = (first: number, second: number, op: string): number => {
    switch (op) {
      case '+':
        return first + second;
      case '-':
        return first - second;
      case '*':
        return first * second;
      case '/':
        return first / second;
      case '^':
        return Math.pow(first, second);
      default:
        return second;
    }
  };

  const getOperatorSymbol = (op: string): string => {
    switch (op) {
      case '*': return '×';
      case '/': return '÷';
      default: return op;
    }
  };
  
  const handleEquals = (): void => {
      if (operator && firstOperand !== null) {
          const inputValue = parseFloat(displayValue);
          const result = calculate(firstOperand, inputValue, operator);
          
          const expression = `${firstOperand} ${getOperatorSymbol(operator)} ${inputValue}`;
          setHistory(prevHistory => [`${expression} = ${result}`, ...prevHistory].slice(0, 50));

          setDisplayValue(String(result));
          setFirstOperand(null);
          setOperator(null);
          setWaitingForSecondOperand(true);
      }
  }

  const recallFromHistory = (calculation: string) => {
    const result = calculation.split(' = ')[1];
    if (result) {
        setDisplayValue(result);
        setFirstOperand(null);
        setOperator(null);
        setWaitingForSecondOperand(true);
        setShowHistory(false);
    }
  };

  const handlePasteConverterResult = (result: string) => {
    setDisplayValue(result);
    setWaitingForSecondOperand(false);
  };

  const clearHistory = () => setHistory([]);

  // Handle keyboard input
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const { key } = event;

      if (showHistory || showConverter) {
        if (key === 'Escape') {
            setShowHistory(false);
            setShowConverter(false);
            event.preventDefault();
        }
        return;
      }

      if (key >= '0' && key <= '9') {
        event.preventDefault();
        inputDigit(key);
      } else if (key === '.') {
        event.preventDefault();
        inputDecimal();
      } else if (['+', '-', '*', '/', '^'].includes(key)) {
        event.preventDefault();
        performOperation(key);
      } else if (key === 'Enter' || key === '=') {
        event.preventDefault();
        handleEquals();
      } else if (key === 'Backspace') {
        event.preventDefault();
        handleBackspace();
      } else if (key === 'Escape') {
        event.preventDefault();
        clearAll();
      } else if (key === '%') {
        event.preventDefault();
        inputPercent();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [displayValue, waitingForSecondOperand, operator, firstOperand, showHistory, showConverter, inputDigit, inputDecimal, performOperation, handleEquals, clearAll, inputPercent, handleBackspace]);

  const isCleared = displayValue === '0' && firstOperand === null;
  const displayFontSize = displayValue.length > 9 ? 'text-4xl' : 'text-6xl';

  // Dynamic Styles
  const bgColor = theme === 'dark' ? 'bg-gray-900' : 'bg-gray-200';
  const calcBgColor = theme === 'dark' ? 'bg-black' : 'bg-white';
  const textColor = theme === 'dark' ? 'text-white' : 'text-gray-900';
  const iconColor = theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900';
  const memoryIndicatorColor = theme === 'dark' ? 'text-white' : 'text-gray-900';

  return (
    <>
      <div className={`${bgColor} min-h-screen flex items-center justify-center font-sans transition-colors duration-300`}>
        <div className="w-full max-w-xs sm:max-w-sm">
          <div className={`${calcBgColor} rounded-3xl shadow-2xl p-4 transition-colors duration-300`}>
            <div className="flex justify-between items-center h-8 pr-2 pl-2">
                <button 
                  onClick={handleListen} 
                  disabled={!SpeechRecognitionAPI}
                  className={`transition-colors ${isListening ? 'text-red-500 animate-pulse' : iconColor}`}
                  aria-label="Use voice input"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                    </svg>
                </button>
                <div className="flex gap-3">
                  <button 
                      onClick={() => setShowConverter(true)} 
                      className={`transition-colors ${iconColor}`}
                      aria-label="Open Unit Converter"
                  >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                  </button>
                  <button
                    onClick={toggleTheme}
                    className={`transition-colors ${iconColor}`}
                    aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                  >
                    {theme === 'dark' ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                      </svg>
                    ) : (
                       <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                      </svg>
                    )}
                  </button>
                  <button 
                      onClick={() => setShowHistory(true)} 
                      className={`transition-colors ${iconColor}`}
                      aria-label="View calculation history"
                  >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                  </button>
                </div>
            </div>
            <div className="h-6 text-center text-gray-400 text-sm mb-1 relative">
                {isListening ? "Listening..." : speechError || " "}
                {memory !== 0 && (
                  <span className={`absolute right-2 top-0 font-bold ${memoryIndicatorColor}`}>M</span>
                )}
            </div>
            <div className={`${textColor} text-right ${displayFontSize} font-light mb-4 px-4 break-words h-24 flex items-end justify-end transition-colors`}>
              {displayValue}
            </div>
            <div className="grid grid-cols-4 gap-3">
              <CalculatorButton theme={theme} variant="dark-gray" onClick={() => handleTrig('sin')}>sin</CalculatorButton>
              <CalculatorButton theme={theme} variant="dark-gray" onClick={() => handleTrig('cos')}>cos</CalculatorButton>
              <CalculatorButton theme={theme} variant="dark-gray" onClick={() => handleTrig('tan')}>tan</CalculatorButton>
              <CalculatorButton theme={theme} variant="dark-gray" onClick={toggleAngleMode}>
                {angleMode.toUpperCase()}
              </CalculatorButton>

              <CalculatorButton theme={theme} variant="dark-gray" onClick={handleMemoryClear}>MC</CalculatorButton>
              <CalculatorButton theme={theme} variant="dark-gray" onClick={handleMemoryRecall}>MR</CalculatorButton>
              <CalculatorButton theme={theme} variant="dark-gray" onClick={handleMemoryAdd}>M+</CalculatorButton>
              <CalculatorButton theme={theme} variant="dark-gray" onClick={handleMemorySubtract}>M-</CalculatorButton>

              <CalculatorButton theme={theme} variant="dark-gray" onClick={handleSquareRoot}>√</CalculatorButton>
              <CalculatorButton theme={theme} variant="dark-gray" onClick={handleSquare}>x²</CalculatorButton>
              <CalculatorButton theme={theme} variant="dark-gray" onClick={() => performOperation('^')}>xʸ</CalculatorButton>
              <CalculatorButton theme={theme} variant="operator" onClick={() => performOperation('/')}>
                ÷
              </CalculatorButton>
              
              <CalculatorButton theme={theme} variant="light" onClick={clearAll}>
                {isCleared ? 'AC' : 'C'}
              </CalculatorButton>
              <CalculatorButton theme={theme} variant="light" onClick={toggleSign}>
                +/-
              </CalculatorButton>
              <CalculatorButton theme={theme} variant="light" onClick={inputPercent}>
                %
              </CalculatorButton>
              <CalculatorButton theme={theme} variant="operator" onClick={() => performOperation('*')}>
                ×
              </CalculatorButton>

              <CalculatorButton theme={theme} variant="dark" onClick={() => inputDigit('7')}>
                7
              </CalculatorButton>
              <CalculatorButton theme={theme} variant="dark" onClick={() => inputDigit('8')}>
                8
              </CalculatorButton>
              <CalculatorButton theme={theme} variant="dark" onClick={() => inputDigit('9')}>
                9
              </CalculatorButton>
              <CalculatorButton theme={theme} variant="operator" onClick={() => performOperation('-')}>
                -
              </CalculatorButton>

              <CalculatorButton theme={theme} variant="dark" onClick={() => inputDigit('4')}>
                4
              </CalculatorButton>
              <CalculatorButton theme={theme} variant="dark" onClick={() => inputDigit('5')}>
                5
              </CalculatorButton>
              <CalculatorButton theme={theme} variant="dark" onClick={() => inputDigit('6')}>
                6
              </CalculatorButton>
              <CalculatorButton theme={theme} variant="operator" onClick={() => performOperation('+')}>
                +
              </CalculatorButton>
              
              <CalculatorButton theme={theme} variant="dark" onClick={() => inputDigit('1')}>
                1
              </CalculatorButton>
              <CalculatorButton theme={theme} variant="dark" onClick={() => inputDigit('2')}>
                2
              </CalculatorButton>
              <CalculatorButton theme={theme} variant="dark" onClick={() => inputDigit('3')}>
                3
              </CalculatorButton>
              <CalculatorButton theme={theme} variant="dark" onClick={handleBackspace} aria-label="Backspace">
                ⌫
              </CalculatorButton>

              <CalculatorButton theme={theme} variant="dark" className="col-start-1 col-end-3" onClick={() => inputDigit('0')}>0</CalculatorButton>
              <CalculatorButton theme={theme} variant="dark" onClick={inputDecimal}>.</CalculatorButton>
              <CalculatorButton theme={theme} variant="operator" onClick={handleEquals}>=</CalculatorButton>
            </div>
          </div>
        </div>
      </div>
      <HistoryPanel
        history={history}
        show={showHistory}
        onClose={() => setShowHistory(false)}
        onRecall={recallFromHistory}
        onClear={clearHistory}
        theme={theme}
      />
      <UnitConverterPanel 
        show={showConverter} 
        onClose={() => setShowConverter(false)} 
        theme={theme}
        onPasteResult={handlePasteConverterResult}
      />
    </>
  );
};

export default App;