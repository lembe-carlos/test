
function _sbImmo() {
  if (typeof window.supabase === 'undefined') return null;
  try { return window.supabase.createClient(SM_CONFIG.supabase.url, SM_CONFIG.supabase.key); } catch(e) { return null; }
}
async function syncImmoSupabase(dem) {
  try {
    var sb = _sbImmo(); if (!sb) return;
    await sb.from('sm_demandes_immo').upsert({
      id: dem.id, client: dem.client, tel: dem.tel,
      type_bien: dem.type||'', ville: dem.ville||'',
      budget: dem.budget||0, description: dem.description||'', statut: dem.statut||'nouveau'
    }, { onConflict: 'id' });
  } catch(e) { console.warn('[Immo] sync:', e); }
}
async function chargerImmoSupabase() {
  try {
    var sb = _sbImmo(); if (!sb) return;
    var res = await sb.from('sm_demandes_immo').select('*').order('created_at', { ascending: false });
    if (res.data && res.data.length > 0) {
      var local = JSON.parse(localStorage.getItem('sm_immo') || '{"demandes":[]}');
      if (!local.demandes) local.demandes = [];
      res.data.forEach(function(r) {
        if (!local.demandes.find(function(x){ return x.id === r.id; })) local.demandes.unshift(r);
      });
      localStorage.setItem('sm_immo', JSON.stringify(local));
    }
  } catch(e) { console.warn('[Immo] charger:', e); }
}
// ═══════════════════════════════════════════════════════
//  SuperMarché CM — immobilier.js
//  Immobilier & Hébergement : Location + Vente + Hôtels
// ═══════════════════════════════════════════════════════

var BIENS_IMMOBILIER = [
  // LOCATION
  { id:'im1', type:'Location', cat:'Appartement', titre:'Appart F3 meublé Akwa', ville:'Douala', quartier:'Akwa',      superficie:80,  chambres:2, prix:150000, periode:'mois', img:'https://picsum.photos/seed/apt001/400/200', tel:'+237 677 301 001', dispo:true,  desc:'Eau, électricité, gardien inclus' },
  { id:'im2', type:'Location', cat:'Appartement', titre:'Studio meublé Bastos', ville:'Yaoundé',quartier:'Bastos',     superficie:35,  chambres:1, prix:80000,  periode:'mois', img:'https://picsum.photos/seed/apt002/400/200', tel:'+237 677 302 002', dispo:true,  desc:'Proche ambassades, climatisé' },
  { id:'im3', type:'Location', cat:'Maison',       titre:'Villa 4 chambres Bonapriso',ville:'Douala',quartier:'Bonapriso',superficie:200,chambres:4,prix:400000, periode:'mois', img:'https://picsum.photos/seed/vil001/400/200', tel:'+237 677 303 003', dispo:true,  desc:'Piscine, garage, 24h/24 sécurité' },
  { id:'im4', type:'Location', cat:'Bureau',       titre:'Bureau 50m2 Bonanjo',  ville:'Douala', quartier:'Bonanjo',    superficie:50,  chambres:0, prix:200000, periode:'mois', img:'https://picsum.photos/seed/off001/400/200', tel:'+237 677 304 004', dispo:true,  desc:'Climatisé, fibre optique, parking' },
  { id:'im5', type:'Location', cat:'Chambre',      titre:'Chambre meublée Biyem-Assi',ville:'Yaoundé',quartier:'Biyem-Assi',superficie:20,chambres:1,prix:35000,periode:'mois', img:'https://picsum.photos/seed/room01/400/200',tel:'+237 677 305 005', dispo:true,  desc:'Eau et électricité inclus' },
  // VENTE
  { id:'im6', type:'Vente',   cat:'Terrain',       titre:'Terrain 500m2 Logbessou',ville:'Douala',quartier:'Logbessou',superficie:500, chambres:0, prix:15000000,periode:'',    img:'https://picsum.photos/seed/land01/400/200', tel:'+237 677 306 006', dispo:true,  desc:'Titre foncier disponible, viabilisé' },
  { id:'im7', type:'Vente',   cat:'Terrain',       titre:'Parcelle 300m2 Nkolbisson',ville:'Yaoundé',quartier:'Nkolbisson',superficie:300,chambres:0,prix:9000000,periode:'',   img:'https://picsum.photos/seed/land02/400/200', tel:'+237 677 307 007', dispo:true,  desc:'Zone résidentielle calme' },
  { id:'im8', type:'Vente',   cat:'Maison',        titre:'Maison F4 Makepe',     ville:'Douala', quartier:'Makepe',     superficie:150, chambres:4, prix:35000000,periode:'',    img:'https://picsum.photos/seed/hs0001/400/200', tel:'+237 677 308 008', dispo:true,  desc:'Cuisine équipée, jardin 200m2' },
  // HÔTELS
  { id:'im9', type:'Hotel',   cat:'Hôtel',         titre:'Hôtel Le Wouri',       ville:'Douala', quartier:'Bonanjo',    superficie:0,   chambres:45,prix:35000,  periode:'nuit', img:'https://picsum.photos/seed/hot001/400/200', tel:'+237 677 309 009', dispo:true,  desc:'Restaurant, piscine, wifi gratuit' },
  { id:'im10',type:'Hotel',   cat:'Hôtel',         titre:'Résidence Le Lac',     ville:'Yaoundé',quartier:'Bastos',     superficie:0,   chambres:30,prix:45000,  periode:'nuit', img:'https://picsum.photos/seed/hot002/400/200', tel:'+237 677 310 010', dispo:true,  desc:'Vue lac, petit-déjeuner inclus' },
  { id:'im11',type:'Hotel',   cat:'Auberge',       titre:'Auberge Cameroun Fresh',ville:'Douala',quartier:'Akwa',        superficie:0,   chambres:20,prix:15000,  periode:'nuit', img:'https://picsum.photos/seed/hot003/400/200', tel:'+237 677 311 011', dispo:true,  desc:'Climatisation, eau chaude' },
];

var DEMANDES_IMMO = [];
var immo_seq = 1;

function initImmobilier() {
  try {
    var saved = JSON.parse(localStorage.getItem('sm_immo') || '{}');
    if (saved.demandes) DEMANDES_IMMO = saved.demandes;
    if (saved.seq) immo_seq = saved.seq;
  } catch(e) { DEMANDES_IMMO = []; }
}

function saveImmobilier() {
  try { localStorage.setItem('sm_immo', JSON.stringify({ demandes: DEMANDES_IMMO, seq: immo_seq })); } catch(e) {}
}

function soumettreDemandeImmo() {
  var client  = (document.getElementById('immo-client')  || {}).value || '';
  var tel     = (document.getElementById('immo-tel')     || {}).value || '';
  var type    = (document.getElementById('immo-type')    || {}).value || '';
  var ville   = (document.getElementById('immo-ville')   || {}).value || '';
  var budget  = parseInt((document.getElementById('immo-budget') || {}).value) || 0;
  var desc    = (document.getElementById('immo-desc')    || {}).value || '';

  if (!client) { toast('Nom requis', 'warning'); return; }
  if (!tel)    { toast('Téléphone requis', 'warning'); return; }
  if (!type)   { toast('Type de bien requis', 'warning'); return; }

  var dem = {
    id: 'IMMO-' + String(immo_seq++).padStart(3,'0'),
    client: client, tel: tel, type: type, ville: ville,
    budget: budget, description: desc, statut: 'nouveau',
    cree_le: new Date().toISOString()
  };
  DEMANDES_IMMO.unshift(dem);
  saveImmobilier();
  closeM('m-demande-immo');
  renderDemandesImmo();
  toast('Demande ' + dem.id + ' enregistrée !', 'success');
  addNotif('Nouvelle demande immo : ' + client + ' — ' + type, 'green');
  // SMS
  var msg = 'Bonjour ' + client + ', votre recherche immobilière ' + dem.id + ' a été enregistrée. Nos agents vous contactent sous 24h. SuperMarché CM Immo';
  fetch((typeof BACKEND!=='undefined'?BACKEND:'https://supermarche-cm-backend-production.up.railway.app') + '/sms/custom', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ tel: tel.replace(/[\s+]/g,''), message: msg })
  }).catch(function(){});
  ['immo-client','immo-tel','immo-desc','immo-budget'].forEach(function(id){ var el=document.getElementById(id); if(el) el.value=''; });
}

function renderCatalogueImmo() {
  var grid = document.getElementById('immo-catalogue');
  if (!grid) return;
  var typeFiltre  = (document.getElementById('immo-type-filtre') || {}).value || '';
  var villeFiltre = (document.getElementById('immo-ville-filtre')|| {}).value || '';
  var biens = BIENS_IMMOBILIER.filter(function(b){
    return (!typeFiltre  || b.type  === typeFiltre)
        && (!villeFiltre || b.ville === villeFiltre);
  });
  grid.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px">'
    + biens.map(function(b) {
        var typeColors = { Location:'#dbeafe', Vente:'#dcfce7', Hotel:'#fef3c7' };
        var col = typeColors[b.type] || '#f0faf5';
        var prixAff = b.periode
          ? b.prix.toLocaleString('fr-FR') + ' FCFA/' + b.periode
          : b.prix.toLocaleString('fr-FR') + ' FCFA';
        return '<div class="cd" style="padding:0;overflow:hidden">'
          + '<img src="' + b.img + '" style="width:100%;height:150px;object-fit:cover">'
          + '<div style="padding:14px">'
          + '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">'
          + '<div><span style="font-size:11px;background:'+col+';padding:2px 10px;border-radius:20px;font-weight:700">' + b.type + ' · ' + b.cat + '</span></div>'
          + '<span style="font-size:11px;background:' + (b.dispo?'#dcfce7':'#fee2e2') + ';color:' + (b.dispo?'#007A3D':'#CE1126') + ';padding:2px 8px;border-radius:20px;font-weight:700">' + (b.dispo?'Disponible':'Indispo') + '</span>'
          + '</div>'
          + '<div style="font-weight:800;font-size:15px;margin-bottom:4px">' + b.titre + '</div>'
          + '<div style="font-size:12px;color:#666;margin-bottom:4px"><img src="https://img.icons8.com/ios/16/007A3D/map-pin.png" alt="Lieu" style="width:14px;height:14px;vertical-align:middle"> ' + b.quartier + ', ' + b.ville + (b.superficie>0?' · '+b.superficie+'m2':'') + (b.chambres>0?' · '+b.chambres+' ch.':'') + '</div>'
          + '<div style="font-size:12px;color:#555;font-style:italic;margin-bottom:8px">' + b.desc + '</div>'
          + '<div style="font-size:18px;font-weight:800;color:#007A3D;margin-bottom:10px">' + prixAff + '</div>'
          + '<div style="display:flex;gap:8px">'
          + '<a href="tel:' + b.tel + '" style="flex:1;background:#007A3D;color:#fff;padding:8px;border-radius:10px;text-decoration:none;font-size:13px;font-weight:700;text-align:center">Appeler</a>'
          + '<a href="https://wa.me/' + b.tel.replace(/[\s+\-]/g,'') + '" target="_blank" style="flex:1;background:#25D366;color:#fff;padding:8px;border-radius:10px;text-decoration:none;font-size:13px;font-weight:700;text-align:center">WhatsApp</a>'
          + '</div>'
          + '</div></div>';
      }).join('') + '</div>';
}

function renderDemandesImmo() {
  var liste = document.getElementById('immo-demandes');
  if (!liste) return;
  if (DEMANDES_IMMO.length===0) { liste.innerHTML='<p style="text-align:center;color:#999;padding:20px">Aucune demande</p>'; return; }
  liste.innerHTML = DEMANDES_IMMO.slice(0,15).map(function(d){
    return '<div class="cd" style="margin-bottom:10px">'
      + '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">'
      + '<div><span style="font-weight:800;color:#007A3D">' + d.id + '</span>'
      + '<div style="font-weight:700;margin-top:4px">' + d.client + ' — ' + d.tel + '</div>'
      + '<div style="font-size:13px;color:#555">' + d.type + (d.ville?' — '+d.ville:'') + '</div>'
      + (d.budget>0?'<div style="font-size:12px;color:#007A3D;font-weight:600">Budget : ' + d.budget.toLocaleString('fr-FR') + ' FCFA</div>':'')
      + (d.description?'<div style="font-size:11px;color:#999;font-style:italic">"' + d.description + '"</div>':'')
      + '</div>'
      + '<a href="https://wa.me/' + d.tel.replace(/[\s+\-]/g,'') + '" target="_blank" class="btn bo bsm">WhatsApp</a>'
      + '</div></div>';
  }).join('');
}

function initPageImmobilier() {
  initImmobilier();
  renderCatalogueImmo();
  renderDemandesImmo();
}
