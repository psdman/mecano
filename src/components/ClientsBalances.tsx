import React, { useState } from 'react';
import { useGarage } from '../context/GarageContext';
import { LicensePlate } from './LicensePlate';
import { Pagination } from './Pagination';
import { Client } from '../types/garage';
import {
  Search,
  Plus,
  CreditCard,
  FileText,
  Phone,
  Mail,
  MapPin,
  Car,
  Printer,
  X,
  MessageCircle,
  Pencil,
  Trash2,
} from 'lucide-react';

export const ClientsBalances: React.FC = () => {
  const {
    clients,
    vehicles,
    interventions,
    payments,
    devis,
    getClientBalance,
    updateClient,
    deleteClient,
    setIsPaymentModalOpen,
    setPreselectedClientIdForPayment,
    t,
    isArabic,
    formatDH,
  } = useGarage();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'settled' | 'credit'>('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [selectedClientForStatement, setSelectedClientForStatement] = useState<Client | null>(null);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [editForm, setEditForm] = useState({ nom: '', prenom: '', nomComplet: '', telephone: '', email: '', adresse: '' });

  const openEditClient = (c: Client) => {
    setEditingClient(c);
    setEditForm({ nom: c.nom, prenom: c.prenom || '', nomComplet: c.nomComplet, telephone: c.telephone, email: c.email || '', adresse: c.adresse || '' });
  };
  const saveEditClient = () => {
    if (!editingClient) return;
    updateClient(editingClient.id, { ...editForm, email: editForm.email || undefined, adresse: editForm.adresse || undefined });
    setEditingClient(null);
  };

  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [newNom, setNewNom] = useState('');
  const [newPrenom, setNewPrenom] = useState('');
  const [newTel, setNewTel] = useState('');
  const [newAdresse, setNewAdresse] = useState('');
  const { addClient } = useGarage();

  const handleCreateQuickClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNom.trim()) return;
    addClient({
      nom: newNom.trim(),
      prenom: newPrenom.trim(),
      nomComplet: `${newPrenom.trim()} ${newNom.trim()}`.trim(),
      telephone: newTel.trim(),
      adresse: newAdresse.trim() || undefined,
    });
    setNewNom('');
    setNewPrenom('');
    setNewTel('');
    setNewAdresse('');
    setIsNewClientModalOpen(false);
  };

  const filteredClients = clients.filter((client) => {
    const balance = getClientBalance(client.id);

    if (statusFilter === 'pending' && balance.soldeDu <= 0.01) return false;
    if (statusFilter === 'settled' && Math.abs(balance.soldeDu) > 0.01) return false;
    if (statusFilter === 'credit' && balance.soldeDu >= -0.01) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const clientVehicles = vehicles.filter((v) => v.clientId === client.id);
    const platesMatch = clientVehicles.some((v) => v.immatriculation.toLowerCase().includes(q));

    return (
      client.nomComplet.toLowerCase().includes(q) ||
      client.telephone.toLowerCase().includes(q) ||
      (client.adresse && client.adresse.toLowerCase().includes(q)) ||
      platesMatch
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredClients.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedClients = filteredClients.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const totalReceivables = clients.reduce((sum, c) => {
    const bal = getClientBalance(c.id);
    return sum + (bal.soldeDu > 0 ? bal.soldeDu : 0);
  }, 0);

  const totalInvoiced = clients.reduce((sum, c) => sum + getClientBalance(c.id).totalFacture, 0);
  const totalPaid = clients.reduce((sum, c) => sum + getClientBalance(c.id).totalPaye, 0);

  const handleOpenPaymentForClient = (clientId: string) => {
    setPreselectedClientIdForPayment(clientId);
    setIsPaymentModalOpen(true);
  };

  const openWhatsAppForClient = (client: Client, balanceDue: number) => {
    const phoneClean = client.telephone.replace(/[^0-9]/g, '');
    const phoneFormatted = phoneClean.startsWith('0') ? `212${phoneClean.slice(1)}` : phoneClean;
    const message = isArabic
      ? `السلام عليكم سي ${client.prenom || client.nom}، كراج ميكانيك السيارات. نود تذكيركم بأن رصيد حسابكم المتبقي هو ${formatDH(balanceDue)}. شكراً لكم !`
      : `Bonjour M. ${client.nomComplet}, de la part de votre garage mécanique. Nous vous informons que le reste dû sur votre compte est de ${formatDH(balanceDue)}. Merci !`;

    window.open(`https://wa.me/${phoneFormatted}?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {t.clientBalancesTitle}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {t.clientBalancesSubtitle}
          </p>
        </div>
        <button
          onClick={() => setIsNewClientModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4 text-amber-400" />
          <span>+ {isArabic ? 'زبون جديد' : 'Nouveau Client'}</span>
        </button>
      </div>

      {/* KPI Cards in DH */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border-2 border-red-100 rounded-xl p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-bold">{t.totalDebts}</span>
          <div className="text-2xl font-extrabold font-mono text-red-600 mt-1">
            {formatDH(totalReceivables)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {isArabic ? 'مجموع ما يجب استخلاصه من الزبناء' : 'Créances atelier à encaisser'}
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-bold">{t.totalInvoicedShop}</span>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            {formatDH(totalInvoiced)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {isArabic ? 'مجموع ما تم إصلاحه وتغييره' : 'Total des ordres de réparation'}
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-bold">{t.totalPaidShop}</span>
          <div className="text-2xl font-extrabold font-mono text-emerald-600 mt-1">
            {formatDH(totalPaid)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {isArabic ? 'مجموع ما تم قبضه نقداً أو شيك' : 'Paiements déjà perçus'}
          </span>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            placeholder={t.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <button
            onClick={() => { setStatusFilter('all'); setPage(1); }}
            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
              statusFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            {t.allFilter} ({clients.length})
          </button>
          <button
            onClick={() => { setStatusFilter('pending'); setPage(1); }}
            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
              statusFilter === 'pending' ? 'bg-white text-red-600 shadow-xs' : 'text-slate-600'
            }`}
          >
            {t.pendingFilter}
          </button>
          <button
            onClick={() => { setStatusFilter('settled'); setPage(1); }}
            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
              statusFilter === 'settled' ? 'bg-white text-emerald-600 shadow-xs' : 'text-slate-600'
            }`}
          >
            {t.settledFilter}
          </button>
        </div>
      </div>

      {/* Table of Clients */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">{t.thClient}</th>
                <th className="py-3 px-4">{t.thContact}</th>
                <th className="py-3 px-4">{t.thVehicles}</th>
                <th className="py-3 px-4 text-right">{t.thInvoiced}</th>
                <th className="py-3 px-4 text-right">{t.thPaid}</th>
                <th className="py-3 px-4 text-right">{t.thBalanceDue}</th>
                <th className="py-3 px-4 text-center">{t.thActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedClients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    {isArabic ? 'لا توجد نتائج' : 'Aucun client trouvé.'}
                  </td>
                </tr>
              ) : (
                pagedClients.map((client) => {
                  const balance = getClientBalance(client.id);
                  const clientVehicles = vehicles.filter((v) => v.clientId === client.id);

                  return (
                    <tr key={client.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-800 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                            {client.nom.charAt(0)}
                          </div>
                          <div>
                            <button
                              onClick={() => setSelectedClientForStatement(client)}
                              className="font-bold text-slate-900 text-sm hover:text-amber-700 hover:underline cursor-pointer text-left"
                            >
                              {client.nomComplet}
                            </button>
                            <div className="text-[11px] text-slate-400">
                              #{client.id.slice(-4)}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 font-mono font-bold text-slate-800">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span>{client.telephone}</span>
                          </div>
                          {client.adresse && (
                            <div className="text-[11px] text-slate-400 flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              <span>{client.adresse}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          {clientVehicles.map((v) => (
                            <div
                              key={v.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 rounded-sm text-xs font-mono font-bold text-slate-800 mr-1"
                            >
                              <Car className="w-3 h-3 text-slate-500" />
                              <LicensePlate value={v.immatriculation} className="font-mono font-bold" />
                              <span className="font-sans font-normal text-slate-500 text-[10px]">
                                ({v.marque} {v.modele})
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-700">
                        {formatDH(balance.totalFacture)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600">
                        {formatDH(balance.totalPaye)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-extrabold text-sm">
                        {balance.soldeDu > 0 ? (
                          <span className="text-red-600">{formatDH(balance.soldeDu)}</span>
                        ) : (
                          <span className="text-emerald-600">{t.settledBadge}</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenPaymentForClient(client.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>{t.collectBtn}</span>
                          </button>
                          <button
                            onClick={() => { if (confirm(isArabic ? 'حذف الزبون وكل بياناته (سيارات، إصلاحات، مدفوعات)؟' : 'Supprimer ce client et toutes ses données (véhicules, interventions, paiements) ?')) deleteClient(client.id); }}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                            title={isArabic ? 'حذف' : 'Supprimer'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openEditClient(client)}
                            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer"
                            title={isArabic ? 'تعديل' : 'Modifier'}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {balance.soldeDu > 0 && (
                            <button
                              onClick={() => openWhatsAppForClient(client, balance.soldeDu)}
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                              title={t.sendWhatsApp}
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedClientForStatement(client)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <FileText className="w-4 h-4" />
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
      </div>

      <Pagination page={safePage} pageSize={PAGE_SIZE} total={filteredClients.length} onPageChange={setPage} isArabic={isArabic} />

      {/* Account Statement Modal */}
      {selectedClientForStatement && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {selectedClientForStatement.nomComplet}
                </h3>
                <p className="text-xs text-slate-500">{selectedClientForStatement.telephone}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="p-2 text-slate-500 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedClientForStatement(null)}
                  className="p-2 text-slate-500 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Véhicules du client */}
              {vehicles.filter((v) => v.clientId === selectedClientForStatement.id).length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-800 mb-2">{t.vehicles}</h4>
                  <div className="flex flex-wrap gap-2">
                    {vehicles.filter((v) => v.clientId === selectedClientForStatement.id).map((v) => (
                      <span key={v.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 rounded-md text-xs font-mono font-bold text-slate-800">
                        <Car className="w-3 h-3 text-slate-500" />
                        <LicensePlate value={v.immatriculation} className="font-mono font-bold" />
                        <span className="font-sans font-normal text-slate-500">{v.marque} {v.modele}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Devis du client */}
              {devis.filter((d) => d.clientId === selectedClientForStatement.id).length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-800 mb-2">{isArabic ? 'عروض الأسعار' : 'Devis'}</h4>
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-xs text-left">
                      <tbody className="divide-y divide-slate-100 font-medium">
                        {devis.filter((d) => d.clientId === selectedClientForStatement.id).map((d) => (
                          <tr key={d.id}>
                            <td className="p-2.5 font-mono font-bold text-slate-900">{d.numeroDevis}</td>
                            <td className="p-2.5 font-mono">{d.dateDevis}</td>
                            <td className="p-2.5">{d.motif}</td>
                            <td className="p-2.5 text-right font-mono font-bold text-slate-900">{formatDH(d.totalTTC)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <span className="text-xs font-bold text-slate-600">{t.thBalanceDue} :</span>
                <span className="text-xl font-mono font-extrabold text-red-600">
                  {formatDH(getClientBalance(selectedClientForStatement.id).soldeDu)}
                </span>
              </div>

              {/* Interventions */}
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-800 mb-2">{t.interventions}</h4>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Date</th>
                        <th className="p-2.5">Détail</th>
                        <th className="p-2.5 text-right">{t.thInvoiced}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {interventions
                        .filter((i) => i.clientId === selectedClientForStatement.id)
                        .map((i) => (
                          <tr key={i.id}>
                            <td className="p-2.5 font-mono">{i.dateDebut}</td>
                            <td className="p-2.5">{i.numeroIntervention} · {i.motif}</td>
                            <td className="p-2.5 text-right font-mono font-bold text-slate-900">
                              {formatDH(i.totalTTC)}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payments */}
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-800 mb-2">{t.caisse}</h4>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Date</th>
                        <th className="p-2.5">Mode</th>
                        <th className="p-2.5 text-right">{t.thPaid}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {payments
                        .filter((p) => p.clientId === selectedClientForStatement.id)
                        .map((p) => (
                          <tr key={p.id}>
                            <td className="p-2.5 font-mono">{p.date}</td>
                            <td className="p-2.5">{p.numeroRecu} ({p.mode})</td>
                            <td className="p-2.5 text-right font-mono font-bold text-emerald-600">
                              {formatDH(p.montant)}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Client Modal */}
      {isNewClientModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">{t.newClientOption}</h3>
              <button onClick={() => setIsNewClientModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateQuickClient} className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.ownerName} *</label>
                  <input
                    type="text"
                    value={newNom}
                    onChange={(e) => setNewNom(e.target.value)}
                    required
                    placeholder="Nom de famille"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.ownerFirstName}</label>
                  <input
                    type="text"
                    value={newPrenom}
                    onChange={(e) => setNewPrenom(e.target.value)}
                    placeholder="Prénom"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t.phoneLabel}</label>
                <input
                  type="tel"
                  value={newTel}
                  onChange={(e) => setNewTel(e.target.value)}
                  required
                  placeholder="06 61 00 00 00"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t.address}</label>
                <input
                  type="text"
                  value={newAdresse}
                  onChange={(e) => setNewAdresse(e.target.value)}
                  placeholder="Casablanca"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setIsNewClientModalOpen(false)} className="px-3 py-2 border border-slate-300 text-xs rounded-lg cursor-pointer">
                  {t.cancel}
                </button>
                <button type="submit" className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg cursor-pointer">
                  {isArabic ? 'حفظ الزبون' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal édition client */}
      {editingClient && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">{isArabic ? 'تعديل الزبون' : 'Modifier le client'}</h3>
              <button onClick={() => setEditingClient(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">{isArabic ? 'اللقب' : 'Nom'}</label>
                <input value={editForm.nom} onChange={(e) => setEditForm({ ...editForm, nom: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">{isArabic ? 'الاسم' : 'Prénom'}</label>
                <input value={editForm.prenom} onChange={(e) => setEditForm({ ...editForm, prenom: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">{isArabic ? 'الاسم الكامل' : 'Nom complet'}</label>
                <input value={editForm.nomComplet} onChange={(e) => setEditForm({ ...editForm, nomComplet: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">{isArabic ? 'الهاتف' : 'Téléphone'}</label>
                <input value={editForm.telephone} onChange={(e) => setEditForm({ ...editForm, telephone: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Email</label>
                <input value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">{isArabic ? 'العنوان' : 'Adresse'}</label>
                <input value={editForm.adresse} onChange={(e) => setEditForm({ ...editForm, adresse: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setEditingClient(null)} className="px-4 py-2 border border-slate-300 text-xs font-bold rounded-lg cursor-pointer">{isArabic ? 'إلغاء' : 'Annuler'}</button>
              <button onClick={saveEditClient} className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg cursor-pointer">{isArabic ? 'حفظ' : 'Enregistrer'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
