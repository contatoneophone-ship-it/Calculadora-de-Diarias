import React, { useState, useEffect } from 'react';
import { DriverResult, DailyAllowance, Branch, DriverRegistration, HistoryEntry } from '../types';
import { PontoMaintenanceModal } from './PontoMaintenanceModal';
import { WrenchIcon, ArchiveBoxArrowDownIcon, ClockIcon, TrashIcon } from './Icons';

interface ResultsTableProps {
  results: DriverResult[];
  branches: Branch[];
  onViewReport: (driver: DriverResult) => void;
  onUpdateDriverResult: (driver: DriverResult) => void;
  registeredDrivers: DriverRegistration[];
  activeBranchId: string;
  history: HistoryEntry[];
  onSaveHistory: (name: string) => void;
  onLoadHistory: (entry: HistoryEntry) => void;
  onDeleteHistory: (id: string) => void;
}

const formatCurrency = (value: number) => {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

const DownloadIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
);

const ListIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h7.5M8.25 12h7.5m-7.5 5.25h7.5M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
    </svg>
);

const HistoryModal: React.FC<{
    history: HistoryEntry[];
    onLoad: (entry: HistoryEntry) => void;
    onDelete: (id: string) => void;
    onClose: () => void;
}> = ({ history, onLoad, onDelete, onClose }) => {
    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-slate-800 rounded-lg shadow-xl w-full max-w-2xl p-6 border border-slate-700 max-h-[80vh] flex flex-col">
                <header className="flex justify-between items-center mb-4 border-b border-slate-700 pb-2">
                     <h3 className="text-xl font-bold text-cyan-400 flex items-center gap-2">
                         <ClockIcon />
                         Histórico de Cálculos
                     </h3>
                     <button onClick={onClose} className="p-1 rounded-full hover:bg-slate-700">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
                     </button>
                </header>
                
                <div className="flex-1 overflow-y-auto">
                    {history.length === 0 ? (
                        <p className="text-center text-slate-500 py-8">Nenhum histórico salvo.</p>
                    ) : (
                        <div className="space-y-3">
                            {history.map(entry => (
                                <div key={entry.id} className="bg-slate-900/50 p-4 rounded-lg border border-slate-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                    <div>
                                        <p className="font-semibold text-white">{entry.name}</p>
                                        <p className="text-xs text-slate-400">
                                            {new Date(entry.timestamp).toLocaleDateString('pt-BR')} às {new Date(entry.timestamp).toLocaleTimeString('pt-BR')}
                                        </p>
                                        <p className="text-xs text-slate-500 mt-1">{entry.results.length} motorista(s)</p>
                                    </div>
                                    <div className="flex gap-2 w-full sm:w-auto">
                                        <button 
                                            onClick={() => {
                                                if(confirm('Carregar este histórico substituirá os resultados atuais na tela. Continuar?')) {
                                                    onLoad(entry);
                                                    onClose();
                                                }
                                            }}
                                            className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold py-2 px-3 rounded transition-colors"
                                        >
                                            Carregar
                                        </button>
                                        <button 
                                            onClick={() => {
                                                if(confirm('Tem certeza que deseja excluir este registro do histórico?')) {
                                                    onDelete(entry.id);
                                                }
                                            }}
                                            className="flex-1 sm:flex-none bg-red-800/80 hover:bg-red-700 text-white text-sm font-bold py-2 px-3 rounded transition-colors"
                                        >
                                            <TrashIcon />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const EditDayModal: React.FC<{
    day: DailyAllowance;
    onClose: () => void;
    onSave: (updatedDay: DailyAllowance) => void;
}> = ({ day, onClose, onSave }) => {
    const [editedDay, setEditedDay] = useState<DailyAllowance>(day);

    const handleCheckboxChange = (field: keyof Pick<DailyAllowance, 'cafe' | 'almoco' | 'jantar' | 'pernoite'>) => {
        setEditedDay(prev => ({...prev, [field]: !prev[field]}));
    };
    
    const handleSave = () => {
        let newTotal = 0;
        if(editedDay.cafe) newTotal += editedDay.values.cafe;
        if(editedDay.almoco) newTotal += editedDay.values.almoco;
        if(editedDay.jantar) newTotal += editedDay.values.jantar;
        if(editedDay.pernoite) newTotal += editedDay.values.pernoite;
        
        onSave({...editedDay, total: newTotal});
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-slate-800 rounded-lg shadow-xl w-full max-w-md p-6 border border-slate-700">
                <h3 className="text-xl font-bold mb-4 text-cyan-400">Editar Diária - {day.date}</h3>
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        {['cafe', 'almoco', 'jantar', 'pernoite'].map(item => (
                             <label key={item} className="flex items-center gap-3 bg-slate-700/50 p-3 rounded-md cursor-pointer hover:bg-slate-700">
                                <input 
                                    type="checkbox"
                                    checked={editedDay[item as keyof DailyAllowance] as boolean}
                                    onChange={() => handleCheckboxChange(item as keyof Pick<DailyAllowance, 'cafe' | 'almoco' | 'jantar' | 'pernoite'>)}
                                    className="h-5 w-5 rounded border-slate-500 bg-slate-600 text-cyan-500 focus:ring-cyan-500"
                                />
                                <span className="capitalize text-slate-200">{item}</span>
                            </label>
                        ))}
                    </div>
                    <div>
                        <label htmlFor="description" className="text-sm font-medium text-slate-400">Descrição</label>
                        <input 
                            id="description"
                            type="text"
                            value={editedDay.description || ''}
                            onChange={(e) => setEditedDay(prev => ({...prev, description: e.target.value}))}
                            className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none text-slate-300 mt-1"
                        />
                    </div>
                </div>
                <div className="mt-6 flex justify-end gap-3">
                    <button onClick={onClose} className="bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-4 rounded-lg">Cancelar</button>
                    <button onClick={handleSave} className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-2 px-4 rounded-lg">Salvar</button>
                </div>
            </div>
        </div>
    );
};


const DriverResultItem: React.FC<{ driverResult: DriverResult, onViewReport: (driver: DriverResult) => void, onUpdateDriverResult: (driver: DriverResult) => void, branches: Branch[], registeredDrivers: DriverRegistration[], activeBranchId: string }> = ({ driverResult, onViewReport, onUpdateDriverResult, branches, registeredDrivers, activeBranchId }) => {
    const [isOpen, setIsOpen] = useState(true);
    const [outOfTownStartDate, setOutOfTownStartDate] = useState('');
    const [outOfTownEndDate, setOutOfTownEndDate] = useState('');
    const [extraDisplacement, setExtraDisplacement] = useState<number>(1);
    const [editingDay, setEditingDay] = useState<DailyAllowance | null>(null);
    const [isPontoOpen, setIsPontoOpen] = useState(false);
    const [manualEntryError, setManualEntryError] = useState<string | null>(null);
    
    const fixedAdvanceTotal = (driverResult.fixedAdvances || []).reduce((sum, adv) => sum + adv.amount, 0);
    const totalAdvance = driverResult.standardAdvanceTotal + fixedAdvanceTotal;
    const balanceToPay = driverResult.total - totalAdvance;

    // Validate manual entry dates in real-time
    useEffect(() => {
        if (outOfTownStartDate && outOfTownEndDate) {
            const start = new Date(outOfTownStartDate);
            const end = new Date(outOfTownEndDate);
            if (end <= start) {
                setManualEntryError('A data/hora de fim deve ser posterior à de início.');
            } else {
                setManualEntryError(null);
            }
        } else {
            setManualEntryError(null);
        }
    }, [outOfTownStartDate, outOfTownEndDate]);

    const handleEditAdvance = (advanceId: string) => {
        const advance = driverResult.fixedAdvances?.find(a => a.id === advanceId);
        if(!advance) return;

        const newAmountStr = prompt(`Editar valor do adiantamento de ${advance.description} em ${advance.date}:`, advance.amount.toString());
        if(newAmountStr === null) return; // User cancelled

        const newAmount = parseFloat(newAmountStr.replace(',', '.'));
        if (isNaN(newAmount) || newAmount < 0) {
            alert("Valor inválido.");
            return;
        }

        const updatedDriver = {
            ...driverResult,
            fixedAdvances: driverResult.fixedAdvances?.map(a => a.id === advanceId ? {...a, amount: newAmount} : a)
        };
        onUpdateDriverResult(updatedDriver);
    };

    const handleDeleteAdvance = (advanceId: string) => {
        if(!confirm("Tem certeza que deseja excluir este adiantamento?")) return;
        
        const updatedDriver = {
            ...driverResult,
            fixedAdvances: driverResult.fixedAdvances?.filter(a => a.id !== advanceId)
        };
        onUpdateDriverResult(updatedDriver);
    };

    const handleSaveDay = (updatedDay: DailyAllowance) => {
        const updatedAllowances = driverResult.dailyAllowances.map(d => d.date === updatedDay.date ? updatedDay : d);

        const newTotal = updatedAllowances.reduce((acc, day) => acc + day.total, 0);
        const newStandardAdvanceTotal = updatedAllowances.reduce((acc, day) => {
            const dayOfMonth = parseInt(day.date.substring(0, 2), 10);
            if (dayOfMonth >= 21 || dayOfMonth <= 5) return acc + day.total;
            return acc;
        }, 0);

        onUpdateDriverResult({
            ...driverResult,
            dailyAllowances: updatedAllowances,
            total: newTotal,
            standardAdvanceTotal: newStandardAdvanceTotal
        });
    };
    
    const handleAddOutOfTownAllowances = () => {
        if (!outOfTownStartDate || !outOfTownEndDate) {
            alert('Por favor, preencha ambas as datas.');
            return;
        }

        const start = new Date(outOfTownStartDate);
        const end = new Date(outOfTownEndDate);
        if (end <= start) {
            alert('A data de fim deve ser posterior à de início.');
            return;
        }

        const driverBranch = branches.find(b => b.name === driverResult.branchName);
        if (!driverBranch) {
            alert('Não foi possível encontrar a filial do motorista. Verifique o cadastro.');
            return;
        }
        
        const allowanceValues = driverBranch.allowances;
        const holidaySet = new Set(driverBranch.holidays || []);

        const newAllowancesMap = new Map<string, DailyAllowance>();
        driverResult.dailyAllowances.forEach(da => newAllowancesMap.set(da.date, da));
        
        const journeyStartDate = new Date(outOfTownStartDate);
        const journeyEndDate = new Date(outOfTownEndDate);
        
        let loopDate = new Date(journeyStartDate);
        loopDate.setHours(0, 0, 0, 0);

        const finalDate = new Date(journeyEndDate);
        finalDate.setHours(0, 0, 0, 0);
        
        const isSameDay = (d1: Date, d2: Date) => d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();

        while (loopDate <= finalDate) {
            const dateString = loopDate.toLocaleDateString('pt-BR');
            const dateForHolidayCheck = `${loopDate.getFullYear()}-${String(loopDate.getMonth() + 1).padStart(2, '0')}-${String(loopDate.getDate()).padStart(2, '0')}`;
            const isHoliday = holidaySet.has(dateForHolidayCheck);
            
            const dayEntry: DailyAllowance = newAllowancesMap.get(dateString) || {
                date: dateString, cafe: false, almoco: false, jantar: false, pernoite: false, isHoliday,
                values: allowanceValues, total: 0, description: ''
            };
            
            dayEntry.cafe = false;
            dayEntry.almoco = false;
            dayEntry.jantar = false;
            dayEntry.pernoite = false;
            dayEntry.description = 'Fora de Casa';

            const isFirstDay = isSameDay(loopDate, journeyStartDate);
            const isLastDay = isSameDay(loopDate, journeyEndDate);

            if (!isHoliday) {
                const effectiveStartForDay = isFirstDay ? journeyStartDate : new Date(loopDate);
                const effectiveEndForDay = isLastDay ? journeyEndDate : new Date(loopDate.getFullYear(), loopDate.getMonth(), loopDate.getDate(), 23, 59, 59);

                const cafeTime = new Date(loopDate); cafeTime.setHours(6, 0, 0, 0);
                const almocoTime = new Date(loopDate); almocoTime.setHours(12, 30, 0, 0);
                const jantarTime = new Date(loopDate); jantarTime.setHours(19, 0, 0, 0);

                if (effectiveStartForDay.getTime() < cafeTime.getTime() && effectiveEndForDay.getTime() > cafeTime.getTime()) dayEntry.cafe = true;
                if (effectiveStartForDay.getTime() < almocoTime.getTime() && effectiveEndForDay.getTime() > almocoTime.getTime()) dayEntry.almoco = true;
                if (effectiveStartForDay.getTime() < jantarTime.getTime() && effectiveEndForDay.getTime() > jantarTime.getTime()) dayEntry.jantar = true;
            }
            
            if (!isLastDay) {
                dayEntry.pernoite = true;
            }

            let dailyTotal = 0;
            if (dayEntry.cafe) dailyTotal += dayEntry.values.cafe;
            if (dayEntry.almoco) dailyTotal += dayEntry.values.almoco;
            if (dayEntry.jantar) dailyTotal += dayEntry.values.jantar;
            if (dayEntry.pernoite) dailyTotal += dayEntry.values.pernoite;
            dayEntry.total = dailyTotal;

            if (dailyTotal > 0 || isHoliday) {
                newAllowancesMap.set(dateString, dayEntry);
            }

            loopDate.setDate(loopDate.getDate() + 1);
        }
        
        const combinedAllowances = Array.from(newAllowancesMap.values())
            .sort((a, b) => new Date(a.date.split('/').reverse().join('-')).getTime() - new Date(b.date.split('/').reverse().join('-')).getTime());

        const newTotal = combinedAllowances.reduce((acc, day) => acc + day.total, 0);
        const newStandardAdvanceTotal = combinedAllowances.reduce((acc, day) => {
            const dayOfMonth = parseInt(day.date.substring(0, 2), 10);
            if (dayOfMonth >= 21 || dayOfMonth <= 5) return acc + day.total;
            return acc;
        }, 0);
        
        const newDisplacementCount = (driverResult.displacementCount || 0) + extraDisplacement;

        const updatedDriver = { 
            ...driverResult, 
            dailyAllowances: combinedAllowances, 
            total: newTotal, 
            standardAdvanceTotal: newStandardAdvanceTotal,
            displacementCount: newDisplacementCount
        };
        
        onUpdateDriverResult(updatedDriver);
        setOutOfTownStartDate('');
        setOutOfTownEndDate('');
        setExtraDisplacement(1);
        setManualEntryError(null);
    };


    return (
        <div className={`bg-slate-800 rounded-lg overflow-hidden border ${driverResult.isRegistered === false ? 'border-yellow-600/50' : 'border-slate-700/50'}`}>
            {isPontoOpen && (
                <PontoMaintenanceModal
                    driverResult={driverResult}
                    branches={branches}
                    registeredDrivers={registeredDrivers}
                    activeBranchId={activeBranchId}
                    onUpdateDriverResult={onUpdateDriverResult}
                    onClose={() => setIsPontoOpen(false)}
                />
            )}
            {editingDay && <EditDayModal day={editingDay} onClose={() => setEditingDay(null)} onSave={handleSaveDay} />}
            <div className="w-full flex justify-between items-center p-4 bg-slate-700/50">
                <div className='text-left'>
                    <div className="flex items-center gap-3">
                        <p className="font-bold text-lg text-white">{driverResult.driverName}</p>
                        {driverResult.isRegistered === false && (
                            <span className="text-xs font-bold text-yellow-300 bg-yellow-800/60 px-2 py-0.5 rounded-full">Não Cadastrado</span>
                        )}
                    </div>
                    <p className="text-sm text-slate-400">
                        {driverResult.company && `Empresa: ${driverResult.company} | `}
                        {driverResult.branchName && `Filial: ${driverResult.branchName} | `}
                        CPF: {driverResult.driverCpf || driverResult.driverId}
                    </p>
                </div>
                <div className="text-right flex items-center gap-4">
                     <div className='hidden sm:block'>
                        <p className="text-lg font-semibold text-white">{driverResult.displacementCount}</p>
                        <p className="text-xs text-slate-400 uppercase tracking-wider">Deslocamentos</p>
                    </div>
                    <div className="h-10 w-px bg-slate-600 hidden sm:block"></div>
                    <div>
                        <p className="text-xl font-semibold text-cyan-400">{formatCurrency(balanceToPay)}</p>
                        <p className="text-sm text-slate-400">Saldo a Pagar</p>
                    </div>
                     <button onClick={() => setIsOpen(!isOpen)} className="p-2 rounded-md hover:bg-slate-600">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={`w-6 h-6 transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                        </svg>
                    </button>
                </div>
            </div>
            {isOpen && (
                <div className="p-4 space-y-4 border-t border-slate-700">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-slate-400 uppercase bg-slate-700">
                                <tr>
                                    <th scope="col" className="px-4 py-3">Data</th>
                                    <th scope="col" className="px-4 py-3 text-right">Café</th>
                                    <th scope="col" className="px-4 py-3 text-right">Almoço</th>
                                    <th scope="col" className="px-4 py-3 text-right">Jantar</th>
                                    <th scope="col" className="px-4 py-3 text-right">Pernoite</th>
                                    <th scope="col" className="px-4 py-3 text-right">Total Dia</th>
                                    <th scope="col" className="px-4 py-3 text-center">Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {driverResult.dailyAllowances.map((day, index) => (
                                    <tr key={index} className={`border-b border-slate-700 ${day.isHoliday ? 'bg-yellow-900/20' : 'hover:bg-slate-700/30'}`}>
                                        <td className="px-4 py-3 font-medium text-white whitespace-nowrap">
                                            <div className="flex items-center gap-2">
                                                <span>{day.date}</span>
                                                {day.isHoliday && <span className="text-xs font-bold text-yellow-400 bg-yellow-900/50 px-2 py-0.5 rounded-full">Feriado</span>}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono text-slate-300">{day.cafe ? formatCurrency(day.values.cafe) : '-'}</td>
                                        <td className="px-4 py-3 text-right font-mono text-slate-300">{day.almoco ? formatCurrency(day.values.almoco) : '-'}</td>
                                        <td className="px-4 py-3 text-right font-mono text-slate-300">{day.jantar ? formatCurrency(day.values.jantar) : '-'}</td>
                                        <td className="px-4 py-3 text-right font-mono text-slate-300">{day.pernoite ? formatCurrency(day.values.pernoite) : '-'}</td>
                                        <td className="px-4 py-3 text-right font-semibold">{formatCurrency(day.total)}</td>
                                        <td className="px-4 py-3 text-center">
                                            <button onClick={() => setEditingDay(day)} className="text-slate-400 hover:text-cyan-400 p-1">
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" /></svg>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {(driverResult.fixedAdvances && driverResult.fixedAdvances.length > 0) && (
                        <div className="p-4 bg-slate-900/50 rounded-lg">
                           <h4 className="font-semibold text-slate-300 mb-2">Adiantamentos Fixos</h4>
                           <ul className="space-y-2">
                            {driverResult.fixedAdvances.map(adv => (
                                <li key={adv.id} className="flex justify-between items-center bg-slate-700/50 p-2 rounded-md">
                                    <div className="text-sm">
                                        <span className="font-mono text-white">{adv.date}</span> - <span>{adv.description}</span>
                                    </div>
                                    <div className='flex items-center gap-3'>
                                        <span className='font-semibold text-yellow-400'>{formatCurrency(adv.amount)}</span>
                                        <button onClick={() => handleEditAdvance(adv.id)} className="text-slate-400 hover:text-cyan-400 p-1"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" /></svg></button>
                                        <button onClick={() => handleDeleteAdvance(adv.id)} className="text-slate-400 hover:text-red-400 p-1"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.124-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.077-2.09.921-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg></button>
                                    </div>
                                </li>
                            ))}
                           </ul>
                        </div>
                    )}

                    <div className="mt-4 p-4 bg-slate-900/50 rounded-lg border border-slate-700">
                        <h4 className="font-semibold text-slate-300 mb-3">Adicionar Período Fora de Casa</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-start">
                            <div className="flex flex-col gap-1">
                                <label htmlFor={`start-date-${driverResult.driverId}`} className="text-xs text-slate-400">Início (Data e Hora)</label>
                                <input 
                                    type="datetime-local" 
                                    id={`start-date-${driverResult.driverId}`} 
                                    value={outOfTownStartDate} 
                                    onChange={e => setOutOfTownStartDate(e.target.value)} 
                                    className={`w-full bg-slate-700/50 border ${manualEntryError ? 'border-red-500' : 'border-slate-600'} rounded-md py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none text-slate-300 text-sm`} 
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label htmlFor={`end-date-${driverResult.driverId}`} className="text-xs text-slate-400">Fim (Data e Hora)</label>
                                <input 
                                    type="datetime-local" 
                                    id={`end-date-${driverResult.driverId}`} 
                                    value={outOfTownEndDate} 
                                    onChange={e => setOutOfTownEndDate(e.target.value)} 
                                    className={`w-full bg-slate-700/50 border ${manualEntryError ? 'border-red-500' : 'border-slate-600'} rounded-md py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none text-slate-300 text-sm`} 
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label htmlFor={`displacement-${driverResult.driverId}`} className="text-xs text-slate-400">Deslocamentos</label>
                                <input type="number" min="0" id={`displacement-${driverResult.driverId}`} value={extraDisplacement} onChange={e => setExtraDisplacement(parseInt(e.target.value) || 0)} className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none text-slate-300 text-sm" />
                            </div>
                            <div className="flex flex-col h-full pt-5">
                                <button 
                                    onClick={handleAddOutOfTownAllowances} 
                                    disabled={!!manualEntryError || !outOfTownStartDate || !outOfTownEndDate}
                                    className="bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg transition-colors text-sm h-10 w-full"
                                >
                                    Adicionar Diárias
                                </button>
                            </div>
                        </div>
                        {manualEntryError && (
                            <p className="text-red-400 text-xs mt-2 font-semibold">{manualEntryError}</p>
                        )}
                    </div>

                    <div className="p-4 bg-slate-900/50 rounded-lg grid grid-cols-1 sm:grid-cols-4 gap-4 text-center">
                         <div>
                            <p className="text-sm text-slate-400">Total Deslocamentos</p>
                            <p className="font-semibold text-lg text-white">{driverResult.displacementCount}</p>
                        </div>
                        <div className="border-t border-b sm:border-t-0 sm:border-b-0 sm:border-l sm:border-r border-slate-700 py-4 sm:py-0">
                            <p className="text-sm text-slate-400">Total Diárias (Período)</p>
                            <p className="font-semibold text-lg">{formatCurrency(driverResult.total)}</p>
                        </div>
                        <div className="border-t border-b sm:border-t-0 sm:border-b-0 sm:border-r border-slate-700 py-4 sm:py-0">
                            <p className="text-sm text-slate-400">Total Adiantamentos</p>
                            <p className="font-semibold text-lg text-yellow-400">{formatCurrency(totalAdvance)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Saldo a Pagar (Período)</p>
                            <p className="font-semibold text-lg text-cyan-400">{formatCurrency(balanceToPay)}</p>
                        </div>
                    </div>
                    <div className="flex justify-end pt-2 gap-3">
                         <button 
                            onClick={() => setIsPontoOpen(true)}
                            className="bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
                         >
                            <WrenchIcon />
                            Manutenção Ponto
                         </button>
                         <button 
                            onClick={() => onViewReport(driverResult)}
                            className="bg-purple-600 hover:bg-purple-500 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
                         >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                               <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0 0 21 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 0 0-1.913-.247M6.34 18H5.25A2.25 2.25 0 0 1 3 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 0 1 1.913-.247m10.5 0a48.536 48.536 0 0 0-10.5 0" />
                            </svg>
                            Relatório
                         </button>
                    </div>
                </div>
            )}
        </div>
    );
};


export const ResultsTable: React.FC<ResultsTableProps> = ({ results, onViewReport, onUpdateDriverResult, branches, registeredDrivers, activeBranchId, history, onSaveHistory, onLoadHistory, onDeleteHistory }) => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchName, setSearchName] = useState('');
  const [displayResults, setDisplayResults] = useState<DriverResult[]>([]);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
    const start = startDate ? new Date(startDate + 'T00:00:00Z') : null;
    const end = endDate ? new Date(endDate + 'T23:59:59Z') : null;
    
    // Check for logical date order
    if (start && end && end < start) {
        setDateError('A data final não pode ser anterior à data inicial.');
        setDisplayResults([]);
        return;
    } else {
        setDateError(null);
    }

    const isDateFilterActive = start && end && start <= end;

    const filtered = results
        .filter(driver => searchName === '' || driver.driverName.toLowerCase().includes(searchName.toLowerCase()))
        .map(driver => {
            const originalDriverData = results.find(r => r.driverId === driver.driverId)!;

            if (!isDateFilterActive) {
                return originalDriverData;
            }

            const filteredAllowances = originalDriverData.dailyAllowances.filter(day => {
                const [dayStr, monthStr, yearStr] = day.date.split('/');
                const dayDate = new Date(`${yearStr}-${monthStr}-${dayStr}T12:00:00Z`);
                return dayDate >= start! && dayDate <= end!;
            });

            if (filteredAllowances.length === 0) return null;

            const newTotal = filteredAllowances.reduce((acc, day) => acc + day.total, 0);
            const newStandardAdvanceTotal = filteredAllowances.reduce((acc, day) => {
                const dayOfMonth = parseInt(day.date.substring(0, 2), 10);
                if (dayOfMonth >= 21 || dayOfMonth <= 5) return acc + day.total;
                return acc;
            }, 0);

            const filteredFixedAdvances = (originalDriverData.fixedAdvances || []).filter(adv => {
                 const [dayStr, monthStr, yearStr] = adv.date.split('/');
                 const advDate = new Date(`${yearStr}-${monthStr}-${dayStr}T12:00:00Z`);
                 return advDate >= start! && advDate <= end!;
            });

            return {
                ...originalDriverData,
                dailyAllowances: filteredAllowances,
                total: newTotal,
                standardAdvanceTotal: newStandardAdvanceTotal,
                fixedAdvances: filteredFixedAdvances,
            };
        })
        .filter((driver): driver is DriverResult => driver !== null);

    setDisplayResults(filtered);
  }, [results, startDate, endDate, searchName]);

  const handleClearFilter = () => {
    setStartDate('');
    setEndDate('');
    setSearchName('');
    setDateError(null);
  };

  const handleSaveHistoryClick = () => {
      const name = prompt("Digite um nome para identificar este histórico (ex: Fechamento Jan/2026):");
      if (name) {
          onSaveHistory(name);
          alert('Histórico salvo com sucesso!');
      }
  };

  if (!results || results.length === 0) {
    return (
      <div className="bg-slate-800/50 border border-slate-700 p-8 rounded-lg text-center text-slate-400">
        <p>Nenhum resultado para exibir. Verifique os dados de jornada e tente novamente.</p>
      </div>
    );
  }
  
  const toBRL = (value: number) => value.toFixed(2).replace('.', ',');

  const handleExportCSV = () => {
    const headers = ['EMP', 'FILIAL', 'Motorista', 'CPF', 'Data', 'Observação', 'Total Dia (R$)', 'DESLOCAMENTOS'];
    let csvContent = headers.join(';') + '\n';

    displayResults.forEach(driver => {
      driver.dailyAllowances.forEach((day, index) => {
        const row = [
          `"${driver.company || ''}"`,
          `"${driver.branchName || ''}"`,
          `"${driver.driverName}"`,
          `"${driver.driverCpf || ''}"`,
          day.date,
          day.description || (day.isHoliday ? 'Feriado' : ''),
          toBRL(day.total),
          index === 0 ? driver.displacementCount : '',
        ];
        csvContent += row.join(';') + '\n';
      });
      const subtotalRow = ['', '', `"Total Diárias ${driver.driverName}"`, '', '', '', toBRL(driver.total), driver.displacementCount];
      csvContent += subtotalRow.join(';') + '\n';

      if (driver.fixedAdvances && driver.fixedAdvances.length > 0) {
          driver.fixedAdvances.forEach(adv => {
              const advRow = ['', '', `"${adv.description}"`, '', `"${adv.date}"`, '', toBRL(adv.amount), ''];
              csvContent += advRow.join(';') + '\n';
          });
      }
      csvContent += '\n';
    });
    
    const grandTotalValue = displayResults.reduce((acc, driver) => acc + driver.total, 0);
    const grandTotalRow = ['', '', '"Total Geral"', '', '', '', toBRL(grandTotalValue), ''];
    csvContent += grandTotalRow.join(';') + '\n';
    
    downloadCSV(csvContent, 'relatorio_detalhado');
  };

  const handleExportListCSV = () => {
    const headers = ['EMP', 'CPF', 'NOME', 'FILIAL', 'ADIANTAMENTO (R$)', 'SALDO DO MÊS (R$)', 'SALDO A PAGAR (R$)', 'DESLOCAMENTOS'];
    let csvContent = headers.join(';') + '\n';
    let totalAdvance = 0;
    let totalMonth = 0;
    let totalToPay = 0;

    displayResults.forEach(driver => {
        const fixedAdv = (driver.fixedAdvances || []).reduce((sum, adv) => sum + adv.amount, 0);
        const advance = driver.standardAdvanceTotal + fixedAdv;
        const monthTotal = driver.total;
        const toPay = monthTotal - advance;
        
        totalAdvance += advance;
        totalMonth += monthTotal;
        totalToPay += toPay;

        const row = [
            `"${driver.company || ''}"`,
            `"${driver.driverCpf || ''}"`,
            `"${driver.driverName}"`,
            `"${driver.branchName || ''}"`,
            toBRL(advance),
            toBRL(monthTotal),
            toBRL(toPay),
            driver.displacementCount
        ];
        csvContent += row.join(';') + '\n';
    });
    
    const totalRow = ['"TOTAL"', '', '', '', toBRL(totalAdvance), toBRL(totalMonth), toBRL(totalToPay), ''];
    csvContent += totalRow.join(';') + '\n';
    
    downloadCSV(csvContent, 'relatorio_lista');
  };
  
  const downloadCSV = (content: string, filenamePrefix: string) => {
    const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    const date = new Date().toISOString().split('T')[0];
    link.setAttribute('href', url);
    link.setAttribute('download', `${filenamePrefix}_${date}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  
  const grandTotal = displayResults.reduce((acc, driver) => acc + driver.total, 0);

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 shadow-lg">
      {showHistoryModal && (
          <HistoryModal 
            history={history} 
            onLoad={onLoadHistory} 
            onDelete={onDeleteHistory} 
            onClose={() => setShowHistoryModal(false)} 
          />
      )}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h2 className="text-2xl font-bold text-cyan-400">Resultados</h2>
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center gap-3 w-full xl:w-auto">
            <div className="flex gap-2 w-full xl:w-auto">
                <button
                    onClick={handleSaveHistoryClick}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
                    title="Salvar Histórico"
                >
                    <ArchiveBoxArrowDownIcon />
                    <span className="hidden sm:inline">Salvar Histórico</span>
                </button>
                <button
                    onClick={() => setShowHistoryModal(true)}
                    className="flex-1 bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
                    title="Ver Histórico"
                >
                    <ClockIcon />
                    <span className="hidden sm:inline">Histórico</span>
                </button>
            </div>
            <div className="flex gap-2 w-full xl:w-auto">
                <button
                    onClick={handleExportListCSV}
                    className="flex-1 bg-teal-600 hover:bg-teal-500 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
                >
                    <ListIcon />
                    <span className="hidden sm:inline">Lista</span>
                </button>
                <button
                    onClick={handleExportCSV}
                    className="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
                >
                    <DownloadIcon />
                    <span className="hidden sm:inline">Detalhado</span>
                </button>
            </div>
            <div className="text-right flex-shrink-0 border-t xl:border-t-0 xl:border-l border-slate-700 pt-3 xl:pt-0 xl:pl-4 w-full xl:w-auto">
                <p className="text-2xl font-bold text-cyan-400">{formatCurrency(grandTotal)}</p>
                <p className="text-sm text-slate-400">Total Geral Diárias</p>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end mb-6 p-4 bg-slate-900/50 rounded-lg border border-slate-700">
          <div className='md:col-span-3'>
             <label htmlFor="search-name" className="block text-sm font-medium text-slate-400 mb-1">Buscar por Nome</label>
             <input 
                  type="search" 
                  id="search-name"
                  placeholder='Digite o nome do motorista...'
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  className="w-full bg-slate-700/50 border border-slate-600 rounded-md py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none text-slate-300"
              />
          </div>
          <div className="w-full">
              <label htmlFor="start-date" className="block text-sm font-medium text-slate-400 mb-1">Data Início</label>
              <input 
                  type="date" 
                  id="start-date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={`w-full bg-slate-700/50 border ${dateError ? 'border-red-500' : 'border-slate-600'} rounded-md py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none text-slate-300`}
              />
          </div>
          <div className="w-full">
              <label htmlFor="end-date" className="block text-sm font-medium text-slate-400 mb-1">Data Fim</label>
              <input 
                  type="date"
                  id="end-date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={`w-full bg-slate-700/50 border ${dateError ? 'border-red-500' : 'border-slate-600'} rounded-md py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none text-slate-300`}
              />
          </div>
          <div className="flex flex-col gap-1 w-full">
              <button onClick={handleClearFilter} className="w-full bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-4 rounded-lg transition-colors">Limpar Filtros</button>
          </div>
          {dateError && (
              <div className="md:col-span-3 mt-2 text-red-400 text-xs font-bold bg-red-900/20 p-2 rounded border border-red-700/50">
                  {dateError}
              </div>
          )}
      </div>

      <div className="space-y-4">
        {displayResults.length > 0 ? (
          displayResults.map(driverResult => (
            <DriverResultItem 
              key={driverResult.driverId} 
              driverResult={driverResult} 
              onViewReport={onViewReport}
              onUpdateDriverResult={onUpdateDriverResult}
              branches={branches}
              registeredDrivers={registeredDrivers}
              activeBranchId={activeBranchId}
            />
          ))
        ) : (
            <div className="bg-slate-800 p-8 rounded-lg text-center text-slate-400">
                <p>{dateError ? 'Corrija os erros de data acima.' : 'Nenhum resultado encontrado para os filtros selecionados.'}</p>
            </div>
        )}
      </div>
    </div>
  );
};