
import React, { useState, useCallback, useRef } from 'react';
import { processSubtitleTask } from './services/geminiService';
import { ProcessingResult } from './types';

const App: React.FC = () => {
  const [script, setScript] = useState<string>('');
  const [maxChars, setMaxChars] = useState<number>(15);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<ProcessingResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDraggingScript, setIsDraggingScript] = useState<boolean>(false);
  
  const audioInputRef = useRef<HTMLInputElement>(null);

  const readFileContent = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        setScript(content);
      }
    };
    reader.onerror = () => {
      setError('脚本ファイルの読み込みに失敗しました。');
    };
    reader.readAsText(file);
  };

  const handleAudioFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAudioFile(e.target.files[0]);
    }
  };

  const handleScriptFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readFileContent(file);
  };

  const handleScriptDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingScript(true);
  };

  const handleScriptDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingScript(false);
  };

  const handleScriptDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingScript(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (file.type.includes('text') || file.name.endsWith('.srt') || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
        readFileContent(file);
      } else {
        setError('テキストファイル（.txt, .md, .srt）を選択してください。');
      }
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleSubmit = async () => {
    if (!script.trim()) {
      setError('脚本を入力するか、ファイルをアップロードしてください。');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      let audioBase64 = null;
      if (audioFile) {
        audioBase64 = await fileToBase64(audioFile);
      }
      const data = await processSubtitleTask(script, audioBase64, maxChars);
      setResult(data);
    } catch (err: any) {
      console.error(err);
      setError('処理中にエラーが発生しました。APIキーやファイル形式を確認してください。');
    } finally {
      setLoading(false);
    }
  };

  const downloadSRT = () => {
    if (!result) return;
    const blob = new Blob([result.srtContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'subtitles.srt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <header className="mb-12 text-center">
        <div className="inline-flex items-center justify-center p-3 bg-indigo-600 rounded-2xl mb-4 shadow-xl shadow-indigo-100">
           <i className="fa-solid fa-closed-captioning text-3xl text-white"></i>
        </div>
        <h1 className="text-4xl font-black text-slate-800 mb-2 tracking-tight">
          Subtitle Pro
        </h1>
        <p className="text-slate-500 font-medium">AIによる動画字幕専門校閲・SRT自動生成ツール</p>
      </header>

      {/* Inputs Row - 3 Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        
        {/* 1. Script Input */}
        <section 
          className={`bg-white p-6 rounded-2xl shadow-sm border transition-all flex flex-col h-full relative ${
            isDraggingScript ? 'border-indigo-500 bg-indigo-50 ring-4 ring-indigo-50' : 'border-slate-200'
          }`}
          onDragOver={handleScriptDragOver}
          onDragLeave={handleScriptDragLeave}
          onDrop={handleScriptDrop}
        >
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-md font-bold flex items-center text-slate-700">
              <i className="fa-solid fa-file-lines mr-2 text-indigo-500"></i>
              1. 脚本の入力
            </h2>
            <label className="z-10 text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer bg-indigo-50 px-3 py-1.5 rounded-lg transition-all border border-indigo-100">
              <i className="fa-solid fa-file-import mr-1"></i>
              ファイル選択
              <input
                type="file"
                accept=".txt,.md,.srt"
                className="hidden"
                onChange={handleScriptFileChange}
              />
            </label>
          </div>
          
          <div className="relative flex-grow flex flex-col">
            <textarea
              className={`flex-grow w-full min-h-[160px] p-4 text-sm border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none text-slate-700 leading-relaxed ${
                isDraggingScript ? 'bg-white border-indigo-300' : 'bg-slate-50 border-slate-100'
              }`}
              placeholder="ここに脚本を貼り付けるか、ファイルをドラッグ＆ドロップしてください..."
              value={script}
              onChange={(e) => setScript(e.target.value)}
            />
            {isDraggingScript && (
              <div className="absolute inset-0 bg-indigo-500/10 rounded-xl flex items-center justify-center pointer-events-none">
                <div className="bg-white px-4 py-2 rounded-full shadow-lg border border-indigo-200 flex items-center">
                  <i className="fa-solid fa-file-circle-plus text-indigo-500 mr-2"></i>
                  <span className="text-indigo-700 font-bold text-xs">ドロップして脚本を読み込む</span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 2. Audio Input */}
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col h-full">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-md font-bold flex items-center text-slate-700">
              <i className="fa-solid fa-microphone-lines mr-2 text-rose-500"></i>
              2. 音声の入力
            </h2>
            <button 
              onClick={() => audioInputRef.current?.click()}
              className="text-xs font-bold text-rose-600 hover:text-rose-800 cursor-pointer bg-rose-50 px-3 py-1.5 rounded-lg transition-all border border-rose-100"
            >
              <i className="fa-solid fa-file-audio mr-1"></i>
              ファイル選択
            </button>
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              onChange={handleAudioFileChange}
              className="hidden"
            />
          </div>
          
          <div className="flex-grow">
            <div 
              onClick={() => audioInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('bg-rose-50', 'border-rose-300'); }}
              onDragLeave={(e) => { e.preventDefault(); e.currentTarget.classList.remove('bg-rose-50', 'border-rose-300'); }}
              onDrop={(e) => {
                e.preventDefault();
                e.currentTarget.classList.remove('bg-rose-50', 'border-rose-300');
                if (e.dataTransfer.files?.[0]) setAudioFile(e.dataTransfer.files[0]);
              }}
              className={`relative group flex flex-col items-center justify-center w-full h-full min-h-[160px] border-2 border-dashed rounded-xl cursor-pointer transition-all ${
                audioFile 
                ? 'bg-emerald-50 border-emerald-200' 
                : 'border-slate-200 hover:bg-rose-50 hover:border-rose-200'
              }`}
            >
              <div className="flex flex-col items-center justify-center p-6 text-center">
                {audioFile ? (
                  <>
                    <i className="fa-solid fa-circle-check text-3xl text-emerald-500 mb-3 animate-bounce"></i>
                    <p className="text-xs font-bold text-emerald-800 max-w-full truncate px-2">{audioFile.name}</p>
                    <p className="text-[10px] text-emerald-600 mt-1 uppercase tracking-widest font-black">Ready to process</p>
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-cloud-arrow-up text-3xl text-slate-400 group-hover:text-rose-500 mb-3"></i>
                    <p className="text-xs text-slate-500 font-medium">クリックまたはドラッグでアップロード</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Settings & Action */}
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col h-full">
          <h2 className="text-md font-bold mb-4 flex items-center text-slate-700">
            <i className="fa-solid fa-sliders mr-2 text-amber-500"></i>
            3. 字幕の設定
          </h2>
          <div className="space-y-6 flex-grow flex flex-col justify-between">
            <div>
              <label className="block text-[10px] font-black text-slate-400 mb-4 uppercase tracking-[0.2em]">
                1行あたりの最大文字数
              </label>
              <div className="flex items-center gap-6">
                <input
                  type="range"
                  min="5"
                  max="30"
                  value={maxChars}
                  onChange={(e) => setMaxChars(parseInt(e.target.value))}
                  className="flex-grow h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <span className="text-2xl font-black text-indigo-600 w-10 text-center">{maxChars}</span>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={handleSubmit}
                disabled={loading}
                className={`w-full py-4 rounded-xl font-black text-white transition-all flex items-center justify-center text-lg shadow-2xl ${
                  loading 
                  ? 'bg-slate-300 cursor-not-allowed shadow-none' 
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200 hover:shadow-indigo-300 active:scale-[0.97]'
                }`}
              >
                {loading ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin mr-3"></i>
                    校閲中...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-wand-magic-sparkles mr-3"></i>
                    字幕を生成
                  </>
                )}
              </button>

              {error && (
                <div className="p-3 bg-red-50 text-red-600 text-xs font-bold rounded-lg border border-red-100 flex items-center">
                  <i className="fa-solid fa-triangle-exclamation mr-2"></i>
                  {error}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Full Width Results Area */}
      <div className="space-y-8">
        {!result && !loading && (
          <div className="h-80 flex flex-col items-center justify-center text-slate-300 border-2 border-dashed border-slate-200 rounded-3xl bg-white/40">
            <i className="fa-solid fa-clapperboard text-8xl mb-6 opacity-10"></i>
            <p className="text-xl font-bold opacity-40 uppercase tracking-tighter">WORKFLOW INITIALIZED</p>
            <p className="text-sm opacity-30 mt-2">ステップ1〜3を完了して字幕を生成してください</p>
          </div>
        )}

        {result && (
          <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000 grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Left Col: Intermediate & Changes */}
            <div className="space-y-8">
              <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                <h2 className="text-xl font-black mb-6 flex items-center text-slate-800">
                  <i className="fa-solid fa-list-check mr-3 text-emerald-500"></i>
                  中間脚本
                </h2>
                <div className="max-h-[400px] overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                  {result.intermediateScript.map((line, idx) => (
                    <div key={idx} className="flex gap-4 text-sm border-b border-slate-50 py-3 hover:bg-slate-50 transition-colors px-3 rounded-xl">
                      <span className="font-black text-indigo-600 min-w-[80px] text-[10px] uppercase tracking-wider bg-indigo-50 px-2 py-1 rounded flex items-center justify-center self-start mt-0.5">
                        {line.speaker}
                      </span>
                      <span className="text-slate-700 leading-relaxed font-medium">{line.text}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                <h2 className="text-xl font-black mb-6 flex items-center text-slate-800">
                  <i className="fa-solid fa-clock-rotate-left mr-3 text-amber-500"></i>
                  修正履歴
                </h2>
                <div className="overflow-x-auto rounded-2xl border border-slate-100 custom-scrollbar">
                  <table className="w-full text-xs text-left table-fixed">
                    <thead className="bg-slate-50 text-slate-400 uppercase text-[10px] font-black tracking-[0.2em]">
                      <tr>
                        <th className="px-4 py-4 w-[35%] min-w-[180px]">元のテキスト</th>
                        <th className="px-4 py-4 w-[35%] min-w-[180px]">修正後</th>
                        <th className="px-4 py-4 w-[30%] min-w-[140px]">理由</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.changes.map((change, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-5 text-slate-500 line-through decoration-slate-400 italic opacity-90 leading-relaxed break-words align-top">
                            {change.original}
                          </td>
                          <td className="px-4 py-5 text-slate-900 font-bold leading-relaxed break-words align-top">
                            {change.revised}
                          </td>
                          <td className="px-4 py-5 align-top">
                            <div className="text-slate-500 text-[10px] font-bold bg-slate-100 px-3 py-2 rounded-lg break-words leading-normal">
                              {change.reason}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            {/* Right Col: SRT Preview */}
            <div className="h-full">
              <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 h-full flex flex-col sticky top-8">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-black flex items-center text-slate-800">
                    <i className="fa-solid fa-closed-captioning mr-3 text-blue-500"></i>
                    SRT プレビュー
                  </h2>
                  <button
                    onClick={downloadSRT}
                    className="px-6 py-3 bg-blue-600 text-white rounded-2xl text-sm font-black hover:bg-blue-700 flex items-center transition-all shadow-xl shadow-blue-100 active:scale-95"
                  >
                    <i className="fa-solid fa-download mr-2"></i>
                    DOWNLOAD
                  </button>
                </div>
                <div className="bg-slate-900 rounded-2xl p-6 font-mono text-[13px] text-slate-300 flex-grow overflow-y-auto custom-scrollbar shadow-inner border border-slate-800">
                  <pre className="whitespace-pre-wrap leading-loose opacity-90">{result.srtContent}</pre>
                </div>
              </section>
            </div>

          </div>
        )}
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 20px;
          border: 2px solid transparent;
          background-clip: content-box;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
    </div>
  );
};

export default App;
