import React, { useState } from 'react';
import { DriverResult, LogEntry, Branch, DriverRegistration } from '../types';
import { calculateAllowances } from '../services/logProcessor';
import { TrashIcon } from './Icons';

interface PontoMaintenanceModalProps {
    driverResult: DriverResult;
    branches: Branch[];
    registeredDrivers: DriverRegistration[];
    activeBranchId: string;
    onUpdateDriverResult: (driver: DriverResult) => void;
    onClose: () => void;
}

const formatDateForInput = (date: Date): string => {
    try {
        const d = new Date(date);
        const timeZoneOffset = d.getTimezoneOffset() * 60000;
        const localDate = new Date(d.getTime() - timeZoneOffset);
        return localDate.toISOString().slice(0, 16);
    } catch {
        return '';
    }
};

export const PontoMaintenanceModal: React.FC<PontoMaintenanceModalProps> = ({
    driverResult, branches, registeredDrivers, activeBranchId, onUpdateDriverResult, onClose
}) => {
    const [logs, setLogs] = useState<LogEntry[]>(() => 
        (driverResult.logs || [])
            .map(log => ({ ...log, start: new Date(log.start), end: new Date(log.end) }))
            .sort((a, b) => a.start.getTime() - b.start.getTime())
    );
    const [newLogEvent, setNewLogEvent] = useState('');
    const [newLogDateTime, setNewLogDateTime] = useState('');
    const [isRecalculating, setIsRecalculating] = useState(false);
    const [formError, setFormError] = useState(false);

    const handleAddLog = () => {
        if (!newLogEvent || !newLogDateTime) {
            setFormError(true);
            return;
        }
        
        setFormError(false);
        const newDate = new Date(newLogDateTime);
        
        if (isNaN(newDate.getTime())) {
            alert('Data/Hora inválida.');
            return;
        }

        const newLog: LogEntry = {
            driverId: driverResult.driverId,
            driverName: driverResult.driverName,
            driverCpf: driverResult.driverCpf,
            start: newDate,
            end: newDate,
            event: newLogEvent.toUpperCase(),
        };
        const updatedLogs = [...logs, newLog].sort((a, b) => a.start.getTime() - b.start.getTime());
        setLogs(updatedLogs);
        setNewLogEvent('');
        setNewLogDateTime('');
    };

    const handleDeleteLog = (logIndex: number, eventName: string) => {
        if (confirm(`Tem certeza que deseja excluir o evento "${eventName}"?`)) {
            setLogs(logs.filter((_, index) => index !== logIndex));
        }
    };

    const handleRecalculateAndSave = () => {
        setIsRecalculating(true);
        const driverRegistration = registeredDrivers.find(d => d.cpf === driverResult.driverId);
        
        setTimeout(() => {
            const newResults = calculateAllowances(
                logs, 
                branches, 
                activeBranchId, 
                driverRegistration ? [driverRegistration] : []
            );

            if (newResults.length > 0) {
                onUpdateDriverResult(newResults[0]);
            } else {
                const clearedResult: DriverResult = {
                    ...driverResult,
                    dailyAllowances: [],
                    total: 0,
                    standardAdvanceTotal: 0,
                    fixedAdvances: [],
                    logs: logs,
                };
                onUpdateDriverResult(clearedResult);
            }
            setIsRecalculating(false);
            onClose();
        }, 100);
    };

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-40">
            <div className="bg-slate-800 border border-slate-700 rounded-lg shadow-xl w-full max-w-4xl h-[90vh] flex flex-col">
                <header className="p-4 border-b border-slate-700 flex justify-between items-center flex-shrink-0">
                    <div>
                        <h2 className="text-xl font-bold text-cyan-400">Manutenção de Ponto</h2>
                        <p className="text-sm text-slate-400">{driverResult.driverName}</p>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-700">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
                    </button>
                </header>

                <main className="p-4 flex-grow overflow-y-auto">
                    <div className="bg-slate-900/50 rounded-lg">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-slate-400 uppercase bg-slate-700 sticky top-0">
                                <tr>
                                    <th className="px-4 py-3">Data</th>
                                    <th className="px-4 py-3">Hora</th>
                                    <th className="px-4 py-3">Evento / Macro</th>
                                    <th className="px-4 py-3 text-center">Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.map((log, index) => (
                                    <tr key={`${log.start.getTime()}-${index}`} className="border-b border-slate-700 hover:bg-slate-700/30">
                                        <td className="px-4 py-2 text-slate-300 font-mono">{log.start.toLocaleDateString('pt-BR')}</td>
                                        <td className="px-4 py-2 text-slate-300 font-mono">{log.start.toLocaleTimeString('pt-BR')}</td>
                                        <td className="px-4 py-2 text-white">{log.event}</td>
                                        <td className="px-4 py-2 text-center">
                                            <button onClick={() => handleDeleteLog(index, log.event)} className="text-slate-500 hover:text-red-400 p-1">
                                                <TrashIcon />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </main>

                <footer className="p-4 border-t border-slate-700 flex-shrink-0">
                    <div className="p-4 bg-slate-900/50 rounded-lg border border-slate-700 mb-4">
                        <h4 className="font-semibold text-slate-300 mb-2">Adicionar Novo Registro</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
                            <div className="flex flex-col gap-1 w-full">
                                <input
                                    type="datetime-local"
                                    value={newLogDateTime}
                                    onChange={(e) => {
                                        setNewLogDateTime(e.target.value);
                                        if(formError && e.target.value) setFormError(false);
                                    }}
                                    className={`w-full bg-slate-700/50 border ${formError && !newLogDateTime ? 'border-red-500' : 'border-slate-600'} rounded-md py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none text-slate-300`}
                                />
                                {formError && !newLogDateTime && <span className="text-red-400 text-[10px] font-bold">Obrigatório</span>}
                            </div>
                            <div className="flex flex-col gap-1 w-full">
                                <input
                                    type="text"
                                    placeholder="Nome do Evento (ex: FIM DE JORNADA)"
                                    value={newLogEvent}
                                    onChange={(e) => {
                                        setNewLogEvent(e.target.value);
                                        if(formError && e.target.value) setFormError(false);
                                    }}
                                    className={`w-full bg-slate-700/50 border ${formError && !newLogEvent ? 'border-red-500' : 'border-slate-600'} rounded-md py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none text-slate-300`}
                                />
                                {formError && !newLogEvent && <span className="text-red-400 text-[10px] font-bold">Obrigatório</span>}
                            </div>
                            <button onClick={handleAddLog} className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-2 px-4 rounded-lg transition-colors h-10 w-full">
                                Adicionar
                            </button>
                        </div>
                        {formError && (!newLogEvent || !newLogDateTime) && (
                            <p className="text-red-400 text-xs mt-2 font-semibold">Preencha todos os campos para adicionar um novo registro.</p>
                        )}
                    </div>
                    <div className="flex justify-end gap-3">
                        <button onClick={onClose} className="bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-4 rounded-lg">
                            Cancelar
                        </button>
                        <button onClick={handleRecalculateAndSave} disabled={isRecalculating} className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 disabled:cursor-wait text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2">
                             {isRecalculating ? (
                                <>
                                 <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                                 Recalculando...
                                </>
                             ) : 'Salvar e Recalcular Diárias'}
                        </button>
                    </div>
                </footer>
            </div>
        </div>
    );
};