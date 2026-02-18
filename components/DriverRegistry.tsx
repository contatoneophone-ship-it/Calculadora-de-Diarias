import React, { useRef, useState } from 'react';
import { DriverRegistration } from '../types';
import { parseRegistrationCsv } from '../services/logProcessor';
import { UploadIcon, DownloadTemplateIcon } from './Icons';


interface DriverRegistryProps {
  registeredDrivers: DriverRegistration[];
  setRegisteredDrivers: React.Dispatch<React.SetStateAction<DriverRegistration[]>>;
}

export const DriverRegistry: React.FC<DriverRegistryProps> = ({ registeredDrivers, setRegisteredDrivers }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const drivers = parseRegistrationCsv(text);
        setRegisteredDrivers(drivers);
        alert(`${drivers.length} motoristas importados com sucesso!`);
      } catch (error) {
        console.error("Erro ao importar cadastro:", error);
        alert(`Falha ao importar cadastro: ${error instanceof Error ? error.message : 'Erro desconhecido.'}`);
      }
    };
    reader.readAsText(file, 'UTF-8');
    event.target.value = ''; // Allow re-uploading the same file
  };
  
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleDownloadTemplate = () => {
    const headers = ['OPERAÇÕES', 'EMP', 'CPF', 'COLABORADOR'];
    const exampleRow = ['AP GOIANIA', 'JJC', '123.456.789-00', '"NOME COMPLETO DO MOTORISTA"'];
    // Use semicolon as it's common in Brazilian CSVs to avoid issues with decimal commas
    const csvContent = headers.join(';') + '\n' + exampleRow.join(';');

    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'modelo_cadastro_motoristas.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredDrivers = registeredDrivers.filter(driver =>
    driver.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <input type="file" accept=".csv,.txt" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          onClick={handleImportClick}
          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
        >
          <UploadIcon />
          Importar Cadastro (.csv)
        </button>
        <button
          onClick={handleDownloadTemplate}
          className="w-full bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
        >
          <DownloadTemplateIcon />
          Baixar Modelo (.csv)
        </button>
      </div>

      <div className="mt-4 border-t border-slate-700 pt-4">
        <input 
            type="search"
            placeholder="Buscar por nome..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 px-3 mb-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none text-slate-300"
        />
        <div className="max-h-60 overflow-y-auto">
            {filteredDrivers.length > 0 ? (
            <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-400 uppercase bg-slate-700/50 sticky top-0">
                <tr>
                    <th scope="col" className="px-4 py-2">Nome</th>
                    <th scope="col" className="px-4 py-2">CPF</th>
                    <th scope="col" className="px-4 py-2">Filial</th>
                </tr>
                </thead>
                <tbody>
                {filteredDrivers.map(driver => (
                    <tr key={driver.cpf} className="border-b border-slate-700">
                    <td className="px-4 py-2 font-medium text-white">{driver.name}</td>
                    <td className="px-4 py-2 text-slate-300 font-mono">{driver.cpf}</td>
                    <td className="px-4 py-2 text-slate-300">{driver.branchName}</td>
                    </tr>
                ))}
                </tbody>
            </table>
            ) : (
            <p className="text-center text-slate-400 py-4">
                {registeredDrivers.length > 0 ? 'Nenhum motorista encontrado com esse nome.' : 'Nenhum motorista cadastrado. Importe um arquivo para começar.'}
            </p>
            )}
        </div>
      </div>
    </div>
  );
};
