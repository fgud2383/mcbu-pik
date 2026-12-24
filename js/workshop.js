/* ==========================================================================
   MCBÜ PİK Portalı v3.0 — Atölye Operasyon Merkezi (js/workshop.js)
   Takımlardan bağımsız, yalnızca role-atolye + Üst Yönetim erişimli modül
   ========================================================================== */

(function (global) {
  let wsSubTab = 'live';

  const HSE_QUESTIONS = [
    { id: 'windows', label: '1. Camlar kapalı mı?' },
    { id: 'lights', label: '2. Işıklar kapalı mı?' },
    { id: 'trash', label: '3. Çöpler atıldı mı?' },
    { id: 'cleaned', label: '4. Atölye temizlendi mi?' },
    { id: 'solder', label: '5. Lehim istasyonu ve sıcak hava tabancası prizden çekildi mi?' },
    { id: 'lipo', label: '6. LiPo bataryalar yanmaz çantaya (LiPo Safe Bag) konuldu mu ve şarj cihazları kapatıldı mı?' }
  ];

  // EXIF/GPS temizleyerek sıkıştırılmış + zaman damgalı (watermark) JPEG Blob üretir
  function processWorkshopPhotoWithWatermark(file, userName, tagLabel) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxSide = 1200;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const w = Math.max(320, Math.round(img.width * scale));
          const h = Math.max(240, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);

          // Köşe Zaman Damgası (Watermark)
          const nowStr = new Date().toLocaleString('tr-TR', {
            day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
          });
          const stamp = `MCBÜ PİK • ${userName} • ${nowStr} • ${tagLabel}`;
          const pad = Math.max(10, Math.round(w * 0.018));
          const fontSize = Math.max(13, Math.round(w * 0.022));
          ctx.font = `700 ${fontSize}px Inter, Arial, sans-serif`;
          const textW = ctx.measureText(stamp).width;
          const boxH = fontSize + pad * 1.4;
          const boxW = Math.min(w - pad * 2, textW + pad * 2);

          ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
          ctx.fillRect(pad, h - boxH - pad, boxW, boxH);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(stamp, pad * 2, h - pad - fontSize * 0.45, boxW - pad * 2);

          canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('Fotoğraf işlenemedi.'))),
            'image/jpeg',
            0.82
          );
        };
        img.onerror = () => reject(new Error('Geçersiz görsel dosyası.'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('Dosya okunamadı.'));
      reader.readAsDataURL(file);
    });
  }

  async function uploadWorkshopPhoto(ctx, file, tagLabel) {
    const u = ctx.currentUser();
    const blob = await processWorkshopPhotoWithWatermark(file, u.name, tagLabel);
    const path = `${u.id}/workshop_${tagLabel.toLowerCase()}_${Date.now()}.jpg`;
    const { error } = await ctx.sb.storage.from('avatars').upload(path, blob, {
      contentType: 'image/jpeg',
      upsert: true
    });
    if (error) throw error;
    const { data } = ctx.sb.storage.from('avatars').getPublicUrl(path);
    return data.publicUrl;
  }

  function getWorkshopMembers(ctx) {
    return (ctx.state.users || []).filter((u) => {
      const rids = Array.isArray(u.roleIds) ? u.roleIds : [];
      return rids.includes('role-atolye') || ctx.getUserRoles(u).some((r) => ctx.isFullAccessRole(r));
    });
  }

  function renderWorkshopView(ctx) {
    if (!ctx.hasWorkshopAccess()) {
      return `
        <div class="card" style="text-align:center;padding:32px">
          <div style="font-size:2.4rem;margin-bottom:8px">🔒</div>
          <h3 style="margin-bottom:6px">Atölye Erişimi Kısıtlı</h3>
          <p style="font-size:0.84rem;color:var(--text-secondary);max-width:460px;margin:0 auto">
            Atölye modülü takımlardan bağımsızdır ve yalnızca <strong>Admin / Üst Yönetim</strong> tarafından özel olarak <strong>Atölye Üyesi</strong> rolü tanımlanan kişilere açıktır.
          </p>
        </div>`;
    }

    const ws = ctx.state.workshop || {};
    const sessions = ws.sessions || [];
    const activeSessions = sessions.filter((s) => !s.checkout_at);
    const reservations = ws.reservations || [];
    const machines = ws.machines || [];
    const loans = ws.inventoryLoans || [];
    const issues = ws.issues || [];
    const overdueCount = loans.filter((l) => l.status === 'overdue' || (l.status === 'checked_out' && l.due_date && l.due_date < new Date().toISOString().slice(0, 10))).length;
    const openIssues = issues.filter((i) => i.status !== 'resolved').length;
    const workshopOpen = activeSessions.length > 0;
    const me = ctx.currentUser();
    const myActiveSession = activeSessions.find((s) => s.user_id === me.id);
    const remHour = (ctx.state.settings && ctx.state.settings.workshopReminderHour) || '22:00';
    const nowHHMM = new Date().toTimeString().slice(0, 5);
    const showCheckoutReminder = myActiveSession && nowHHMM >= remHour;

    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">${ctx.t('workshop_title', '🏭 MCBÜ PİK Atölye Operasyon Merkezi')}</h2>
          <p style="font-size:0.8rem;color:var(--text-muted)">${ctx.t('workshop_sub', 'Canlı giriş/çıkış, İSG kontrol listesi, 24 saat önceden rezervasyon, cihaz randevusu ve envanter')}</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <span class="badge ${workshopOpen ? 'badge-green' : 'badge-gray'}" style="font-size:0.8rem;padding:6px 12px">
            ${workshopOpen ? `🟢 Atölye Açık (${activeSessions.length} kişi)` : '🔒 Atölye Kapalı'}
          </span>
          ${!myActiveSession
            ? `<button type="button" class="btn btn-primary btn-sm" id="ws-btn-checkin">📷 Atölyeye Giriş Yap</button>`
            : `<button type="button" class="btn btn-danger btn-sm" id="ws-btn-checkout">✍️ İSG & Çıkış Yap</button>`}
        </div>
      </div>

      ${showCheckoutReminder ? `
        <div class="alert-box alert-error" style="margin-bottom:12px">
          ⏰ <strong>Çıkış Hatırlatması (${ctx.escapeHtml(remHour)}):</strong> Hâlâ atölyede aktif görünüyorsunuz! Çıkarken lütfen fotoğraf yükleyip İSG kontrol listesini tamamlayın.
        </div>
      ` : ''}

      <div class="sub-tabs">
        <button type="button" class="sub-tab ${wsSubTab === 'live' ? 'active' : ''}" data-wssub="live">🟢 Canlı & Anahtar (${activeSessions.length})</button>
        <button type="button" class="sub-tab ${wsSubTab === 'reservations' ? 'active' : ''}" data-wssub="reservations">📅 Rezervasyon (${reservations.filter((r) => r.status === 'confirmed').length})</button>
        <button type="button" class="sub-tab ${wsSubTab === 'machines' ? 'active' : ''}" data-wssub="machines">🖨️ Cihazlar (${machines.length})</button>
        <button type="button" class="sub-tab ${wsSubTab === 'inventory' ? 'active' : ''}" data-wssub="inventory">🧰 Envanter ${overdueCount ? `⚠️(${overdueCount})` : ''}</button>
        <button type="button" class="sub-tab ${wsSubTab === 'issues' ? 'active' : ''}" data-wssub="issues">🔧 Arıza & Nöbet (${openIssues})</button>
      </div>

      ${wsSubTab === 'live' ? renderLiveTab(ctx, activeSessions, sessions) : ''}
      ${wsSubTab === 'reservations' ? renderReservationsTab(ctx, reservations) : ''}
      ${wsSubTab === 'machines' ? renderMachinesTab(ctx) : ''}
      ${wsSubTab === 'inventory' ? renderInventoryTab(ctx) : ''}
      ${wsSubTab === 'issues' ? renderIssuesAndCleaningTab(ctx) : ''}
    `;
  }

  function renderLiveTab(ctx, activeSessions, allSessions) {
    const ws = ctx.state.workshop || {};
    const keys = ws.keys || [];
    const me = ctx.currentUser();
    const isAdmin = ctx.isSiteAdmin();
    const wsMembers = getWorkshopMembers(ctx);

    return `
      <div class="grid-2" style="margin-bottom:14px">
        <div class="card">
          <div class="section-header" style="margin-bottom:10px">
            <h3 class="section-title">👥 Şu An Atölyede Kim Var?</h3>
            <span class="badge ${activeSessions.length ? 'badge-green' : 'badge-gray'}">${activeSessions.length} aktif</span>
          </div>
          ${activeSessions.length ? activeSessions.map((s) => {
            const u = ctx.state.users.find((x) => x.id === s.user_id);
            const tStr = new Date(s.checkin_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
            return `
              <div class="audit-item" style="align-items:center">
                <div style="display:flex;align-items:center;gap:10px;min-width:0">
                  <div class="avatar" style="width:36px;height:36px">${u ? ctx.renderAvatarInner(u) : '👤'}</div>
                  <div style="min-width:0">
                    <strong>${ctx.escapeHtml(u ? u.name : 'Atölye Üyesi')}</strong>
                    <div style="font-size:0.74rem;color:var(--text-muted)">Giriş: ${tStr}${s.checkin_qr_verified ? ' • ✓ QR Doğrulandı' : ''}</div>
                  </div>
                </div>
                <div style="display:flex;gap:6px">
                  ${s.checkin_photo_path ? `<button type="button" class="btn btn-secondary btn-sm" data-preview-img="${ctx.escapeHtml(s.checkin_photo_path)}">📷</button>` : ''}
                  ${isAdmin ? `<button type="button" class="btn btn-danger btn-sm" data-ws-force-close="${s.id}">Kapat</button>` : ''}
                </div>
              </div>`;
          }).join('') : `<div class="empty-state" style="padding:18px">Şu an atölyede kimse görünmüyor (🔒 Kapalı).</div>`}
        </div>

        <div class="card">
          <div class="section-header" style="margin-bottom:10px">
            <h3 class="section-title">🔑 Anahtar Kimde?</h3>
          </div>
          ${keys.length ? keys.map((k) => {
            const holder = ctx.state.users.find((x) => x.id === k.holder_id);
            const pendingTo = ctx.state.users.find((x) => x.id === k.pending_transfer_to);
            const iHold = k.holder_id === me.id;
            const pendingForMe = k.pending_transfer_to === me.id;
            return `
              <div class="card" style="background:var(--bg-subtle);margin-bottom:10px;padding:12px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
                  <strong>🔑 ${ctx.escapeHtml(k.key_name)}</strong>
                  <span class="badge ${holder ? 'badge-blue' : 'badge-gray'}">${ctx.escapeHtml(holder ? holder.name : 'Atanmadı')}</span>
                </div>
                ${pendingTo ? `<div style="font-size:0.76rem;color:var(--warning);margin-bottom:8px">⏳ Devir bekliyor → <strong>${ctx.escapeHtml(pendingTo.name)}</strong></div>` : ''}
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  ${pendingForMe ? `<button type="button" class="btn btn-primary btn-sm" data-ws-key-accept="${k.id}">✓ Anahtarı Teslim Aldım</button>` : ''}
                  ${(iHold || !k.holder_id || isAdmin) ? `
                    <select class="form-select" style="flex:1;min-width:140px;padding:6px 10px;font-size:0.78rem" id="ws-key-target-${k.id}">
                      <option value="">Devredilecek Atölye Üyesi...</option>
                      ${wsMembers.filter((m) => m.id !== k.holder_id).map((m) => `<option value="${m.id}">${ctx.escapeHtml(m.name)}</option>`).join('')}
                    </select>
                    <button type="button" class="btn btn-secondary btn-sm" data-ws-key-transfer="${k.id}">${isAdmin && !iHold ? 'Zorla Ata' : 'Devret'}</button>
                  ` : ''}
                </div>
              </div>`;
          }).join('') : `<div class="empty-state" style="padding:16px">Anahtar kaydı bulunamadı (002_v3_features.sql migration çalıştırıldığında aktif olur).</div>`}
        </div>
      </div>

      ${isAdmin ? `
        <div class="card">
          <div class="section-header" style="margin-bottom:10px">
            <h3 class="section-title">📋 Son Atölye Giriş / Çıkış Arşivi & İSG Uyarıları (Üst Yönetim)</h3>
            <span class="badge badge-gray">Son ${Math.min(allSessions.length, 15)}</span>
          </div>
          ${allSessions.length ? allSessions.slice(0, 15).map((s) => {
            const u = ctx.state.users.find((x) => x.id === s.user_id);
            return `
              <div class="audit-item" style="align-items:center">
                <div style="min-width:0">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <strong>${ctx.escapeHtml(u ? u.name : 'Üye')}</strong>
                    ${s.checkout_at ? `<span class="badge badge-green">Çıkış Tamam</span>` : `<span class="badge badge-blue">İçeride</span>`}
                    ${s.has_issue ? `<span class="badge badge-red">⚠️ İSG Uyarısı</span>` : ''}
                    ${s.is_last_person ? `<span class="badge badge-amber">🔒 Son Çıkan</span>` : ''}
                  </div>
                  <div style="font-size:0.74rem;color:var(--text-muted);margin-top:2px">
                    Giriş: ${new Date(s.checkin_at).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    ${s.checkout_at ? ' • Çıkış: ' + new Date(s.checkout_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : ''}
                  </div>
                  ${s.issue_note ? `<div style="font-size:0.76rem;color:var(--danger);margin-top:3px">⚠️ ${ctx.escapeHtml(s.issue_note)}</div>` : ''}
                </div>
                <div style="display:flex;gap:5px;flex-shrink:0">
                  ${s.checkin_photo_path ? `<button type="button" class="btn btn-secondary btn-sm" data-preview-img="${ctx.escapeHtml(s.checkin_photo_path)}">📷 Giriş</button>` : ''}
                  ${s.checkout_photo_path ? `<button type="button" class="btn btn-secondary btn-sm" data-preview-img="${ctx.escapeHtml(s.checkout_photo_path)}">📷 Çıkış</button>` : ''}
                </div>
              </div>`;
          }).join('') : `<div class="empty-state" style="padding:16px">Henüz giriş/çıkış kaydı bulunmuyor.</div>`}
        </div>
      ` : ''}
    `;
  }

  function renderReservationsTab(ctx, reservations) {
    const me = ctx.currentUser();
    const isAdmin = ctx.isSiteAdmin();
    const minStart = new Date(Date.now() + 24 * 60 * 60 * 1000 + 5 * 60 * 1000);
    const toLocalInput = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    const minVal = toLocalInput(minStart);
    const defaultEnd = toLocalInput(new Date(minStart.getTime() + 2 * 60 * 60 * 1000));

    return `
      <div class="grid-2">
        <div class="card">
          <h3 class="section-title" style="margin-bottom:6px">📅 Yeni Atölye Rezervasyonu</h3>
          <p style="font-size:0.78rem;color:var(--text-muted);margin-bottom:12px">
            <strong>Kural:</strong> Rezervasyon en az <strong>1 gün (24 saat) önceden</strong> yapılmalı ve atölyeyi ne için kullanacağınız açıkça belirtilmelidir.
          </p>
          <form id="ws-reservation-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="ws-res-start">Başlangıç Tarih & Saat *</label>
                <input id="ws-res-start" type="datetime-local" class="form-input" min="${minVal}" value="${minVal}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="ws-res-end">Bitiş Tarih & Saat *</label>
                <input id="ws-res-end" type="datetime-local" class="form-input" min="${minVal}" value="${defaultEnd}" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="ws-res-purpose">Atölyeyi Ne İçin Rezerve Ediyorsunuz? * (En az 10 karakter)</label>
              <textarea id="ws-res-purpose" class="form-textarea" rows="3" minlength="10" maxlength="400" placeholder="Örn: PCB lehimleme, sensör kalibrasyonu ve şasi montajı..." required></textarea>
            </div>
            <button type="submit" class="btn btn-primary btn-full">📅 Rezervasyon Oluştur</button>
          </form>
        </div>

        <div class="card">
          <h3 class="section-title" style="margin-bottom:10px">🗓️ Yaklaşan Atölye Rezervasyonları</h3>
          ${reservations.length ? reservations.slice(0, 20).map((r) => {
            const u = ctx.state.users.find((x) => x.id === r.user_id);
            const canCancel = r.status === 'confirmed' && (r.user_id === me.id || isAdmin);
            return `
              <div class="audit-item" style="align-items:flex-start">
                <div style="min-width:0">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <strong>${ctx.escapeHtml(u ? u.name : 'Atölye Üyesi')}</strong>
                    <span class="badge ${r.status === 'confirmed' ? 'badge-green' : r.status === 'cancelled' ? 'badge-red' : 'badge-gray'}">
                      ${r.status === 'confirmed' ? 'Onaylı' : r.status === 'cancelled' ? 'İptal' : 'Tamamlandı'}
                    </span>
                  </div>
                  <div style="font-size:0.76rem;color:var(--brand-primary);font-weight:700;margin-top:2px">
                    🕒 ${new Date(r.start_time).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} → ${new Date(r.end_time).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div style="font-size:0.8rem;color:var(--text-secondary);margin-top:3px">📌 ${ctx.escapeHtml(r.purpose)}</div>
                  ${r.cancel_reason ? `<div style="font-size:0.74rem;color:var(--danger);margin-top:2px">İptal Gerekçesi: ${ctx.escapeHtml(r.cancel_reason)}</div>` : ''}
                </div>
                ${canCancel ? `<button type="button" class="btn btn-danger btn-sm" data-ws-cancel-res="${r.id}">İptal</button>` : ''}
              </div>`;
          }).join('') : `<div class="empty-state" style="padding:18px">Henüz planlanmış atölye rezervasyonu yok.</div>`}
        </div>
      </div>`;
  }

  function renderMachinesTab(ctx) {
    const ws = ctx.state.workshop || {};
    const machines = ws.machines || [];
    const certs = ws.machineCerts || [];
    const bookings = ws.machineBookings || [];
    const me = ctx.currentUser();
    const isAdmin = ctx.isSiteAdmin();
    const pendingCerts = certs.filter((c) => !c.approved_at);

    return `
      ${global.PikModulesV4 ? global.PikModulesV4.renderFilamentSpoolsCard(ctx) : ''}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <div style="font-size:0.82rem;color:var(--text-secondary)">Cihaz kullanımı için önce dijital İSG talimatını onaylayıp yönetimden yetkinlik rozeti alınmalıdır.</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${isAdmin ? `<button type="button" class="btn btn-secondary btn-sm" id="ws-btn-filament-csv">📊 Filament Raporu (CSV)</button>` : ''}
          ${isAdmin ? `<button type="button" class="btn btn-primary btn-sm" id="ws-btn-add-machine">+ Cihaz Ekle</button>` : ''}
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:14px">
        ${machines.map((m) => {
          const myCert = certs.find((c) => c.user_id === me.id && c.machine_type === m.machine_type);
          const hasCert = isAdmin || !m.requires_cert || (myCert && myCert.approved_at);
          return `
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px">
                <div>
                  <h3 style="font-size:0.98rem;font-weight:800">🖨️ ${ctx.escapeHtml(m.name)}</h3>
                  <div style="font-size:0.75rem;color:var(--text-muted)">${ctx.escapeHtml(m.machine_type)} • ${ctx.escapeHtml(m.notes || '')}</div>
                </div>
                <span class="badge ${m.status === 'available' ? 'badge-green' : m.status === 'maintenance' ? 'badge-red' : 'badge-amber'}">
                  ${m.status === 'available' ? 'Müsait' : m.status === 'maintenance' ? 'Bakımda' : 'Kullanımda'}
                </span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
                ${hasCert
                  ? `<button type="button" class="btn btn-primary btn-sm" data-ws-book-machine="${m.id}" ${m.status === 'maintenance' ? 'disabled' : ''}>📅 Randevu Al</button>`
                  : myCert
                    ? `<span class="badge badge-amber">⏳ İSG Rozeti Onay Bekliyor</span>`
                    : `<button type="button" class="btn btn-secondary btn-sm" data-ws-req-cert="${ctx.escapeHtml(m.machine_type)}">🛡️ İSG Talimatını Onayla</button>`}
                ${isAdmin ? `<button type="button" class="btn btn-outline btn-sm" data-ws-toggle-maint="${m.id}">${m.status === 'maintenance' ? '✓ Bakımdan Çıkar' : '🔧 Bakıma Al'}</button>` : ''}
                ${isAdmin ? `<button type="button" class="btn btn-danger btn-sm" data-ws-del-machine="${m.id}">🗑️ Sil</button>` : ''}
              </div>
            </div>`;
        }).join('') || `<div class="empty-state">Henüz tanımlı cihaz yok.</div>`}
      </div>

      ${isAdmin && pendingCerts.length ? `
        <div class="card" style="margin-bottom:14px">
          <h3 class="section-title" style="margin-bottom:8px">🛡️ Onay Bekleyen İSG Cihaz Yetkinlik Rozetleri (${pendingCerts.length})</h3>
          ${pendingCerts.map((c) => {
            const u = ctx.state.users.find((x) => x.id === c.user_id);
            return `
              <div class="audit-item">
                <div><strong>${ctx.escapeHtml(u ? u.name : 'Üye')}</strong> • <span class="badge badge-blue">${ctx.escapeHtml(c.machine_type)}</span></div>
                <button type="button" class="btn btn-primary btn-sm" data-ws-approve-cert="${c.id}">✓ Rozet Ver</button>
              </div>`;
          }).join('')}
        </div>
      ` : ''}

      <div class="card">
        <h3 class="section-title" style="margin-bottom:8px">📋 Cihaz Randevuları & Filament Kayıtları</h3>
        ${bookings.length ? bookings.slice(0, 15).map((b) => {
          const u = ctx.state.users.find((x) => x.id === b.user_id);
          const m = machines.find((x) => x.id === b.machine_id);
          return `
            <div class="audit-item">
              <div>
                <strong>${ctx.escapeHtml(m ? m.name : 'Cihaz')}</strong> — ${ctx.escapeHtml(u ? u.name : 'Üye')}
                <div style="font-size:0.75rem;color:var(--text-muted)">
                  ${new Date(b.start_time).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  ${b.filament_type ? ` • 🧵 ${ctx.escapeHtml(b.filament_type)} (${b.actual_grams || b.estimated_grams || 0}g)` : ''}
                </div>
                ${b.purpose ? `<div style="font-size:0.76rem;color:var(--text-secondary)">${ctx.escapeHtml(b.purpose)}</div>` : ''}
              </div>
              <span class="badge ${b.status === 'confirmed' ? 'badge-blue' : b.status === 'completed' ? 'badge-green' : 'badge-gray'}">${ctx.escapeHtml(b.status)}</span>
            </div>`;
        }).join('') : `<div class="empty-state" style="padding:16px">Henüz cihaz randevusu bulunmuyor.</div>`}
      </div>`;
  }

  function renderInventoryTab(ctx) {
    const ws = ctx.state.workshop || {};
    const items = ws.inventoryItems || [];
    const loans = ws.inventoryLoans || [];
    const isAdmin = ctx.isSiteAdmin();
    const today = new Date().toISOString().slice(0, 10);

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <div style="font-size:0.82rem;color:var(--text-secondary)">Atölye malzeme kataloğu ve zimmet/ödünç takibi</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${isAdmin ? `<button type="button" class="btn btn-secondary btn-sm" id="ws-btn-inv-csv">📥 Envanter CSV</button>` : ''}
          ${isAdmin ? `<button type="button" class="btn btn-primary btn-sm" id="ws-btn-add-item">+ Malzeme Ekle</button>` : ''}
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:14px">
        ${items.map((it) => `
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
              <div>
                <strong style="font-size:0.95rem">${ctx.escapeHtml(it.name)}</strong>
                <div style="font-size:0.75rem;color:var(--text-muted)">${ctx.escapeHtml(it.category)} • 📍 ${ctx.escapeHtml(it.location)}</div>
              </div>
              <span class="badge ${it.available_qty > 0 ? 'badge-green' : 'badge-red'}">${it.available_qty} / ${it.total_qty}</span>
            </div>
            <div style="display:flex;gap:6px;margin-top:10px">
              <button type="button" class="btn btn-primary btn-sm" data-ws-req-loan="${it.id}" ${it.available_qty <= 0 ? 'disabled' : ''}>📦 Ödünç Talep Et</button>
            </div>
          </div>
        `).join('') || `<div class="empty-state">Katalogda henüz envanter ürünü yok.</div>`}
      </div>

      <div class="card">
        <h3 class="section-title" style="margin-bottom:8px">📦 Zimmet & Ödünç Talepleri</h3>
        ${loans.length ? loans.slice(0, 20).map((l) => {
          const u = ctx.state.users.find((x) => x.id === l.user_id);
          const it = items.find((x) => x.id === l.item_id);
          const isOverdue = l.status === 'overdue' || (l.status === 'checked_out' && l.due_date && l.due_date < today);
          return `
            <div class="audit-item" style="align-items:center">
              <div>
                <strong>${ctx.escapeHtml(it ? it.name : 'Malzeme')} (×${l.quantity})</strong> — ${ctx.escapeHtml(u ? u.name : 'Üye')}
                <div style="font-size:0.74rem;color:var(--text-muted)">Son İade: ${l.due_date ? ctx.formatDateTR(l.due_date) : '-'}${l.note ? ' • ' + ctx.escapeHtml(l.note) : ''}</div>
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
                <span class="badge ${isOverdue ? 'badge-red' : l.status === 'returned' ? 'badge-green' : 'badge-amber'}">${isOverdue ? '⚠️ GECİKTİ' : ctx.escapeHtml(l.status)}</span>
                ${isAdmin && l.status === 'requested' ? `<button type="button" class="btn btn-primary btn-sm" data-ws-loan-act="${l.id}" data-ws-loan-next="checked_out">Teslim Et</button>` : ''}
                ${isAdmin && (l.status === 'checked_out' || l.status === 'overdue') ? `<button type="button" class="btn btn-secondary btn-sm" data-ws-loan-act="${l.id}" data-ws-loan-next="returned">İade Al</button>` : ''}
              </div>
            </div>`;
        }).join('') : `<div class="empty-state" style="padding:16px">Henüz zimmet kaydı bulunmuyor.</div>`}
      </div>`;
  }

  function renderIssuesAndCleaningTab(ctx) {
    const ws = ctx.state.workshop || {};
    const issues = ws.issues || [];
    const roster = ws.cleaningRoster || [];
    const me = ctx.currentUser();
    const isAdmin = ctx.isSiteAdmin();
    const wsMembers = getWorkshopMembers(ctx);

    return `
      <div class="grid-2">
        <div class="card">
          <div class="section-header" style="margin-bottom:10px">
            <h3 class="section-title">🔧 Arıza & Sarf Malzeme Bildirimi</h3>
            <button type="button" class="btn btn-primary btn-sm" id="ws-btn-new-issue">+ Bildir</button>
          </div>
          ${issues.length ? issues.slice(0, 15).map((iss) => {
            const u = ctx.state.users.find((x) => x.id === iss.user_id);
            const stMap = { reported: ['badge-red', 'Bildirildi'], ordered: ['badge-amber', 'Siparişte'], resolved: ['badge-green', 'Çözüldü'] };
            const [sc, st] = stMap[iss.status] || stMap.reported;
            return `
              <div class="audit-item" style="align-items:center">
                <div>
                  <strong>${ctx.escapeHtml(iss.title)}</strong> <span class="badge ${sc}">${st}</span>
                  <div style="font-size:0.74rem;color:var(--text-muted)">${ctx.escapeHtml(u ? u.name : 'Üye')} • ${ctx.escapeHtml(iss.description)}</div>
                </div>
                ${isAdmin && iss.status !== 'resolved' ? `
                  <div style="display:flex;gap:5px">
                    ${iss.status === 'reported' ? `<button type="button" class="btn btn-secondary btn-sm" data-ws-issue-st="${iss.id}" data-next="ordered">Sipariş</button>` : ''}
                    <button type="button" class="btn btn-primary btn-sm" data-ws-issue-st="${iss.id}" data-next="resolved">Çözüldü</button>
                  </div>
                ` : ''}
              </div>`;
          }).join('') : `<div class="empty-state" style="padding:16px">Açık arıza veya sarf bildirimi yok.</div>`}
        </div>

        <div class="card">
          <div class="section-header" style="margin-bottom:10px">
            <h3 class="section-title">🧹 Haftalık Atölye Temizlik Nöbeti</h3>
          </div>
          ${isAdmin ? `
            <form id="ws-cleaning-plan-form" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
              <input id="ws-clean-week" type="date" class="form-input" style="flex:1;min-width:130px" value="${new Date().toISOString().slice(0, 10)}" required />
              <select id="ws-clean-user" class="form-select" style="flex:1;min-width:140px" required>
                <option value="">Atölye Üyesi Seç...</option>
                ${wsMembers.map((m) => `<option value="${m.id}">${ctx.escapeHtml(m.name)}</option>`).join('')}
              </select>
              <button type="submit" class="btn btn-primary btn-sm">+ Nöbet Ata</button>
            </form>
          ` : ''}
          ${roster.length ? roster.slice(0, 10).map((r) => {
            const u = ctx.state.users.find((x) => x.id === r.assigned_user_id);
            const isMine = r.assigned_user_id === me.id;
            return `
              <div class="audit-item" style="align-items:center">
                <div>
                  <strong>${ctx.escapeHtml(u ? u.name : 'Atölye Üyesi')}</strong>
                  <div style="font-size:0.74rem;color:var(--text-muted)">Hafta: ${ctx.formatDateTR(r.week_start)}</div>
                </div>
                <div style="display:flex;gap:6px;align-items:center">
                  <span class="badge ${r.status === 'approved' ? 'badge-green' : r.status === 'submitted' ? 'badge-amber' : 'badge-gray'}">
                    ${r.status === 'approved' ? '✓ Onaylandı' : r.status === 'submitted' ? 'Foto Yüklendi' : 'Bekliyor'}
                  </span>
                  ${r.proof_photo_url ? `<button type="button" class="btn btn-secondary btn-sm" data-preview-img="${ctx.escapeHtml(r.proof_photo_url)}">📷</button>` : ''}
                  ${isMine && r.status === 'pending' ? `<button type="button" class="btn btn-primary btn-sm" data-ws-clean-submit="${r.id}">📷 Tamamla</button>` : ''}
                  ${isAdmin && r.status === 'submitted' ? `<button type="button" class="btn btn-primary btn-sm" data-ws-clean-approve="${r.id}">✓ Onayla</button>` : ''}
                </div>
              </div>`;
          }).join('') : `<div class="empty-state" style="padding:16px">Henüz temizlik nöbeti planlanmadı.</div>`}
        </div>
      </div>`;
  }

  function openCheckinModal(ctx) {
    ctx.openModal('📷 Atölye Giriş Fotoğrafı & QR Doğrulama', `
      <form id="ws-checkin-modal-form">
        <div class="alert-box alert-info" style="font-size:0.8rem;margin-bottom:12px">
          Anti-sahtecilik kapsamında fotoğraf canlı kamera ile çekilir; EXIF/GPS verisi temizlenip köşesine otomatik tarih-saat damgası eklenir.
        </div>
        <div class="form-group">
          <label class="form-label" for="ws-checkin-photo">Canlı Atölye Giriş Fotoğrafı *</label>
          <input id="ws-checkin-photo" type="file" accept="image/*" capture="environment" class="form-input" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="ws-checkin-qr">Kapı QR Kodu (İsteğe Bağlı Doğrulama)</label>
          <input id="ws-checkin-qr" class="form-input" placeholder="Kapıdaki atölye QR kodunu okutun veya kodu girin" />
        </div>
        <button type="submit" id="ws-checkin-submit" class="btn btn-primary btn-full">✓ Atölyeye Giriş Yap</button>
      </form>
    `);

    document.getElementById('ws-checkin-modal-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = document.getElementById('ws-checkin-photo')?.files?.[0];
      if (!file) return ctx.showToast('Lütfen canlı kamera ile giriş fotoğrafı çekin.');
      const btn = document.getElementById('ws-checkin-submit');
      btn.disabled = true;
      btn.textContent = 'Fotoğraf damgalanıp yükleniyor...';
      try {
        const photoUrl = await uploadWorkshopPhoto(ctx, file, 'GİRİŞ');
        const qrInput = (document.getElementById('ws-checkin-qr')?.value || '').trim();
        const qrSecret = (ctx.state.settings && ctx.state.settings.workshopQrSecret) || '';
        const qrVerified = Boolean(qrInput && qrSecret && qrInput === qrSecret);
        const { error } = await ctx.sb.from('workshop_sessions').insert({
          user_id: ctx.currentUser().id,
          checkin_photo_path: photoUrl,
          checkin_qr_verified: qrVerified
        });
        if (error) throw error;
        await ctx.logAudit('Atölye Giriş', `${ctx.currentUser().name} atölyeye giriş yaptı.`);
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.closeModal();
        ctx.renderCurrentView();
        ctx.showToast('Atölye girişiniz kaydedildi! 🏭');
      } catch (err) {
        ctx.showToast('Giriş kaydedilemedi: ' + (err.message || 'Hata'));
        btn.disabled = false;
        btn.textContent = '✓ Atölyeye Giriş Yap';
      }
    });
  }

  function openCheckoutModal(ctx, activeSession, isLastPerson) {
    const wsMembers = getWorkshopMembers(ctx);
    ctx.openModal('✍️ Atölye Çıkış Fotoğrafı & Zorunlu İSG Kontrol Listesi', `
      ${isLastPerson ? `<div class="alert-box alert-info" style="margin-bottom:10px">🔒 <strong>Son Çıkan Sorumluluğu:</strong> Şu an atölyedeki son kişisiniz. Çıkışı tamamladığınızda atölye <strong>Kapalı</strong> durumuna geçecektir.</div>` : ''}
      <form id="ws-checkout-modal-form">
        <div class="form-group">
          <label class="form-label" for="ws-checkout-photo">1. Canlı Atölye Çıkış Fotoğrafı * (Önce fotoğraf yüklenir)</label>
          <input id="ws-checkout-photo" type="file" accept="image/*" capture="environment" class="form-input" required />
        </div>

        <div id="ws-hse-section" style="opacity:0.55;pointer-events:none">
          <div style="font-size:0.82rem;font-weight:800;margin-bottom:8px">2. Zorunlu Mühendislik İSG Kontrol Listesi</div>
          ${HSE_QUESTIONS.map((q) => `
            <div class="ws-hse-row">
              <span>${ctx.escapeHtml(q.label)}</span>
              <div style="display:flex;gap:10px;flex-shrink:0">
                <label><input type="radio" name="hse_${q.id}" value="yes" required /> Evet</label>
                <label><input type="radio" name="hse_${q.id}" value="no" required /> Hayır</label>
              </div>
            </div>
          `).join('')}

          <div class="form-group" style="margin-top:8px">
            <label class="form-label" for="ws-hse-printer">7. Çalışır halde bırakılan 3D yazıcı var mı?</label>
            <select id="ws-hse-printer" class="form-select">
              <option value="none">Çalışan yazıcı yok</option>
              ${wsMembers.map((m) => `<option value="${ctx.escapeHtml(m.name)}">Var → Sorumlu: ${ctx.escapeHtml(m.name)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group" id="ws-issue-note-wrap">
            <label class="form-label" for="ws-hse-note">Açıklama ("Hayır" işaretlenen madde varsa ZORUNLU)</label>
            <textarea id="ws-hse-note" class="form-textarea" rows="2" placeholder="Eksik veya dikkat edilmesi gereken durumu açıklayın..."></textarea>
          </div>
        </div>

        <button type="submit" id="ws-checkout-submit" class="btn btn-primary btn-full">🔒 İSG Onayla & Atölyeden Çık</button>
      </form>
    `);

    const photoInp = document.getElementById('ws-checkout-photo');
    const hseSec = document.getElementById('ws-hse-section');
    photoInp?.addEventListener('change', () => {
      if (photoInp.files && photoInp.files[0]) {
        hseSec.style.opacity = '1';
        hseSec.style.pointerEvents = 'auto';
      }
    });

    document.getElementById('ws-checkout-modal-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = photoInp?.files?.[0];
      if (!file) return ctx.showToast('Lütfen önce canlı çıkış fotoğrafını çekin.');

      const fd = new FormData(e.target);
      const checklist = {};
      let hasNo = false;
      for (const q of HSE_QUESTIONS) {
        const val = fd.get(`hse_${q.id}`);
        if (!val) return ctx.showToast('Lütfen tüm İSG kontrol maddelerini yanıtlayın.');
        checklist[q.id] = val === 'yes';
        if (val === 'no') hasNo = true;
      }
      checklist.active_printer_owner = document.getElementById('ws-hse-printer')?.value || 'none';
      const issueNote = (document.getElementById('ws-hse-note')?.value || '').trim();
      if (hasNo && issueNote.length < 5) {
        return ctx.showToast('Herhangi bir maddeye "Hayır" seçildiğinde açıklama yazmak zorunludur!');
      }

      const btn = document.getElementById('ws-checkout-submit');
      btn.disabled = true;
      btn.textContent = 'Kaydediliyor...';
      try {
        const photoUrl = await uploadWorkshopPhoto(ctx, file, 'ÇIKIŞ');
        const { error } = await ctx.sb.from('workshop_sessions').update({
          checkout_at: new Date().toISOString(),
          checkout_photo_path: photoUrl,
          checklist,
          has_issue: hasNo,
          issue_note: issueNote,
          is_last_person: isLastPerson
        }).eq('id', activeSession.id);
        if (error) throw error;

        if (hasNo) {
          await ctx.sb.from('security_alerts').insert({
            severity: 'high',
            alert_type: 'workshop_hse',
            message: `Atölye İSG Uyarısı (${ctx.currentUser().name}): ${issueNote}`,
            actor_id: ctx.currentUser().id
          }).catch(() => {});
        }
        await ctx.logAudit('Atölye Çıkış', `${ctx.currentUser().name} çıkış yaptı${hasNo ? ' (⚠️ İSG Uyarısı)' : ''}.`);
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.closeModal();
        ctx.renderCurrentView();
        ctx.showToast(hasNo ? 'Çıkış kaydedildi — Üst Yönetime İSG uyarısı iletildi!' : 'Atölye çıkışınız güvenle tamamlandı! ✓');
      } catch (err) {
        ctx.showToast('Çıkış kaydedilemedi: ' + (err.message || 'Hata'));
        btn.disabled = false;
        btn.textContent = '🔒 İSG Onayla & Atölyeden Çık';
      }
    });
  }

  function bindWorkshopEvents(ctx, content) {
    if (!ctx.hasWorkshopAccess()) return;

    content.querySelectorAll('[data-wssub]').forEach((el) => {
      el.addEventListener('click', () => {
        wsSubTab = el.getAttribute('data-wssub') || 'live';
        ctx.renderCurrentView();
      });
    });

    document.getElementById('ws-btn-checkin')?.addEventListener('click', () => openCheckinModal(ctx));

    document.getElementById('ws-btn-checkout')?.addEventListener('click', () => {
      const sessions = (ctx.state.workshop && ctx.state.workshop.sessions) || [];
      const active = sessions.filter((s) => !s.checkout_at);
      const mine = active.find((s) => s.user_id === ctx.currentUser().id);
      if (mine) openCheckoutModal(ctx, mine, active.length <= 1);
    });

    content.querySelectorAll('[data-ws-force-close]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!ctx.isSiteAdmin()) return;
        await ctx.sb.from('workshop_sessions').update({ checkout_at: new Date().toISOString(), issue_note: 'Üst Yönetim tarafından kapatıldı.' }).eq('id', btn.getAttribute('data-ws-force-close'));
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.renderCurrentView();
        ctx.showToast('Oturum kapatıldı.');
      });
    });

    // Anahtar Devret / Kabul Et
    content.querySelectorAll('[data-ws-key-transfer]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const keyId = btn.getAttribute('data-ws-key-transfer');
        const targetId = document.getElementById(`ws-key-target-${keyId}`)?.value;
        if (!targetId) return ctx.showToast('Lütfen anahtarın devredileceği atölye üyesini seçin.');
        const keyObj = ((ctx.state.workshop && ctx.state.workshop.keys) || []).find((k) => k.id === keyId);
        if (ctx.isSiteAdmin() && (!keyObj || keyObj.holder_id !== ctx.currentUser().id)) {
          await ctx.sb.from('workshop_keys').update({ holder_id: targetId, pending_transfer_to: null, transferred_at: new Date().toISOString() }).eq('id', keyId);
          await ctx.sb.from('workshop_key_logs').insert({ key_id: keyId, from_user: keyObj ? keyObj.holder_id : null, to_user: targetId });
          ctx.showToast('Anahtar sahibi güncellendi 🔑');
        } else {
          await ctx.sb.from('workshop_keys').update({ pending_transfer_to: targetId }).eq('id', keyId);
          ctx.showToast('Anahtar devir isteği gönderildi — karşı taraf onayladığında geçecektir.');
        }
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.renderCurrentView();
      });
    });

    content.querySelectorAll('[data-ws-key-accept]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const keyId = btn.getAttribute('data-ws-key-accept');
        const keyObj = ((ctx.state.workshop && ctx.state.workshop.keys) || []).find((k) => k.id === keyId);
        await ctx.sb.from('workshop_keys').update({ holder_id: ctx.currentUser().id, pending_transfer_to: null, transferred_at: new Date().toISOString() }).eq('id', keyId);
        await ctx.sb.from('workshop_key_logs').insert({ key_id: keyId, from_user: keyObj ? keyObj.holder_id : null, to_user: ctx.currentUser().id });
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.renderCurrentView();
        ctx.showToast('Anahtar teslim alındı! 🔑');
      });
    });

    // Atölye Rezervasyonu (En az 24 saat önceden + Amaç zorunlu)
    document.getElementById('ws-reservation-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const startVal = document.getElementById('ws-res-start').value;
      const endVal = document.getElementById('ws-res-end').value;
      const purpose = document.getElementById('ws-res-purpose').value.trim();
      const startDate = new Date(startVal);
      const endDate = new Date(endVal);
      if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
        return ctx.showToast('Bitiş saati başlangıç saatinden sonra olmalıdır.');
      }
      if (startDate.getTime() < Date.now() + 24 * 60 * 60 * 1000) {
        return ctx.showToast('Atölye rezervasyonu en az 1 gün (24 saat) önceden yapılmalıdır.');
      }
      if (purpose.length < 10) {
        return ctx.showToast('Lütfen atölyeyi ne için kullanacağınızı en az 10 karakterle açıklayın.');
      }
      const { error } = await ctx.sb.from('workshop_reservations').insert({
        user_id: ctx.currentUser().id,
        start_time: startDate.toISOString(),
        end_time: endDate.toISOString(),
        purpose
      });
      if (error) return ctx.showToast('Rezervasyon oluşturulamadı: ' + error.message);
      await ctx.logAudit('Atölye Rezervasyonu', `${ctx.currentUser().name}: ${purpose.slice(0, 60)}`);
      await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
      ctx.renderCurrentView();
      ctx.showToast('Atölye rezervasyonunuz oluşturuldu! 📅');
    });

    content.querySelectorAll('[data-ws-cancel-res]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const reason = ctx.isSiteAdmin() ? (await window.PikDialog.prompt('İptal gerekçesi (isteğe bağlı):') || '') : 'Üye tarafından iptal edildi';
        await ctx.sb.from('workshop_reservations').update({ status: 'cancelled', cancel_reason: reason }).eq('id', btn.getAttribute('data-ws-cancel-res'));
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.renderCurrentView();
        ctx.showToast('Rezervasyon iptal edildi.');
      });
    });

    // İSG Cihaz Rozeti Talep & Onay
    content.querySelectorAll('[data-ws-req-cert]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const mType = btn.getAttribute('data-ws-req-cert');
        if (!await window.PikDialog.confirm(`${mType} için İSG Güvenlik Talimatlarını okuduğumu, koruyucu ekipman kullanacağımı ve kurallara uyacağımı onaylıyorum.`)) return;
        const { error } = await ctx.sb.from('machine_certifications').insert({
          user_id: ctx.currentUser().id,
          machine_type: mType
        });
        if (error) return ctx.showToast('Talep gönderilemedi: ' + error.message);
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.renderCurrentView();
        ctx.showToast('İSG talimatı onaylandı — Üst Yönetim rozet onayına iletildi! 🛡️');
      });
    });

    content.querySelectorAll('[data-ws-approve-cert]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!ctx.isSiteAdmin()) return;
        await ctx.sb.from('machine_certifications').update({ approved_by: ctx.currentUser().id, approved_at: new Date().toISOString() }).eq('id', btn.getAttribute('data-ws-approve-cert'));
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.renderCurrentView();
        ctx.showToast('Cihaz yetkinlik rozeti verildi! ✓');
      });
    });

    // Cihaz Randevusu Modalı
    content.querySelectorAll('[data-ws-book-machine]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mid = btn.getAttribute('data-ws-book-machine');
        const m = ((ctx.state.workshop && ctx.state.workshop.machines) || []).find((x) => x.id === mid);
        if (!m) return;
        const now = new Date();
        const toLocal = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        const activeSpools = ((ctx.state.v4 && ctx.state.v4.filamentSpools) || []).filter((s) => s.status === 'active');
        ctx.openModal(`🖨️ Cihaz Randevusu — ${m.name}`, `
          <form id="ws-book-machine-form">
            <div class="form-row">
              <div class="form-group"><label class="form-label">Başlangıç *</label><input name="start" type="datetime-local" class="form-input" value="${toLocal(now)}" required /></div>
              <div class="form-group"><label class="form-label">Bitiş *</label><input name="end" type="datetime-local" class="form-input" value="${toLocal(new Date(now.getTime() + 7200000))}" required /></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label">Filament / Malzeme</label><select name="filament" class="form-select"><option value="PLA">PLA</option><option value="PETG">PETG</option><option value="ABS">ABS</option><option value="CF">Karbon Fiber (CF)</option><option value="">Yok / Lehim-Ölçüm</option></select></div>
              <div class="form-group"><label class="form-label">Tahmini Gramaj (g)</label><input name="grams" type="number" min="0" value="50" class="form-input" /></div>
            </div>
            ${activeSpools.length ? `
              <div class="form-group">
                <label class="form-label">🧵 Makara Seçimi (Otomatik Stok Düşümü)</label>
                <select name="spoolId" class="form-select">
                  <option value="">Makara seçme / kendi filamentim</option>
                  ${activeSpools.map((s) => `<option value="${s.id}">${ctx.escapeHtml(s.name)} — ${ctx.escapeHtml(s.material)} (${s.remaining_grams}g kaldı)</option>`).join('')}
                </select>
              </div>
            ` : ''}
            <div class="form-group"><label class="form-label">Kullanım Amacı *</label><input name="purpose" class="form-input" placeholder="Örn: Rover süspansiyon braketi baskısı" required /></div>
            <button type="submit" class="btn btn-primary btn-full">📅 Randevuyu Onayla</button>
          </form>
        `);
        document.getElementById('ws-book-machine-form')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const spoolId = fd.get('spoolId') ? fd.get('spoolId').toString() : '';
          const { error } = await ctx.sb.from('machine_bookings').insert({
            machine_id: m.id,
            user_id: ctx.currentUser().id,
            start_time: new Date(fd.get('start').toString()).toISOString(),
            end_time: new Date(fd.get('end').toString()).toISOString(),
            filament_type: fd.get('filament').toString(),
            estimated_grams: Number(fd.get('grams')) || 0,
            spool_id: spoolId || null,
            purpose: fd.get('purpose').toString().trim()
          });
          if (error) return ctx.showToast('Randevu alınamadı: ' + error.message);
          await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
          ctx.closeModal();
          ctx.renderCurrentView();
          ctx.showToast(spoolId ? 'Randevu oluşturuldu & filament stoğu otomatik güncellendi! 🧵' : 'Cihaz randevusu oluşturuldu! 🖨️');
        });
      });
    });

    content.querySelectorAll('[data-ws-toggle-maint]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!ctx.isSiteAdmin()) return;
        const mid = btn.getAttribute('data-ws-toggle-maint');
        const m = ((ctx.state.workshop && ctx.state.workshop.machines) || []).find((x) => x.id === mid);
        if (!m) return;
        const nextSt = m.status === 'maintenance' ? 'available' : 'maintenance';
        await ctx.sb.from('workshop_machines').update({ status: nextSt }).eq('id', mid);
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.renderCurrentView();
        ctx.showToast(`Cihaz durumu: ${nextSt === 'maintenance' ? 'Bakımda' : 'Müsait'}`);
      });
    });

    rootEl.querySelectorAll('[data-ws-del-machine]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!ctx.isSiteAdmin()) return;
        const mid = btn.getAttribute('data-ws-del-machine');
        if (!await window.PikDialog.confirm('Bu cihazı atölye listesinden silmek istediğinize emin misiniz?')) return;
        const { error } = await ctx.sb.from('workshop_machines').delete().eq('id', mid);
        if (error) return ctx.showToast('Silinemedi: ' + error.message);
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.renderCurrentView();
        ctx.showToast('Cihaz silindi.');
      });
    });

    document.getElementById('ws-btn-add-machine')?.addEventListener('click', () => {
      if (!ctx.isSiteAdmin()) return;
      ctx.openModal('Yeni Atölye Cihazı Ekle', `
        <form id="ws-add-machine-form">
          <div class="form-group"><label class="form-label">Cihaz Adı *</label><input name="name" class="form-input" placeholder="Örn: Creality Ender 3 V2 Neo" required /></div>
          <div class="form-group"><label class="form-label">Cihaz Türü *</label><select name="type" class="form-select"><option value="3D Yazıcı">3D Yazıcı</option><option value="Lehim İstasyonu">Lehim İstasyonu</option><option value="Ölçüm / Güç Kaynağı">Ölçüm / Güç Kaynağı</option><option value="Diğer">Diğer</option></select></div>
          <div class="form-group"><label class="form-label">Notlar</label><input name="notes" class="form-input" /></div>
          <button type="submit" class="btn btn-primary btn-full">Cihazı Kaydet</button>
        </form>
      `);
      document.getElementById('ws-add-machine-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const { error } = await ctx.sb.from('workshop_machines').insert({
          name: fd.get('name').toString().trim(),
          machine_type: fd.get('type').toString(),
          notes: fd.get('notes').toString().trim()
        });
        if (error) return ctx.showToast('Eklenemedi: ' + error.message);
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.closeModal();
        ctx.renderCurrentView();
      });
    });

    document.getElementById('ws-btn-filament-csv')?.addEventListener('click', () => {
      const bookings = (ctx.state.workshop && ctx.state.workshop.machineBookings) || [];
      const machines = (ctx.state.workshop && ctx.state.workshop.machines) || [];
      const headers = ['Tarih', 'Cihaz', 'Uye', 'Filament', 'Gramaj (g)', 'Amac'];
      const rows = bookings.map((b) => {
        const u = ctx.state.users.find((x) => x.id === b.user_id);
        const m = machines.find((x) => x.id === b.machine_id);
        return [new Date(b.start_time).toLocaleString('tr-TR'), m ? m.name : '', u ? u.name : '', b.filament_type, b.actual_grams || b.estimated_grams || 0, b.purpose];
      });
      const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
      ctx.downloadFile('atolye-filament-raporu.csv', csv, 'text/csv;charset=utf-8;');
    });

    // Envanter Ekle & Ödünç Talep & İade
    document.getElementById('ws-btn-add-item')?.addEventListener('click', () => {
      if (!ctx.isSiteAdmin()) return;
      ctx.openModal('Envantere Malzeme Ekle', `
        <form id="ws-add-item-form">
          <div class="form-group"><label class="form-label">Malzeme Adı *</label><input name="name" class="form-input" placeholder="Örn: STM32F407 Geliştirme Kartı" required /></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Kategori</label><input name="category" class="form-input" value="Elektronik" /></div>
            <div class="form-group"><label class="form-label">Adet *</label><input name="qty" type="number" min="1" value="1" class="form-input" required /></div>
          </div>
          <div class="form-group"><label class="form-label">Konum / Dolap</label><input name="location" class="form-input" value="Ana Atölye" /></div>
          <button type="submit" class="btn btn-primary btn-full">Kaydet</button>
        </form>
      `);
      document.getElementById('ws-add-item-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const qty = Number(fd.get('qty')) || 1;
        const { error } = await ctx.sb.from('inventory_items').insert({
          name: fd.get('name').toString().trim(),
          category: fd.get('category').toString().trim() || 'Genel',
          total_qty: qty,
          available_qty: qty,
          location: fd.get('location').toString().trim() || 'Ana Atölye'
        });
        if (error) return ctx.showToast('Eklenemedi: ' + error.message);
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.closeModal();
        ctx.renderCurrentView();
      });
    });

    content.querySelectorAll('[data-ws-req-loan]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const itemId = btn.getAttribute('data-ws-req-loan');
        const note = await window.PikDialog.prompt('Kullanım amacı / teslim notu:') || '';
        const due = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
        const { error } = await ctx.sb.from('inventory_loans').insert({
          item_id: itemId,
          user_id: ctx.currentUser().id,
          quantity: 1,
          due_date: due,
          note
        });
        if (error) return ctx.showToast('Talep gönderilemedi: ' + error.message);
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.renderCurrentView();
        ctx.showToast('Ödünç talebiniz yönetime iletildi! 📦');
      });
    });

    content.querySelectorAll('[data-ws-loan-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!ctx.isSiteAdmin()) return;
        const loanId = btn.getAttribute('data-ws-loan-act');
        const nextSt = btn.getAttribute('data-ws-loan-next');
        const patch = { status: nextSt, approved_by: ctx.currentUser().id };
        if (nextSt === 'returned') patch.returned_at = new Date().toISOString();
        await ctx.sb.from('inventory_loans').update(patch).eq('id', loanId);
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.renderCurrentView();
        ctx.showToast('Zimmet durumu güncellendi.');
      });
    });

    document.getElementById('ws-btn-inv-csv')?.addEventListener('click', () => {
      const items = (ctx.state.workshop && ctx.state.workshop.inventoryItems) || [];
      const headers = ['Malzeme', 'Kategori', 'Musait', 'Toplam', 'Konum'];
      const rows = items.map((i) => [i.name, i.category, i.available_qty, i.total_qty, i.location]);
      const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
      ctx.downloadFile('atolye-envanter.csv', csv, 'text/csv;charset=utf-8;');
    });

    // Arıza / Sarf & Temizlik Nöbeti
    document.getElementById('ws-btn-new-issue')?.addEventListener('click', () => {
      ctx.openModal('🔧 Arıza / Eksik Sarf Bildir', `
        <form id="ws-issue-form">
          <div class="form-group"><label class="form-label">Tür</label><select name="type" class="form-select"><option value="ariza">Cihaz Arızası</option><option value="sarf">Eksik Sarf Malzeme</option><option value="guvenlik">İSG / Güvenlik</option></select></div>
          <div class="form-group"><label class="form-label">Başlık *</label><input name="title" class="form-input" placeholder="Örn: 3D Yazıcı #1 nozzle tıkandı / Siyah PLA bitti" required /></div>
          <div class="form-group"><label class="form-label">Açıklama</label><textarea name="desc" class="form-textarea" rows="2"></textarea></div>
          <button type="submit" class="btn btn-primary btn-full">Bildirimi Gönder</button>
        </form>
      `);
      document.getElementById('ws-issue-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const { error } = await ctx.sb.from('workshop_issues').insert({
          user_id: ctx.currentUser().id,
          issue_type: fd.get('type').toString(),
          title: fd.get('title').toString().trim(),
          description: fd.get('desc').toString().trim()
        });
        if (error) return ctx.showToast('Gönderilemedi: ' + error.message);
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.closeModal();
        ctx.renderCurrentView();
        ctx.showToast('Bildirim kaydedildi! 🔧');
      });
    });

    content.querySelectorAll('[data-ws-issue-st]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!ctx.isSiteAdmin()) return;
        await ctx.sb.from('workshop_issues').update({ status: btn.getAttribute('data-next') }).eq('id', btn.getAttribute('data-ws-issue-st'));
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.renderCurrentView();
      });
    });

    document.getElementById('ws-cleaning-plan-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!ctx.isSiteAdmin()) return;
      const week = document.getElementById('ws-clean-week').value;
      const uid = document.getElementById('ws-clean-user').value;
      if (!week || !uid) return;
      await ctx.sb.from('workshop_cleaning_roster').insert({ week_start: week, assigned_user_id: uid });
      await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
      ctx.renderCurrentView();
      ctx.showToast('Temizlik nöbeti atandı 🧹');
    });

    content.querySelectorAll('[data-ws-clean-submit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rid = btn.getAttribute('data-ws-clean-submit');
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = 'image/*';
        inp.capture = 'environment';
        inp.onchange = async () => {
          const f = inp.files && inp.files[0];
          if (!f) return;
          try {
            ctx.showToast('Temizlik fotoğrafı yükleniyor...');
            const url = await uploadWorkshopPhoto(ctx, f, 'TEMİZLİK');
            await ctx.sb.from('workshop_cleaning_roster').update({ status: 'submitted', proof_photo_url: url }).eq('id', rid);
            await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
            ctx.renderCurrentView();
            ctx.showToast('Temizlik nöbeti fotoğrafı yüklendi! 🧹');
          } catch (err) {
            ctx.showToast('Fotoğraf yüklenemedi: ' + (err.message || 'Hata'));
          }
        };
        inp.click();
      });
    });

    content.querySelectorAll('[data-ws-clean-approve]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!ctx.isSiteAdmin()) return;
        await ctx.sb.from('workshop_cleaning_roster').update({ status: 'approved', approved_by: ctx.currentUser().id }).eq('id', btn.getAttribute('data-ws-clean-approve'));
        await (ctx.syncSlice ? ctx.syncSlice("workshop") : ctx.syncFromCloud());
        ctx.renderCurrentView();
        ctx.showToast('Temizlik nöbeti onaylandı ✓');
      });
    });

    if (global.PikModulesV4) global.PikModulesV4.bindFilamentSpoolsEvents(ctx, content);
  }

  global.PikWorkshop = {
    renderWorkshopView,
    bindWorkshopEvents
  };
})(window);
