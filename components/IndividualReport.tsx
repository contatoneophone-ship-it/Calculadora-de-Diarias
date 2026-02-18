import React from 'react';
import { DriverResult, LogEntry } from '../types';

interface IndividualReportProps {
    driverResult: DriverResult;
    logo: string | null;
    onClose: () => void;
}

const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

const formatTime = (date: Date) => {
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
};

export const IndividualReport: React.FC<IndividualReportProps> = ({ driverResult, logo, onClose }) => {
    
    const fixedAdvanceTotal = (driverResult.fixedAdvances || []).reduce((sum, adv) => sum + adv.amount, 0);
    const totalAdvance = driverResult.standardAdvanceTotal + fixedAdvanceTotal;
    const balanceToPay = driverResult.total - totalAdvance;

    const logsByDate: Record<string, LogEntry[]> = (driverResult.logs || []).reduce((acc, log) => {
        const dateStr = new Date(log.start).toLocaleDateString('pt-BR');
        if (!acc[dateStr]) {
            acc[dateStr] = [];
        }
        acc[dateStr].push(log);
        return acc;
    }, {} as Record<string, LogEntry[]>);
    
    const printReport = () => {
        window.print();
    };

    return (
        <div className="bg-slate-900 text-slate-800 min-h-screen p-4 sm:p-8 print:p-0 print:bg-white print:text-black print:min-h-0 print:h-auto print:overflow-visible print:block">
            <style>
                {`
                    @media print {
                        @page {
                           size: A4;
                           margin: 5mm;
                        }
                        
                        html, body, #root {
                            background-color: white !important;
                            color: black !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            width: 100% !important;
                            height: auto !important;
                            min-height: 0 !important;
                            overflow: visible !important;
                            display: block !important;
                            position: static !important;
                            -webkit-print-color-adjust: exact;
                            print-color-adjust: exact;
                        }
                        
                        .no-print {
                            display: none !important;
                        }
                        
                        .page-break {
                            page-break-before: always;
                            page-break-after: always;
                            break-after: page;
                            display: block;
                            height: 0;
                            clear: both;
                        }

                        #report-content {
                            padding: 0 !important;
                            margin: 0 !important;
                            border: none !important;
                            box-shadow: none !important;
                            background-color: white !important;
                            color: black !important;
                            width: 100% !important;
                            max-width: none !important;
                        }
                        
                        /* Table printing optimizations */
                        table {
                            width: 100% !important;
                            border-collapse: collapse !important;
                            font-size: 10px !important;
                            page-break-inside: auto;
                        }
                        
                        tr {
                            page-break-inside: avoid;
                            page-break-after: auto;
                        }
                        
                        th, td {
                            border: 1px solid #000 !important; /* Force black borders */
                            padding: 2px 4px !important;
                            color: black !important;
                        }
                        
                        thead {
                            display: table-header-group;
                        }
                        
                        tfoot {
                            display: table-footer-group;
                        }

                        /* Force text colors to black */
                        h1, h2, h3, p, span, div, strong, li {
                            color: black !important;
                            text-shadow: none !important;
                        }

                        /* Ensure background colors print */
                        .bg-slate-100 {
                            background-color: #f1f5f9 !important;
                        }
                        .bg-yellow-50 {
                            background-color: #fefce8 !important;
                        }
                    }
                `}
            </style>
            <div className="no-print fixed top-4 right-4 flex gap-4 z-50">
                 <button onClick={printReport} className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2 shadow-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0 0 21 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 0 0-1.913-.247M6.34 18H5.25A2.25 2.25 0 0 1 3 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 0 1 1.913-.247m10.5 0a48.536 48.536 0 0 0-10.5 0" /></svg>
                    Imprimir / Salvar PDF
                </button>
                <button onClick={onClose} className="bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2 shadow-lg">
                     <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
                    Fechar
                </button>
            </div>
            <div id="report-content" className="max-w-4xl mx-auto bg-white p-8 sm:p-12 rounded-lg shadow-lg print:shadow-none print:rounded-none print:w-full print:max-w-none">
                <header className="flex justify-between items-center border-b border-slate-300 pb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800">Relatório de Diárias</h1>
                        <p className="text-slate-500">Documento para conferência do colaborador.</p>
                    </div>
                    {logo && <img src={logo} alt="Logo da Empresa" className="max-h-20 max-w-xs object-contain" />}
                </header>

                <section className="my-8">
                    <h2 className="text-xl font-semibold border-b border-slate-300 pb-2 mb-4 text-slate-700">Dados do Colaborador</h2>
                    <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm">
                        <div><strong className="text-slate-600 block">Nome:</strong> {driverResult.driverName}</div>
                        <div><strong className="text-slate-600 block">CPF:</strong> {driverResult.driverCpf}</div>
                        <div><strong className="text-slate-600 block">Empresa:</strong> {driverResult.company}</div>
                        <div><strong className="text-slate-600 block">Filial:</strong> {driverResult.branchName}</div>
                    </div>
                </section>
                
                <section className="my-8">
                     <h2 className="text-xl font-semibold border-b border-slate-300 pb-2 mb-4 text-slate-700">Resumo do Período</h2>
                     <div className="bg-slate-50 rounded-lg p-4 grid grid-cols-4 gap-4 text-center border border-slate-200 print:border-black">
                         <div>
                            <p className="text-sm text-slate-500">Deslocamentos</p>
                            <p className="font-bold text-lg text-slate-800">{driverResult.displacementCount}</p>
                        </div>
                        <div className="border-l border-slate-200">
                            <p className="text-sm text-slate-500">Total Diárias</p>
                            <p className="font-bold text-lg text-slate-800">{formatCurrency(driverResult.total)}</p>
                        </div>
                        <div className="border-l border-r border-slate-200">
                            <p className="text-sm text-slate-500">Total Adiantamentos</p>
                            <p className="font-bold text-lg text-orange-600">{formatCurrency(totalAdvance)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-500">Saldo a Pagar</p>
                            <p className="font-bold text-lg text-green-600">{formatCurrency(balanceToPay)}</p>
                        </div>
                    </div>
                </section>


                <section className="my-8">
                    <h2 className="text-xl font-semibold border-b border-slate-300 pb-2 mb-4 text-slate-700">Detalhamento das Diárias</h2>
                    <div className="border rounded-lg print:border-none">
                        <table className="w-full text-sm text-left text-slate-600">
                            <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                                <tr>
                                    <th scope="col" className="px-4 py-3">Data</th>
                                    <th scope="col" className="px-4 py-3 text-right">Café</th>
                                    <th scope="col" className="px-4 py-3 text-right">Almoço</th>
                                    <th scope="col" className="px-4 py-3 text-right">Jantar</th>
                                    <th scope="col" className="px-4 py-3 text-right">Pernoite</th>
                                    <th scope="col" className="px-4 py-3 text-right">Total Dia</th>
                                </tr>
                            </thead>
                            <tbody>
                                {driverResult.dailyAllowances.map((day, index) => (
                                    <tr key={index} className={`border-b border-slate-200 ${day.isHoliday ? 'bg-yellow-50' : ''}`}>
                                        <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                                           {day.date} {day.isHoliday && <span className="font-semibold text-yellow-600 print:text-black print:font-bold">(F)</span>}
                                        </td>
                                        <td className="px-4 py-3 text-right">{day.cafe ? formatCurrency(day.values.cafe) : '-'}</td>
                                        <td className="px-4 py-3 text-right">{day.almoco ? formatCurrency(day.values.almoco) : '-'}</td>
                                        <td className="px-4 py-3 text-right">{day.jantar ? formatCurrency(day.values.jantar) : '-'}</td>
                                        <td className="px-4 py-3 text-right">{day.pernoite ? formatCurrency(day.values.pernoite) : '-'}</td>
                                        <td className="px-4 py-3 text-right font-semibold">{formatCurrency(day.total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                <footer className="pt-16 text-center text-sm print:pt-8">
                    <div className="w-3/4 mx-auto border-t-2 border-slate-800 mb-2 print:border-black"></div>
                    <p className="font-semibold">{driverResult.driverName}</p>
                    <p className="text-slate-500">Assinatura do Colaborador</p>
                    <p className="text-slate-500 mt-8">Data: ____ / ____ / ________</p>
                </footer>

                {/* --- Second Page for Macro Validation --- */}
                <div className="page-break"></div>

                <header className="flex justify-between items-center border-b border-slate-300 pb-6 mt-12 print:mt-4">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800">Validação das Diárias por Macro</h1>
                        <p className="text-slate-500">Registros de jornada para conferência.</p>
                    </div>
                     {logo && <img src={logo} alt="Logo da Empresa" className="max-h-20 max-w-xs object-contain" />}
                </header>
                 <section className="my-8">
                     {driverResult.dailyAllowances.map(day => {
                        const dayLogs = logsByDate[day.date];
                        if (!dayLogs || dayLogs.length === 0) return null;

                        return (
                            <div key={day.date} className="mb-8 last:mb-0" style={{pageBreakInside: 'avoid'}}>
                                <h3 className="text-lg font-semibold border-b border-slate-300 pb-2 mb-3 text-slate-700">
                                    Dia: {day.date} {day.isHoliday && <span className="text-sm font-bold text-yellow-600 print:text-black">(Feriado)</span>}
                                </h3>
                                <div className="border border-slate-200 rounded-lg print:border-none">
                                <table className="w-full text-sm text-left text-slate-600">
                                    <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                                        <tr>
                                            <th className="px-4 py-3 w-1/4">Horário</th>
                                            <th className="px-4 py-3">Macro / Evento</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {dayLogs.map((log, index) => (
                                            <tr key={index} className="border-b border-slate-200 last:border-b-0">
                                                <td className="px-4 py-2 font-mono">{formatTime(new Date(log.start))}</td>
                                                <td className="px-4 py-2">{log.event}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                </div>
                            </div>
                        )
                     })}
                 </section>
            </div>
        </div>
    );
};