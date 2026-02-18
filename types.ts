
export interface AllowanceValues {
  cafe: number;
  almoco: number;
  jantar: number;
  pernoite: number;
}

export interface Branch {
  id: string;
  name: string;
  allowances: AllowanceValues;
  holidays?: string[]; // YYY-MM-DD format
  calculationMode?: 'standard' | 'cuiaba_daily' | 'goiania_flat' | 'apenas_diarias';
  payFullAllowanceWhenAway?: boolean;
  fullAllowanceValue?: number;
  cuiabaFullDayValue?: number;
  cuiabaLastDayValue?: number;
  goianiaFlatRate?: number;
  mealCutoffTimes?: { // "HH:mm" format
    cafe: string;
    almoco: string;
    jantar: string;
  };
}

export interface LogEntry {
  driverId: string;
  driverName: string;
  driverCpf?: string;
  start: Date;
  end: Date;
  event: string;
  location?: string;
}

export interface DailyAllowance {
  date: string;
  cafe: boolean;
  almoco: boolean;
  jantar: boolean;
  pernoite: boolean;
  isHoliday: boolean;
  values: AllowanceValues;
  total: number;
  description?: string;
}

export interface DriverRegistration {
  cpf: string;
  name: string;
  branchName: string;
  company: string;
}

export interface FixedAdvance {
    id: string;
    date: string;
    description: string;
    amount: number;
}

export interface DriverResult {
  driverId: string;
  driverName: string;
  driverCpf?: string;
  company?: string;
  branchName?: string;
  dailyAllowances: DailyAllowance[];
  total: number;
  standardAdvanceTotal: number;
  fixedAdvances?: FixedAdvance[];
  displacementCount: number;
  isRegistered?: boolean;
  logs?: LogEntry[];
}

export interface BackupData {
  branches: Branch[];
  activeBranchId: string;
}

export interface HistoryEntry {
    id: string;
    timestamp: number;
    name: string;
    results: DriverResult[];
}

declare global {
  interface Window {
    XLSX: any;
  }
}
