import React, { useState, useEffect } from 'react';
import { Branch, DailyAllowance, DriverResult, DriverRegistration, LogEntry, HistoryEntry } from './types';
import { Settings } from './components/Settings';
import { Calculator } from './components/Calculator';
import { calculateAllowances, parseLogText } from './services/logProcessor';
import { ResultsTable } from './components/ResultsTable';
import { DriverRegistry } from './components/DriverRegistry';
import { ReportSettings } from './components/ReportSettings';
import { IndividualReport } from './components/IndividualReport';
import { UserGroupIcon, CogIcon } from './components/Icons';

const INITIAL_BRANCHES: Branch[] = [
  {
    id: 'parana',
    name: 'Paraná',
    allowances: { cafe: 15.00, almoco: 35.00, jantar: 35.00, pernoite: 15.00 },
    calculationMode: 'standard',
    holidays: [],
    payFullAllowanceWhenAway: false,
    fullAllowanceValue: 85.00,
    mealCutoffTimes: { cafe: '06:00', almoco: '12:30', jantar: '19:00' },
  },
  {
    id: 'cuiaba',
    name: 'Cuiabá',
    allowances: { cafe: 0, almoco: 67.00, jantar: 0, pernoite: 28.75 },
    calculationMode: 'cuiaba_daily',
    holidays: [],
    payFullAllowanceWhenAway: false,
    fullAllowanceValue: 67.00,
    cuiabaFullDayValue: 86.00,
    cuiabaLastDayValue: 58.64,
  },
  {
    id: 'embu_das_artes',
    name: 'Embu das Artes',
    allowances: { cafe: 13.88, almoco: 35.00, jantar: 35.00, pernoite: 50.00 },
    calculationMode: 'standard',
    holidays: [],
    payFullAllowanceWhenAway: false,
    fullAllowanceValue: 83.88,
    mealCutoffTimes: { cafe: '06:00', almoco: '12:30', jantar: '19:00' },
  },
  {
    id: 'gravatai',
    name: 'Gravataí',
    allowances: { cafe: 15.00, almoco: 29.00, jantar: 29.00, pernoite: 73.00 },
    calculationMode: 'standard',
    holidays: [],
    payFullAllowanceWhenAway: false,
    fullAllowanceValue: 73.00,
    mealCutoffTimes: { cafe: '06:00', almoco: '12:30', jantar: '19:00' },
  },
  {
    id: 'paulinia',
    name: 'Paulinia',
    allowances: { cafe: 0.00, almoco: 32.50, jantar: 32.50, pernoite: 25.00 },
    calculationMode: 'standard',
    holidays: [],
    payFullAllowanceWhenAway: false,
    fullAllowanceValue: 65.00,
    mealCutoffTimes: { cafe: '06:00', almoco: '12:30', jantar: '19:00' },
  },
  {
    id: 'guarulhos',
    name: 'Guarulhos',
    allowances: { cafe: 13.88, almoco: 35.00, jantar: 35.00, pernoite: 50.00 },
    calculationMode: 'standard',
    holidays: [],
    payFullAllowanceWhenAway: false,
    fullAllowanceValue: 83.88,
    mealCutoffTimes: { cafe: '06:00', almoco: '12:30', jantar: '19:00' },
  },
  {
    id: 'ribeirao_preto',
    name: 'Ribeirão Preto',
    allowances: { cafe: 14.55, almoco: 32.10, jantar: 32.10, pernoite: 30.82 },
    calculationMode: 'standard',
    holidays: [],
    payFullAllowanceWhenAway: false,
    fullAllowanceValue: 78.75,
    mealCutoffTimes: { cafe: '06:00', almoco: '12:30', jantar: '19:00' },
  },
  {
    id: 'contagem',
    name: 'Contagem',
    allowances: { cafe: 13.88, almoco: 29.12, jantar: 29.12, pernoite: 13.88 },
    calculationMode: 'standard',
    holidays: [],
    payFullAllowanceWhenAway: false,
    fullAllowanceValue: 72.12,
    mealCutoffTimes: { cafe: '06:00', almoco: '12:30', jantar: '19:00' },
  },
  {
    id: 'aparecida_de_goiania',
    name: 'Aparecida de Goiania',
    allowances: { cafe: 13.88, almoco: 29.12, jantar: 29.12, pernoite: 13.88 },
    calculationMode: 'goiania_flat',
    holidays: [],
    payFullAllowanceWhenAway: false,
    fullAllowanceValue: 72.12,
    goianiaFlatRate: 72.12,
  }
];


const App: React.FC = () => {
    // ---- STATE INITIALIZATION WITH LOCALSTORAGE FALLBACK ----
  const [branches, setBranches] = useState<Branch[]>(() => {
    try {
      const savedBranches = localStorage.getItem('diariasApp-branches');
      if (savedBranches) {
        const parsed = JSON.parse(savedBranches);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error("Failed to load branches from localStorage", e);
    }
    return INITIAL_BRANCHES;
  });

  const [activeBranchId, setActiveBranchId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem('diariasApp-activeBranchId');
      // Ensure the saved ID actually exists in the branches list
      if (savedId && (INITIAL_BRANCHES.some(b => b.id === savedId) || (localStorage.getItem('diariasApp-branches') && JSON.parse(localStorage.getItem('diariasApp-branches')!).some((b:Branch) => b.id === savedId)))) {
        return savedId;
      }
    } catch (e) {
      console.error("Failed to load active branch ID from localStorage", e);
    }
    return INITIAL_BRANCHES[0]?.id || 'parana';
  });

  const [registeredDrivers, setRegisteredDrivers] = useState<DriverRegistration[]>(() => {
    try {
      const savedDrivers = localStorage.getItem('diariasApp-registeredDrivers');
      return savedDrivers ? JSON.parse(savedDrivers) : [];
    } catch (e) {
      console.error("Failed to load registered drivers from localStorage", e);
      return [];
    }
  });
  
  const [logText, setLogText] = useState<string>('');
  const [results, setResults] = useState<DriverResult[] | null>(() => {
    try {
        const savedResults = localStorage.getItem('diariasApp-results');
        return savedResults ? JSON.parse(savedResults) : null;
    } catch (e) {
        console.error("Failed to load results from localStorage", e);
        return null;
    }
  });
  
  const [history, setHistory] = useState<HistoryEntry[]>(() => {
      try {
          const savedHistory = localStorage.getItem('diariasApp-history');
          if (savedHistory) {
             return JSON.parse(savedHistory);
          }
          return [];
      } catch (e) {
          console.error("Failed to load history from localStorage", e);
          return [];
      }
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [companyLogo, setCompanyLogo] = useState<string | null>(() => localStorage.getItem('diariasApp-companyLogo'));
  const [selectedDriverForReport, setSelectedDriverForReport] = useState<DriverResult | null>(null);
  const [activeTab, setActiveTab] = useState<'drivers' | 'settings'>('drivers');
  
  // ---- EFFECTS FOR PERSISTING STATE ----
  useEffect(() => {
    try {
      localStorage.setItem('diariasApp-branches', JSON.stringify(branches));
      if (!branches.some(b => b.id === activeBranchId) && branches.length > 0) {
        setActiveBranchId(branches[0].id);
      }
    } catch (e) {
      console.error("Failed to save branches to localStorage", e);
    }
  }, [branches, activeBranchId]);

  useEffect(() => {
    try {
      localStorage.setItem('diariasApp-activeBranchId', activeBranchId);
    } catch (e) {
      console.error("Failed to save active branch ID to localStorage", e);
    }
  }, [activeBranchId]);

  useEffect(() => {
    try {
      localStorage.setItem('diariasApp-registeredDrivers', JSON.stringify(registeredDrivers));
    } catch (e) {
      console.error("Failed to save registered drivers to localStorage", e);
    }
  }, [registeredDrivers]);

  useEffect(() => {
    try {
        if (results) {
            localStorage.setItem('diariasApp-results', JSON.stringify(results));
        } else {
            localStorage.removeItem('diariasApp-results');
        }
    } catch (e) {
        console.error("Failed to save results to localStorage", e);
    }
  }, [results]);

  useEffect(() => {
      try {
          localStorage.setItem('diariasApp-history', JSON.stringify(history));
      } catch (e) {
          console.error("Failed to save history to localStorage", e);
          alert("Erro de Armazenamento: Não foi possível salvar o histórico no navegador. O limite de espaço (QuotaExceeded) foi atingido. Tente excluir itens antigos do histórico.");
      }
  }, [history]);

  useEffect(() => {
    try {
        if (companyLogo) {
            localStorage.setItem('diariasApp-companyLogo', companyLogo);
        } else {
            localStorage.removeItem('diariasApp-companyLogo');
        }
    } catch (e) {
        console.error("Failed to save company logo to localStorage", e);
    }
  }, [companyLogo]);


  const handleCalculate = () => {
    if (!logText.trim()) {
      setError('Por favor, insira os dados de jornada.');
      return;
    }
    const activeBranch = branches.find(b => b.id === activeBranchId);
    if (!activeBranch) {
      setError('Por favor, selecione uma filial válida.');
      return;
    }

    setIsLoading(true);
    setError(null);
    
    setTimeout(() => {
      try {
        const parsedLogs = parseLogText(logText);
        if (parsedLogs.length === 0) {
          throw new Error("Nenhum registro de jornada válido encontrado no texto.");
        }
        const calculatedResults = calculateAllowances(parsedLogs, branches, activeBranchId, registeredDrivers);
        
        // Merge new results with existing ones
        setResults(prevResults => {
          const existingResults = prevResults ? [...prevResults] : [];
          
          if (existingResults.length === 0) {
            return calculatedResults;
          }

          const mergedResultsMap = new Map<string, DriverResult>();

          // Add existing results to the map
          for (const driver of existingResults) {
            mergedResultsMap.set(driver.driverId, JSON.parse(JSON.stringify(driver))); // Deep copy
          }
          
          // Merge new results
          for (const newDriverResult of calculatedResults) {
            if (mergedResultsMap.has(newDriverResult.driverId)) {
              const existingDriver = mergedResultsMap.get(newDriverResult.driverId)!;
              
              // Merge daily allowances, ensuring no duplicates by date
              const dailyAllowancesMap = new Map<string, DailyAllowance>();
              existingDriver.dailyAllowances.forEach(da => dailyAllowancesMap.set(da.date, da));
              newDriverResult.dailyAllowances.forEach(da => dailyAllowancesMap.set(da.date, da));
              
              const combinedAllowances = Array.from(dailyAllowancesMap.values())
                .sort((a, b) => {
                    const dateA = new Date(a.date.split('/').reverse().join('-')).getTime();
                    const dateB = new Date(b.date.split('/').reverse().join('-')).getTime();
                    return dateA - dateB;
                });

              existingDriver.dailyAllowances = combinedAllowances;

              // Merge logs, ensuring no duplicates by timestamp
              const logsMap = new Map<number, LogEntry>();
              (existingDriver.logs || []).forEach(log => logsMap.set(new Date(log.start).getTime(), log));
              (newDriverResult.logs || []).forEach(log => logsMap.set(new Date(log.start).getTime(), log));
              existingDriver.logs = Array.from(logsMap.values()).sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
              
              // Update with latest info from registration
              existingDriver.isRegistered = newDriverResult.isRegistered;
              existingDriver.driverName = newDriverResult.driverName;
              existingDriver.company = newDriverResult.company;
              existingDriver.branchName = newDriverResult.branchName;

              // Merge fixed advances, ensuring no duplicates
              const fixedAdvancesMap = new Map<string, any>();
              (existingDriver.fixedAdvances || []).forEach(fa => fixedAdvancesMap.set(fa.id, fa));
              (newDriverResult.fixedAdvances || []).forEach(fa => fixedAdvancesMap.set(fa.id, fa));
              existingDriver.fixedAdvances = Array.from(fixedAdvancesMap.values());

              // Recalculate totals
              existingDriver.total = combinedAllowances.reduce((acc, day) => acc + day.total, 0);
              
              // REVISED RULE: Standard Advance (Fortnightly) is ONLY for days 21 to 05.
              existingDriver.standardAdvanceTotal = combinedAllowances.reduce((acc, day) => {
                const dayOfMonth = parseInt(day.date.substring(0, 2), 10);
                if (dayOfMonth >= 21 || dayOfMonth <= 5) {
                    return acc + day.total;
                }
                return acc;
              }, 0);

            } else {
              mergedResultsMap.set(newDriverResult.driverId, newDriverResult);
            }
          }
          
          return Array.from(mergedResultsMap.values());
        });

      } catch (e) {
        if (e instanceof Error) {
          setError(`Erro ao processar os dados: ${e.message}`);
        } else {
          setError('Ocorreu um erro desconhecido.');
        }
        // Do not clear results on error when in accumulation mode
        // setResults(null); 
      } finally {
        setIsLoading(false);
        setLogText(''); // Clear textarea after successful calculation
      }
    }, 500);
  };
  
  const handleClear = () => {
    setResults(null);
    setError(null);
    setLogText('');
  };

  const handleUpdateDriverResult = (updatedDriver: DriverResult) => {
    setResults(prevResults => {
        if (!prevResults) return null;
        return prevResults.map(driver => 
            driver.driverId === updatedDriver.driverId ? updatedDriver : driver
        );
    });
  };

  const handleSaveHistory = (name: string) => {
      if (!results) return;

      // OPTIMIZATION: We must save the logs to generate reports, but we can strip
      // redundant information (DriverName, ID, CPF) from each log entry to save space (approx 60% reduction).
      const optimizedResults = results.map(r => ({
          ...r,
          logs: r.logs?.map(l => ({
              start: l.start,
              end: l.end,
              event: l.event,
              location: l.location
              // Redundant fields (driverId, driverName, driverCpf) are stripped here
          })) as LogEntry[] 
      }));

      const newEntry: HistoryEntry = {
          id: Date.now().toString(),
          timestamp: Date.now(),
          name,
          results: optimizedResults
      };
      
      try {
        setHistory(prev => [newEntry, ...prev]);
      } catch (e) {
          // This catch block usually catches state update errors, actual storage error is in useEffect
          alert("Erro ao preparar histórico para salvamento.");
      }
  };

  const handleLoadHistory = (entry: HistoryEntry) => {
      // RE-HYDRATION: We must restore the redundant info and convert strings back to Dates
      const hydratedResults = entry.results.map(r => ({
         ...r,
         logs: r.logs?.map(l => ({
             ...l,
             driverId: r.driverId,
             driverName: r.driverName,
             driverCpf: r.driverCpf,
             start: new Date(l.start),
             end: new Date(l.end)
         }))
      }));
      setResults(hydratedResults);
  };

  const handleDeleteHistory = (id: string) => {
      setHistory(prev => prev.filter(h => h.id !== id));
  };


  const handleResetApp = () => {
    if (window.confirm('Tem certeza que deseja reiniciar o aplicativo? Todos os dados (filiais, cadastros, resultados) serão perdidos e restaurados para o padrão.')) {
        try {
            localStorage.removeItem('diariasApp-branches');
            localStorage.removeItem('diariasApp-activeBranchId');
            localStorage.removeItem('diariasApp-registeredDrivers');
            localStorage.removeItem('diariasApp-results');
            localStorage.removeItem('diariasApp-history');
            localStorage.removeItem('diariasApp-companyLogo');
            window.location.reload();
        } catch (e) {
            console.error("Failed to reset application", e);
            setError("Não foi possível reiniciar a aplicação. Tente limpar os dados do site manualmente nas configurações do seu navegador.");
        }
    }
  };

  const activeBranch = branches.find(b => b.id === activeBranchId);

  if (selectedDriverForReport) {
    return (
        <IndividualReport 
            driverResult={selectedDriverForReport}
            onClose={() => setSelectedDriverForReport(null)}
            logo={companyLogo}
        />
    )
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-10">
          <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600">
            Calculadora de Diárias
          </h1>
          <p className="text-slate-400 mt-2 text-lg">
            Controle e cálculo de jornada para motoristas.
          </p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 flex flex-col gap-8">
             <div className="bg-slate-800/50 border border-slate-700 rounded-lg shadow-lg">
                <div className="flex border-b border-slate-700">
                    <button 
                        onClick={() => setActiveTab('drivers')}
                        className={`flex-1 p-4 text-center font-semibold flex items-center justify-center gap-2 transition-colors ${activeTab === 'drivers' ? 'bg-slate-800 text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:bg-slate-700/50'}`}
                    >
                        <UserGroupIcon />
                        Motoristas
                    </button>
                    <button 
                        onClick={() => setActiveTab('settings')}
                        className={`flex-1 p-4 text-center font-semibold flex items-center justify-center gap-2 transition-colors ${activeTab === 'settings' ? 'bg-slate-800 text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:bg-slate-700/50'}`}
                    >
                        <CogIcon />
                        Filiais
                    </button>
                </div>
                <div className="p-6">
                    {activeTab === 'drivers' && (
                        <DriverRegistry
                            registeredDrivers={registeredDrivers}
                            setRegisteredDrivers={setRegisteredDrivers}
                        />
                    )}
                    {activeTab === 'settings' && (
                        <Settings 
                          branches={branches} 
                          setBranches={setBranches} 
                          activeBranchId={activeBranchId} 
                          setActiveBranchId={setActiveBranchId}
                          onResetApp={handleResetApp}
                        />
                    )}
                </div>
            </div>
          </div>
          <div className="lg:col-span-2 flex flex-col gap-8">
            <Calculator
              logText={logText}
              setLogText={setLogText}
              branches={branches}
              activeBranchId={activeBranchId}
              setActiveBranchId={setActiveBranchId}
              onCalculate={handleCalculate}
              onClear={handleClear}
              isLoading={isLoading}
            />
            {error && (
              <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg" role="alert">
                <strong className="font-bold">Erro!</strong>
                <span className="block sm:inline ml-2">{error}</span>
              </div>
            )}
            
            <ReportSettings logo={companyLogo} setLogo={setCompanyLogo} />

            {isLoading && (
               <div className="flex justify-center items-center bg-slate-800/50 p-8 rounded-lg">
                 <div className="w-12 h-12 border-4 border-t-cyan-400 border-slate-700 rounded-full animate-spin"></div>
               </div>
            )}
            {results && activeBranch && (
              <ResultsTable 
                results={results}
                branches={branches}
                onViewReport={setSelectedDriverForReport}
                onUpdateDriverResult={handleUpdateDriverResult}
                registeredDrivers={registeredDrivers}
                activeBranchId={activeBranchId}
                history={history}
                onSaveHistory={handleSaveHistory}
                onLoadHistory={handleLoadHistory}
                onDeleteHistory={handleDeleteHistory}
              />
            )}
            {!isLoading && !results && !error && (
                 <div className="bg-slate-800/50 border border-slate-700 p-8 rounded-lg text-center text-slate-400">
                    <p>Os resultados do cálculo aparecerão aqui.</p>
                </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;