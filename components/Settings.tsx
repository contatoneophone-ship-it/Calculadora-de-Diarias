import React, { useState, useRef } from 'react';
import { Branch, AllowanceValues, BackupData } from '../types';
import { SaveIcon, RestoreIcon, RefreshIcon } from './Icons';

interface SettingsProps {
  branches: Branch[];
  setBranches: React.Dispatch<React.SetStateAction<Branch[]>>;
  activeBranchId: string;
  setActiveBranchId: (id: string) => void;
  onResetApp: () => void;
}

const BranchSettings: React.FC<{
    branch: Branch;
    handleBranchChange: (id: string, field: string, value: any, subField?: string) => void;
    handleRemoveBranch: (id: string) => void;
    setBranches: React.Dispatch<React.SetStateAction<Branch[]>>;
}> = ({ branch, handleBranchChange, handleRemoveBranch, setBranches }) => {
    const [newHoliday, setNewHoliday] = useState('');

    const handleAddHoliday = () => {
        if (!newHoliday) return;
        const currentHolidays = branch.holidays || [];
        if (currentHolidays.includes(newHoliday)) {
            alert('Este feriado já foi adicionado.');
            return;
        }
        const updatedHolidays = [...currentHolidays, newHoliday].sort();
        setBranches(prev => prev.map(b => b.id === branch.id ? { ...b, holidays: updatedHolidays } : b));
        setNewHoliday('');
    };

    const handleRemoveHoliday = (holidayToRemove: string) => {
        const updatedHolidays = (branch.holidays || []).filter(h => h !== holidayToRemove);
        setBranches(prev => prev.map(b => b.id === branch.id ? { ...b, holidays: updatedHolidays } : b));
    };

    const isStandardMode = !branch.calculationMode || branch.calculationMode === 'standard';

    return (
        <div className="mb-4 last:mb-0 p-4 border border-slate-700 rounded-lg bg-slate-800/50">
            <div className="flex justify-between items-center mb-3">
                <input
                    type="text"
                    value={branch.name}
                    onChange={e => handleBranchChange(branch.id, 'name', e.target.value)}
                    className="bg-transparent border-b-2 border-slate-600 focus:border-cyan-400 focus:outline-none text-xl w-full"
                />
                <button onClick={() => handleRemoveBranch(branch.id)} className="ml-4 text-red-500 hover:text-red-400 transition-colors p-1 rounded-full">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.124-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.077-2.09.921-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                    </svg>
                </button>
            </div>
            <div className="grid grid-cols-1 gap-4 mb-4">
                 <div>
                    <label className="text-sm font-medium text-slate-400">Modo de Cálculo</label>
                    <select
                        value={branch.calculationMode || 'standard'}
                        onChange={e => handleBranchChange(branch.id, 'calculationMode', e.target.value)}
                        className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none"
                    >
                        <option value="standard">Padrão</option>
                        <option value="apenas_diarias">Apenas Diárias</option>
                        <option value="cuiaba_daily">Meia</option>
                        <option value="goiania_flat">Fixa</option>
                    </select>
                </div>
            </div>

            {branch.calculationMode === 'apenas_diarias' && (
              <div className="grid grid-cols-1 gap-4 mb-4">
                <div>
                    <label className="text-sm font-medium text-slate-400">Valor Diária</label>
                    <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">R$</span>
                        <input
                            type="number" step="0.01"
                            value={branch.cuiabaFullDayValue || 0}
                            onChange={e => handleBranchChange(branch.id, 'cuiabaFullDayValue', e.target.value)}
                            className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 pl-10 pr-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none"
                        />
                    </div>
                </div>
              </div>
            )}

            {branch.calculationMode === 'cuiaba_daily' && (
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                    <label className="text-sm font-medium text-slate-400">Diária Cheia</label>
                    <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">R$</span>
                        <input
                            type="number" step="0.01"
                            value={branch.cuiabaFullDayValue || 0}
                            onChange={e => handleBranchChange(branch.id, 'cuiabaFullDayValue', e.target.value)}
                            className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 pl-10 pr-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none"
                        />
                    </div>
                </div>
                <div>
                    <label className="text-sm font-medium text-slate-400">Último Dia (Meia)</label>
                    <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">R$</span>
                        <input
                            type="number" step="0.01"
                            value={branch.cuiabaLastDayValue || 0}
                            onChange={e => handleBranchChange(branch.id, 'cuiabaLastDayValue', e.target.value)}
                            className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 pl-10 pr-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none"
                        />
                    </div>
                </div>
              </div>
            )}

            {branch.calculationMode === 'goiania_flat' && (
              <div className="grid grid-cols-1 gap-4 mb-4">
                <div>
                    <label className="text-sm font-medium text-slate-400">Valor Fixo</label>
                    <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">R$</span>
                        <input
                            type="number" step="0.01"
                            value={branch.goianiaFlatRate || 0}
                            onChange={e => handleBranchChange(branch.id, 'goianiaFlatRate', e.target.value)}
                            className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 pl-10 pr-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none"
                        />
                    </div>
                </div>
              </div>
            )}

            {isStandardMode && (
              <>
                <div className="grid grid-cols-2 gap-4 mb-4">
                    {(Object.keys(branch.allowances) as (keyof AllowanceValues)[]).map((key) => (
                    <div key={key}>
                        <label className="text-sm font-medium text-slate-400 capitalize">{key}</label>
                        <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">R$</span>
                        <input
                            type="number"
                            step="0.01"
                            value={branch.allowances[key]}
                            onChange={e => handleBranchChange(branch.id, 'allowances', e.target.value, key)}
                            className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 pl-10 pr-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none"
                        />
                        </div>
                    </div>
                    ))}
                </div>
                 <div className="mt-4 pt-4 border-t border-slate-700">
                    <h4 className="text-lg font-semibold text-slate-300 mb-2">Horários de Corte para Refeições</h4>
                     <div className="grid grid-cols-3 gap-4 mb-4">
                        {(Object.keys(branch.mealCutoffTimes || {}) as (keyof Branch['mealCutoffTimes'])[]).map((key) => (
                            <div key={key}>
                                <label className="text-sm font-medium text-slate-400 capitalize">{key}</label>
                                <input
                                    type="time"
                                    value={branch.mealCutoffTimes ? branch.mealCutoffTimes[key] : '00:00'}
                                    onChange={e => handleBranchChange(branch.id, 'mealCutoffTimes', e.target.value, key)}
                                    className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none text-slate-300"
                                />
                            </div>
                        ))}
                    </div>
                </div>
                <div className='space-y-4 mt-4 pt-4 border-t border-slate-700'>
                    <div className="flex items-center gap-3">
                        <input 
                            type="checkbox"
                            id={`payFullDay-${branch.id}`}
                            checked={branch.payFullAllowanceWhenAway || false}
                            onChange={e => handleBranchChange(branch.id, 'payFullAllowanceWhenAway', e.target.checked)}
                            className="h-4 w-4 rounded border-slate-500 bg-slate-700 text-cyan-600 focus:ring-cyan-500"
                        />
                        <label htmlFor={`payFullDay-${branch.id}`} className="text-sm font-medium text-slate-300">
                           Pagar Diária Cheia fora da base
                        </label>
                    </div>
                    {branch.payFullAllowanceWhenAway && (
                        <div>
                            <label className="text-sm font-medium text-slate-400">Valor Diária Cheia</label>
                            <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">R$</span>
                            <input
                                type="number"
                                step="0.01"
                                value={branch.fullAllowanceValue || 0}
                                onChange={e => handleBranchChange(branch.id, 'fullAllowanceValue', e.target.value)}
                                className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 pl-10 pr-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none"
                            />
                            </div>
                        </div>
                    )}
                </div>
              </>
            )}
            <div className="mt-4 pt-4 border-t border-slate-700">
                 <h4 className="text-lg font-semibold text-slate-300 mb-2">Feriados da Filial</h4>
                 <div className="flex gap-2 mb-3">
                    <input 
                        type="date"
                        value={newHoliday}
                        onChange={e => setNewHoliday(e.target.value)}
                        className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none text-slate-300"
                    />
                    <button onClick={handleAddHoliday} className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold p-2 rounded-lg transition-colors flex-shrink-0">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                           <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                    </button>
                 </div>
                 <ul className="space-y-1 max-h-32 overflow-y-auto">
                    {(branch.holidays || []).map(holiday => (
                        <li key={holiday} className="flex justify-between items-center bg-slate-700/50 p-2 rounded-md text-sm">
                           <span>{new Date(holiday + 'T00:00:00').toLocaleDateString('pt-BR')}</span>
                           <button onClick={() => handleRemoveHoliday(holiday)} className="text-slate-500 hover:text-red-400">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                                </svg>
                           </button>
                        </li>
                    ))}
                 </ul>
            </div>
        </div>
    );
};

export const Settings: React.FC<SettingsProps> = ({ branches, setBranches, activeBranchId, setActiveBranchId, onResetApp }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddBranch = () => {
    const newBranch: Branch = {
      id: `branch_${Date.now()}`,
      name: 'Nova Filial',
      allowances: { cafe: 0, almoco: 0, jantar: 0, pernoite: 0 },
      holidays: [],
      calculationMode: 'standard',
      payFullAllowanceWhenAway: false,
      fullAllowanceValue: 0,
      mealCutoffTimes: { cafe: '06:00', almoco: '12:30', jantar: '19:00' },
    };
    const newBranches = [...branches, newBranch];
    setBranches(newBranches);
    setActiveBranchId(newBranch.id);
  };
  
  const handleRemoveBranch = (id: string) => {
    if (branches.length <= 1) {
        alert("Não é possível remover a última filial.");
        return;
    }
    const newBranches = branches.filter(b => b.id !== id);
    setBranches(newBranches);
    if(activeBranchId === id) {
        setActiveBranchId(newBranches[0].id);
    }
  };

  const handleBranchChange = (id: string, field: string, value: any, subField?: string) => {
    setBranches(prevBranches =>
        prevBranches.map(branch => {
            if (branch.id === id) {
                if (subField && (field === 'allowances' || field === 'mealCutoffTimes')) {
                    const updatedFieldData = {
                        ...(branch[field] || {}),
                        [subField]: field === 'allowances' ? Number(value) : value
                    };
                    return { ...branch, [field]: updatedFieldData };
                }
                return { ...branch, [field]: value };
            }
            return branch;
        })
    );
};

  const handleSaveBackup = () => {
    const backupData: BackupData = { branches, activeBranchId };
    const jsonString = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const date = new Date().toISOString().split('T')[0];
    a.href = url;
    a.download = `backup_diarias_${date}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRestoreClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const text = e.target?.result as string;
            const data = JSON.parse(text) as BackupData;

            if (data && Array.isArray(data.branches) && typeof data.activeBranchId === 'string') {
                setBranches(data.branches);
                setActiveBranchId(data.activeBranchId);
                alert('Backup restaurado com sucesso!');
            } else {
                throw new Error('Formato de arquivo inválido.');
            }
        } catch (error) {
            console.error("Erro ao restaurar backup:", error);
            alert('Falha ao restaurar o backup. O arquivo pode estar corrompido ou em formato incorreto.');
        }
    };
    reader.readAsText(file);
    // Reset file input value to allow re-uploading the same file
    event.target.value = '';
  };
  
  return (
    <div>
      <div className="space-y-4">
        {branches.map(branch => (
          <BranchSettings
            key={branch.id}
            branch={branch}
            handleBranchChange={handleBranchChange}
            handleRemoveBranch={handleRemoveBranch}
            setBranches={setBranches}
          />
        ))}
      </div>
      <button
        onClick={handleAddBranch}
        className="mt-6 w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
        Adicionar Filial
      </button>

      <div className="mt-4 pt-4 border-t border-slate-700 flex flex-col sm:flex-row gap-3">
        <input type="file" accept=".json" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
        <button
            onClick={handleSaveBackup}
            className="w-full sm:w-auto flex-1 bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
        >
            <SaveIcon />
            Salvar Backup
        </button>
        <button
            onClick={handleRestoreClick}
            className="w-full sm:w-auto flex-1 bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
        >
            <RestoreIcon />
            Restaurar Backup
        </button>
      </div>

      <div className="mt-4 pt-4 border-t border-red-700/50">
        <button
            onClick={onResetApp}
            className="w-full bg-red-800/80 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
        >
            <RefreshIcon />
            Reiniciar Aplicação (Limpar Dados)
        </button>
      </div>

    </div>
  );
};