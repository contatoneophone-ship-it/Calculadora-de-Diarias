import React, { useRef } from 'react';

interface ReportSettingsProps {
    logo: string | null;
    setLogo: (logo: string | null) => void;
}

const ImageIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
    </svg>
);

export const ReportSettings: React.FC<ReportSettingsProps> = ({ logo, setLogo }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) { // 2MB limit
            alert("O arquivo da imagem é muito grande. O limite é de 2MB.");
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            setLogo(e.target?.result as string);
        };
        reader.readAsDataURL(file);
        event.target.value = '';
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleRemoveLogo = () => {
        setLogo(null);
    };

    return (
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 shadow-lg">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-3 text-cyan-400">
                <ImageIcon />
                Configurações do Relatório
            </h2>
            <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="flex-shrink-0 w-24 h-24 bg-slate-700/50 rounded-md flex items-center justify-center border-2 border-dashed border-slate-600">
                    {logo ? (
                        <img src={logo} alt="Logo Preview" className="max-w-full max-h-full object-contain" />
                    ) : (
                        <span className="text-slate-500 text-xs text-center">Sem logo</span>
                    )}
                </div>
                <div className="flex-grow text-center sm:text-left">
                    <p className="text-slate-300">Carregue o logo da sua empresa.</p>
                    <p className="text-xs text-slate-400">Recomendado: .png com fundo transparente, máx 2MB.</p>
                </div>
                <div className="flex gap-3">
                    <input type="file" accept="image/png, image/jpeg, image/svg+xml" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                    <button
                        onClick={handleUploadClick}
                        className="bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-4 rounded-lg transition-colors"
                    >
                        Carregar
                    </button>
                    {logo && (
                         <button
                            onClick={handleRemoveLogo}
                            className="bg-red-800/80 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
                        >
                            Remover
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
