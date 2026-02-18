import { LogEntry, AllowanceValues, DriverResult, DailyAllowance, DriverRegistration, Branch, FixedAdvance } from '../types';

/**
 * Parses a date and time string from "DD/MM/YYYY HH:MM:SS" format.
 */
const parseDateTime = (dateTimeStr: string): Date | null => {
    if (!dateTimeStr) return null;
    const parts = dateTimeStr.match(/(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2})/);
    if (!parts) return null;
    const [, day, month, year, hour, minute, second] = parts.map(Number);
    return new Date(year, month - 1, day, hour, minute, second);
};

/**
 * Parses a date and time string from separate date and time parts.
 */
const parseSimpleDateTime = (dateStr: string, timeStr: string): Date | null => {
  const fullTimeStr = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
  const dateParts = dateStr.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  const timeParts = fullTimeStr.match(/(\d{2}):(\d{2}):(\d{2})/);

  if (!dateParts || !timeParts) return null;

  const [, day, month, year] = dateParts.map(Number);
  const [, hour, minute, second] = timeParts.map(Number);
  
  return new Date(year, month - 1, day, hour, minute, second);
};

/**
 * Helper to split CSV line by semicolon, respecting quotes.
 */
const splitCsvLine = (line: string): string[] => {
    // Split by semicolon, ignoring semicolons inside quotes
    const values = line.split(/;(?=(?:(?:[^"]*"){2})*[^"]*$)/);
    return values.map(val => {
        let v = val.trim();
        if (v.startsWith('"') && v.endsWith('"')) {
            v = v.slice(1, -1).replace(/""/g, '"');
        }
        return v;
    });
};

/**
 * Helper to normalize strings for comparison (remove accents, uppercase).
 */
const normalizeStr = (str: string) => str.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

/**
 * Parses a driver journey log from a flexible text format using regex.
 */
const parseFlexibleTextLog = (logText: string): LogEntry[] => {
  const lines = logText.split('\n');
  const entries: LogEntry[] = [];
  const lineRegex = /^(\d{11})(.+?)(\d{2}\/\d{2}\/\d{4})(.+?)\s+(\d{2}:\d{2}:\d{2})\s*$/;

  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) continue;

    const match = trimmedLine.match(lineRegex);
    if (match) {
        try {
            const [, cpf, name, date, event, time] = match;
            const eventDateTime = parseSimpleDateTime(date, time);

            if (eventDateTime) {
                entries.push({
                    driverId: cpf,
                    driverName: name.trim(),
                    driverCpf: cpf,
                    start: eventDateTime,
                    end: eventDateTime,
                    event: event.trim(),
                });
            }
        } catch (e) {
            console.warn(`An error occurred while parsing line: "${trimmedLine}"`, e);
        }
    }
  }
  return entries;
};

/**
 * Parses a driver journey log from the new CSV format (including Excel exports).
 */
const parseJourneyCsv = (csvText: string): LogEntry[] => {
    // Handles newlines inside quotes by splitting appropriately
    const rowsText = csvText.trim().split(/\r?\n(?=(?:[^"]*"[^"]*")*[^"]*$)/);
    if (rowsText.length < 2) return [];

    const headerLine = rowsText[0].charCodeAt(0) === 0xFEFF ? rowsText[0].substring(1) : rowsText[0];
    // Normalize headers to find columns reliably
    const header = headerLine.split(';').map(normalizeStr);
    
    const dataRows = rowsText.slice(1);

    const colIndices = {
        motorista: header.indexOf('MOTORISTA'),
        cpf: header.indexOf('CPF'),
        dataHoraInicial: header.indexOf('DATA HORA INICIAL'),
        dataHoraFinal: header.indexOf('DATA HORA FINAL'),
        localizacaoInicial: header.indexOf('LOCALIZACAO INICIAL'), // Normalized header
        macroMensagem: header.indexOf('MACRO MENSAGEM'),
        funcao: header.indexOf('FUNCAO'), // Normalized header
    };

    if (colIndices.cpf === -1 || colIndices.dataHoraInicial === -1 || colIndices.macroMensagem === -1) {
        throw new Error("Cabeçalho do CSV de jornada inválido. Verifique se as colunas CPF, DATA HORA INICIAL e MACRO MENSAGEM existem.");
    }
    
    const entries: LogEntry[] = [];
    for (const rowText of dataRows) {
        if (!rowText.trim()) continue;
        
        const values = splitCsvLine(rowText);

        if (values.length < header.length) continue;

        const cpf = (values[colIndices.cpf] || '').replace(/[^\d]/g, '');
        const motorista = (values[colIndices.motorista] || '').trim();
        const dataHoraInicialStr = (values[colIndices.dataHoraInicial] || '').trim();
        const dataHoraFinalStr = (values[colIndices.dataHoraFinal] || '').trim();
        const macro = (values[colIndices.macroMensagem] || '').trim();
        const funcao = colIndices.funcao !== -1 ? (values[colIndices.funcao] || '').trim() : '';
        const location = colIndices.localizacaoInicial !== -1 ? (values[colIndices.localizacaoInicial] || '').trim() : '';
        
        // Combine Function and Macro to allow broader logic checks
        const fullEvent = `${funcao} ${macro}`.trim().toUpperCase();

        const startDateTime = parseDateTime(dataHoraInicialStr);
        const endDateTime = parseDateTime(dataHoraFinalStr);

        if (cpf && startDateTime && fullEvent) {
             entries.push({
                driverId: cpf,
                driverName: motorista,
                driverCpf: cpf,
                start: startDateTime,
                end: endDateTime || startDateTime,
                event: fullEvent,
                location: location,
            });
        }
    }
    return entries;
};

/**
 * Parses a driver journey log from the vertical text format.
 */
const parseVerticalLog = (text: string): LogEntry[] => {
    const lines = text.split(/\r?\n/).map(l => l.trim());
    const entries: LogEntry[] = [];
    let currentEntry: Partial<LogEntry> & { macro?: string, action?: string } = {};
    
    const flushEntry = () => {
        if (currentEntry.driverId && currentEntry.start) {
            const combinedEvent = `${currentEntry.macro || ''} ${currentEntry.action || ''}`.trim();
             entries.push({
                driverId: currentEntry.driverId,
                driverName: currentEntry.driverName || 'Motorista',
                driverCpf: currentEntry.driverId,
                start: currentEntry.start,
                end: currentEntry.end || currentEntry.start,
                event: combinedEvent || 'EVENTO DESCONHECIDO',
            });
        }
        currentEntry = {};
    };

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line) continue;

        if (line === 'NOME') {
            if (Object.keys(currentEntry).length > 0) flushEntry();
            if (lines[i+1]) currentEntry.driverName = lines[++i];
        } else if (line === 'CPF') {
            if (lines[i+1]) {
                const cpf = lines[++i].replace(/[^\d]/g, '');
                currentEntry.driverId = cpf;
            }
        } else if (line === 'MACRO') {
            if (lines[i+1]) currentEntry.macro = lines[++i];
        } else if (line.startsWith('AÇÃO') || line.startsWith('ACAO')) {
             if (lines[i+1]) currentEntry.action = lines[++i];
        } else if (line === 'DATAEHORA') {
             if (lines[i+1]) {
                const rawVal = lines[++i];
                const match = rawVal.match(/^(\d{2})\/(\d{2})\/(\d{4})(\d{2}):(\d{2}):(\d{2})$/);
                if (match) {
                     const [, d, m, y, h, min, s] = match.map(Number);
                     const date = new Date(y, m - 1, d, h, min, s);
                     currentEntry.start = date;
                     currentEntry.end = date;
                }
            }
        }
    }
    flushEntry();
    return entries;
};

/**
 * Parses logs where data is jammed together on a single line.
 */
const parseJammedLog = (text: string): LogEntry[] => {
    const lines = text.split(/\r?\n/);
    const entries: LogEntry[] = [];
    const regex = /^(.+?)\s+(\d{11})(.+?)\s+(\d{2}\/\d{2}\/\d{4})(\d{2}:\d{2}:\d{2})\s*$/;

    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const match = trimmed.match(regex);
        if (match) {
            const [, name, cpf, eventRaw, dateStr, timeStr] = match;
            const event = eventRaw.replace(/\s+/g, ' ').trim();
            const dateTime = parseSimpleDateTime(dateStr, timeStr);
            if (dateTime) {
                entries.push({
                    driverId: cpf,
                    driverName: name.trim(),
                    driverCpf: cpf,
                    start: dateTime,
                    end: dateTime,
                    event: event,
                });
            }
        }
    }
    return entries;
};

/**
 * Detects the format of the input text and calls the appropriate parser.
 */
export const parseLogText = (text: string): LogEntry[] => {
    const firstLine = text.trim().split('\n')[0];
    if (firstLine.includes(';') && firstLine.toUpperCase().includes('DATA HORA INICIAL')) {
        return parseJourneyCsv(text);
    }
    if (text.includes('DATAEHORA') && (text.includes('MACRO') || text.includes('AÇÃO') || text.includes('ACAO'))) {
        return parseVerticalLog(text);
    }
    if (/\d{2}\/\d{2}\/\d{4}\d{2}:\d{2}:\d{2}/.test(text)) {
        return parseJammedLog(text);
    }
    return parseFlexibleTextLog(text);
};


/**
 * Parses a CSV text file with driver registration data.
 */
export const parseRegistrationCsv = (csvText: string): DriverRegistration[] => {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) {
    throw new Error("O arquivo de cadastro está vazio ou não contém dados.");
  }
  
  const headerLine = lines[0].charCodeAt(0) === 0xFEFF ? lines[0].substring(1) : lines[0];
  const header = headerLine.split(/[;,|\t]/).map(normalizeStr);
  const rows = lines.slice(1);

  const colIndices = {
    cpf: header.findIndex(h => h.includes('CPF')),
    name: header.findIndex(h => h.includes('COLABORADOR') || h.includes('MOTORISTA') || h.includes('NOME')),
    branch: header.findIndex(h => h.includes('OPERACOES') || h.includes('FILIAL') || h.includes('UNIDADE')),
    company: header.findIndex(h => h.includes('EMP') || h.includes('EMPRESA')),
  };

  if (colIndices.cpf === -1 || colIndices.name === -1) {
    const missing = [];
    if (colIndices.cpf === -1) missing.push('CPF');
    if (colIndices.name === -1) missing.push('NOME/COLABORADOR/MOTORISTA');
    throw new Error(`Cabeçalho do CSV inválido. Coluna(s) obrigatória(s) não encontrada(s): ${missing.join(', ')}. Verifique o arquivo de modelo.`);
  }

  return rows.map(row => {
    const values = row.split(/[;,|\t]/);
    const cpfRaw = values[colIndices.cpf]?.trim() || '';
    const cleanedCpf = cpfRaw.replace(/[^\d]/g, ''); 

    return {
      cpf: cleanedCpf,
      name: values[colIndices.name]?.trim() || 'Nome não encontrado',
      branchName: colIndices.branch !== -1 ? (values[colIndices.branch]?.trim() || '') : '',
      company: colIndices.company !== -1 ? (values[colIndices.company]?.trim() || '') : '',
    };
  }).filter(driver => driver.cpf.length >= 11);
};

const recalculateDailyTotal = (dayEntry: DailyAllowance) => {
    let dailyTotal = 0;
    if (dayEntry.cafe) dailyTotal += dayEntry.values.cafe;
    if (dayEntry.almoco) dailyTotal += dayEntry.values.almoco;
    if (dayEntry.jantar) dailyTotal += dayEntry.values.jantar;
    if (dayEntry.pernoite) dailyTotal += dayEntry.values.pernoite;
    dayEntry.total = dailyTotal;
};

const getTimeFromHHMM = (date: Date, timeStr: string): Date => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const newDate = new Date(date);
    newDate.setHours(hours, minutes, 0, 0);
    return newDate;
};


const processJornada = (
    jornadaStart: Date,
    jornadaEnd: Date,
    dailyAllowancesMap: Map<string, DailyAllowance>,
    driverBranch: Branch,
    holidaySet: Set<string>,
    forcePernoiteOnLastDay: boolean
) => {
    let currentDay = new Date(jornadaStart);
    currentDay.setHours(0, 0, 0, 0);

    const finalDayOfJourney = new Date(jornadaEnd);
    finalDayOfJourney.setHours(0, 0, 0, 0);

    const isSameDayCheck = (d1: Date, d2: Date) => d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();

    if (driverBranch.calculationMode === 'cuiaba_daily') {
         while (currentDay <= finalDayOfJourney) {
            const dayString = currentDay.toLocaleDateString('pt-BR');
            const isLastDay = isSameDayCheck(currentDay, jornadaEnd);
            const allowance: DailyAllowance = {
                date: dayString, cafe: false, almoco: false, jantar: false, pernoite: false, isHoliday: false,
                values: { cafe: 0, almoco: 0, jantar: 0, pernoite: 0 },
                total: isLastDay ? (driverBranch.cuiabaLastDayValue || 58.64) : (driverBranch.cuiabaFullDayValue || 86.00),
                description: isLastDay ? 'Último dia (Meia)' : 'Diária'
            };
            dailyAllowancesMap.set(dayString, allowance);
            currentDay.setDate(currentDay.getDate() + 1);
        }
    } else if (driverBranch.calculationMode === 'apenas_diarias') {
         while (currentDay <= finalDayOfJourney) {
            const dayString = currentDay.toLocaleDateString('pt-BR');
            const allowance: DailyAllowance = {
                date: dayString, cafe: false, almoco: false, jantar: false, pernoite: false, isHoliday: false,
                values: { cafe: 0, almoco: 0, jantar: 0, pernoite: 0 },
                total: driverBranch.cuiabaFullDayValue || 0,
                description: 'Diária'
            };
            dailyAllowancesMap.set(dayString, allowance);
            currentDay.setDate(currentDay.getDate() + 1);
        }
    } else if (driverBranch.calculationMode === 'goiania_flat') {
        while (currentDay <= finalDayOfJourney) {
            const dayString = currentDay.toLocaleDateString('pt-BR');
            const allowance: DailyAllowance = {
                date: dayString, cafe: false, almoco: false, jantar: false, pernoite: false, isHoliday: false,
                values: { cafe: 0, almoco: 0, jantar: 0, pernoite: 0 },
                total: driverBranch.goianiaFlatRate || 0,
                description: 'Diária Fixa'
            };
            dailyAllowancesMap.set(dayString, allowance);
            currentDay.setDate(currentDay.getDate() + 1);
        }
    } else { // Standard logic
        const cutoffTimes = driverBranch.mealCutoffTimes || { cafe: '06:00', almoco: '12:30', jantar: '19:00' };

        while (currentDay <= finalDayOfJourney) {
            const dayString = currentDay.toLocaleDateString('pt-BR');
            const dateForHolidayCheck = `${currentDay.getFullYear()}-${String(currentDay.getMonth() + 1).padStart(2, '0')}-${String(currentDay.getDate()).padStart(2, '0')}`;
            const isHoliday = holidaySet.has(dateForHolidayCheck);

            const dayEntry = dailyAllowancesMap.get(dayString) || {
                date: dayString, cafe: false, almoco: false, jantar: false, pernoite: false, isHoliday,
                values: driverBranch.allowances, total: 0, description: ''
            };

            const isFirstDay = isSameDayCheck(currentDay, jornadaStart);
            const isLastDay = isSameDayCheck(currentDay, jornadaEnd);

            if (!isHoliday) {
                const effectiveStartForDay = isFirstDay ? jornadaStart : new Date(currentDay);
                const effectiveEndForDay = isLastDay ? jornadaEnd : new Date(currentDay.getFullYear(), currentDay.getMonth(), currentDay.getDate(), 23, 59, 59);

                const cafeTime = getTimeFromHHMM(currentDay, cutoffTimes.cafe);
                const almocoTime = getTimeFromHHMM(currentDay, cutoffTimes.almoco);
                const jantarTime = getTimeFromHHMM(currentDay, cutoffTimes.jantar);
            
                if (effectiveStartForDay.getTime() < cafeTime.getTime() && effectiveEndForDay.getTime() > cafeTime.getTime()) dayEntry.cafe = true;
                if (effectiveStartForDay.getTime() < almocoTime.getTime() && effectiveEndForDay.getTime() > almocoTime.getTime()) dayEntry.almoco = true;
                if (effectiveStartForDay.getTime() < jantarTime.getTime() && effectiveEndForDay.getTime() > jantarTime.getTime()) dayEntry.jantar = true;
            }
            
            // Standard Cross-Day Pernoite logic:
            // If it's not the last day of a journey segment, the driver spent the night out.
            if (!isLastDay) {
                dayEntry.pernoite = true;
            }

            // Forced pernoite for segments that are left "open" (didn't find a FIM macro)
            if (isLastDay && forcePernoiteOnLastDay) {
                dayEntry.pernoite = true;
                if (!dayEntry.description) {
                    dayEntry.description = 'Jornada em aberto';
                }
            }
            
            recalculateDailyTotal(dayEntry);

            if (dayEntry.total > 0 || isHoliday || (isLastDay && forcePernoiteOnLastDay)) {
                dailyAllowancesMap.set(dayString, dayEntry);
            }
            
            currentDay.setDate(currentDay.getDate() + 1);
        }
    }
};

/**
 * Calculates daily allowances based on journey logs and driver registrations.
 */
export const calculateAllowances = (
    logs: LogEntry[], 
    branches: Branch[],
    activeBranchId: string,
    registeredDrivers: DriverRegistration[]
): DriverResult[] => {
  const driverLogs: { [key: string]: LogEntry[] } = {};
  for (const log of logs) {
    if (!driverLogs[log.driverId]) {
      driverLogs[log.driverId] = [];
    }
    driverLogs[log.driverId].push(log);
  }

  const results: DriverResult[] = [];
  const defaultBranch = branches.find(b => b.id === activeBranchId)!;

  const normalizeEvent = (evt: string) => normalizeStr(evt);

  for (const driverId in driverLogs) {
    const dLogs = driverLogs[driverId].sort((a, b) => a.start.getTime() - b.start.getTime());
    
    const registration = registeredDrivers.find(d => d.cpf === driverId);
    const driverName = registration?.name || dLogs[0]?.driverName || `Motorista ${driverId}`;
    const driverCpf = driverId;
    const isRegistered = !!registration;
    const company = registration?.company;
    let branchNameForDisplay: string | undefined;

    let driverBranch = defaultBranch;
    let branchHolidays: string[] = driverBranch.holidays || [];

    if (registration) {
        const foundBranch = branches.find(b => b.name.trim().toLowerCase() === registration.branchName.trim().toLowerCase()) ||
                            branches.find(b => b.name.trim().toLowerCase().includes(registration.branchName.trim().toLowerCase()));

        if (foundBranch) {
            driverBranch = foundBranch;
            branchHolidays = foundBranch.holidays || [];
            branchNameForDisplay = foundBranch.name;
        } else {
            branchNameForDisplay = registration.branchName;
        }
    } else {
        branchNameForDisplay = defaultBranch.name;
    }

    const isParana = driverBranch.id === 'parana' || normalizeStr(driverBranch.name).includes('PARANA');

    // Find the first valid start of the entire log sequence for this driver.
    const firstStartLogIndex = dLogs.findIndex(log => {
        const eventNorm = normalizeEvent(log.event);
        return eventNorm.includes('INICIO DE JORNADA') ||
               eventNorm.includes('REINICIO DE VIAGEM') ||
               eventNorm.includes('INICIO DE VIAGEM');
    });

    if (firstStartLogIndex === -1) {
        continue;
    }
    const relevantLogs = dLogs.slice(firstStartLogIndex);

    const logsCountByDate: Record<string, number> = {};
    for (const log of relevantLogs) {
        const dateStr = log.start.toLocaleDateString('pt-BR');
        logsCountByDate[dateStr] = (logsCountByDate[dateStr] || 0) + 1;
    }
    
    const holidaySet = new Set(branchHolidays);
    const calculationMode = driverBranch.calculationMode || 'standard';
    const dailyAllowancesMap = new Map<string, DailyAllowance>();
    
    let journeyStartLog: LogEntry | null = null;
    
    // Displacement logic
    const displacementCount = relevantLogs.filter(log => {
        const eventNorm = normalizeEvent(log.event);
        const locNorm = normalizeEvent(log.location || '');
        const isJornadaTrabalho = eventNorm.includes('JORNADA DE TRABALHO');
        const isInicioJornada = eventNorm.includes('INICIO DE JORNADA');
        const isManutencao = eventNorm.includes('MANUTENCAO') || eventNorm.includes('MANUTENÇÃO');

        if (isParana) {
            const isValidInicio = isJornadaTrabalho && isInicioJornada;
            const isValidLocation = locNorm.includes('SAO JOSE DOS PINHAIS') || locNorm.includes('PINHAIS') || locNorm.includes('CURITIBA') || locNorm.includes('COLOMBO');
            return (isValidInicio && isValidLocation) || (isJornadaTrabalho && isManutencao);
        } else {
            return (isInicioJornada && isJornadaTrabalho) || (isJornadaTrabalho && isManutencao);
        }
    }).length;

    for (let i = 0; i < relevantLogs.length; i++) {
        const log = relevantLogs[i];
        const eventNorm = normalizeEvent(log.event);
        
        const isInicio = eventNorm.includes('INICIO DE JORNADA') || eventNorm.includes('REINICIO DE VIAGEM') || eventNorm.includes('INICIO DE VIAGEM');
        const isFim = eventNorm.includes('FIM DE JORNADA') || eventNorm.includes('FIM DE EXPEDIENTE') || ((eventNorm.includes('MANUTENCAO') || eventNorm.includes('MANUTENÇÃO')) && eventNorm.includes('INTERJORNADA')) || (eventNorm.includes('INTERJORNADA') && eventNorm.includes('FIM DE JORNADA'));

        if (isInicio && !journeyStartLog) {
            journeyStartLog = log;
        } else if (!journeyStartLog && i === 0 && !isFim) {
            journeyStartLog = log; 
        }

        if (isFim && journeyStartLog) {
            processJornada(journeyStartLog.start, log.start, dailyAllowancesMap, driverBranch, holidaySet, false);
            journeyStartLog = null;
        }
    }

    if (journeyStartLog) {
        const lastLog = relevantLogs[relevantLogs.length - 1];
        processJornada(journeyStartLog.start, lastLog.start, dailyAllowancesMap, driverBranch, holidaySet, true);
    }

    // MANDATORY OVERRIDE FOR PARADA PERNOITE
    // If a day contains 'PARADA PERNOITE' (or 'INTERJORNADA PARADA PERNOITE'), pay pernoite regardless of end-of-shift logic.
    for (const log of relevantLogs) {
        const eventNorm = normalizeEvent(log.event);

        if (eventNorm.includes('PARADA PERNOITE')) {
            const dayString = log.start.toLocaleDateString('pt-BR');
            let dayEntry = dailyAllowancesMap.get(dayString);
            
            if (!dayEntry) {
                const dateForHolidayCheck = `${log.start.getFullYear()}-${String(log.start.getMonth() + 1).padStart(2, '0')}-${String(log.start.getDate()).padStart(2, '0')}`;
                const isHoliday = holidaySet.has(dateForHolidayCheck);
                dayEntry = {
                    date: dayString, cafe: false, almoco: false, jantar: false, pernoite: false, isHoliday,
                    values: driverBranch.allowances, total: 0, description: ''
                };
            }

            if (!dayEntry.pernoite) {
                dayEntry.pernoite = true;
                if (!dayEntry.description) {
                     dayEntry.description = 'Parada Pernoite';
                }
                recalculateDailyTotal(dayEntry);
            }
            dailyAllowancesMap.set(dayString, dayEntry);
        }
    }

    // FINAL CLEANUP: Ensure no pernoite is removed if 'PARADA PERNOITE' was present.
    // Standard rule: Remove pernoite if shift ends on same day UNLESS explicit pernoite macro.
    for (const log of relevantLogs) {
        const eventNorm = normalizeEvent(log.event);
        const isFim = eventNorm.includes('FIM DE JORNADA') || eventNorm.includes('FIM DE EXPEDIENTE') || ((eventNorm.includes('MANUTENCAO') || eventNorm.includes('MANUTENÇÃO')) && eventNorm.includes('INTERJORNADA')) || (eventNorm.includes('INTERJORNADA') && eventNorm.includes('FIM DE JORNADA'));

        if (isFim && !eventNorm.includes('PARADA PERNOITE')) {
             const dayString = log.start.toLocaleDateString('pt-BR');
             const dayEntry = dailyAllowancesMap.get(dayString);
             // If this day had a FIM but NO macro explicitly for pernoite, and we don't have another pernoite-triggering event on that same day...
             if (dayEntry && dayEntry.pernoite) {
                 // Check if ANY other log on this same day had PARADA PERNOITE
                 const hasExplicitPernoiteToday = relevantLogs.some(l => 
                    l.start.toLocaleDateString('pt-BR') === dayString && 
                    normalizeEvent(l.event).includes('PARADA PERNOITE')
                 );

                 if (!hasExplicitPernoiteToday && (calculationMode === 'standard' || !calculationMode)) {
                     dayEntry.pernoite = false;
                     if (dayEntry.description === 'Parada Pernoite') {
                        dayEntry.description = 'Diária';
                     }
                     recalculateDailyTotal(dayEntry);
                     dailyAllowancesMap.set(dayString, dayEntry);
                 }
             }
        }
    }
    
    const dailyAllowances = Array.from(dailyAllowancesMap.values())
      .filter(day => (logsCountByDate[day.date] || 0) > 1);
    
    if (dailyAllowances.length > 0) {
        dailyAllowances.sort((a, b) => new Date(a.date.split('/').reverse().join('-')).getTime() - new Date(b.date.split('/').reverse().join('-')).getTime());
        const total = dailyAllowances.reduce((acc, day) => acc + day.total, 0);
        
        const standardAdvanceTotal = dailyAllowances.reduce((acc, day) => {
            const dayOfMonth = parseInt(day.date.substring(0, 2), 10);
            return (dayOfMonth >= 21 || dayOfMonth <= 5) ? acc + day.total : acc;
        }, 0);
        
        const fixedAdvances: FixedAdvance[] = [];
        if (calculationMode === 'cuiaba_daily') {
            const includedDays = new Set(dailyAllowances.map(d => parseInt(d.date.substring(0,2))));
            const monthYear = dailyAllowances[0].date.substring(3);
            if (includedDays.has(10)) fixedAdvances.push({ id: `adv-${driverId}-10`, date: `10/${monthYear}`, description: 'Adiantamento Automático', amount: 1000.00 });
            if (includedDays.has(25)) fixedAdvances.push({ id: `adv-${driverId}-25`, date: `25/${monthYear}`, description: 'Adiantamento Automático', amount: 1000.00 });
        }

        results.push({
          driverId, driverName, driverCpf, company, branchName: branchNameForDisplay, dailyAllowances,
          total, standardAdvanceTotal, fixedAdvances, displacementCount, isRegistered, logs: dLogs,
        });
    }
  }

  return results;
};