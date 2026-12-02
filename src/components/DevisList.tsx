import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useGarage } from '../context/GarageContext';
import { Devis, DevisStatus, ReplacedPart } from '../types/garage';
import { PrintableDevis } from './PrintableDevis';
import { Pagination } from './Pagination';
import { calculateInterventionTotals } from '../utils/garageCalculations';
import { LicensePlate } from './LicensePlate';
import {
  Search, Plus, FileText, Eye, Trash2, X, Printer,
  ArrowRightLeft, Calendar, CheckCircle2,
} from 'lucide-react';

const STATUS_LABELS: Record<DevisStatus, { fr: string; ar: string; cls: string }> = {
  brouillon: { fr: 'Brouillon', ar: 'مسودة', cls: 'bg-slate-100 text-slate-600' },
  envoye: { fr: 'Envoyé', ar: 'مُرسل', cls: 'bg-blue-50 text-blue-700' },
  accepte: { fr: 'Accepté', ar: 'مقبول', cls: 'bg-emerald-50 text-emerald-700' },
  converti: { fr: 'Converti', ar: 'محوّل', cls: 'bg-violet-50 text-violet-700' },
  refuse: { fr: 'Refusé', ar: 'مرفوض', cls: 'bg-red-50 text-red-600' },
};

interface FormState {
  clientId: string; newClientNom: string; newClientPrenom: string; newClientTel: string;
  vehiculeId: string; motif: string; validiteJours: number; observations: string;
  mainDOeuvreMontant: number; remiseHT: number; pieces: ReplacedPart[];
}
const emptyForm: FormState = {
  clientId: '', newClientNom: '', newClientPrenom: '', newClientTel: '',
  vehiculeId: '', motif: '', validiteJours: 30, observations: '',
  mainDOeuvreMontant: 0, remiseHT: 0, pieces: [],
};

export const DevisList: React.FC = () => {
  const {
    devis, clients, vehicles, getClientById, getVehicleById,
    addClient, addDevis, updateDevis, deleteDevis, convertDevisToIntervention,
    formatDH, isArabic, t, settings,
  } = useGarage();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DevisStatus>('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Devis | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [newPart, setNewPart] = useState({ designation: '', quantite: 1, prixUnitaireHT: 0 });
  const [selected, setSelected] = useState<Devis | null>(null);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setFormOpen(true); };
  const openEdit = (d: Devis) => {
    setEditing(d);
    setForm({
      clientId: d.clientId, newClientNom: '', newClientPrenom: '', newClientTel: '',
      vehiculeId: d.vehiculeId || '', motif: d.motif, validiteJours: d.validiteJours || 30,
      observations: d.observations || '', mainDOeuvreMontant: d.totalMainDOeuvreHT || 0,
      remiseHT: d.remiseHT || 0, pieces: d.pieces.map((p) => ({ ...p })),
    });
    setFormOpen(true);
  };

  const clientVehicles = form.clientId ? vehicles.filter((v) => v.clientId === form.clientId) : [];
  const totals = calculateInterventionTotals(form.pieces, form.mainDOeuvreMontant, 1, form.remiseHT, 0);

  const addPart = () => {
    if (!newPart.designation.trim()) return;
    setForm({
      ...form,
      pieces: [...form.pieces, {
        id: `part-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        designation: newPart.designation.trim(),
        quantite: newPart.quantite,
        prixUnitaireHT: newPart.prixUnitaireHT,
        totalHT: Math.round(newPart.quantite * newPart.prixUnitaireHT * 100) / 100,
      }],
    });
    setNewPart({ designation: '', quantite: 1, prixUnitaireHT: 0 });
  };

  const saveDevis = () => {
    let clientId = form.clientId;
    if (!clientId && form.newClientNom.trim()) {
      const c = addClient({
        nom: form.newClientNom.trim(),
        prenom: form.newClientPrenom.trim() || undefined,
        nomComplet: [form.newClientPrenom.trim(), form.newClientNom.trim()].filter(Boolean).join(' ') || form.newClientNom.trim(),
        telephone: form.newClientTel.trim(),
      });
      clientId = c.id;
    }
    if (!clientId || !form.motif.trim()) return;

    const payload = {
      numeroDevis: '',
      clientId,
      vehiculeId: form.vehiculeId || undefined,
      dateDevis: new Date().toISOString().split('T')[0],
      validiteJours: form.validiteJours || undefined,
      motif: form.motif.trim(),
      observations: form.observations.trim() || undefined,
      pieces: form.pieces,
      mainDOeuvreHeures: form.mainDOeuvreMontant,
      tauxHoraireHT: 1,
      totalPiecesHT: totals.totalPiecesHT,
      totalMainDOeuvreHT: totals.totalMainDOeuvreHT,
      remiseHT: totals.remiseHT,
      totalHT: totals.totalHT,
      tauxTva: 0,
      totalTva: 0,
      totalTTC: totals.totalTTC,
    };

    if (editing) {
      updateDevis(editing.id, payload);
    } else {
      addDevis({ ...payload, statut: 'brouillon' });
    }
    setFormOpen(false);
  };

  const filtered = devis.filter((d) => {
    if (statusFilter !== 'all' && d.statut !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const c = getClientById(d.clientId);
    const v = d.vehiculeId ? getVehicleById(d.vehiculeId) : undefined;
    return (
      d.numeroDevis.toLowerCase().includes(q) ||
      d.motif.toLowerCase().includes(q) ||
      (c && c.nomComplet.toLowerCase().includes(q)) ||
      (v && v.immatriculation.toLowerCase().includes(q))
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedDevis = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selectedClient = selected ? getClientById(selected.clientId) : undefined;
  const selectedVehicle = selected?.vehiculeId ? getVehicleById(selected.vehiculeId) : undefined;

  // Body class pour l'impression dédiée
  useEffect(() => {
    if (!selected) return;
    document.body.classList.add('printing-devis');
    return () => document.body.classList.remove('printing-devis');
  }, [selected]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {isArabic ? 'عروض الأسعار' : 'Devis'}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {isArabic ? 'عروض أسعار للعملاء مع إمكانية تحويلها إلى إصلاح' : 'Devis clients convertibles en interventions.'}
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-slate-950" />
          <span>{isArabic ? 'عرض سعر جديد' : 'Nouveau devis'}</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            placeholder={isArabic ? 'بحث برقم العرض، الزبون، الماتريكول...' : 'Rechercher par N°, client, immatriculation...'}
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto self-start sm:self-auto">
          {(['all', 'brouillon', 'envoye', 'accepte', 'converti', 'refuse'] as const).map((s) => {
            const st = s === 'all' ? null : STATUS_LABELS[s];
            return (
              <button
                key={s}
                onClick={() => { setStatusFilter(s); setPage(1); }}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === s ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {s === 'all' ? `${isArabic ? 'الكل' : 'Tous'} (${devis.length})` : (isArabic ? st!.ar : st!.fr)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Liste */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">N° Devis</th>
                <th className="py-3 px-4">{isArabic ? 'السيارة' : 'Véhicule'}</th>
                <th className="py-3 px-4">{t.thClient}</th>
                <th className="py-3 px-4">{isArabic ? 'موضوع العمل' : 'Objet'}</th>
                <th className="py-3 px-4">{isArabic ? 'الحالة' : 'Statut'}</th>
                <th className="py-3 px-4 text-right">{t.netTotal}</th>
                <th className="py-3 px-4 text-center">{t.thActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {pagedDevis.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    {isArabic ? 'لا توجد عروض أسعار' : 'Aucun devis.'}
                  </td>
                </tr>
              ) : (
                pagedDevis.map((d) => {
                  const c = getClientById(d.clientId);
                  const v = d.vehiculeId ? getVehicleById(d.vehiculeId) : undefined;
                  const st = STATUS_LABELS[d.statut] || STATUS_LABELS.brouillon;
                  return (
                    <tr key={d.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        <div>{d.numeroDevis}</div>
                        <div className="text-[11px] text-slate-400 font-sans flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          <span>{d.dateDevis}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {v ? (
                          <>
                            <LicensePlate value={v.immatriculation} className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-sm inline-block" />
                            <div className="text-[11px] text-slate-500 mt-0.5">{v.marque} {v.modele}</div>
                          </>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800">{c?.nomComplet || 'Client Inconnu'}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{c?.telephone || ''}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-slate-900 max-w-xs truncate">{d.motif}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {d.pieces.length} {isArabic ? 'بند' : 'ligne(s)'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-sm ${st.cls}`}>
                          {isArabic ? st.ar : st.fr}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 text-sm">
                        {formatDH(d.totalTTC)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => setSelected(d)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isArabic ? 'عرض' : 'Voir'}</span>
                          </button>
                          {d.statut !== 'converti' && (
                            <button
                              onClick={() => openEdit(d)}
                              className="px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                              title={isArabic ? 'تعديل' : 'Modifier'}
                            >✏️</button>
                          )}
                          <button
                            onClick={() => { if (confirm(isArabic ? 'حذف عرض السعر؟' : 'Supprimer ce devis ?')) deleteDevis(d.id); }}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                            title={isArabic ? 'حذف' : 'Supprimer'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 pb-3">
          <Pagination page={safePage} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} isArabic={isArabic} />
        </div>
      </div>

      {/* ===== Formulaire création / édition ===== */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setFormOpen(false)}>
          <div className="bg-white w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-slate-100 px-4 py-3 flex items-center justify-between z-10">
              <h2 className="text-sm font-extrabold text-slate-900">
                {editing ? (isArabic ? 'تعديل عرض السعر' : 'Modifier le devis') : (isArabic ? 'عرض سعر جديد' : 'Nouveau devis')}
              </h2>
              <button onClick={() => setFormOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-4 space-y-4 text-xs">
              {/* Client */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">{t.thClient}</label>
                  <select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value, vehiculeId: '' })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md">
                    <option value="">{isArabic ? '— زبون جديد —' : '— Nouveau client —'}</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.nomComplet} {c.telephone ? `(${c.telephone})` : ''}</option>
                    ))}
                  </select>
                </div>
                {!form.clientId && (
                  <>
                    <input placeholder={isArabic ? 'الاسم' : 'Nom'} value={form.newClientNom}
                      onChange={(e) => setForm({ ...form, newClientNom: e.target.value })}
                      className="px-2.5 py-1.5 border border-slate-300 rounded-md" />
                    <input placeholder={isArabic ? 'الاسم الشخصي' : 'Prénom'} value={form.newClientPrenom}
                      onChange={(e) => setForm({ ...form, newClientPrenom: e.target.value })}
                      className="px-2.5 py-1.5 border border-slate-300 rounded-md" />
                    <input placeholder={isArabic ? 'الهاتف' : 'Téléphone'} value={form.newClientTel}
                      onChange={(e) => setForm({ ...form, newClientTel: e.target.value })}
                      className="px-2.5 py-1.5 border border-slate-300 rounded-md sm:col-span-2" />
                  </>
                )}
                {form.clientId && (
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">{isArabic ? 'المركبة (اختياري)' : 'Véhicule (optionnel)'}</label>
                    <select value={form.vehiculeId} onChange={(e) => setForm({ ...form, vehiculeId: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md">
                      <option value="">{isArabic ? '— بدون —' : '— Aucun —'}</option>
                      {clientVehicles.map((v) => (
                        <option key={v.id} value={v.id}>{v.immatriculation} — {v.marque} {v.modele}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">{isArabic ? 'موضوع العمل' : 'Objet des travaux'} *</label>
                  <input value={form.motif} onChange={(e) => setForm({ ...form, motif: e.target.value })}
                    placeholder={isArabic ? 'مثال: تغيير قطع الفرامل' : 'Ex: Remplacement plaquettes de frein'}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isArabic ? 'صلاحية العرض (أيام)' : 'Validité (jours)'}</label>
                  <input type="number" min="0" value={form.validiteJours}
                    onChange={(e) => setForm({ ...form, validiteJours: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isArabic ? 'ملاحظات' : 'Observations'}</label>
                  <input value={form.observations} onChange={(e) => setForm({ ...form, observations: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md" />
                </div>
              </div>

              {/* Lignes */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t.partDesignation}</label>
                <div className="space-y-1.5 mb-2">
                  {form.pieces.map((p, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs bg-slate-50 rounded-md px-2 py-1.5">
                      <span className="flex-1 font-medium">{p.designation}</span>
                      <span className="font-mono text-slate-500">x{p.quantite}</span>
                      <span className="font-mono font-bold">{formatDH(p.totalHT)}</span>
                      <button onClick={() => setForm({ ...form, pieces: form.pieces.filter((_, j) => j !== i) })}
                        className="text-red-500 hover:text-red-700 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-[1fr_70px_90px_auto] gap-2">
                  <input placeholder={isArabic ? 'التسمية' : 'Désignation'} value={newPart.designation}
                    onChange={(e) => setNewPart({ ...newPart, designation: e.target.value })}
                    className="px-2 py-1.5 border border-slate-300 rounded-md text-xs" />
                  <input type="number" min="1" value={newPart.quantite}
                    onChange={(e) => setNewPart({ ...newPart, quantite: Number(e.target.value) })}
                    className="px-2 py-1.5 border border-slate-300 rounded-md text-xs font-mono" />
                  <input type="number" min="0" placeholder="Prix HT" value={newPart.prixUnitaireHT || ''}
                    onChange={(e) => setNewPart({ ...newPart, prixUnitaireHT: Number(e.target.value) })}
                    className="px-2 py-1.5 border border-slate-300 rounded-md text-xs font-mono" />
                  <button onClick={addPart} className="px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-md cursor-pointer">+</button>
                </div>
              </div>

              {/* MO + remise */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isArabic ? 'أجرة اليد (درهم)' : 'Main d\'œuvre (DH)'}</label>
                  <input type="number" min="0" value={form.mainDOeuvreMontant}
                    onChange={(e) => setForm({ ...form, mainDOeuvreMontant: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isArabic ? 'تخفيض (درهم)' : 'Remise (DH)'}</label>
                  <input type="number" min="0" value={form.remiseHT}
                    onChange={(e) => setForm({ ...form, remiseHT: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono" />
                </div>
              </div>

              {/* Total live */}
              <div className="flex justify-end border-t border-slate-100 pt-3">
                <div className="text-right">
                  <div className="text-[11px] text-slate-500">{isArabic ? 'المجموع الصافي' : 'Total net'}</div>
                  <div className="text-lg font-extrabold text-slate-900 font-mono">{formatDH(totals.totalTTC)}</div>
                </div>
              </div>

              <button
                onClick={saveDevis}
                disabled={!form.motif.trim() || (!form.clientId && !form.newClientNom.trim())}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-sm font-extrabold rounded-lg cursor-pointer transition-colors"
              >
                {editing ? (isArabic ? 'حفظ التعديلات' : 'Enregistrer') : (isArabic ? 'إنشاء العرض' : 'Créer le devis')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Détail / impression ===== */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-100 overflow-y-auto">
          <div className="bg-white min-h-screen max-w-4xl w-full mx-auto border-x border-slate-200 shadow-sm">
            <div className="p-3 sm:p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50 no-print sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold uppercase text-slate-500">
                  {isArabic ? 'عرض سعر' : 'Devis'}
                </span>
                <span className="text-xs font-mono font-bold text-slate-900">{selected.numeroDevis}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <select
                  value={selected.statut}
                  onChange={(e) => updateDevis(selected.id, { statut: e.target.value as DevisStatus })}
                  className="px-2 py-1.5 border border-slate-300 rounded-md text-xs font-bold"
                >
                  {(Object.keys(STATUS_LABELS) as DevisStatus[]).map((s) => (
                    <option key={s} value={s}>{isArabic ? STATUS_LABELS[s].ar : STATUS_LABELS[s].fr}</option>
                  ))}
                </select>
                {selected.statut !== 'converti' && selected.vehiculeId && (
                  <button
                    onClick={() => {
                      if (confirm(isArabic ? 'تحويل هذا العرض إلى إصلاح؟' : 'Convertir ce devis en intervention ?')) {
                        convertDevisToIntervention(selected.id);
                        setSelected(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold rounded-md cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>{isArabic ? 'تحويل إلى إصلاح' : 'Convertir en réparation'}</span>
                  </button>
                )}
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-md cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isArabic ? 'طباعة' : 'Imprimer'}</span>
                </button>
                <button onClick={() => setSelected(null)} className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-8">
              <PrintableDevis
                devis={selected}
                client={selectedClient}
                vehicle={selectedVehicle}
                isArabic={isArabic}
                t={t}
                settings={settings}
                formatDH={formatDH}
              />
              {selected.statut === 'converti' && selected.convertedInterventionId && (
                <p className="mt-4 text-center text-xs font-bold text-violet-700 bg-violet-50 border border-violet-200 rounded-lg px-3 py-2 no-print">
                  <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
                  {isArabic ? 'تم تحويل هذا العرض إلى intervention' : 'Converti en intervention'} : {selected.convertedInterventionId}
                </p>
              )}
            </div>
          </div>

          {createPortal(
            <div className="print-portal">
              <PrintableDevis
                devis={selected}
                client={selectedClient}
                vehicle={selectedVehicle}
                isArabic={isArabic}
                t={t}
                settings={settings}
                formatDH={formatDH}
              />
            </div>,
            document.body
          )}
        </div>
      )}
    </div>
  );
};
