import React from 'react';
import { Intervention, Client, Vehicle } from '../types/garage';
import { LicensePlate } from './LicensePlate';
import { Wrench } from 'lucide-react';

interface Props {
  intervention: Intervention;
  client?: Client;
  vehicle?: Vehicle;
  isArabic: boolean;
  t: any;
  settings: Record<string, string>;
  formatDH: (n: number) => string;
}

// Document imprimable : rendu via portail hors de #root pour que
// seul ce contenu apparaisse à l'impression (1 page A4 compacte).
export const PrintableInvoice: React.FC<Props> = ({
  intervention, client, vehicle, isArabic, t, settings, formatDH,
}) => (
  <div className="print-doc text-slate-900 bg-white">
    <div className="space-y-4 text-[11px]">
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
              <span className="text-base font-extrabold tracking-tight block">{settings.garageNom || t.garageTitle}</span>
              <span className="text-[9px] text-slate-500">{t.generalMech}</span>
            </div>
          </div>
          <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
            {settings.garageAdresse && <>{settings.garageAdresse}<br /></>}
            {settings.garageTelephone && <>Tél : {settings.garageTelephone}</>}
            {settings.garageEmail && <> · {settings.garageEmail}</>}
            {!settings.garageAdresse && !settings.garageTelephone && !settings.garageEmail && (
              <>{t.cityCountry} · Tél: +212 5 22 00 11 22</>
            )}
          </p>
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg min-w-[220px]">
          <span className="font-bold text-slate-400 uppercase tracking-wider block mb-1 text-[9px]">
            {isArabic ? 'الزبون (صاحب السيارة)' : 'Client (Propriétaire)'}
          </span>
          <div className="font-bold text-slate-900 text-sm">
            {client?.nomComplet || 'Client Inconnu'}
          </div>
          <div className="text-slate-600 mt-1 font-mono text-[10px]">
            {client?.telephone && <div>Tél : {client.telephone}</div>}
            {client?.adresse && <div>{client.adresse}</div>}
          </div>
        </div>
      </div>

      {/* Véhicule */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 rounded-lg font-mono text-[10px]">
        <div>
          <span className="text-slate-400 block text-[9px] font-sans">{isArabic ? 'رقم التدخل' : 'N° INTERVENTION'}</span>
          <span className="font-bold text-slate-900">{intervention.numeroIntervention}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[9px] font-sans">{isArabic ? 'المركبة والماتريكول' : 'VÉHICULE & MATRICULE'}</span>
          {vehicle?.immatriculation ? (
            <LicensePlate value={vehicle.immatriculation} className="font-bold text-slate-900" />
          ) : (
            <span className="font-bold text-slate-400">-</span>
          )}
          <span className="text-slate-500 text-[9px] block font-sans">
            {vehicle ? `${vehicle.marque} ${vehicle.modele}` : ''}
          </span>
          {vehicle?.vin && (
            <span className="text-slate-500 text-[9px] block font-sans">
              {isArabic ? 'رقم الهيكل' : 'VIN'} : {vehicle.vin}
            </span>
          )}
        </div>
        <div>
          <span className="text-slate-400 block text-[9px] font-sans">{isArabic ? 'المسافة' : 'KILOMÉTRAGE'}</span>
          <span className="font-bold text-slate-900">
            {intervention.kilometrage ? `${intervention.kilometrage.toLocaleString()} km` : '-'}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block text-[9px] font-sans">{isArabic ? 'التاريخ' : 'DATE'}</span>
          <span className="font-bold text-slate-900">{intervention.dateDebut}</span>
        </div>
      </div>

      {/* Motif / Diagnostic */}
      <div className="text-[11px] space-y-1">
        <div>
          <span className="font-bold text-slate-700">{isArabic ? 'موضوع الإصلاح' : 'Motif'} : </span>
          <span className="text-slate-900 font-medium">{intervention.motif}</span>
        </div>
        {intervention.diagnostic && (
          <div>
            <span className="font-bold text-slate-700">{isArabic ? 'التشخيص' : 'Diagnostic'} : </span>
            <span className="text-slate-600">{intervention.diagnostic}</span>
          </div>
        )}
      </div>

      {/* Pièces + MO */}
      <table className="w-full text-left border border-slate-200">
        <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
          <tr>
            <th className="py-1.5 px-2">{t.partDesignation}</th>
            <th className="py-1.5 px-2 text-center">{t.qty}</th>
            <th className="py-1.5 px-2 text-right">{t.unitPrice}</th>
            <th className="py-1.5 px-2 text-right">{t.lineTotal}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 font-medium">
          {intervention.pieces.map((part, index) => (
            <tr key={index}>
              <td className="py-1 px-2 text-slate-800">{part.designation}</td>
              <td className="py-1 px-2 text-center font-mono">{part.quantite}</td>
              <td className="py-1 px-2 text-right font-mono">{formatDH(part.prixUnitaireHT)}</td>
              <td className="py-1 px-2 text-right font-mono font-bold text-slate-900">{formatDH(part.totalHT)}</td>
            </tr>
          ))}
          <tr className="bg-slate-50/50">
            <td className="py-1 px-2 text-slate-800 font-bold">{t.totalLabor}</td>
            <td className="py-1 px-2 text-center font-mono text-slate-400">1</td>
            <td className="py-1 px-2 text-right font-mono">{formatDH(intervention.totalMainDOeuvreHT)}</td>
            <td className="py-1 px-2 text-right font-mono font-bold text-slate-900">{formatDH(intervention.totalMainDOeuvreHT)}</td>
          </tr>
        </tbody>
      </table>

      {/* Totaux */}
      <div className="flex justify-end">
        <div className="w-64 space-y-1 text-[11px]">
          <div className="flex justify-between py-0.5 border-b border-slate-100">
            <span className="text-slate-500">{t.totalParts}</span>
            <span className="font-mono">{formatDH(intervention.totalPiecesHT)}</span>
          </div>
          <div className="flex justify-between py-0.5 border-b border-slate-100">
            <span className="text-slate-500">{t.totalLabor}</span>
            <span className="font-mono">{formatDH(intervention.totalMainDOeuvreHT)}</span>
          </div>
          {intervention.remiseHT > 0 && (
            <div className="flex justify-between py-0.5 border-b border-slate-100 text-amber-700">
              <span>{t.discount}</span>
              <span className="font-mono">-{formatDH(intervention.remiseHT)}</span>
            </div>
          )}
          <div className="flex justify-between py-1 border-t-2 border-slate-900 text-sm font-extrabold">
            <span>{t.netTotal}</span>
            <span className="font-mono text-slate-900">{formatDH(intervention.totalTTC)}</span>
          </div>
        </div>
      </div>

      {/* Signatures */}
      <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-6 text-[10px] text-slate-500">
        <div>
          <span className="block font-bold text-slate-700">{t.mechanicSignature} :</span>
          <div className="h-10 mt-1 border border-dashed border-slate-300 rounded-md flex items-end p-1.5 text-[9px] text-slate-400">
            Garage Mécanique Maroc
          </div>
        </div>
        <div>
          <span className="block font-bold text-slate-700">{t.customerSignature} :</span>
          <div className="h-10 mt-1 border border-dashed border-slate-300 rounded-md flex items-end p-1.5 text-[9px] text-slate-400">
            {isArabic ? 'إمضاء الزبون' : 'Bon pour accord'}
          </div>
        </div>
      </div>
    </div>
  </div>
);
