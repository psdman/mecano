import React, { useState, useEffect } from 'react';
import { useGarage } from '../context/GarageContext';
import { LicensePlate } from './LicensePlate';
import { Pagination } from './Pagination';
import { InterventionDetailModal } from './InterventionDetailModal';
import { api } from '../utils/api';
import {
  Car,
  Search,
  Plus,
  User,
  Calendar,
  Gauge,
  Pencil,
  Trash2,
  X,
  Eye,
} from 'lucide-react';
import { Vehicle, Intervention } from '../types/garage';

// Cache module : une photo n'est téléchargée qu'une fois par session
const photoCache = new Map<string, string | null>();

const VehicleThumb: React.FC<{ vehicle: Vehicle }> = ({ vehicle }) => {
  const [src, setSrc] = useState<string | undefined>(
    vehicle.photoVehiculeUrl || vehicle.photoCarteGriseUrl || undefined
  );

  useEffect(() => {
    if (src || !vehicle.hasPhotos) return;
    if (photoCache.has(vehicle.id)) {
      setSrc(photoCache.get(vehicle.id) || undefined);
      return;
    }
    let alive = true;
    api.getVehiclePhotos(vehicle.id).then((res) => {
      const p = res?.success ? res.photos : null;
      const url = p?.photoVehiculeUrl || p?.photoCarteGriseUrl || null;
      photoCache.set(vehicle.id, url);
      if (alive) setSrc(url || undefined);
    }).catch(() => {});
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicle.id, vehicle.hasPhotos]);

  if (src) {
    return <img src={src} alt={`${vehicle.marque} ${vehicle.modele}`} className="w-full h-full object-cover" loading="lazy" />;
  }
  return (
    <div className="text-center p-4">
      <Car className="w-12 h-12 text-slate-600 mx-auto mb-2" />
      <span className="text-xs text-slate-400 font-mono">{vehicle.marque} {vehicle.modele}</span>
    </div>
  );
};

export const VehiclesList: React.FC = () => {
  const {
    vehicles,
    clients,
    interventions,
    payments,
    devis,
    getClientById,
    setActiveTab,
    updateVehicle,
    deleteVehicle,
    formatDH,
    isArabic,
    t,
  } = useGarage();

  const [searchQuery, setSearchQuery] = useState('');
  const [clientFilter, setClientFilter] = useState('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [selectedIntervention, setSelectedIntervention] = useState<Intervention | null>(null);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [editForm, setEditForm] = useState({ immatriculation: '', marque: '', modele: '', vin: '', carburant: '', kilometrageActuel: 0, notes: '' });

  const openEdit = (v: Vehicle) => {
    setEditing(v);
    setEditForm({
      immatriculation: v.immatriculation, marque: v.marque, modele: v.modele,
      vin: v.vin || '', carburant: v.carburant || '', kilometrageActuel: v.kilometrageActuel || 0,
      notes: v.notes || '',
    });
  };
  const saveEdit = () => {
    if (!editing) return;
    updateVehicle(editing.id, { ...editForm, kilometrageActuel: Number(editForm.kilometrageActuel) || undefined });
    setEditing(null);
  };

  const filteredVehicles = vehicles.filter((v) => {
    if (clientFilter !== 'all' && v.clientId !== clientFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const client = getClientById(v.clientId);

    return (
      v.immatriculation.toLowerCase().includes(q) ||
      v.marque.toLowerCase().includes(q) ||
      v.modele.toLowerCase().includes(q) ||
      (v.vin && v.vin.toLowerCase().includes(q)) ||
      (client && client.nomComplet.toLowerCase().includes(q))
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredVehicles.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedVehicles = filteredVehicles.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {t.vehicles}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {isArabic ? 'لائحة سيارات الكراج مع الماتريكول وأصحابها وسجل الإصلاح' : 'Véhicules enregistrés, affectation aux propriétaires et historique d’entretien.'}
          </p>
        </div>
        <button
          onClick={() => setActiveTab('workflow')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-slate-950" />
          <span>{t.newEntry}</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            placeholder={isArabic ? 'بحث بالماتريكول، الماركة، أو الموديل...' : 'Rechercher par immatriculation, marque, modèle, VIN...'}
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
          />
        </div>
        <select
          value={clientFilter}
          onChange={(e) => { setClientFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 bg-white"
        >
          <option value="all">{isArabic ? 'كل الزبائن' : 'Tous les clients'}</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.nomComplet}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pagedVehicles.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white border border-slate-200 rounded-xl">
            {isArabic ? 'لا توجد سيارات مطابقة' : 'Aucun véhicule trouvé.'}
          </div>
        ) : (
          pagedVehicles.map((vehicle) => {
            const client = getClientById(vehicle.clientId);
            const vehicleInterventions = interventions.filter((i) => i.vehiculeId === vehicle.id);
            const totalRepairsAmount = vehicleInterventions.reduce((sum, i) => sum + i.totalTTC, 0);

            return (
              <div
                key={vehicle.id}
                onClick={() => setSelectedVehicle(vehicle)}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs hover:shadow-md hover:border-amber-300 transition-all flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="h-40 bg-slate-900 relative overflow-hidden flex items-center justify-center">
                    <VehicleThumb vehicle={vehicle} />

                    {/* Moroccan license plate sticker */}
                    <div className="absolute bottom-2 left-2 bg-white/95 backdrop-blur-xs text-slate-900 font-mono font-extrabold text-xs px-2.5 py-1 rounded-sm shadow-sm border border-slate-300">
                      <LicensePlate value={vehicle.immatriculation} className="bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-sm border border-slate-300" />
                    </div>

                    {vehicle.carburant && (
                      <div className="absolute top-2 right-2 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-sm">
                        {vehicle.carburant}
                      </div>
                    )}
                  </div>

                  <div className="p-5 space-y-3">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {vehicle.marque} {vehicle.modele}
                      </h3>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">
                        VIN : {vehicle.vin || '-'}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-xs">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-slate-500">{isArabic ? 'صاحب السيارة :' : 'Propriétaire :'}</span>
                      <span className="font-bold text-slate-800">
                        {client?.nomComplet || '-'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                      <div className="flex items-center gap-1.5 font-mono">
                        <Gauge className="w-3.5 h-3.5 text-slate-400" />
                        <span>{vehicle.kilometrageActuel ? `${vehicle.kilometrageActuel.toLocaleString()} km` : '-'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>MEC: {vehicle.dateMiseEnCirculation || vehicle.annee || '-'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">{isArabic ? 'الإصلاحات' : 'RÉPARATIONS'}</span>
                    <span className="font-extrabold text-slate-800">
                      {vehicleInterventions.length} {isArabic ? 'عملية' : 'intervention(s)'}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">{isArabic ? 'مجموع ما صرف' : 'TOTAL DÉPENSÉ'}</span>
                    <span className="font-mono font-extrabold text-slate-900">
                      {formatDH(totalRepairsAmount)}
                    </span>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); openEdit(vehicle); }}
                    className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded cursor-pointer"
                    title={isArabic ? 'تعديل' : 'Modifier'}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); if (confirm(isArabic ? 'حذف السيارة وكل إصلاحاتها؟' : 'Supprimer ce véhicule et ses interventions ?')) deleteVehicle(vehicle.id); }}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                    title={isArabic ? 'حذف' : 'Supprimer'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setSelectedVehicle(vehicle); }}
                    className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer"
                    title={isArabic ? 'عرض التفاصيل' : 'Voir le détail'}
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <Pagination page={safePage} pageSize={PAGE_SIZE} total={filteredVehicles.length} onPageChange={setPage} isArabic={isArabic} />

      {/* Fiche véhicule : éléments liés */}
      {selectedVehicle && (() => {
        const v = selectedVehicle;
        const client = getClientById(v.clientId);
        const vInterventions = interventions.filter((i) => i.vehiculeId === v.id);
        const vInterventionIds = new Set(vInterventions.map((i) => i.id));
        const vPayments = payments.filter((p) => p.interventionId && vInterventionIds.has(p.interventionId));
        const vDevis = devis.filter((d) => d.vehiculeId === v.id);
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4" onClick={() => setSelectedVehicle(null)}>
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="p-5 border-b border-slate-100 flex items-start justify-between bg-slate-50">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">{v.marque} {v.modele}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <LicensePlate value={v.immatriculation} className="font-mono font-bold text-xs" />
                    {v.vin && <span className="text-[11px] text-slate-400 font-mono">VIN: {v.vin}</span>}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {isArabic ? 'الزبون :' : 'Client :'} <span className="font-bold text-slate-800">{client?.nomComplet || '-'}</span>
                    {client?.telephone && <span className="font-mono"> · {client.telephone}</span>}
                  </div>
                </div>
                <button onClick={() => setSelectedVehicle(null)} className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
              </div>

              <div className="p-5 space-y-5">
                {/* Infos véhicule */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div><span className="text-slate-400 block text-[10px] uppercase font-bold">{isArabic ? 'الكيلومترات' : 'Kilométrage'}</span><span className="font-bold">{v.kilometrageActuel ? `${v.kilometrageActuel.toLocaleString()} km` : '-'}</span></div>
                  <div><span className="text-slate-400 block text-[10px] uppercase font-bold">MEC</span><span className="font-bold">{v.dateMiseEnCirculation || v.annee || '-'}</span></div>
                  <div><span className="text-slate-400 block text-[10px] uppercase font-bold">{isArabic ? 'الوقود' : 'Carburant'}</span><span className="font-bold">{v.carburant || '-'}</span></div>
                  <div><span className="text-slate-400 block text-[10px] uppercase font-bold">{isArabic ? 'اللون' : 'Couleur'}</span><span className="font-bold">{v.couleur || '-'}</span></div>
                </div>

                {/* Interventions liées */}
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-800 mb-2">
                    {t.interventions} ({vInterventions.length})
                  </h4>
                  {vInterventions.length === 0 ? (
                    <p className="text-xs text-slate-400">{isArabic ? 'لا توجد إصلاحات' : 'Aucune intervention.'}</p>
                  ) : (
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                          <tr>
                            <th className="p-2.5">N°</th>
                            <th className="p-2.5">{isArabic ? 'التاريخ' : 'Date'}</th>
                            <th className="p-2.5">{isArabic ? 'الموضوع' : 'Motif'}</th>
                            <th className="p-2.5">{isArabic ? 'الحالة' : 'Statut'}</th>
                            <th className="p-2.5 text-right">{t.netTotal}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {vInterventions.map((i) => (
                            <tr key={i.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => setSelectedIntervention(i)}>
                              <td className="p-2.5 font-mono font-bold text-slate-900">{i.numeroIntervention}</td>
                              <td className="p-2.5 font-mono">{i.dateDebut}</td>
                              <td className="p-2.5 max-w-[180px] truncate">{i.motif}</td>
                              <td className="p-2.5">
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-sm ${i.statut === 'facture' ? 'bg-emerald-50 text-emerald-700' : i.statut === 'en_cours' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                                  {i.statut}
                                </span>
                              </td>
                              <td className="p-2.5 text-right font-mono font-bold text-slate-900">{formatDH(i.totalTTC)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Devis liés */}
                {vDevis.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase text-slate-800 mb-2">
                      {isArabic ? 'عروض الأسعار' : 'Devis'} ({vDevis.length})
                    </h4>
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-xs text-left">
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {vDevis.map((d) => (
                            <tr key={d.id}>
                              <td className="p-2.5 font-mono font-bold text-slate-900">{d.numeroDevis}</td>
                              <td className="p-2.5 font-mono">{d.dateDevis}</td>
                              <td className="p-2.5 max-w-[180px] truncate">{d.motif}</td>
                              <td className="p-2.5 font-mono font-bold text-slate-900 text-right">{formatDH(d.totalTTC)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Paiements liés */}
                {vPayments.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase text-slate-800 mb-2">
                      {t.caisse} ({vPayments.length})
                    </h4>
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-xs text-left">
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {vPayments.map((p) => (
                            <tr key={p.id}>
                              <td className="p-2.5 font-mono font-bold text-slate-900">{p.numeroRecu}</td>
                              <td className="p-2.5 font-mono">{p.date}</td>
                              <td className="p-2.5">{p.mode}</td>
                              <td className="p-2.5 font-mono font-bold text-emerald-600 text-right">{formatDH(p.montant)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      <InterventionDetailModal
        intervention={selectedIntervention}
        onClose={() => setSelectedIntervention(null)}
      />

      {/* Modal édition véhicule */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">{isArabic ? 'تعديل السيارة' : 'Modifier le véhicule'}</h3>
              <button onClick={() => setEditing(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {([
                ['immatriculation', isArabic ? 'الماتريكول' : 'Immatriculation'],
                ['marque', isArabic ? 'الماركة' : 'Marque'],
                ['modele', isArabic ? 'الموديل' : 'Modèle'],
                ['vin', 'VIN'],
                ['carburant', isArabic ? 'الوقود' : 'Carburant'],
                ['kilometrageActuel', isArabic ? 'العداد (km)' : 'Kilométrage'],
              ] as const).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">{label}</label>
                  <input
                    type={key === 'kilometrageActuel' ? 'number' : 'text'}
                    value={editForm[key]}
                    onChange={(e) => setEditForm({ ...editForm, [key]: key === 'kilometrageActuel' ? Number(e.target.value) : e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs"
                  />
                </div>
              ))}
              <div className="col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">{isArabic ? 'ملاحظات' : 'Notes'}</label>
                <input value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setEditing(null)} className="px-4 py-2 border border-slate-300 text-xs font-bold rounded-lg cursor-pointer">{isArabic ? 'إلغاء' : 'Annuler'}</button>
              <button onClick={saveEdit} className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg cursor-pointer">{isArabic ? 'حفظ' : 'Enregistrer'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
