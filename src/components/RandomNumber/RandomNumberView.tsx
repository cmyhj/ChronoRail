import React, { useState, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '../Common/Button';
import { TextGenerateEffect } from '../ui/text-generate-effect';

export const RandomNumberView: React.FC = () => {
  const [result, setResult] = useState<number | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [lastRange, setLastRange] = useState<number>(0);
  const [flashKey, setFlashKey] = useState(0);

  const generateRandom = useCallback((max: number) => {
    const random = Math.floor(Math.random() * max) + 1;
    setResult(random);
    setLastRange(max);
    setFlashKey((k) => k + 1);
  }, []);

  const handleNumberClick = useCallback(
    (num: number) => {
      generateRandom(num);
    },
    [generateRandom]
  );

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  }, []);

  const handleInputKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        const num = parseInt(inputValue, 10);
        if (num >= 2) {
          generateRandom(num);
        }
      }
    },
    [inputValue, generateRandom]
  );

  const handleRegenerate = useCallback(() => {
    if (lastRange >= 2) {
      generateRandom(lastRange);
    }
  }, [lastRange, generateRandom]);

  const numbers = [2, 3, 4, 5, 6, 7, 8, 9];

  return (
    <div className="h-full flex flex-col overflow-auto">
      <div className="p-4 md:p-6 max-w-[600px] mx-auto w-full">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 mb-7">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-accent uppercase mb-1.5">Utilities</p>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-fg">
              <TextGenerateEffect words="随机数生成器" duration={0.6} className="text-xl sm:text-2xl" />
            </h1>
          </div>
          {result !== null && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRegenerate}
              icon={<RefreshCw size={13} />}
            >
              重新生成
            </Button>
          )}
        </div>

        {/* Result */}
        <div className="relative mb-8 p-10 sm:p-14 bg-panel rounded-2xl border border-line text-center overflow-hidden">
          <div className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />
          {result === null ? (
            <div>
              <div className="text-6xl font-bold text-fg-4 mb-3">?</div>
              <p className="text-[13px] text-fg-3">
                点击下方按钮或输入数字开始
              </p>
            </div>
          ) : (
            <div>
              <div
                key={flashKey}
                className="text-7xl font-bold text-accent mb-2 animate-number-flash tabular-nums"
              >
                {result}
              </div>
              <p className="text-[13px] text-fg-3 tabular-nums">
                1 ~ {lastRange} 的随机数
              </p>
            </div>
          )}
        </div>

        {/* Number pad */}
        <div className="grid grid-cols-3 gap-2.5">
          {numbers.map((num) => (
            <button
              key={num}
              onClick={() => handleNumberClick(num)}
              className="rounded-xl aspect-square bg-card border border-line text-xl font-bold text-fg-2 shadow-sm hover:border-accent/40 hover:bg-accent/10 hover:text-accent active:scale-95 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              {num}
            </button>
          ))}
          <input
            type="number"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleInputKeyDown}
            placeholder="n"
            min="2"
            className="relative p-px rounded-xl aspect-square text-center text-xl font-bold text-fg bg-card border border-line rounded-xl focus:outline-none focus:border-accent placeholder-fg-4 w-full tabular-nums"
          />
        </div>
      </div>
    </div>
  );
};
