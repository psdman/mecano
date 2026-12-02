import React from 'react';
import { Devis, Client, Vehicle } from '../types/garage';
import { LicensePlate } from './LicensePlate';
import { Wrench, FileText } from 'lucide-react';

interface Props {
  devis: Devis;
  client?: Client;
  vehicle?: Vehicle;
  isArabic: boolean;
  t: any;
  settings: Record<string, string>;
  formatDH: (n: number) => string;
}

// Document « DEVIS » imprimable via portail (body.printing-devis).
export const PrintableDevis: React.FC<Props> = ({
  devis, client, vehicle, isArabic, t, settings, formatDH,
}) => (
  <div className="print-doc text-slate-900 bg-white">
    <div className="space-y-5 text-xs">
      {/* En-tête garage + client */}
      <div className="flex flex-col sm:flex-row justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            {settings.garageLogo ? (
              <img src={settings.garageLogo} alt="logo" className="w-9 h-9 object-contain" />
            ) : (
              <div className="w-9 h-9 rounded-md bg-slate-900 text-white flex items-center justify-center font-bold">
                <Wrench className="w-4 h-4" />
              </div>
            )}
            <div>
              <span className="text-lg font-extrabold tracking-tight block">{settings.garageNom || t.garageTitle}</span>
              <span className="text-[10px] text-slate-500">{t.generalMech}</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
            {settings.garageAdresse && <>{settings.garageAdresse}<br /></>}
            {settings.garageTelephone && <>Tél : {settings.garageTelephone}</>}
            {settings.garageEmail && <> · {settings.garageEmail}</>}
          </p>
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg min-w-[220px]">
          <span className="font-bold text-slate-400 uppercase tracking-wider block mb-1 text-[10px]">
            {isArabic ? 'الزبون (صاحب السيارة)' : 'Client (Propriétaire)'}
          </span>
          <div className="font-bold text-slate-900 text-sm">
            {client?.nomComplet || 'Client Inconnu'}
          </div>
          <div className="text-slate-600 mt-1 font-mono text-[11px]">
            {client?.telephone && <div>Tél : {client.telephone}</div>}
            {client?.adresse && <div>{client.adresse}</div>}
          </div>
        </div>
      </div>

      {/* Titre DEVIS + véhicule */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 bg-slate-900 text-white rounded-lg">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-amber-400" />
          <div>
            <span className="font-extrabold tracking-wide text-sm block">
              {isArabic ? 'عرض سعر' : 'DEVIS'} N° {devis.numeroDevis}
            </span>
            <span className="text-[10px] text-slate-300">
              {isArabic ? 'التاريخ' : 'Date'} : {devis.dateDevis}
              {devis.validiteJours ? ` · ${isArabic ? 'صالح لمدة' : 'Valable'} ${devis.validiteJours} ${isArabic ? 'أيام' : 'jours'}` : ''}
            </span>
          </div>
        </div>
        <div className="font-mono text-[11px]">
          {vehicle?.immatriculation ? (
            <LicensePlate value={vehicle.immatriculation} className="font-bold" />
          ) : (
            <span className="font-bold">-</span>
          )}
          <span className="text-slate-300 text-[10px] block font-sans">
            {vehicle ? `${vehicle.marque} ${vehicle.modele}` : ''}
            {vehicle?.vin ? ` · VIN: ${vehicle.vin}` : ''}
          </span>
        </div>
      </div>

      {/* Objet */}
      <div className="text-xs">
        <span className="font-bold text-slate-700">{isArabic ? 'موضوع العمل' : 'Objet'} : </span>
        <span className="text-slate-900 font-medium">{devis.motif}</span>
        {devis.observations && (
          <div className="mt-1 text-slate-600">{devis.observations}</div>
        )}
      </div>

      {/* Pièces + MO */}
      <table className="w-full text-left text-xs border border-slate-200">
        <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
          <tr>
            <th className="py-2 px-2.5">{t.partDesignation}</th>
            <th className="py-2 px-2.5 text-center">{t.qty}</th>
            <th className="py-2 px-2.5 text-right">{t.unitPrice}</th>
            <th className="py-2 px-2.5 text-right">{t.lineTotal}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 font-medium">
          {devis.pieces.map((part, index) => (
            <tr key={index}>
              <td className="py-1.5 px-2.5 text-slate-800">{part.designation}</td>
              <td className="py-1.5 px-2.5 text-center font-mono">{part.quantite}</td>
              <td className="py-1.5 px-2.5 text-right font-mono">{formatDH(part.prixUnitaireHT)}</td>
              <td className="py-1.5 px-2.5 text-right font-mono font-bold text-slate-900">{formatDH(part.totalHT)}</td>
            </tr>
          ))}
          <tr className="bg-slate-50/50">
            <td className="py-1.5 px-2.5 text-slate-800 font-bold">{t.totalLabor}</td>
            <td className="py-1.5 px-2.5 text-center font-mono text-slate-400">1</td>
            <td className="py-1.5 px-2.5 text-right font-mono">{formatDH(devis.totalMainDOeuvreHT)}</td>
            <td className="py-1.5 px-2.5 text-right font-mono font-bold text-slate-900">{formatDH(devis.totalMainDOeuvreHT)}</td>
          </tr>
        </tbody>
      </table>

      {/* Total net */}
      <div className="flex justify-end">
        <div className="w-72 text-xs">
          <div className="flex justify-between py-2 border-t-2 border-slate-900 font-extrabold text-slate-900">
            <span>{t.netTotal} (DH)</span>
            <span className="font-mono text-lg">{formatDH(devis.totalTTC)}</span>
          </div>
        </div>
      </div>

      {/* Signatures */}
      <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-8 text-[11px] text-slate-500">
        <div className="relative">
          <span className="block font-bold text-slate-700">{t.mechanicSignature} :</span>
          <div className="h-12 mt-1 border border-dashed border-slate-300 rounded-md flex items-end p-1.5 text-[9px] text-slate-400">
            {settings.garageNom || 'Garage'}
          </div>
          <img src="/cachet.png" alt="cachet" className="absolute right-1 bottom-6 w-24 opacity-90 pointer-events-none" />
        </div>
        <div>
          <span className="block font-bold text-slate-700">{t.customerSignature} :</span>
          <div className="h-12 mt-1 border border-dashed border-slate-300 rounded-md flex items-end p-1.5 text-[9px] text-slate-400">
            {isArabic ? 'إمضاء الزبون' : 'Bon pour accord'}
          </div>
        </div>
      </div>
    </div>
  </div>
);
