import React, { useRef, useState } from 'react';
import { Branch } from '../types';
import { TrashIcon, CalculatorIcon } from './Icons';

const MacroHelp = () => {
    const [isOpen, setIsOpen] = useState(false);

    const macros = [
        { name: 'INICIO DE JORNADA / JORNADA DE TRABALHO', desc: 'Marcam o começo de um período de trabalho. A partir destes pontos, as diárias começam a ser contadas.' },
        { name: 'FIM DE JORNADA / INTERJORNADA', desc: 'Encerram o período de trabalho. A contagem de diárias é finalizada nestes pontos.' },
        { name: 'PARADA PERNOITE', desc: 'Indica uma parada para descanso noturno. Garante o pagamento do pernoite para o dia, sem encerrar a jornada.' },
        { name: 'DIREÇÃO / REINICIO DE VIAGEM', desc: 'Também podem ser consideradas como início de jornada se não houver uma jornada em andamento.' },
    ];

    return (
        <div className="mt-2 text-sm">
            <button onClick={() => setIsOpen(!isOpen)} className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1">
                <span>Como as macros funcionam?</span>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                </svg>
            </button>
            {isOpen && (
                <div className="mt-2 p-3 bg-slate-900/70 border border-slate-700 rounded-md space-y-2">
                    {macros.map(macro => (
                         <p key={macro.name}>
                            <strong className="text-slate-300">{macro.name}:</strong>
                            <span className="text-slate-400 ml-1">{macro.desc}</span>
                        </p>
                    ))}
                </div>
            )}
        </div>
    );
}

// FIX: Define the missing CalculatorProps interface.
interface CalculatorProps {
  logText: string;
  setLogText: React.Dispatch<React.SetStateAction<string>>;
  branches: Branch[];
  activeBranchId: string;
  setActiveBranchId: (id: string) => void;
  onCalculate: () => void;
  onClear: () => void;
  isLoading: boolean;
}

export const Calculator: React.FC<CalculatorProps> = ({
  logText,
  setLogText,
  branches,
  activeBranchId,
  setActiveBranchId,
  onCalculate,
  onClear,
  isLoading,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Handle Excel files
      if (file.name.endsWith('.xls') || file.name.endsWith('.xlsx')) {
         const reader = new FileReader();
         reader.onload = (e) => {
             try {
                const data = new Uint8Array(e.target?.result as ArrayBuffer);
                const workbook = window.XLSX.read(data, {type: 'array'});
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];
                // Convert to CSV using semicolon as delimiter to match existing logic
                const csv = window.XLSX.utils.sheet_to_csv(worksheet, { FS: ";" });
                setLogText(csv);
             } catch (error) {
                 console.error("Erro ao ler arquivo Excel", error);
                 alert("Erro ao processar arquivo Excel. Verifique se o formato é válido.");
             }
         };
         reader.readAsArrayBuffer(file);
      } else {
          // Handle Text/CSV files
          const reader = new FileReader();
          reader.onload = (e) => {
            setLogText(e.target?.result as string);
          };
          reader.readAsText(file, 'UTF-8');
      }
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 shadow-lg">
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-3 text-cyan-400">
        <CalculatorIcon />
        Cálculo de Diárias
      </h2>
      
      <div className="space-y-4">
        <div>
          <label htmlFor="branch-select" className="block text-sm font-medium text-slate-400 mb-1">
            Selecione a Filial para o Cálculo
          </label>
          <select
            id="branch-select"
            value={activeBranchId}
            onChange={(e) => setActiveBranchId(e.target.value)}
            className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none"
          >
            {branches.map(branch => (
              <option key={branch.id} value={branch.id}>{branch.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="log-input" className="block text-sm font-medium text-slate-400 mb-1">
            Cole ou carregue os dados de jornada
          </label>
          <textarea
            id="log-input"
            rows={10}
            value={logText}
            onChange={(e) => setLogText(e.target.value)}
            placeholder="Cole o conteúdo do arquivo de log do motorista ou carregue um Excel/CSV..."
            className="w-full bg-slate-900/50 border border-slate-600 rounded-md p-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none text-sm font-mono"
          />
           <MacroHelp />
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input type="file" accept=".txt,.csv,.xls,.xlsx" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
            <button
                onClick={handleUploadClick}
                className="w-full bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l-3.75 3.75M12 9.75l3.75 3.75M3.75 19.5h16.5a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 20.25 4.5H3.75A2.25 2.25 0 0 0 1.5 6.75v10.5A2.25 2.25 0 0 0 3.75 19.5Z" />
                </svg>
                Carregar Arquivo
            </button>
             <button
                onClick={onClear}
                disabled={isLoading}
                className="w-full bg-red-800/80 hover:bg-red-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
            >
                <TrashIcon />
                Limpar Resultados
            </button>
            <button
                onClick={onCalculate}
                disabled={isLoading}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2 sm:col-span-1"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                  Calculando...
                </>
              ) : (
                'Calcular e Adicionar'
              )}
            </button>
        </div>
      </div>
    </div>
  );
};